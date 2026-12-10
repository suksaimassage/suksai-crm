/**
 * useClientes.ts — React Query hook for the client list (ClientesPage).
 *
 * Loads EVERY client (active and deactivated — see `row.activo`) with its
 * aggregated stats in a single load; filtering, search, sorting, pagination and
 * the KPI strip are computed client-side (`@infra/utils/clientes.list`).
 *
 * Query keys (hierarchical — all share the 'clientes' prefix so a single
 * invalidateQueries({ queryKey: ['clientes'] }) busts rows + KPI together):
 *   ['clientes', 'list', 'all']           — every client with stats
 *   ['clientes', 'kpi', 'recurrencia']    — RPC kpi_recurrencia_90d
 *
 * Stale times:
 *   rows:        120 s
 *   recurrencia: 300 s
 */

import { useQuery } from '@tanstack/react-query';
import { SupabaseClienteAdapter } from '@infra/adapters/SupabaseClienteAdapter';
import type { IClienteWithStats } from '@infra/adapters/SupabaseClienteAdapter';
import { deriveSegmento } from '@infra/utils/clientes.utils';
import { computeClientesKPI } from '@infra/utils/clientes.list';
import type { IClienteTableRow, IClientesKPIData } from '@infra/pages/ClientesPage/Clientes.types';

// ── Adapter singleton ─────────────────────────────────────────────────────────

const adapter = new SupabaseClienteAdapter();

// ── Row mapper ────────────────────────────────────────────────────────────────

export function toClienteTableRow(stats: IClienteWithStats): IClienteTableRow {
  const segmento = deriveSegmento(
    stats.cliente.activo,
    stats.gastoAnual,
    stats.cliente.createdAt,
    stats.ultimaVisita,
    stats.totalVisitasAnio,
  );

  return {
    clienteId: stats.cliente.id,
    nombreCompleto: `${stats.cliente.nombre} ${stats.cliente.apellidos}`.trim(),
    telefono: stats.cliente.telefono,
    email: stats.cliente.email,
    segmento,
    activo: stats.cliente.activo,
    ultimaVisita: stats.ultimaVisita,
    ritualFavorito: stats.ritualFavorito,
    duracionRitual: null,
    frecuenciaVisitas: stats.frecuenciaVisitas,
    gastoAnual: stats.gastoAnual,
    totalVisitasAnio: stats.totalVisitasAnio,
    proximaCita: stats.proximaCita,
    createdAt: stats.cliente.createdAt,
  };
}

// ── Query key factory ─────────────────────────────────────────────────────────

/** Shared key factory — keeps all clientes keys under the 'clientes' prefix. */
export const CLIENTES_QUERY_KEYS = {
  all: ['clientes'] as const,
  list: () => ['clientes', 'list', 'all'] as const,
  recurrencia: () => ['clientes', 'kpi', 'recurrencia'] as const,
} as const;

// ── Hook result ───────────────────────────────────────────────────────────────

export interface IUseClientesResult {
  /** Every client (active + deactivated), unfiltered and unsorted. */
  readonly rows: readonly IClienteTableRow[];
  readonly kpi: IClientesKPIData;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly refetch: () => unknown;
}

const EMPTY_ROWS: readonly IClienteTableRow[] = [];

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useClientes(): IUseClientesResult {
  const rowsQuery = useQuery({
    queryKey: CLIENTES_QUERY_KEYS.list(),
    queryFn: () => adapter.findAllWithStatsUnpaged(),
    // React Query memoizes the select transform — rows are only re-mapped when
    // the underlying data reference changes (not on every render).
    select: (stats) => stats.map(toClienteTableRow),
    staleTime: 120_000,
  });

  const recurrenciaQuery = useQuery({
    queryKey: CLIENTES_QUERY_KEYS.recurrencia(),
    queryFn: () => adapter.findRecurrenciaPct(),
    staleTime: 300_000,
  });

  const rows = rowsQuery.data ?? EMPTY_ROWS;

  return {
    rows,
    kpi: computeClientesKPI(rows, recurrenciaQuery.data ?? 0),
    isLoading: rowsQuery.isLoading || recurrenciaQuery.isLoading,
    isError: rowsQuery.isError || recurrenciaQuery.isError,
    // refetch is exposed for the error banner retry path only —
    // mutation hooks own cache invalidation on the success path.
    refetch: () => {
      void rowsQuery.refetch();
      void recurrenciaQuery.refetch();
    },
  };
}
