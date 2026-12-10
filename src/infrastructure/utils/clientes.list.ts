/**
 * clientes.list.ts — pure list logic for ClientesPage (filter, count, search,
 * sort, paginate, KPI). All functions are side-effect free and operate on the
 * FULL row set returned by `useClientes` (every client, active and deactivated).
 *
 * Tab semantics:
 *   «todos»    → clients with `activo = true` in DB
 *   «inactivo» → derived segment `inactivo` (includes the ones deactivated in DB)
 *   others     → derived segment (a deactivated client is always `inactivo`,
 *                see `deriveSegmento` rule 1, so it never lands in vip/nuevo/…)
 */

import type {
  IClienteTableRow,
  IClientesKPIData,
  TClienteSegmentFilter,
} from '@infra/pages/ClientesPage/Clientes.types';
import { normalizeSearchText } from '@infra/utils/agenda.search';

const DAY_MS = 24 * 60 * 60 * 1000;

// ── Segment filter / counts ───────────────────────────────────────────────────

/** True when `row` belongs to the `segment` tab. */
export function isInSegment(row: IClienteTableRow, segment: TClienteSegmentFilter): boolean {
  if (segment === 'todos') return row.activo;
  return row.segmento === segment;
}

export function filterBySegment(
  rows: readonly IClienteTableRow[],
  segment: TClienteSegmentFilter,
): readonly IClienteTableRow[] {
  return rows.filter((row) => isInSegment(row, segment));
}

/** Counts for every tab, always computed over the full set (not the filtered view). */
export function countBySegment(
  rows: readonly IClienteTableRow[],
): Readonly<Record<TClienteSegmentFilter, number>> {
  const counts: Record<TClienteSegmentFilter, number> = {
    todos: 0,
    vip: 0,
    activo: 0,
    nuevo: 0,
    en_riesgo: 0,
    inactivo: 0,
  };
  for (const row of rows) {
    if (row.activo) counts.todos += 1;
    counts[row.segmento] += 1;
  }
  return counts;
}

// ── Search ────────────────────────────────────────────────────────────────────

const onlyDigits = (value: string): string => value.replace(/\D/g, '');

/**
 * Accent- and case-insensitive substring search over the full name and email;
 * the phone matches by digits only («611 23» finds «+34 611 234 567»).
 * An empty / whitespace query matches every row.
 */
export function matchesClienteSearch(row: IClienteTableRow, query: string): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery === '') return true;

  if (normalizeSearchText(row.nombreCompleto).includes(normalizedQuery)) return true;
  if (row.email !== null && normalizeSearchText(row.email).includes(normalizedQuery)) return true;

  const queryDigits = onlyDigits(normalizedQuery);
  return queryDigits !== '' && onlyDigits(row.telefono).includes(queryDigits);
}

// ── Sort ──────────────────────────────────────────────────────────────────────

export type TClienteSortKey =
  | 'ultimaVisita'
  | 'nombre'
  | 'proximaCita'
  | 'gastoAnual'
  | 'frecuencia';

/** Compares two nullable times; nulls always go last regardless of direction. */
function compareNullableTime(a: Date | null, b: Date | null, direction: 1 | -1): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a.getTime() - b.getTime()) * direction;
}

const compareNombre = (a: IClienteTableRow, b: IClienteTableRow): number =>
  a.nombreCompleto.localeCompare(b.nombreCompleto, 'es', { sensitivity: 'base' });

/**
 * Returns a NEW sorted array (input untouched). Ties fall back to name asc.
 *   ultimaVisita → desc, nulls last
 *   nombre       → asc (localeCompare 'es')
 *   proximaCita  → asc, nulls last
 *   gastoAnual   → desc
 *   frecuencia   → desc (frecuenciaVisitas)
 */
