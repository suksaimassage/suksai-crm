/**
 * useCentroDetail — salas of one centre and today's slot occupancy / totals.
 *
 * Citas come from the network day query shared with `useCentrosPage` (same
 * key, one fetch) and are filtered by centre here, so there is no `.limit()`
 * truncation. Rules (see `centroOccupancy`):
 *   - Sesiones hoy = citas of today that are neither `cancelada` nor
 *     `no_presentado` (the Dashboard's billable rule).
 *   - Ingreso hoy = euros of today's `completada` citas (`servicios.precio` is
 *     stored in euros — no /100).
 */

import { useQuery } from '@tanstack/react-query';
import { SupabaseSalaAdapter } from '@infra/adapters/SupabaseSalaAdapter';
import { SupabaseDashboardAdapter } from '@infra/adapters/SupabaseDashboardAdapter';
import type { ISala } from '@domain/models';
import type { TCentroId, TSalaId } from '@domain/types';
import { localDayKey } from '@domain/services/dashboardMetrics';
import {
  buildSalaDaySlots,
  countSesiones,
  sumIngresoCompletadas,
  summarizeOccupancy,
} from '@domain/services/centroOccupancy';
import type { IOccupancySummary, ISalaDaySlots } from '@domain/services/centroOccupancy';
import {
  CENTROS_CATALOG_STALE_MS,
  CENTROS_CITAS_STALE_MS,
  CENTROS_QUERY_KEYS,
} from './centros.queryKeys';

const salaAdapter = new SupabaseSalaAdapter();
const dashboardAdapter = new SupabaseDashboardAdapter();

export interface IDetailKPIs {
  readonly salaCount: number;
  readonly ocupacion: IOccupancySummary;
  readonly ocupacionPct: number;
  readonly sesionesHoy: number;
  readonly ingresoHoyEuros: number;
}

export interface IUseCentroDetailResult {
  readonly salas: readonly ISala[];
  readonly salaSlots: ReadonlyMap<TSalaId, ISalaDaySlots>;
  readonly detailKPIs: IDetailKPIs;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export interface IUseCentroDetailOptions {
  /** Inactive centre → every slot is blocked. Defaults to true. */
  readonly centroActivo?: boolean;
  readonly now?: Date;
}

export function useCentroDetail(
  centroId: TCentroId | null,
  { centroActivo = true, now = new Date() }: IUseCentroDetailOptions = {},
): IUseCentroDetailResult {
  const dayKey = localDayKey(now);

  const salasQuery = useQuery({
    queryKey: CENTROS_QUERY_KEYS.centroSalas(centroId ?? 0),
    // `enabled` guarantees centroId is non-null when the queryFn runs.
    queryFn: () => salaAdapter.findByCentro(centroId!), // eslint-disable-line @typescript-eslint/no-non-null-assertion
    enabled: centroId !== null,
    staleTime: CENTROS_CATALOG_STALE_MS,
  });

  const citasQuery = useQuery({
    queryKey: CENTROS_QUERY_KEYS.networkCitas(dayKey),
    queryFn: () => dashboardAdapter.fetchNetworkTodayCitas(now),
    enabled: centroId !== null,
    staleTime: CENTROS_CITAS_STALE_MS,
  });

  const isLoading = salasQuery.isLoading || citasQuery.isLoading;
  const isError = salasQuery.isError || citasQuery.isError;

  const salas = salasQuery.data ?? [];
  const citas = (citasQuery.data ?? []).filter((c) => c.centroId === centroId);

  const salaSlots = new Map<TSalaId, ISalaDaySlots>();
  for (const sala of salas) {
    salaSlots.set(sala.id, buildSalaDaySlots(sala, citas, { day: now, now, centroActivo }));
  }
  const ocupacion = summarizeOccupancy([...salaSlots.values()]);

  return {
    salas,
    salaSlots,
    detailKPIs: {
      salaCount: salas.length,
      ocupacion,
      ocupacionPct: ocupacion.pct,
      sesionesHoy: countSesiones(citas),
      ingresoHoyEuros: sumIngresoCompletadas(citas),
    },
    isLoading,
    isError,
  };
}
