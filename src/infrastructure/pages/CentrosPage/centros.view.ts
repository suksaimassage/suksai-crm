/**
 * centros.view.ts — pure view helpers of the CentrosPage: filters, tab
 * counters, sorting and the display strings derived from the shared opening
 * hours (`CENTRO_OPENING_HOURS`). No React, no i18n lookups (callers pass the
 * locale / translated prefix).
 */

import type { ICentro } from '@domain/models';
import type { TCentroId } from '@domain/types';
import { CENTRO_OPENING_HOURS } from '@domain/services/centroOccupancy';
import type { ICentroStats } from '@infra/hooks/useCentrosPage';
import type { TCentroOpenStatus, TCentroSortKey, TTab } from './components/centros.types';
import { TABS } from './components/centros.types';

// ── Filters ──────────────────────────────────────────────────────────────────

export interface ICentrosFilters {
  /** '' = every city. */
  readonly ciudad: string;
  readonly search: string;
}

const normalize = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Distinct, non-empty cities of the centres, sorted for the locale. */
export function listCiudades(centros: readonly ICentro[], locale: string): readonly string[] {
  const set = new Set(centros.map((c) => c.ciudad.trim()).filter((c) => c.length > 0));
  return [...set].sort((a, b) => a.localeCompare(b, locale));
}

/** City + search (name, city, address — accent and case insensitive). */
export function applyCentrosFilters(
  centros: readonly ICentro[],
  { ciudad, search }: ICentrosFilters,
): readonly ICentro[] {
  const query = normalize(search);
  return centros.filter((c) => {
    if (ciudad !== '' && c.ciudad.trim() !== ciudad) return false;
    if (query === '') return true;
    return [c.nombre, c.ciudad, c.direccion].some((field) => normalize(field).includes(query));
  });
}

export function matchesTab(tab: TTab, stats: ICentroStats | undefined): boolean {
  switch (tab) {
    case 'todos':
      return true;
    case 'abiertos':
      return stats?.abiertoHoy === true;
    case 'suite_pareja':
      return stats?.tieneSuitePareja === true;
    case 'incidencias':
      return (stats?.salasInactivas ?? 0) > 0;
  }
}

/** Counters of every tab over the already city/search-filtered centres. */
export function countTabs(
  centros: readonly ICentro[],
  stats: ReadonlyMap<TCentroId, ICentroStats>,
): Readonly<Record<TTab, number>> {
  const counts = { todos: 0, abiertos: 0, suite_pareja: 0, incidencias: 0 };
  for (const centro of centros) {
    for (const tab of TABS) {
      if (matchesTab(tab, stats.get(centro.id))) counts[tab] += 1;
    }
  }
  return counts;
}

export function sortCentros(
  centros: readonly ICentro[],
  stats: ReadonlyMap<TCentroId, ICentroStats>,
  sortKey: TCentroSortKey,
  locale: string,
): readonly ICentro[] {
  const byName = (a: ICentro, b: ICentro): number => a.nombre.localeCompare(b.nombre, locale);
  return [...centros].sort((a, b) => {
    switch (sortKey) {
      case 'nombreAsc':
        return byName(a, b);
      case 'nombreDesc':
        return byName(b, a);
      case 'ocupacionDesc':
        return (
          (stats.get(b.id)?.ocupacionPct ?? 0) - (stats.get(a.id)?.ocupacionPct ?? 0) ||
          byName(a, b)
        );
      case 'salasDesc':
        return (
          (stats.get(b.id)?.salaCount ?? 0) - (stats.get(a.id)?.salaCount ?? 0) || byName(a, b)
        );
    }
  });
}

export function centroOpenStatus(
  centro: ICentro,
  stats: ICentroStats | undefined,
): TCentroOpenStatus {
  if (!centro.activo) return 'inactivo';
  return stats?.abiertoAhora === true ? 'abierto' : 'cerrado';
}

// ── Display strings ──────────────────────────────────────────────────────────

/** «Estudio Suksai Centro» — no double prefix when the name already has it. */
export function centroDisplayName(nombre: string, prefix: string): string {
  return normalize(nombre).startsWith(normalize(prefix)) ? nombre : `${prefix} ${nombre}`;
}

/** Id of the oldest centre («Sede fundacional»), or null when there is none. */
export function foundingCentroId(centros: readonly ICentro[]): TCentroId | null {
  let oldest: ICentro | null = null;
  for (const c of centros) {
    if (oldest === null || c.createdAt.getTime() < oldest.createdAt.getTime()) oldest = c;
  }
  return oldest?.id ?? null;
}

/** Two-digit sala code from its position: 0 → «01». */
export function salaCode(index: number): string {
  return String(index + 1).padStart(2, '0');
}

/** `HH:MM` of minutes after midnight. */
export function formatClock(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** 2024-01-01 is a Monday: ISO weekday n ↔ 2024-01-0n. */
const weekdayDate = (isoWeekday: number): Date => new Date(2024, 0, isoWeekday);

const capitalize = (value: string, locale: string): string =>
  value.charAt(0).toLocaleUpperCase(locale) + value.slice(1);

/**
 * Opening hours as display text, built from `CENTRO_OPENING_HOURS`:
 * «Lun–Sáb · 10:00–21:30» (es) / «Mon–Sat · 10:00–21:30» (en).
 * Consecutive weekdays collapse into a range; gaps are listed with commas.
 */
export function formatOpeningHours(locale: string): string {
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const dayName = (d: number): string =>
    capitalize(fmt.format(weekdayDate(d)).replace('.', ''), locale);

  const sorted = [...CENTRO_OPENING_HOURS.weekdays].sort((a, b) => a - b);
  const ranges: string[] = [];
  if (sorted.length === 0) return formatClockRange();
  let start = sorted[0];
  let prev = sorted[0];
  for (const day of [...sorted.slice(1), Number.NaN]) {
    if (day === prev + 1) {
      prev = day;
      continue;
    }
    ranges.push(start === prev ? dayName(start) : `${dayName(start)}–${dayName(prev)}`);
    start = day;
    prev = day;
  }

  return `${ranges.join(', ')} · ${formatClockRange()}`;
}

/** «10:00–21:30» — opening and closing time of `CENTRO_OPENING_HOURS`. */
function formatClockRange(): string {
  return `${formatClock(CENTRO_OPENING_HOURS.openMinutes)}–${formatClock(
    CENTRO_OPENING_HOURS.closeMinutes,
  )}`;
}
