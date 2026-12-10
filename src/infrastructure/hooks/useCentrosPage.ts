/**
 * useCentrosPage — network data of the Centros page (redesign Fase 6).
 *
 * Four queries (centres, every sala, today's network citas, active staff) are
 * aggregated in memory with the pure rules of `centroOccupancy`:
 *   - Occupancy = 30-min slots overlapping a billable cita / bookable slots of
 *     active salas in active centres (see `buildSalaDaySlots`).
 *   - Staff = active `usuarios_centro` assignments of active users; the network
 *     total counts each person once even when assigned to several centres.
 */

import { useQuery } from '@tanstack/react-query';
import { SupabaseCentroAdapter } from '@infra/adapters/SupabaseCentroAdapter';
import { SupabaseDashboardAdapter } from '@infra/adapters/SupabaseDashboardAdapter';
import type { ICentro } from '@domain/models';
import type { TCentroId } from '@domain/types';
import { localDayKey } from '@domain/services/dashboardMetrics';
import {
  buildSalaDaySlots,
  isCentroOpenAt,
  isCentroOpenOn,
  isSuitePareja,
  summarizeOccupancy,
} from '@domain/services/centroOccupancy';
import type { IOccupancySummary, ISalaDaySlots } from '@domain/services/centroOccupancy';
import {
  CENTROS_CATALOG_STALE_MS,
  CENTROS_CITAS_STALE_MS,
  CENTROS_QUERY_KEYS,
} from './centros.queryKeys';

const centroAdapter = new SupabaseCentroAdapter();
const dashboardAdapter = new SupabaseDashboardAdapter();

/** Upper bound of centres loaded in one page (the network has a handful). */
const CENTROS_PAGE_SIZE = 100;

export interface ISalasPorCentro {
  readonly centroId: TCentroId;
  readonly count: number;
}

export interface INetworkKPIs {
  readonly centrosTotales: number;
  readonly centrosActivos: number;
  readonly salasTotales: number;
  /** Salas per centre (centres with ≥ 1 sala, in list order) — «3 + 2 por estudio». */
  readonly salasPorCentro: readonly ISalasPorCentro[];
  readonly ocupacion: IOccupancySummary;
  readonly ocupacionHoyPct: number;
  /** Inactive salas («salas fuera de servicio»). */
  readonly enMantenimiento: number;
  /** Distinct active people assigned to at least one centre. */
  readonly personal: number;
}

export interface ICentroStats {
  readonly salaCount: number;
  readonly salasInactivas: number;
  /** Has an ACTIVE sala with capacity ≥ 2. */
  readonly tieneSuitePareja: boolean;
  readonly staffCount: number;
  readonly ocupacion: IOccupancySummary;
  readonly ocupacionPct: number;
  readonly abiertoHoy: boolean;
  readonly abiertoAhora: boolean;
}

export interface IUseCentrosPageResult {
  readonly centros: readonly ICentro[];
  readonly networkKPIs: INetworkKPIs;
  readonly centroStats: ReadonlyMap<TCentroId, ICentroStats>;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export function useCentrosPage(now: Date = new Date()): IUseCentrosPageResult {
  const dayKey = localDayKey(now);

  const centrosQuery = useQuery({
    queryKey: CENTROS_QUERY_KEYS.centros,
    queryFn: () => centroAdapter.findAll({ page: 1, perPage: CENTROS_PAGE_SIZE }),
    staleTime: CENTROS_CATALOG_STALE_MS,
  });

  const salasQuery = useQuery({
    queryKey: CENTROS_QUERY_KEYS.salas,
    queryFn: () => dashboardAdapter.fetchAllSalas(),
    staleTime: CENTROS_CATALOG_STALE_MS,
  });

  const citasQuery = useQuery({
    queryKey: CENTROS_QUERY_KEYS.networkCitas(dayKey),
    queryFn: () => dashboardAdapter.fetchNetworkTodayCitas(now),
    staleTime: CENTROS_CITAS_STALE_MS,
  });

  const staffQuery = useQuery({
    queryKey: CENTROS_QUERY_KEYS.staff,
    queryFn: () => dashboardAdapter.fetchStaffByCentros(),
    staleTime: CENTROS_CATALOG_STALE_MS,
  });

  const isLoading =
    centrosQuery.isLoading || salasQuery.isLoading || citasQuery.isLoading || staffQuery.isLoading;

  const isError =
    centrosQuery.isError || salasQuery.isError || citasQuery.isError || staffQuery.isError;

  const centros = centrosQuery.data?.data ?? [];
  const salas = salasQuery.data ?? [];
  const citas = citasQuery.data ?? [];
  const staff = staffQuery.data ?? [];

  const centroStatsMap = new Map<TCentroId, ICentroStats>();
  const networkSlots: ISalaDaySlots[] = [];
  const salasPorCentro: ISalasPorCentro[] = [];

  for (const centro of centros) {
    const centroSalas = salas.filter((s) => s.centro_id === centro.id);
    const centroCitas = citas.filter((c) => c.centroId === centro.id);
    const slots = centroSalas.map((sala) =>
      buildSalaDaySlots(sala, centroCitas, { day: now, now, centroActivo: centro.activo }),
    );
    networkSlots.push(...slots);
    const ocupacion = summarizeOccupancy(slots);
    if (centroSalas.length > 0) {
      salasPorCentro.push({ centroId: centro.id, count: centroSalas.length });
    }

    centroStatsMap.set(centro.id, {
      salaCount: centroSalas.length,
      salasInactivas: centroSalas.filter((s) => !s.activa).length,
      tieneSuitePareja: centroSalas.some(isSuitePareja),
      staffCount: new Set(staff.filter((s) => s.centro_id === centro.id).map((s) => s.usuario_id))
        .size,
      ocupacion,
      ocupacionPct: ocupacion.pct,
      abiertoHoy: isCentroOpenOn(centro.activo, now),
      abiertoAhora: isCentroOpenAt(centro.activo, now),
    });
  }

  const ocupacion = summarizeOccupancy(networkSlots);
  // Salas of the listed centres only, so the total matches «3 + 2 por estudio».
  const centroIds = new Set(centros.map((c) => c.id));
  const networkSalas = salas.filter((s) => s.centro_id !== null && centroIds.has(s.centro_id));

  return {
    centros,
    networkKPIs: {
      centrosTotales: centros.length,
      centrosActivos: centros.filter((c) => c.activo).length,
      salasTotales: networkSalas.length,
      salasPorCentro,
      ocupacion,
      ocupacionHoyPct: ocupacion.pct,
      enMantenimiento: networkSalas.filter((s) => !s.activa).length,
      personal: new Set(staff.map((s) => s.usuario_id)).size,
    },
    centroStats: centroStatsMap,
    isLoading,
    isError,
  };
}
