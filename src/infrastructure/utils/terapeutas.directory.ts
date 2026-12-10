/**
 * terapeutas.directory.ts — pure derivations of the Terapeutas page
 * (redesign Fase 5): stable colour per therapist, initials, weekly shift
 * days, «Top semana», role helpers and the KPI / tab figures.
 *
 * No React, no DOM. Dates are always handled in LOCAL time (never
 * `toISOString`, which shifts the day outside UTC).
 */

import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';
import type { IHorarioRaw } from '@infra/adapters/SupabaseTerapeutasAdapter';
import type { TUserId } from '@domain/types';

// ── Stable colour per therapist ─────────────────────────────────────────────

/**
 * Colour slots, in assignment order (gold, jungle, clay, violet, teal, lotus):
 * the first four match the design. Mapped to theme tokens in
 * `TerapeutaCard/terapeuta.theme.ts`.
 */
export const TERAPEUTA_TONES = ['gold', 'jungle', 'clay', 'violet', 'teal', 'lotus'] as const;
export type TTerapeutaTone = (typeof TERAPEUTA_TONES)[number];

/** Fallback when a therapist is not in a tone map (round-robin by id). */
export function toneForId(usuarioId: TUserId): TTerapeutaTone {
  const index = Math.abs(Math.trunc(usuarioId)) % TERAPEUTA_TONES.length;
  return TERAPEUTA_TONES[index] ?? 'gold';
}

/**
 * Assigns each therapist a colour by its rank in the WHOLE team ordered by id,
 * so the colour does not change when the list is filtered or re-sorted (and
 * the first six therapists never share a colour).
 */
export function buildTerapeutaToneMap(
  aggregates: readonly ITerapeutaAggregate[],
): ReadonlyMap<TUserId, TTerapeutaTone> {
  const ids = [...new Set(aggregates.map((a) => a.usuarioId))].sort((a, b) => a - b);
  return new Map(
    ids.map((id, rank) => [id, TERAPEUTA_TONES[rank % TERAPEUTA_TONES.length] ?? 'gold']),
  );
}

// ── Initials ────────────────────────────────────────────────────────────────

/** Two-letter initials: first letter of the name + first of the surname. */
export function terapeutaInitials(nombre: string, apellidos: string): string {
  const first = nombre.trim();
  const last = apellidos.trim();
  if (last !== '') return (first.charAt(0) + last.charAt(0)).toUpperCase();
  const words = first.split(/\s+/).filter((w) => w !== '');
  if (words.length >= 2) {
    return ((words[0]?.charAt(0) ?? '') + (words[1]?.charAt(0) ?? '')).toUpperCase();
  }
  return first.slice(0, 2).toUpperCase();
}

// ── Roles ───────────────────────────────────────────────────────────────────

export type TTerapeutaRolVisible = 'masajista' | 'recepcionista';

/** Role shown on the card: masajista wins over recepcionista. */
export function primaryRol(roles: readonly string[]): TTerapeutaRolVisible | null {
  if (roles.includes('masajista')) return 'masajista';
  if (roles.includes('recepcionista')) return 'recepcionista';
  return null;
}

/** Reception staff that does not perform sessions (no masajista role). */
export function isRecepcionOnly(roles: readonly string[]): boolean {
  return roles.includes('recepcionista') && !roles.includes('masajista');
}

export interface IRolCounts {
  readonly masajistas: number;
  readonly recepcionistas: number;
}

/** Counts by visible role (each therapist counted once, by `primaryRol`). */
export function countByRol(aggregates: readonly ITerapeutaAggregate[]): IRolCounts {
  let masajistas = 0;
  let recepcionistas = 0;
  for (const a of aggregates) {
    const rol = primaryRol(a.roles);
    if (rol === 'masajista') masajistas += 1;
    else if (rol === 'recepcionista') recepcionistas += 1;
  }
  return { masajistas, recepcionistas };
}

// ── Week ────────────────────────────────────────────────────────────────────

export type TIsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const ISO_WEEKDAYS: readonly TIsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];

