/**
 * rituales.list.ts — pure list logic for RitualesPage (Masajes catalogue):
 * estado tabs, filters, search, sort, counters, principales/complementos split
 * and the centro-assignment diff. Side-effect free; operates on the FULL
 * catalogue returned by `useCatalogoServicios` (every estado).
 *
 * Tab semantics (estado):
 *   «activos»    → estado 'activo'
 *   «inactivos»  → estado 'inactivo'
 *   «archivados» → estado 'archivado' («eliminados», recoverable)
 *   «todos»      → everything still in the carta: activo + inactivo.
 *                  Archived services are «eliminated» for the user, so they only
 *                  show in their own tab (same population as the KPI «M»).
 *
 * Counter criterion («facetas»): each counter is computed over the services
 * that pass every OTHER active filter, so a number always equals what the user
 * would see after clicking it.
 *   - Tab counts      → filtered by categoría + centro + duración + búsqueda.
 *   - Categoría counts→ filtered by tab + centro + duración + búsqueda.
 * Counters do not split principales/complementos: both sections obey the same
 * filters, so the page passes the whole catalogue.
 */

import type { IServicioCatalogo, ITipoServicio } from '@domain/models';
import type { TCentroId, TTipoServicioId } from '@domain/types';
import { normalizeSearchText } from '@infra/utils/agenda.search';
import { calcularPrecioFinal } from '@infra/utils/rituales.stats';

// ── Types ─────────────────────────────────────────────────────────────────────

export type TRitualesTab = 'activos' | 'inactivos' | 'archivados' | 'todos';

export const RITUALES_TABS: readonly TRitualesTab[] = [
  'activos',
  'inactivos',
  'archivados',
  'todos',
];

/**
 * Duration buckets. Contiguous on purpose — every duration lands in exactly
 * one bucket (no service disappears between ranges):
 *   hasta45 ≤ 45 · hasta60 46–60 · hasta90 61–90 · mas90 ≥ 91 (e.g. 120).
 */
export type TDuracionFiltro = 'todas' | 'hasta45' | 'hasta60' | 'hasta90' | 'mas90';

export const DURACION_RANGOS: Readonly<
  Record<Exclude<TDuracionFiltro, 'todas'>, { readonly min: number; readonly max: number }>
> = {
  hasta45: { min: 0, max: 45 },
  hasta60: { min: 46, max: 60 },
  hasta90: { min: 61, max: 90 },
  mas90: { min: 91, max: Number.POSITIVE_INFINITY },
};

export interface IRitualesFiltros {
  readonly tab: TRitualesTab;
  /** null = todas las categorías. */
  readonly tipoServicioId: TTipoServicioId | null;
  /** null = todos los centros. */
  readonly centroId: TCentroId | null;
  readonly duracion: TDuracionFiltro;
  readonly busqueda: string;
}

export const RITUALES_FILTROS_INICIALES: IRitualesFiltros = {
  tab: 'activos',
  tipoServicioId: null,
  centroId: null,
  duracion: 'todas',
  busqueda: '',
};

export type TRitualesSortKey = 'nombre' | 'precio' | 'duracion';
export type TSortDirection = 'asc' | 'desc';

/** `tipoServicioId → nombre` lookup used by search and sort. */
export type TTipoNombreMap = ReadonlyMap<TTipoServicioId, string>;

export function buildTipoNombreMap(tipos: readonly ITipoServicio[]): TTipoNombreMap {
  return new Map(tipos.map((t) => [t.id, t.nombre]));
}

// ── Single-filter predicates ──────────────────────────────────────────────────

export function matchesTab(servicio: IServicioCatalogo, tab: TRitualesTab): boolean {
  switch (tab) {
    case 'activos':
      return servicio.estado === 'activo';
    case 'inactivos':
      return servicio.estado === 'inactivo';
    case 'archivados':
      return servicio.estado === 'archivado';
    case 'todos':
      return servicio.estado !== 'archivado';
  }
}

export function matchesCategoria(
  servicio: IServicioCatalogo,
  tipoServicioId: TTipoServicioId | null,
): boolean {
  return tipoServicioId === null || servicio.tipoServicioId === tipoServicioId;
}

export function matchesCentro(servicio: IServicioCatalogo, centroId: TCentroId | null): boolean {
  return centroId === null || servicio.centroIds.includes(centroId);
}

export function matchesDuracion(servicio: IServicioCatalogo, duracion: TDuracionFiltro): boolean {
  if (duracion === 'todas') return true;
  const { min, max } = DURACION_RANGOS[duracion];
  return servicio.duracionMinutos >= min && servicio.duracionMinutos <= max;
}

/** Case- and accent-insensitive match on the service name or its category name. */
export function matchesBusqueda(
  servicio: IServicioCatalogo,
  busqueda: string,
  tipoNombres: TTipoNombreMap,
): boolean {
  const query = normalizeSearchText(busqueda);
  if (query === '') return true;
  if (normalizeSearchText(servicio.nombre).includes(query)) return true;
  const tipoNombre = tipoNombres.get(servicio.tipoServicioId);
  return tipoNombre !== undefined && normalizeSearchText(tipoNombre).includes(query);
}

// ── Combined filter ───────────────────────────────────────────────────────────

type TFiltroKey = 'tab' | 'categoria' | 'centro' | 'duracion' | 'busqueda';

