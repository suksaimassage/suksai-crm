/**
 * agendaMonthList.utils.ts — presentation helpers shared by the Month and List
 * views (date labels from a local `YYYY-MM-DD` key, client initials).
 *
 * Dates are always rebuilt from their Y/M/D parts in LOCAL time — never via
 * `toISOString()` / `new Date('YYYY-MM-DD')`, which parse/serialise as UTC and
 * shift the day outside UTC (Madrid = UTC+1/+2).
 */

/** `YYYY-MM-DD` → local-midnight Date (null when the key is malformed). */
export function parseLocalDateKey(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const [, y, m, d] = match;
  return new Date(Number(y), Number(m) - 1, Number(d));
}

function capitalize(text: string): string {
  return text.length > 0 ? `${text.charAt(0).toLocaleUpperCase()}${text.slice(1)}` : text;
}

/** Long weekday name ("domingo" / "Sunday") for a date key; '' when malformed. */
export function formatWeekdayLong(dateStr: string, locale: string): string {
  const date = parseLocalDateKey(dateStr);
  if (!date) return '';
  return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date);
}

/** "Domingo 6" — capitalised weekday + day number (mobile selected-day heading). */
export function formatDayHeading(dateStr: string, dateNumber: number, locale: string): string {
  const weekday = formatWeekdayLong(dateStr, locale);
  return weekday ? `${capitalize(weekday)} ${String(dateNumber)}` : String(dateNumber);
}

/** Long month name ("diciembre" / "December") for a date key; '' when malformed. */
export function formatMonthLong(dateStr: string, locale: string): string {
  const date = parseLocalDateKey(dateStr);
  if (!date) return '';
  return new Intl.DateTimeFormat(locale, { month: 'long' }).format(date);
}

export interface IDatePart {
  readonly type: Intl.DateTimeFormatPartTypes;
  readonly value: string;
}

/**
 * Locale-ordered parts of "weekday day month" ("lunes, 30 de noviembre" /
 * "Monday, November 30"). Returned as parts so the day number can be rendered
 * in its own element.
 */
export function formatGroupDateParts(dateStr: string, locale: string): readonly IDatePart[] {
  const date = parseLocalDateKey(dateStr);
  if (!date) return [];
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).formatToParts(date);
}

/** Up to two initials from a display name ("Nuria Demo" → "ND"); '—' when null. */
export function clientInitials(name: string | null): string {
  if (!name) return '—';
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const first = words[0]?.charAt(0) ?? '';
  const second = words.length > 1 ? (words[words.length - 1]?.charAt(0) ?? '') : '';
  const initials = `${first}${second}`.toLocaleUpperCase();
  return initials.length > 0 ? initials : '—';
}

/** First word of a display name ("Somchai Prueba" → "Somchai"). */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
