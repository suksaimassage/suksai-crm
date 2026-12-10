/**
 * clientes.view.ts — pure presentation helpers of the ClientesPage (dates,
 * relative times, frequency level, service accent, CSV file name).
 *
 * Every calendar computation uses LOCAL date parts (getFullYear / getMonth /
 * getDate) — never `toISOString()`, which shifts the day outside UTC.
 */

import type { TFunction } from 'i18next';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Maps an i18next language tag to the BCP-47 locale used by Intl. */
export function resolveClientesLocale(language: string): string {
  const base = language.toLowerCase().split('-')[0];
  return base === 'en' ? 'en-GB' : 'es-ES';
}

/** Local midnight of `date`. */
function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Whole calendar days from `from` to `to` (positive when `to` is later). DST-safe. */
export function calendarDayDiff(from: Date, to: Date): number {
  return Math.round((startOfLocalDay(to) - startOfLocalDay(from)) / DAY_MS);
}

/** «vie 4 dic» / «Fri 4 Dec» — weekday, day and month without punctuation. */
export function formatShortDate(date: Date, locale: string): string {
  const parts = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes): string =>
    (parts.find((p) => p.type === type)?.value ?? '').replace(/\.$/, '');
  return `${pick('weekday')} ${pick('day')} ${pick('month')}`.trim();
}

/** «17:30» in the active locale (24 h). */
export function formatTime(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** «hoy», «ayer», «hace 3 días», «hace 2 meses»… (i18n plurals, not Intl «anteayer»). */
export function formatRelativeVisit(date: Date, now: Date, t: TFunction<'clientes'>): string {
  const days = calendarDayDiff(date, now);
  if (days <= 0) return t('relative.hoy');
  if (days === 1) return t('relative.ayer');
  if (days < 30) return t('relative.dias', { count: days });
  if (days < 365) return t('relative.meses', { count: Math.floor(days / 30) });
  return t('relative.anios', { count: Math.floor(days / 365) });
}

/** «Hoy 17:30» / «mañana 10:00» / «lun 7 dic». */
export function formatNextCita(
  date: Date,
  now: Date,
  locale: string,
  t: TFunction<'clientes'>,
): string {
  const days = calendarDayDiff(now, date);
  const time = formatTime(date, locale);
  if (days === 0) return t('nextCita.hoy', { time });
  if (days === 1) return t('nextCita.manana', { time });
  return formatShortDate(date, locale);
}

// ── Frequency ────────────────────────────────────────────────────────────────

export type TFrequencyLevel = 0 | 1 | 2 | 3;

export interface IFrequencyView {
  /** Filled bars out of 3. */
  readonly level: TFrequencyLevel;
  /** i18n key under `clientes:frecuencia.*`. */
  readonly labelKey: string;
}

/**
 * Same thresholds as the shared `FrequencyIndicator` (visits / month), mapped to
 * the 3-bar indicator of the redesign.
 */
export function getFrequencyView(visitsPerMonth: number): IFrequencyView {
  if (visitsPerMonth >= 4) return { level: 3, labelKey: 'frecuencia.semanal' };
  if (visitsPerMonth >= 3) return { level: 3, labelKey: 'frecuencia.frecuente' };
  if (visitsPerMonth >= 2) return { level: 3, labelKey: 'frecuencia.regular' };
  if (visitsPerMonth >= 1) return { level: 2, labelKey: 'frecuencia.mensual' };
  if (visitsPerMonth > 0) return { level: 1, labelKey: 'frecuencia.ocasional' };
  return { level: 0, labelKey: 'frecuencia.sinDatos' };
}

// ── Service accent ───────────────────────────────────────────────────────────

export type TServiceAccent = 'a' | 'b' | 'c' | 'd' | 'e' | 'f';

const ACCENTS: readonly TServiceAccent[] = ['a', 'b', 'c', 'd', 'e', 'f'];

/** Stable accent slot (theme `brand.therapistAccent`) for a service name. */
export function getServiceAccent(serviceName: string): TServiceAccent {
  let hash = 0;
  for (let i = 0; i < serviceName.length; i += 1) {
    hash = (hash * 31 + serviceName.charCodeAt(i)) >>> 0;
  }
  return ACCENTS[hash % ACCENTS.length] ?? 'a';
}

// ── CSV file name ────────────────────────────────────────────────────────────

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** `clientes-AAAA-MM-DD.csv` with the LOCAL date. */
export function buildCsvFilename(prefix: string, now: Date): string {
  return `${prefix}-${String(now.getFullYear())}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}.csv`;
}