function matchesAll(
  servicio: IServicioCatalogo,
  filtros: IRitualesFiltros,
  tipoNombres: TTipoNombreMap,
  skip?: TFiltroKey,
): boolean {
  return (
    (skip === 'tab' || matchesTab(servicio, filtros.tab)) &&
    (skip === 'categoria' || matchesCategoria(servicio, filtros.tipoServicioId)) &&
    (skip === 'centro' || matchesCentro(servicio, filtros.centroId)) &&
    (skip === 'duracion' || matchesDuracion(servicio, filtros.duracion)) &&
    (skip === 'busqueda' || matchesBusqueda(servicio, filtros.busqueda, tipoNombres))
  );
}

/** Applies every filter (tab, categoría, centro, duración, búsqueda). */
export function filterServicios(
  servicios: readonly IServicioCatalogo[],
  filtros: IRitualesFiltros,
  tipoNombres: TTipoNombreMap,
): readonly IServicioCatalogo[] {
  return servicios.filter((s) => matchesAll(s, filtros, tipoNombres));
}

// ── Counters ──────────────────────────────────────────────────────────────────

export type TTabCounts = Readonly<Record<TRitualesTab, number>>;

/** Count per estado tab over the services passing every non-tab filter. */
export function countByTab(
  servicios: readonly IServicioCatalogo[],
  filtros: IRitualesFiltros,
  tipoNombres: TTipoNombreMap,
): TTabCounts {
  const counts = { activos: 0, inactivos: 0, archivados: 0, todos: 0 };
  for (const s of servicios) {
    if (!matchesAll(s, filtros, tipoNombres, 'tab')) continue;
    for (const tab of RITUALES_TABS) {
      if (matchesTab(s, tab)) counts[tab] += 1;
    }
  }
  return counts;
}

export interface ICategoriaCounts {
  /** Services per tipoServicioId (every known category present, 0 when empty). */
  readonly porCategoria: ReadonlyMap<TTipoServicioId, number>;
  /** «Todas las categorías» — total across categories. */
  readonly total: number;
}

/** Count per categoría over the services passing every non-categoría filter. */
export function countByCategoria(
  servicios: readonly IServicioCatalogo[],
  tipos: readonly ITipoServicio[],
  filtros: IRitualesFiltros,
  tipoNombres: TTipoNombreMap,
): ICategoriaCounts {
  const porCategoria = new Map<TTipoServicioId, number>(tipos.map((t) => [t.id, 0]));
  let total = 0;
  for (const s of servicios) {
    if (!matchesAll(s, filtros, tipoNombres, 'categoria')) continue;
    porCategoria.set(s.tipoServicioId, (porCategoria.get(s.tipoServicioId) ?? 0) + 1);
    total += 1;
  }
  return { porCategoria, total };
}

// ── Sort ──────────────────────────────────────────────────────────────────────

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/**
 * Sorts a copy. `precio` sorts by the final price (after discount — what the
 * client pays). Ties fall back to nombre, then id, so the order is stable.
 */
export function sortServicios(
  servicios: readonly IServicioCatalogo[],
  key: TRitualesSortKey,
  direction: TSortDirection = 'asc',
): readonly IServicioCatalogo[] {
  const sign = direction === 'asc' ? 1 : -1;
  const byNombre = (a: IServicioCatalogo, b: IServicioCatalogo): number =>
    collator.compare(a.nombre, b.nombre) || a.id - b.id;

  const byKey = (a: IServicioCatalogo, b: IServicioCatalogo): number => {
    switch (key) {
      case 'precio':
        return (
          calcularPrecioFinal(a.precioBase, a.porcentajeDescuento) -
          calcularPrecioFinal(b.precioBase, b.porcentajeDescuento)
        );
      case 'duracion':
        return a.duracionMinutos - b.duracionMinutos;
      case 'nombre':
        return byNombre(a, b);
    }
  };

  // Ties on precio/duración fall back to nombre ascending (stable, readable).
  return [...servicios].sort((a, b) => {
    const primary = byKey(a, b);
    return primary !== 0 ? sign * primary : byNombre(a, b);
  });
}

// ── Principales / complementos ────────────────────────────────────────────────

export interface IServiciosSeparados {
  readonly principales: readonly IServicioCatalogo[];
  /** `permite_bono === true` (IServicio.esBono) — matches the design. */
  readonly complementos: readonly IServicioCatalogo[];
}

export function separarPrincipalesComplementos(
  servicios: readonly IServicioCatalogo[],
): IServiciosSeparados {
  const principales: IServicioCatalogo[] = [];
  const complementos: IServicioCatalogo[] = [];
  for (const s of servicios) (s.esBono ? complementos : principales).push(s);
  return { principales, complementos };
}

// ── Centro assignment diff ────────────────────────────────────────────────────

/** Deduplicates, preserving first-seen order. */
export function uniqueCentroIds(ids: readonly TCentroId[]): readonly TCentroId[] {
  return [...new Set(ids)];
}

export interface ICentroIdsDiff {
  readonly toAdd: readonly TCentroId[];
  readonly toRemove: readonly TCentroId[];
}

/**
 * What to insert / delete in `servicios_centro` to go from `current` to
 * `desired`. Inputs may contain duplicates; outputs never do.
 */
export function diffCentroIds(
  current: readonly TCentroId[],
  desired: readonly TCentroId[],
): ICentroIdsDiff {
  const currentSet = new Set(current);
  const desiredSet = new Set(desired);
  return {
    toAdd: [...desiredSet].filter((id) => !currentSet.has(id)),
    toRemove: [...currentSet].filter((id) => !desiredSet.has(id)),
  };
}
