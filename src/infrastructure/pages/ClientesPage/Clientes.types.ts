/**
 * Clientes.types.ts — View-model types for the ClientesPage feature.
 *
 * All types live here so that fixtures, hooks, components and the page
 * can import from a single module without circular dependencies.
 */

import type { TClienteId, TCitaId, TEstadoCita } from '@domain/types';
import type { ICliente } from '@domain/models';

// ── Segmento ───────────────────────────────────────────────────────────────────

export type TClienteSegmento = 'vip' | 'activo' | 'nuevo' | 'en_riesgo' | 'inactivo';

/** Tab filter of the client list: every derived segment plus «Todos». */
export type TClienteSegmentFilter = TClienteSegmento | 'todos';

/**
 * Annual spend threshold (current calendar year, completed visits) at or above
 * which a client is classified as VIP — in EUROS, the same unit as
 * `servicios.precio` and `IClienteTableRow.gastoAnual`.
 */
export const VIP_THRESHOLD_EUROS = 1000; // 1 000 €/year

// ── Table row ─────────────────────────────────────────────────────────────────

export interface IClienteTableRow {
  readonly clienteId: TClienteId;
  readonly nombreCompleto: string;
  readonly telefono: string;
  readonly email: string | null;
  readonly segmento: TClienteSegmento;
  readonly activo: boolean;
  readonly ultimaVisita: Date | null;
  readonly ritualFavorito: string | null;
  readonly duracionRitual: number | null;
  /**
   * Average visits per month over the last 180 days (6-month rolling window):
   * completed past citas in the window / 6, rounded to 1 decimal.
   */
  readonly frecuenciaVisitas: number;
  /**
   * Total spend in the current calendar year, in EUROS: sum of
   * `servicios.precio` over completed past citas since 1 January (local time).
   */
  readonly gastoAnual: number;
  /** Completed past citas since 1 January of the current year (local time). */
  readonly totalVisitasAnio: number;
  /**
   * Next upcoming cita (fecha_inicio > now) whose estado is sin_asignar,
   * pendiente or confirmada; null when the client has none.
   */
  readonly proximaCita: { readonly inicio: Date } | null;
  readonly createdAt: Date;
}

// ── Enriched appointment ──────────────────────────────────────────────────────

export interface ICitaEnriquecida {
  readonly citaId: TCitaId;
  readonly fechaHoraInicio: Date;
  readonly fechaHoraFin: Date;
  readonly estado: TEstadoCita;
  readonly servicioNombre: string;
  readonly duracionMinutos: number;
  readonly salaNombre: string;
  readonly terapeutaNombre: string;
  readonly valoracion: number | null;
}

// ── Client detail panel ───────────────────────────────────────────────────────

export interface IClienteDetalle {
  readonly cliente: ICliente;
  readonly segmento: TClienteSegmento;
  readonly plan: string | null;
  readonly puntos: number;
  /**
   * Spend in the current calendar year, in EUROS (NOT cents): sum of
   * `servicios.precio` over completed past citas since 1 January (local time).
   * Same criterion and unit as `IClienteTableRow.gastoAnual`.
   */
  readonly gastoAnio: number;
  readonly totalVisitasAnio: number;
  readonly proximaCita: ICitaEnriquecida | null;
  readonly citasRecientes: readonly ICitaEnriquecida[];
  readonly notaEstudio: string | null;
  readonly notaAutor: string | null;
  readonly notaFecha: Date | null;
}

// ── KPI data ──────────────────────────────────────────────────────────────────

/**
 * KPI strip of the client list. Everything except `recurrenciaPct` is derived
 * client-side from the full row set (see `computeClientesKPI` in
 * `@infra/utils/clientes.list`).
 */
export interface IClientesKPIData {
  /** Clients with `activo = true` in DB. */
  readonly totalClientes: number;
  /** Active clients (`activo = true`) created in the last 30 days. */
  readonly nuevos30Dias: number;
  /** nuevos30Dias / totalClientes × 100, rounded to an integer (0 when total is 0). */
  readonly nuevosPctTotal: number;
  /** Clients in the derived «inactivo» segment (includes those deactivated in DB). */
  readonly inactivos: number;
  /** 0–100 — server-side RPC `kpi_recurrencia_90d`. */
  readonly recurrenciaPct: number;
  /**
   * Average `gastoAnual` (EUROS, 2 decimals) over the clients with at least one
   * completed visit in the current calendar year; 0 when there are none.
   */
  readonly gastoMedioCliente: number;
}
