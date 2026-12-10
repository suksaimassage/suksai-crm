/**
 * rituales.stats.ts — pure KPI / pricing / labelling helpers for the Masajes
 * catalogue. Prices are EUROS (IServicio.precioBase), see Money units convention.
 */

import type { IServicio, ITipoServicio } from '@domain/models';
import type { TServicioId, TTipoServicioId } from '@domain/types';

// ── Price ─────────────────────────────────────────────────────────────────────

/**
 * Final price = precio × (1 − descuento/100), rounded half-up to cents.
 * Works in integer cents to avoid float drift (e.g. 55.55 × 0.9 = 49.995 → 50.00).
 * The discount is clamped to 0–100; non-finite inputs count as 0.
 */
export function calcularPrecioFinal(precioEuros: number, porcentajeDescuento: number): number {
  const precio = Number.isFinite(precioEuros) ? precioEuros : 0;
  const descuento = Number.isFinite(porcentajeDescuento)
    ? Math.min(100, Math.max(0, porcentajeDescuento))
    : 0;
  const cents = Math.round(precio * 100);
  return Math.round((cents * (100 - descuento)) / 100) / 100;
}

/** Final price of a servicio (after its own discount), in euros. */
export function precioFinalServicio(servicio: IServicio): number {
  return calcularPrecioFinal(servicio.precioBase, servicio.porcentajeDescuento);
}

// ── Card code ─────────────────────────────────────────────────────────────────

/**
 * Card code «MA · 03»: first 2 letters of the category name (uppercased)
 * + the service id padded to 2 digits. Unique because the id is unique; the
 * seed categories (Masaje tailandés / Aromaterapia / Ritual → MA / AR / RI)
 * do not collide either.
 */
export function deriveServicioCode(tipoNombre: string, servicioId: TServicioId): string {
  const prefix = tipoNombre.trim().slice(0, 2).toUpperCase();
  return `${prefix} · ${String(servicioId).padStart(2, '0')}`;
}

// ── KPIs ──────────────────────────────────────────────────────────────────────

export interface IRitualesKPI {
  /** Services with estado 'activo' («N»). */
  readonly activos: number;
  /** Services still in the carta — every non-archived one («de M en la carta»). */
  readonly enCarta: number;
  /** Mean final price of the activos, rounded to cents; null when there are none. */
  readonly precioMedio: number | null;
  readonly precioMin: number | null;
  readonly precioMax: number | null;
  /** Categories that have at least one activo, in `tipos` order. */
  readonly categorias: readonly ITipoServicio[];
  /** Mean duration of the activos in whole minutes; null when there are none. */
  readonly duracionMedia: number | null;
}

/**
 * Catalogue KPIs. Price, category and duration figures are computed over the
 * ACTIVE services (what can be booked today); prices are final prices.
 * Categories whose id is missing from `tipos` are ignored in `categorias`.
 */
export function computeRitualesKPI(
  servicios: readonly IServicio[],
  tipos: readonly ITipoServicio[],
): IRitualesKPI {
  const activos = servicios.filter((s) => s.estado === 'activo');
  const enCarta = servicios.filter((s) => s.estado !== 'archivado').length;

  if (activos.length === 0) {
    return {
      activos: 0,
      enCarta,
      precioMedio: null,
      precioMin: null,
      precioMax: null,
      categorias: [],
      duracionMedia: null,
    };
  }

  const precios = activos.map(precioFinalServicio);
  const sumaPrecios = precios.reduce((acc, p) => acc + p, 0);
  const sumaDuracion = activos.reduce((acc, s) => acc + s.duracionMinutos, 0);
  const tipoIds = new Set<TTipoServicioId>(activos.map((s) => s.tipoServicioId));

  return {
    activos: activos.length,
    enCarta,
    precioMedio: Math.round((sumaPrecios / activos.length) * 100) / 100,
    precioMin: Math.min(...precios),
    precioMax: Math.max(...precios),
    categorias: tipos.filter((t) => tipoIds.has(t.id)),
    duracionMedia: Math.round(sumaDuracion / activos.length),
  };
}
