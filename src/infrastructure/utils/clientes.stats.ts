/**
 * clientes.stats.ts — pure aggregation of per-client statistics for the client
 * list (ClientesPage). The adapter downloads the raw cita rows by time window
 * (never filtered by cliente id) and this module folds them into one stats
 * object per client.
 *
 * Single visit criterion (list AND detail panel): a «visit» is a cita with
 * `estado = 'completada'` whose `fecha_inicio` is in the past.
 *
 *   totalVisitasAnio  = visits since 1 January of the current year (local time)
 *   gastoAnual        = Σ servicios.precio (EUROS) of those visits, 2 decimals
 *   frecuenciaVisitas = visits in the last 180 days / 6, 1 decimal (visits/month)
 *   ritualFavorito    = tipo_servicios.nombre of the most frequent servicio among
 *                       the visits of the last 365 days (first max wins on ties)
 *   ultimaVisita      = view `clientes_ultima_visita` (MAX completed fecha_inicio)
 *   proximaCita       = earliest future cita in sin_asignar/pendiente/confirmada
 */

import type { ICliente } from '@domain/models';
import type { TClienteId } from '@domain/types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Rolling window (days) for `frecuenciaVisitas`. */
export const FRECUENCIA_WINDOW_DAYS = 180;
/** Rolling window (days) for `ritualFavorito`. */
export const RITUAL_WINDOW_DAYS = 365;

/** One completed past cita, already narrowed from the PostgREST row. */
export interface ICompletedVisitRow {
  readonly clienteId: TClienteId;
  readonly inicio: Date;
  readonly servicioId: number | null;
  /** `servicios.tipo_servicio` of the cita's servicio, when known. */
  readonly tipoServicioId: number | null;
  /** `servicios.precio` in EUROS (0 when null). */
  readonly precioEuros: number;
}

/** One future cita in an open estado (sin_asignar / pendiente / confirmada). */
export interface IUpcomingCitaRow {
  readonly clienteId: TClienteId;
  readonly inicio: Date;
}

export interface IClienteWithStats {
  readonly cliente: ICliente;
  readonly ultimaVisita: Date | null;
  readonly totalVisitasAnio: number;
  /** Average visits per month over the last 180 days, 1 decimal. */
  readonly frecuenciaVisitas: number;
  /** Most frequent service TYPE name (tipo_servicios.nombre) in the last 12 months. */
  readonly ritualFavorito: string | null;
  /** Spend in the current calendar year, EUROS, 2 decimals. */
  readonly gastoAnual: number;
  readonly proximaCita: { readonly inicio: Date } | null;
}

export interface IClienteStatsInput {
  readonly clientes: readonly ICliente[];
  /** Completed past citas covering at least `min(startOfYear, now − 365 d)` → now. */
  readonly visits: readonly ICompletedVisitRow[];
  readonly ultimaVisitaByCliente: ReadonlyMap<TClienteId, Date>;
  readonly upcoming: readonly IUpcomingCitaRow[];
  readonly tipoServicioNombreById: ReadonlyMap<number, string>;
}

/**
 * Earliest instant the aggregation needs completed visits from: the older of
 * 1 January (local) and `now − 365 days`.
 */
export function visitsWindowStart(now: Date): Date {
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const ritualStart = new Date(now.getTime() - RITUAL_WINDOW_DAYS * DAY_MS);
  return startOfYear.getTime() < ritualStart.getTime() ? startOfYear : ritualStart;
}

/**
 * Narrows a PostgREST numeric (`numeric` columns may arrive as strings) to a
 * finite number; anything else becomes 0.
 */
export function toEuros(raw: unknown): number {
  const value = typeof raw === 'string' ? Number(raw) : raw;
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

interface IAccumulator {
  visitasAnio: number;
  gastoAnio: number;
  visitasFrecuencia: number;
  servicioFreq: Map<number, { count: number; tipoServicioId: number | null }>;
  proxima: Date | null;
}

const newAccumulator = (): IAccumulator => ({
  visitasAnio: 0,
  gastoAnio: 0,
  visitasFrecuencia: 0,
  servicioFreq: new Map(),
  proxima: null,
});

function resolveRitual(
  acc: IAccumulator,
  tipoServicioNombreById: ReadonlyMap<number, string>,
): string | null {
  let maxCount = 0;
  let winnerTipo: number | null = null;
  for (const { count, tipoServicioId } of acc.servicioFreq.values()) {
    if (count > maxCount) {
      maxCount = count;
      winnerTipo = tipoServicioId;
    }
  }
  if (winnerTipo === null) return null;
  return tipoServicioNombreById.get(winnerTipo) ?? null;
}

/** Folds the raw cita rows into one `IClienteWithStats` per client (input order kept). */
export function aggregateClienteStats(
  input: IClienteStatsInput,
  now: Date = new Date(),
): readonly IClienteWithStats[] {
  const nowMs = now.getTime();
  const startOfYearMs = new Date(now.getFullYear(), 0, 1).getTime();
  const frecuenciaStartMs = nowMs - FRECUENCIA_WINDOW_DAYS * DAY_MS;
  const ritualStartMs = nowMs - RITUAL_WINDOW_DAYS * DAY_MS;

  const accByCliente = new Map<TClienteId, IAccumulator>();
  const accFor = (clienteId: TClienteId): IAccumulator => {
    let acc = accByCliente.get(clienteId);
    if (acc === undefined) {
      acc = newAccumulator();
      accByCliente.set(clienteId, acc);
    }
    return acc;
  };

  for (const visit of input.visits) {
    const t = visit.inicio.getTime();
    if (Number.isNaN(t) || t > nowMs) continue;
    const acc = accFor(visit.clienteId);
    if (t >= startOfYearMs) {
      acc.visitasAnio += 1;
      acc.gastoAnio += visit.precioEuros;
    }
    if (t >= frecuenciaStartMs) acc.visitasFrecuencia += 1;
    if (t >= ritualStartMs && visit.servicioId !== null) {
      const entry = acc.servicioFreq.get(visit.servicioId);
      if (entry === undefined) {
        acc.servicioFreq.set(visit.servicioId, {
          count: 1,
          tipoServicioId: visit.tipoServicioId,
        });
      } else {
        entry.count += 1;
      }
    }
  }

  for (const cita of input.upcoming) {
    const t = cita.inicio.getTime();
    if (Number.isNaN(t) || t <= nowMs) continue;
    const acc = accFor(cita.clienteId);
    if (acc.proxima === null || t < acc.proxima.getTime()) acc.proxima = cita.inicio;
  }

  return input.clientes.map((cliente): IClienteWithStats => {
    const acc = accByCliente.get(cliente.id) ?? newAccumulator();
    return {
      cliente,
      ultimaVisita: input.ultimaVisitaByCliente.get(cliente.id) ?? null,
      totalVisitasAnio: acc.visitasAnio,
      frecuenciaVisitas: Math.round((acc.visitasFrecuencia / 6) * 10) / 10,
      ritualFavorito: resolveRitual(acc, input.tipoServicioNombreById),
      gastoAnual: Math.round(acc.gastoAnio * 100) / 100,
      proximaCita: acc.proxima !== null ? { inicio: acc.proxima } : null,
    };
  });
}
