/**
 * useDashboardTopClientes.ts
 *
 * Fetches and aggregates the «Clientes relevantes» of the Dashboard.
 *
 * Steps:
 *  1. Fetch all non-cancelled/no-show citas for the centro with client + price
 *  2. Group by cliente_id, compute LTV (sum of servicios.precio in euros) and visit count
 *  3. Sort by LTV desc, take top 10
 *  4. Fetch the citas of those clients and pick, per client, the next upcoming
 *     one (earliest start ≥ now) and the most recent past one
 *  5. Merge and return IDashboardClientRow[]
 */

import { useQuery } from '@tanstack/react-query';
import { SupabaseDashboardAdapter } from '@infra/adapters/SupabaseDashboardAdapter';
import type { TCentroId } from '@domain/types';

const dashboardAdapter = new SupabaseDashboardAdapter();

// ── View model ───────────────────────────────────────────────────────────────

export interface IDashboardClientRow {
  readonly id: number;
  readonly nombre: string;
  readonly apellidos: string;
  /** Lifetime value in euros (sum of `servicios.precio`). */
  readonly ltv: number;
  readonly numeroVisitas: number;
  /** ISO start of the next upcoming cita (≥ now), or null. */
  readonly nextAppointment: string | null;
  /** ISO start of the most recent past cita, or null. */
  readonly lastAppointment: string | null;
}

// ── Aggregation ───────────────────────────────────────────────────────────────

interface IClientAggregate {
  readonly clienteId: number;
  readonly nombre: string;
  readonly apellidos: string;
  readonly ltv: number;
  readonly visitCount: number;
}

interface IClientDates {
  next: string | null;
  last: string | null;
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export interface IUseDashboardTopClientesResult {
  readonly data: readonly IDashboardClientRow[];
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export const useDashboardTopClientes = (
  centroId: TCentroId | null,
): IUseDashboardTopClientesResult => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard', 'top-clientes', centroId],
    queryFn: async (): Promise<readonly IDashboardClientRow[]> => {
      if (centroId === null) return [];

      // Step 1: Fetch citas with client + price
      const citasRaw = await dashboardAdapter.fetchTopClientData(centroId);

      // Step 2: Group by cliente_id
      const aggregateMap = new Map<number, IClientAggregate>();

      for (const row of citasRaw) {
        if (row.clientes === null) continue;

        const existing = aggregateMap.get(row.cliente_id);
        // PostgREST may serialize numeric columns as strings — coerce defensively.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-conversion -- runtime value may be a string despite the generated type
        const price = Number(row.servicios?.precio ?? 0) || 0;

        if (existing !== undefined) {
          aggregateMap.set(row.cliente_id, {
            ...existing,
            ltv: existing.ltv + price,
            visitCount: existing.visitCount + 1,
          });
        } else {
          aggregateMap.set(row.cliente_id, {
            clienteId: row.cliente_id,
            nombre: row.clientes.nombre,
            apellidos: row.clientes.apellidos ?? '',
            ltv: price,
            visitCount: 1,
          });
        }
      }

      // Step 3: Sort by LTV desc, take top 10
      const top10 = Array.from(aggregateMap.values())
        .sort((a, b) => b.ltv - a.ltv)
        .slice(0, 10);

      if (top10.length === 0) return [];

      // Step 4: Rows come ordered by fecha_inicio DESC → the last future row
      // seen per client is its NEXT cita; the first past row is its LAST one.
      const top10Ids = top10.map((c) => c.clienteId);
      const appts = await dashboardAdapter.fetchLastAppointmentsByClients(centroId, top10Ids);
      const nowMs = Date.now();
      const datesById = new Map<number, IClientDates>();
      for (const appt of appts) {
        if (appt.fecha_inicio === null) continue;
        const dates = datesById.get(appt.cliente_id) ?? { next: null, last: null };
        if (new Date(appt.fecha_inicio).getTime() >= nowMs) dates.next = appt.fecha_inicio;
        else dates.last ??= appt.fecha_inicio;
        datesById.set(appt.cliente_id, dates);
      }

      // Step 5: Merge
      return top10.map((agg): IDashboardClientRow => {
        const dates = datesById.get(agg.clienteId);
        return {
          id: agg.clienteId,
          nombre: agg.nombre,
          apellidos: agg.apellidos,
          ltv: Math.round(agg.ltv * 100) / 100,
          numeroVisitas: agg.visitCount,
          nextAppointment: dates?.next ?? null,
          lastAppointment: dates?.last ?? null,
        };
      });
    },
    enabled: centroId !== null,
    staleTime: 300_000, // 5 min — top-client list is stable in the short term
  });

  return {
    data: data ?? [],
    isLoading,
    isError,
  };
};
