/**
 * therapistAgenda.utils.ts
 *
 * Pure presentation helpers of the masajista agenda (redesign Fase 2 · bloque D):
 * clock maths on «HH:MM» strings, display aggregates over the already-enriched
 * `IAgendaAppointment` rows, schedule gaps («Descanso») and the colour family
 * of a cita in «Mi semana». No fetching and no business rules: estado semantics
 * come from the domain predicates (`isReservation` / `isBillable`).
 *
 * TZ: every calendar key is built from LOCAL date parts — never `toISOString()`.
 */

import { isBillable, isReservation } from '@domain/index';
import type { IWorkingWindow } from '@domain/index';
import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { TEstadoCita } from '@domain/types';

// ── Clock ────────────────────────────────────────────────────────────────────

/** «HH:MM[:SS]» → minutes since midnight (NaN-safe: malformed → 0). */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':');
  const hours = Number(h);
  const minutes = Number(m);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
}

/** Minutes since midnight → «HH:MM». */
export function minutesToTime(total: number): string {
  const safe = Math.max(0, Math.round(total));
  const h = Math.floor(safe / 60) % 24;
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** «HH:MM:SS» (Postgres time) → «HH:MM». */
export function trimSeconds(time: string): string {
  return minutesToTime(timeToMinutes(time));
}

/** Minutes since local midnight of `now`. */
export function minutesOfDay(now: Date): number {
  return now.getHours() * 60 + now.getMinutes();
}

/** Local `YYYY-MM-DD` key of a date (never `toISOString()`). */
export function localKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** `YYYY-MM-DD` → local-midnight Date. */
export function dateFromKey(key: string): Date {
  return new Date(key + 'T00:00:00');
}

/** Local key `days` after `key`. */
export function addDaysToKey(key: string, days: number): string {
  const d = dateFromKey(key);
  d.setDate(d.getDate() + days);
  return localKey(d);
}

// ── Cita classification ──────────────────────────────────────────────────────

/** A real cita row (not a «descanso / libranza / bloqueo» placeholder row). */
export function isCitaRow(appt: IAgendaAppointment): boolean {
  return appt.evtVariant !== 'break' && appt.evtVariant !== 'sand';
}

/**
 * Single source of «which rows count» for the masajista's figures: a real cita
 * row whose estado is billable (cancelled and no-show citas do not count). Used
 * by the «N citas» counts, the minutes in sala and the most frequent service/sala.
 */
export function isActiveCita(appt: IAgendaAppointment): boolean {
  return isCitaRow(appt) && isBillable(appt.estado);
}

/** Drawn on «Mi semana»: every booking, no-shows included (cancelled ones are not). */
export function isVisibleCita(appt: IAgendaAppointment): boolean {
  return isCitaRow(appt) && isReservation(appt.estado);
}

/** Estados with no further therapist action («Nota / Completar» hidden). */
const TERMINAL_ESTADOS: ReadonlySet<TEstadoCita> = new Set<TEstadoCita>([
  'completada',
  'cancelada',
  'no_presentado',
]);

export function isTerminalEstado(estado: TEstadoCita): boolean {
  return TERMINAL_ESTADOS.has(estado);
}

/** Minutes the therapist spends in the room for these rows (billable citas only). */
export function minutesInRoom(appts: readonly IAgendaAppointment[]): number {
  return appts.filter(isActiveCita).reduce((sum, a) => sum + a.durationMin, 0);
}

/** Most frequent service among billable citas (ties → alphabetical); null when none. */
export function mostFrequentService(appts: readonly IAgendaAppointment[]): string | null {
  return mostFrequent(appts.filter(isActiveCita).map((a) => a.serviceName));
}

/** Most frequent room among the therapist's citas — the «Sala habitual». */
export function mostFrequentSala(appts: readonly IAgendaAppointment[]): string | null {
  return mostFrequent(
    appts
      .filter(isActiveCita)
      .map((a) => a.sala)
      .filter((s): s is string => s !== null && s.trim() !== ''),
  );
}

function mostFrequent(values: readonly string[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let top: string | null = null;
  let topCount = 0;
  for (const [value, count] of counts) {
    if (count > topCount || (count === topCount && top !== null && value.localeCompare(top) < 0)) {
      top = value;
      topCount = count;
    }
  }
  return top;
}

/** «Nuria Demo» → «Nuria D.»; a single word stays as is. */
export function shortClientName(name: string | null): string {
  if (name === null) return '—';
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (parts.length === 0) return '—';
  const first = parts[0] ?? '';
  if (parts.length === 1) return first;
  const lastInitial = parts[1]?.charAt(0).toLocaleUpperCase() ?? '';
  return `${first} ${lastInitial}.`;
}

// ── Week colour family («Mi semana» legend) ──────────────────────────────────

export const WEEK_TONES = ['tradicional', 'piesEspalda', 'ritual', 'noShow', 'libranza'] as const;
export type TWeekTone = (typeof WEEK_TONES)[number];

/**
 * Colour family of a cita block. Presentation only: the service name decides the
 * family (the same keyword approach the enrichment service uses for its
 * variants), a no-show overrides it.
 */
export function weekToneOf(appt: IAgendaAppointment): TWeekTone {
  if (appt.estado === 'no_presentado') return 'noShow';
  const n = appt.serviceName.toLocaleLowerCase();
  if (
    n.includes('pies') ||
    n.includes('reflexo') ||
    n.includes('espalda') ||
    n.includes('cuello') ||
    n.includes('cabeza')
  ) {
    return 'piesEspalda';
  }
  if (n.includes('ritual') || n.includes('pareja') || n.includes('aroma')) return 'ritual';
  return 'tradicional';
}

// ── Schedule ─────────────────────────────────────────────────────────────────

export interface ITimeSpan {
  /** Minutes since midnight. */
  readonly from: number;
  readonly to: number;
}

/** Working windows of a day as sorted minute spans. */
export function windowsToSpans(windows: readonly IWorkingWindow[]): ITimeSpan[] {
  return windows
    .map((w) => ({ from: timeToMinutes(w.horaInicio), to: timeToMinutes(w.horaFin) }))
    .filter((s) => s.to > s.from)
    .sort((a, b) => a.from - b.from);
}

/** Overall shift span (first start → last end), or null when there is no window. */
export function shiftSpan(spans: readonly ITimeSpan[]): ITimeSpan | null {
  if (spans.length === 0) return null;
  return {
    from: Math.min(...spans.map((s) => s.from)),
    to: Math.max(...spans.map((s) => s.to)),
  };
}

/** Gaps between consecutive working windows — the scheduled «Descanso». */
export function scheduleBreaks(spans: readonly ITimeSpan[]): ITimeSpan[] {
  const gaps: ITimeSpan[] = [];
  let cursor: number | null = null;
  for (const span of spans) {
    if (cursor !== null && span.from > cursor) gaps.push({ from: cursor, to: span.from });
    cursor = cursor === null ? span.to : Math.max(cursor, span.to);
  }
  return gaps;
}

/** «10:00 – 19:00». */
export function formatSpan(span: ITimeSpan): string {
  return `${minutesToTime(span.from)} – ${minutesToTime(span.to)}`;
}