/** ISO weekday (1 = Monday … 7 = Sunday) of a local date. */
export function isoWeekday(date: Date): TIsoWeekday {
  const day = date.getDay();
  return (day === 0 ? 7 : day) as TIsoWeekday;
}

/** Local midnight of the Monday of `date`'s ISO week. */
function startOfIsoWeek(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - (isoWeekday(date) - 1));
  return monday;
}

/** Parses a `YYYY-MM-DD` date as LOCAL midnight (null when malformed). */
function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match === null) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Weekdays of `today`'s ISO week on which the therapist has a shift:
 * recurrent shifts by `dia_semana`, specific ones by `fecha` inside the week.
 */
export function weekdaysWithShift(
  horarios: readonly IHorarioRaw[],
  today: Date,
): ReadonlySet<TIsoWeekday> {
  const monday = startOfIsoWeek(today);
  const nextMonday = new Date(monday);
  nextMonday.setDate(monday.getDate() + 7);

  const days = new Set<TIsoWeekday>();
  for (const h of horarios) {
    if (h.tipo === 'recurrente') {
      if (h.dia_semana !== null && h.dia_semana >= 1 && h.dia_semana <= 7) {
        days.add(h.dia_semana as TIsoWeekday);
      }
    } else if (h.fecha !== null) {
      const fecha = parseLocalDate(h.fecha);
      if (fecha !== null && fecha >= monday && fecha < nextMonday) days.add(isoWeekday(fecha));
    }
  }
  return days;
}

/** Shift-days of the week across a list of therapists (Horarios tab counter). */
export function countTurnosSemana(aggregates: readonly ITerapeutaAggregate[], today: Date): number {
  return aggregates.reduce((acc, a) => acc + weekdaysWithShift(a.horariosSemanales, today).size, 0);
}

// ── Top semana ──────────────────────────────────────────────────────────────

/**
 * The therapist with the most sessions this week among the ACTIVE team.
 * Null when nobody has sessions or when the maximum is shared (a tie gets no
 * badge — «Top» must name a single person).
 */
export function findTopSemanaId(aggregates: readonly ITerapeutaAggregate[]): TUserId | null {
  let topId: TUserId | null = null;
  let max = 0;
  let tied = false;
  for (const a of aggregates) {
    if (!a.activo) continue;
    if (a.sesionesEstaSemana > max) {
      max = a.sesionesEstaSemana;
      topId = a.usuarioId;
      tied = false;
    } else if (a.sesionesEstaSemana === max && max > 0) {
      tied = true;
    }
  }
  return tied ? null : topId;
}

/** Highest weekly revenue of the team (scale of the card revenue bar). */
export function maxIngresosSemana(aggregates: readonly ITerapeutaAggregate[]): number {
  return aggregates.reduce((acc, a) => Math.max(acc, a.ingresosSemana), 0);
}

/** Whole-euro currency text (`625 €` in es, `€625` in en). */
export function formatEurosEnteros(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

// ── KPI figures ─────────────────────────────────────────────────────────────

export interface ITerapeutasKpiFigures {
  readonly totalEquipo: number;
  readonly totalActivos: number;
  readonly enSalaAhora: number;
  readonly horasSemana: number;
  /** Average monthly hours per ACTIVE therapist (weekly × 4.33). */
  readonly avgHorasAlMes: number;
}

const WEEKS_PER_MONTH = 4.33;

export function computeTerapeutasKpi(
  aggregates: readonly ITerapeutaAggregate[],
): ITerapeutasKpiFigures {
  const activos = aggregates.filter((a) => a.activo);
  const horasSemana = activos.reduce((acc, a) => acc + a.totalHorasSemana, 0);
  return {
    totalEquipo: aggregates.length,
    totalActivos: activos.length,
    enSalaAhora: activos.filter((a) => a.estadoActual === 'en_sala').length,
    horasSemana,
    avgHorasAlMes:
      activos.length > 0 ? Math.round((horasSemana / activos.length) * WEEKS_PER_MONTH) : 0,
  };
}
