/**
 * services/centroOccupancy.ts
 *
 * Opening hours shared by every Suksai centre and the 30-min slot occupancy of
 * its salas (redesign Fase 6 · Centros y salas). Pure, no I/O.
 *
 * Product rules (owner decisions 2026-12-06):
 *   - Every centre opens Monday–Saturday, 10:00–21:30 (`CENTRO_OPENING_HOURS`).
 *     It is the single source of those numbers: the Agenda grid start hour and
 *     slot size derive from here.
 *   - «Abierto ahora» = centre active AND today is an opening day AND the local
 *     time is inside [open, close). «Abierto hoy» = active AND opening day.
 *   - A sala's day is split into 30-min slots inside the opening hours. A slot
 *     is `ocupada` when it overlaps a billable cita of that sala (every estado
 *     except `cancelada` / `no_presentado`, same rule as the Dashboard), and
 *     `bloqueada` when the sala is inactive, the centre is inactive or the day
 *     is not an opening day. Occupancy = ocupadas / (libres + ocupadas).
 *
 * TZ: every computation uses LOCAL date parts, never `toISOString()`.
 */

import type { TEstadoCita } from '../types';
import { isBillable, isoWeekday } from './dashboardMetrics';

// ── Opening hours ────────────────────────────────────────────────────────────

export interface ICentroOpeningHours {
  /** ISO weekdays the centres open: 1 = Monday … 7 = Sunday. */
  readonly weekdays: readonly number[];
  /** Opening time, minutes after local midnight. */
  readonly openMinutes: number;
  /** Closing time (exclusive), minutes after local midnight. */
  readonly closeMinutes: number;
}

const MINUTES_PER_HOUR = 60;

export const CENTRO_OPENING_HOURS: ICentroOpeningHours = {
  weekdays: [1, 2, 3, 4, 5, 6],
  openMinutes: 10 * MINUTES_PER_HOUR,
  closeMinutes: 21 * MINUTES_PER_HOUR + 30,
};

/** Length of one bookable slot (minutes). */
export const CENTRO_SLOT_MINUTES = 30;

/** First whole hour of the opening hours (10). */
export const CENTRO_OPEN_HOUR = Math.floor(CENTRO_OPENING_HOURS.openMinutes / MINUTES_PER_HOUR);

/** Slots of one sala on an opening day: (21:30 − 10:00) / 30 min = 23. */
export const CENTRO_SLOTS_PER_DAY = Math.floor(
  (CENTRO_OPENING_HOURS.closeMinutes - CENTRO_OPENING_HOURS.openMinutes) / CENTRO_SLOT_MINUTES,
);

/** Minutes after local midnight of `d`. */
export function minutesOfDay(d: Date): number {
  return d.getHours() * MINUTES_PER_HOUR + d.getMinutes();
}

/** True when `date` falls on a weekday the centres open. */
export function isCentroOpeningDay(date: Date): boolean {
  return CENTRO_OPENING_HOURS.weekdays.includes(isoWeekday(date));
}

/** «Abierto hoy»: the centre is active and `date` is an opening day. */
export function isCentroOpenOn(activo: boolean, date: Date): boolean {
  return activo && isCentroOpeningDay(date);
}

/** «Abierto ahora»: active, opening day and `now` inside [open, close). */
export function isCentroOpenAt(activo: boolean, now: Date): boolean {
  if (!isCentroOpenOn(activo, now)) return false;
  const minutes = minutesOfDay(now);
  return minutes >= CENTRO_OPENING_HOURS.openMinutes && minutes < CENTRO_OPENING_HOURS.closeMinutes;
}

/** Local start time of every slot of `day`, in order. */
export function centroSlotStarts(day: Date): readonly Date[] {
  const starts: Date[] = [];
  for (let i = 0; i < CENTRO_SLOTS_PER_DAY; i++) {
    starts.push(
      new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        0,
        CENTRO_OPENING_HOURS.openMinutes + i * CENTRO_SLOT_MINUTES,
      ),
    );
  }
  return starts;
}

// ── Salas ────────────────────────────────────────────────────────────────────