export function sortClientes(
  rows: readonly IClienteTableRow[],
  key: TClienteSortKey,
): readonly IClienteTableRow[] {
  const primary = (a: IClienteTableRow, b: IClienteTableRow): number => {
    switch (key) {
      case 'ultimaVisita':
        return compareNullableTime(a.ultimaVisita, b.ultimaVisita, -1);
      case 'nombre':
        return compareNombre(a, b);
      case 'proximaCita':
        return compareNullableTime(a.proximaCita?.inicio ?? null, b.proximaCita?.inicio ?? null, 1);
      case 'gastoAnual':
        return b.gastoAnual - a.gastoAnual;
      case 'frecuencia':
        return b.frecuenciaVisitas - a.frecuenciaVisitas;
    }
  };
  return [...rows].sort((a, b) => primary(a, b) || compareNombre(a, b));
}

// ── Pagination ────────────────────────────────────────────────────────────────

/** Number of pages for `total` rows (at least 1, so an empty list has page 1). */
export function pageCount(total: number, perPage: number): number {
  if (perPage <= 0) return 1;
  return Math.max(1, Math.ceil(total / perPage));
}

/** Clamps `page` (1-based) into [1, pageCount] — use after filters shrink the list. */
export function clampPage(page: number, total: number, perPage: number): number {
  const last = pageCount(total, perPage);
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.min(Math.floor(page), last);
}

export interface IPaginatedRows<T> {
  readonly rows: readonly T[];
  /** Effective (clamped) 1-based page. */
  readonly page: number;
  readonly totalPages: number;
  readonly total: number;
}

/** Slices `rows` for a 1-based `page`, clamping an out-of-range page first. */
export function paginate<T>(rows: readonly T[], page: number, perPage: number): IPaginatedRows<T> {
  const total = rows.length;
  const effectivePage = clampPage(page, total, perPage);
  const start = (effectivePage - 1) * perPage;
  return {
    rows: perPage > 0 ? rows.slice(start, start + perPage) : rows,
    page: effectivePage,
    totalPages: pageCount(total, perPage),
    total,
  };
}

// ── KPI ───────────────────────────────────────────────────────────────────────

/**
 * KPI strip derived from the full row set (only `recurrenciaPct` comes from the
 * server). Formulas:
 *   totalClientes     = #rows with activo = true
 *   nuevos30Dias      = #active rows with createdAt ≥ now − 30 days
 *   nuevosPctTotal    = round(nuevos30Dias / totalClientes × 100)   (0 if total = 0)
 *   inactivos         = #rows in derived segment «inactivo» (incl. deactivated)
 *   recurrenciaPct    = RPC kpi_recurrencia_90d (passed in)
 *   gastoMedioCliente = mean(gastoAnual) over rows with totalVisitasAnio > 0,
 *                       EUROS rounded to 2 decimals (0 if none)
 */
export function computeClientesKPI(
  rows: readonly IClienteTableRow[],
  recurrenciaPct: number,
  now: Date = new Date(),
): IClientesKPIData {
  const nuevosDesde = now.getTime() - 30 * DAY_MS;
  let totalClientes = 0;
  let nuevos30Dias = 0;
  let inactivos = 0;
  let gastoSum = 0;
  let conVisitas = 0;

  for (const row of rows) {
    if (row.activo) {
      totalClientes += 1;
      if (row.createdAt.getTime() >= nuevosDesde) nuevos30Dias += 1;
    }
    if (row.segmento === 'inactivo') inactivos += 1;
    if (row.totalVisitasAnio > 0) {
      conVisitas += 1;
      gastoSum += row.gastoAnual;
    }
  }

  return {
    totalClientes,
    nuevos30Dias,
    nuevosPctTotal: totalClientes > 0 ? Math.round((nuevos30Dias / totalClientes) * 100) : 0,
    inactivos,
    recurrenciaPct,
    gastoMedioCliente: conVisitas > 0 ? Math.round((gastoSum / conVisitas) * 100) / 100 : 0,
  };
}