/** Capacity from which a sala is a «suite de pareja». */
export const SUITE_PAREJA_MIN_CAPACIDAD = 2;

/** «Suite de pareja»: an ACTIVE sala with capacity ≥ 2. */
export function isSuitePareja(sala: {
  readonly activa: boolean;
  readonly capacidad: number;
}): boolean {
  return sala.activa && sala.capacidad >= SUITE_PAREJA_MIN_CAPACIDAD;
}

// ── Slot occupancy ───────────────────────────────────────────────────────────

export const SLOT_STATES = ['libre', 'ocupada', 'bloqueada'] as const;
export type TSlotState = (typeof SLOT_STATES)[number];

/** Minimal cita shape the occupancy needs (one row per cita of the day). */
export interface ICentroDayCita {
  readonly centroId: number | null;
  readonly salaId: number | null;
  readonly inicio: Date;
  readonly fin: Date;
  readonly estado: TEstadoCita;
  /** Service price in EUROS (`servicios.precio`); null when unpriced. */
  readonly precio: number | null;
}

export interface IOccupancySala {
  readonly id: number;
  readonly activa: boolean;
}

export interface ISalaDaySlots {
  readonly salaId: number;
  readonly slots: readonly TSlotState[];
  readonly ocupadas: number;
  /** Slots that can be booked (libres + ocupadas). */
  readonly disponibles: number;
  /** A billable cita of the sala is running at `now`. */
  readonly enSesion: boolean;
}

export interface ISalaDaySlotsContext {
  readonly day: Date;
  readonly now: Date;
  readonly centroActivo: boolean;
}

function overlaps(cita: ICentroDayCita, from: number, to: number): boolean {
  return cita.inicio.getTime() < to && cita.fin.getTime() > from;
}

/** Slot states of one sala for one day. */
export function buildSalaDaySlots(
  sala: IOccupancySala,
  citas: readonly ICentroDayCita[],
  { day, now, centroActivo }: ISalaDaySlotsContext,
): ISalaDaySlots {
  const blocked = !sala.activa || !centroActivo || !isCentroOpeningDay(day);
  const salaCitas = citas.filter((c) => c.salaId === sala.id && isBillable(c.estado));
  const slotMs = CENTRO_SLOT_MINUTES * 60_000;

  const slots: TSlotState[] = centroSlotStarts(day).map((start) => {
    if (blocked) return 'bloqueada';
    const from = start.getTime();
    return salaCitas.some((c) => overlaps(c, from, from + slotMs)) ? 'ocupada' : 'libre';
  });

  const nowMs = now.getTime();
  return {
    salaId: sala.id,
    slots,
    ocupadas: slots.filter((s) => s === 'ocupada').length,
    disponibles: slots.filter((s) => s !== 'bloqueada').length,
    enSesion:
      !blocked && salaCitas.some((c) => c.inicio.getTime() <= nowMs && c.fin.getTime() > nowMs),
  };
}

export interface IOccupancySummary {
  readonly ocupadas: number;
  readonly disponibles: number;
  /** Rounded percentage 0–100 (0 when there is no bookable slot). */
  readonly pct: number;
}

/** Aggregates the slots of several salas (a centre or the whole network). */
export function summarizeOccupancy(items: readonly ISalaDaySlots[]): IOccupancySummary {
  const ocupadas = items.reduce((sum, s) => sum + s.ocupadas, 0);
  const disponibles = items.reduce((sum, s) => sum + s.disponibles, 0);
  return {
    ocupadas,
    disponibles,
    pct: disponibles > 0 ? Math.round((ocupadas / disponibles) * 100) : 0,
  };
}

// ── Day totals ───────────────────────────────────────────────────────────────

/** «Sesiones hoy»: citas of the day that are neither cancelled nor no-show. */
export function countSesiones(citas: readonly ICentroDayCita[]): number {
  return citas.filter((c) => isBillable(c.estado)).length;
}

/** «Ingreso hoy»: euros of the day's `completada` citas. */
export function sumIngresoCompletadas(citas: readonly ICentroDayCita[]): number {
  return citas.reduce(
    (sum, c) => (c.estado === 'completada' && c.precio !== null ? sum + c.precio : sum),
    0,
  );
}
