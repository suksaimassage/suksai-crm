/**
 * services/dashboardMetrics.ts
 *
 * Pure, side-effect-free aggregation for the Dashboard (redesign Fase 1).
 * No I/O: the hooks fetch citas + horarios once per window and every block of
 * the page (KPIs, density, «Equipo hoy», «Por confirmar», «Agenda de hoy»,
 * masajista week summary) is derived here.
 *
 * Product rules (owner decisions 2026-12-06):
 *   - The Hoy / Semana / Mes period drives the KPI cards and the density grid.
 *   - Occupancy uses REAL durations: minutes booked / minutes of the therapists'
 *     working schedule in the period. Per therapist and day the booked minutes
 *     are capped at that day's working minutes, so a cita outside the schedule
 *     (or a therapist with no schedule) can never push occupancy above 100 %.
 *   - Density and occupancy exclude `cancelada` and `no_presentado`.
 *
 * Ausencias are NOT subtracted from working minutes (not readable by every role
 * through RLS); a therapist on leave with a schedule row lowers occupancy.
 *
 * TZ: every calendar computation uses LOCAL date parts (getFullYear/getMonth/
 * getDate/getDay), never `toISOString()`, which would shift the day in
 * Europe/Madrid.
 */

import type { IHorarioTrabajo } from '../models';
import type { TCitaId, TClienteId, TEstadoCita, TUserId } from '../types';
import { resolveWorkingWindowsForDate } from './horarioSchedule';

// ── Types ──────────────────────────────────────────────────────────────────

export const DASHBOARD_PERIODS = ['hoy', 'semana', 'mes'] as const;
export type TDashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

/** Minimal cita shape the dashboard needs. Hooks may extend it with display names. */
export interface IDashboardCita {
  readonly id: TCitaId;
  readonly usuarioId: TUserId | null;
  readonly clienteId: TClienteId | null;
  readonly inicio: Date;
  readonly fin: Date;
  readonly estado: TEstadoCita;
  /** Service price in EUROS (`servicios.precio`); null when unpriced. */
  readonly precio: number | null;
  readonly servicioNombre: string | null;
}

/** Half-open local-day range: `from` 00:00 inclusive → `to` 00:00 exclusive. */
export interface IDayRange {
  readonly from: Date;
  readonly to: Date;
  /** Local midnights of every day in the range, in order. */
  readonly days: readonly Date[];
}

export interface IDashboardPeriodRanges {
  readonly current: IDayRange;
  /** Comparison baseline: same weekday last week / previous week / previous month. */
  readonly previous: IDayRange;
  /** Days plotted by the KPI sparklines. */
  readonly series: readonly Date[];
}

export interface ISeriesPoint {
  readonly date: Date;
  readonly value: number;
}

export interface IKpiValue {
  readonly value: number;
  readonly previous: number;
  readonly series: readonly ISeriesPoint[];
}

export interface IDashboardKpis {
  /** Citas booked (every estado except `cancelada`). */
  readonly reservas: IKpiValue;
  /** Euros of billable citas. */
  readonly ingresos: IKpiValue;
  /** Occupancy % (0–100) with real durations. */
  readonly ocupacion: IKpiValue;
  /** Citas with estado `completada`. */
  readonly completadas: IKpiValue;
}

export interface IDensityCell {
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  readonly weekday: number;
  readonly hour: number;
  readonly value: number;
}

export interface IDensityResult {
  readonly cells: readonly IDensityCell[];
  readonly max: number;
  /** Busiest cell, or null when the range has no citas. Ties → earliest weekday/hour. */
  readonly peak: IDensityCell | null;
}

export interface IFreeGap {
  readonly from: Date;
  readonly to: Date;
}

export interface ITeamMemberToday {
  readonly usuarioId: TUserId;
  readonly citas: number;
  readonly bookedMinutes: number;
  readonly workingMinutes: number;
  /** Occupancy % of today's working minutes (0–100). */
  readonly ocupacion: number;
  /** First free gap ≥ minimum length after `now`, within today's working windows. */
  readonly nextFree: IFreeGap | null;
}

export interface IWeekSummary {
  readonly citas: number;
  readonly completadas: number;
  /** Minutes in session (billable citas). */
  readonly minutosEnSala: number;
  /** Most frequent service among billable citas; ties → alphabetical. */
  readonly servicioTop: string | null;
}

export interface IUpcomingDay<T extends IDashboardCita = IDashboardCita> {
  readonly date: Date;
  readonly citas: readonly T[];
}

// ── Constants ────────────────────────────────────────────────────────────────

export const DENSITY_FIRST_HOUR = 9;
export const DENSITY_LAST_HOUR = 20;
/** «Por confirmar» shows pendientes from today to today + this many days. */
export const PENDING_HORIZON_DAYS = 7;
/** Shortest gap «Equipo hoy» reports as free time. */
export const MIN_FREE_GAP_MINUTES = 30;

const NON_BILLABLE: ReadonlySet<TEstadoCita> = new Set<TEstadoCita>(['cancelada', 'no_presentado']);
const MS_PER_MINUTE = 60_000;
const DAYS_PER_WEEK = 7;

// ── Estado predicates ────────────────────────────────────────────────────────

/** Counts toward revenue, occupancy and density. */
export function isBillable(estado: TEstadoCita): boolean {
  return !NON_BILLABLE.has(estado);
}

/** Counts as a booking (a cancelled cita is not one). */
export function isReservation(estado: TEstadoCita): boolean {
  return estado !== 'cancelada';
}

// ── Local calendar helpers ───────────────────────────────────────────────────

/** Local midnight of the day containing `d`. */
export function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Local midnight `n` days after the day of `d` (DST-safe date-part math). */
export function addLocalDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Local `YYYY-MM-DD` key (no UTC shift). */
export function localDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** ISO weekday of a date: 1 = Monday … 7 = Sunday. */
export function isoWeekday(d: Date): number {
  const js = d.getDay();
  return js === 0 ? 7 : js;
}

function dayRange(from: Date, dayCount: number): IDayRange {
  const days: Date[] = [];
  for (let i = 0; i < dayCount; i++) days.push(addLocalDays(from, i));
  return { from, to: addLocalDays(from, dayCount), days };
}

function startOfLocalWeek(d: Date): Date {
  return addLocalDays(d, 1 - isoWeekday(d));
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function isInRange(d: Date, range: { readonly from: Date; readonly to: Date }): boolean {
  const t = d.getTime();
  return t >= range.from.getTime() && t < range.to.getTime();
}

/** Minutes since midnight for an `HH:MM` (or `HH:MM:SS`) string. */
function clockToMinutes(hhmm: string): number {
  const [h = '0', m = '0'] = hhmm.split(':');
  return Number(h) * 60 + Number(m);
}

function durationMinutes(c: IDashboardCita): number {
  return Math.max(0, Math.round((c.fin.getTime() - c.inicio.getTime()) / MS_PER_MINUTE));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// ── Periods ──────────────────────────────────────────────────────────────────

/**
 * Current range, comparison baseline and sparkline days of a period.
 *   hoy    → today            vs same weekday last week; series = last 7 days
 *   semana → Mon..Sun         vs previous Mon..Sun;      series = the 7 days
 *   mes    → calendar month   vs previous month;         series = month days
 */
export function resolvePeriodRanges(period: TDashboardPeriod, now: Date): IDashboardPeriodRanges {
  const today = startOfLocalDay(now);
  switch (period) {
    case 'hoy': {
      const current = dayRange(today, 1);
      return {
        current,
        previous: dayRange(addLocalDays(today, -DAYS_PER_WEEK), 1),
        series: dayRange(addLocalDays(today, -(DAYS_PER_WEEK - 1)), DAYS_PER_WEEK).days,
      };
    }
    case 'semana': {
      const monday = startOfLocalWeek(today);
      const current = dayRange(monday, DAYS_PER_WEEK);
      return {
        current,
        previous: dayRange(addLocalDays(monday, -DAYS_PER_WEEK), DAYS_PER_WEEK),
        series: current.days,
      };
    }
    case 'mes': {
      const year = today.getFullYear();
      const month = today.getMonth();
      const current = dayRange(new Date(year, month, 1), daysInMonth(year, month));
      const prevFirst = new Date(year, month - 1, 1);
      return {
        current,
        previous: dayRange(prevFirst, daysInMonth(prevFirst.getFullYear(), prevFirst.getMonth())),
        series: current.days,
      };
    }
  }
}

/**
 * Widest window one fetch must cover for a period: its baseline, its sparkline
 * days, the current range, and today + PENDING_HORIZON_DAYS («Por confirmar»).
 */
export function resolveFetchWindow(
  period: TDashboardPeriod,
  now: Date,
): { readonly from: Date; readonly to: Date } {
  const ranges = resolvePeriodRanges(period, now);
  const pendingEnd = addLocalDays(startOfLocalDay(now), PENDING_HORIZON_DAYS + 1);
  // `series` is ordered, so its first day is its earliest one.
  const starts = [ranges.previous.from, ranges.current.from, ...ranges.series.slice(0, 1)];
  const ends = [ranges.current.to, pendingEnd];
  return {
    from: new Date(Math.min(...starts.map((d) => d.getTime()))),
    to: new Date(Math.max(...ends.map((d) => d.getTime()))),
  };
}

// ── Working minutes / occupancy ──────────────────────────────────────────────

function groupHorariosByUsuario(
  horarios: readonly IHorarioTrabajo[],
): ReadonlyMap<TUserId, IHorarioTrabajo[]> {
  const map = new Map<TUserId, IHorarioTrabajo[]>();
  for (const h of horarios) {
    const list = map.get(h.usuarioId);
    if (list) list.push(h);
    else map.set(h.usuarioId, [h]);
  }
  return map;
}

/** Working minutes per therapist on `day` (OVERRIDE model of horarioSchedule). */
function workingMinutesByUsuario(
  horariosByUsuario: ReadonlyMap<TUserId, IHorarioTrabajo[]>,
  day: Date,
): Map<TUserId, number> {
  const result = new Map<TUserId, number>();
  for (const [usuarioId, list] of horariosByUsuario) {
    const minutes = resolveWorkingWindowsForDate(list, day).reduce(
      (sum, w) => sum + Math.max(0, clockToMinutes(w.horaFin) - clockToMinutes(w.horaInicio)),
      0,
    );
    if (minutes > 0) result.set(usuarioId, minutes);
  }
  return result;
}

/** Booked billable minutes per therapist among `citas` (already one day). */
function bookedMinutesByUsuario(citas: readonly IDashboardCita[]): Map<TUserId, number> {
  const result = new Map<TUserId, number>();
  for (const c of citas) {
    if (c.usuarioId === null || !isBillable(c.estado)) continue;
    result.set(c.usuarioId, (result.get(c.usuarioId) ?? 0) + durationMinutes(c));
  }
  return result;
}

interface IDayOccupancy {
  readonly booked: number;
  readonly working: number;
}

function dayOccupancy(
  dayCitas: readonly IDashboardCita[],
  horariosByUsuario: ReadonlyMap<TUserId, IHorarioTrabajo[]>,
  day: Date,
): IDayOccupancy {
  const working = workingMinutesByUsuario(horariosByUsuario, day);
  const booked = bookedMinutesByUsuario(dayCitas);
  let bookedTotal = 0;
  let workingTotal = 0;
  for (const [usuarioId, minutes] of working) {
    workingTotal += minutes;
    bookedTotal += Math.min(booked.get(usuarioId) ?? 0, minutes);
  }
  return { booked: bookedTotal, working: workingTotal };
}

function occupancyPct(occ: IDayOccupancy): number {
  if (occ.working === 0) return 0;
  return Math.min(100, Math.round((occ.booked / occ.working) * 100));
}

// ── KPIs ─────────────────────────────────────────────────────────────────────

function groupCitasByDay(citas: readonly IDashboardCita[]): ReadonlyMap<string, IDashboardCita[]> {
  const map = new Map<string, IDashboardCita[]>();
  for (const c of citas) {
    const key = localDayKey(c.inicio);
    const list = map.get(key);
    if (list) list.push(c);
    else map.set(key, [c]);
  }
  return map;
}

interface IDayStats {
  readonly reservas: number;
  readonly ingresos: number;
  readonly completadas: number;
  readonly occupancy: IDayOccupancy;
}

function dayStats(
  byDay: ReadonlyMap<string, IDashboardCita[]>,
  horariosByUsuario: ReadonlyMap<TUserId, IHorarioTrabajo[]>,
  day: Date,
): IDayStats {
  const dayCitas = byDay.get(localDayKey(day)) ?? [];
  let reservas = 0;
  let ingresos = 0;
  let completadas = 0;
  for (const c of dayCitas) {
    if (isReservation(c.estado)) reservas++;
    if (isBillable(c.estado)) ingresos += c.precio ?? 0;
    if (c.estado === 'completada') completadas++;
  }
  return {
    reservas,
    ingresos,
    completadas,
    occupancy: dayOccupancy(dayCitas, horariosByUsuario, day),
  };
}

interface IRangeTotals {
  readonly reservas: number;
  readonly ingresos: number;
  readonly completadas: number;
  readonly ocupacion: number;
}

function rangeTotals(stats: readonly IDayStats[]): IRangeTotals {
  let reservas = 0;
  let ingresos = 0;
  let completadas = 0;
  let booked = 0;
  let working = 0;
  for (const s of stats) {
    reservas += s.reservas;
    ingresos += s.ingresos;
    completadas += s.completadas;
    booked += s.occupancy.booked;
    working += s.occupancy.working;
  }
  return {
    reservas,
    ingresos: round1(ingresos),
    completadas,
    ocupacion: occupancyPct({ booked, working }),
  };
}

/**
 * KPI values, baselines and per-day sparkline series for a period.
 * `horarios` are the schedules in scope (centre's therapists, or one therapist).
 */
export function computeDashboardKpis(
  citas: readonly IDashboardCita[],
  horarios: readonly IHorarioTrabajo[],
  period: TDashboardPeriod,
  now: Date,
): IDashboardKpis {
  const ranges = resolvePeriodRanges(period, now);
  const byDay = groupCitasByDay(citas);
  const horariosByUsuario = groupHorariosByUsuario(horarios);
  const statsOf = (day: Date): IDayStats => dayStats(byDay, horariosByUsuario, day);

  const current = rangeTotals(ranges.current.days.map(statsOf));
  const previous = rangeTotals(ranges.previous.days.map(statsOf));
  const seriesStats = ranges.series.map((date) => ({ date, stats: statsOf(date) }));

  const series = (pick: (s: IDayStats) => number): readonly ISeriesPoint[] =>
    seriesStats.map(({ date, stats }) => ({ date, value: pick(stats) }));

  return {
    reservas: {
      value: current.reservas,
      previous: previous.reservas,
      series: series((s) => s.reservas),
    },
    ingresos: {
      value: current.ingresos,
      previous: previous.ingresos,
      series: series((s) => round1(s.ingresos)),
    },
    ocupacion: {
      value: current.ocupacion,
      previous: previous.ocupacion,
      series: series((s) => occupancyPct(s.occupancy)),
    },
    completadas: {
      value: current.completadas,
      previous: previous.completadas,
      series: series((s) => s.completadas),
    },
  };
}

// ── Density (weekday × hour) ─────────────────────────────────────────────────

/**
 * Billable citas of `range` counted by ISO weekday × start hour, restricted to
 * DENSITY_FIRST_HOUR..DENSITY_LAST_HOUR. Every cell of the grid is returned
 * (zeros included) so the view never has to fill gaps.
 */
export function computeDensity(
  citas: readonly IDashboardCita[],
  range: { readonly from: Date; readonly to: Date },
): IDensityResult {
  const counts = new Map<string, number>();
  for (const c of citas) {
    if (!isBillable(c.estado) || !isInRange(c.inicio, range)) continue;
    const hour = c.inicio.getHours();
    if (hour < DENSITY_FIRST_HOUR || hour > DENSITY_LAST_HOUR) continue;
    const key = `${isoWeekday(c.inicio)}-${hour}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const cells: IDensityCell[] = [];
  let max = 0;
  let peak: IDensityCell | null = null;
  for (let weekday = 1; weekday <= DAYS_PER_WEEK; weekday++) {
    for (let hour = DENSITY_FIRST_HOUR; hour <= DENSITY_LAST_HOUR; hour++) {
      const value = counts.get(`${weekday}-${hour}`) ?? 0;
      const cell = { weekday, hour, value };
      cells.push(cell);
      if (value > max) {
        max = value;
        peak = cell;
      }
    }
  }
  return { cells, max, peak };
}

// ── Today: agenda, pendientes, next cita ─────────────────────────────────────

/** Today's citas except cancelled ones, by start time. */
export function selectAgendaHoy<T extends IDashboardCita>(citas: readonly T[], now: Date): T[] {
  const today = dayRange(startOfLocalDay(now), 1);
  return citas
    .filter((c) => c.estado !== 'cancelada' && isInRange(c.inicio, today))
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}

/** Pendientes from today 00:00 to the end of today + PENDING_HORIZON_DAYS. */
export function selectPendientes<T extends IDashboardCita>(citas: readonly T[], now: Date): T[] {
  const range = dayRange(startOfLocalDay(now), PENDING_HORIZON_DAYS + 1);
  return citas
    .filter((c) => c.estado === 'pendiente' && isInRange(c.inicio, range))
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}

/** First pendiente/confirmada cita that starts after `now`, or null. */
export function findNextCita<T extends IDashboardCita>(citas: readonly T[], now: Date): T | null {
  let next: T | null = null;
  for (const c of citas) {
    if (c.estado !== 'pendiente' && c.estado !== 'confirmada') continue;
    if (c.inicio.getTime() <= now.getTime()) continue;
    if (next === null || c.inicio.getTime() < next.inicio.getTime()) next = c;
  }
  return next;
}

// ── «Equipo hoy» ─────────────────────────────────────────────────────────────

function windowIntervals(
  list: readonly IHorarioTrabajo[],
  day: Date,
): { from: number; to: number }[] {
  const base = startOfLocalDay(day);
  return resolveWorkingWindowsForDate(list, day)
    .map((w) => ({
      from: addMinutes(base, clockToMinutes(w.horaInicio)),
      to: addMinutes(base, clockToMinutes(w.horaFin)),
    }))
    .filter((w) => w.to > w.from)
    .sort((a, b) => a.from - b.from);
}

/** Local wall-clock minute → epoch ms (date-part math, DST-safe). */
function addMinutes(base: Date, minutes: number): number {
  return new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate(),
    Math.floor(minutes / 60),
    minutes % 60,
  ).getTime();
}

function findNextFreeGap(
  windows: readonly { from: number; to: number }[],
  busy: readonly { from: number; to: number }[],
  nowMs: number,
  minGapMs: number,
): IFreeGap | null {
  const sortedBusy = [...busy].sort((a, b) => a.from - b.from);
  for (const w of windows) {
    let cursor = Math.max(w.from, nowMs);
    for (const b of sortedBusy) {
      if (b.to <= cursor || b.from >= w.to) continue;
      if (b.from - cursor >= minGapMs) return { from: new Date(cursor), to: new Date(b.from) };
      cursor = Math.max(cursor, b.to);
    }
    if (w.to - cursor >= minGapMs) return { from: new Date(cursor), to: new Date(w.to) };
  }
  return null;
}

/**
 * Per-therapist stats for today: everyone with working windows today plus
 * anyone with a billable cita today. Sorted by occupancy (desc), then id.
 */
export function computeTeamToday(
  citas: readonly IDashboardCita[],
  horarios: readonly IHorarioTrabajo[],
  now: Date,
  minGapMinutes: number = MIN_FREE_GAP_MINUTES,
): ITeamMemberToday[] {
  const today = dayRange(startOfLocalDay(now), 1);
  const todayCitas = citas.filter(
    (c): c is IDashboardCita & { readonly usuarioId: TUserId } =>
      c.usuarioId !== null && isBillable(c.estado) && isInRange(c.inicio, today),
  );
  const horariosByUsuario = groupHorariosByUsuario(horarios);
  const working = workingMinutesByUsuario(horariosByUsuario, today.from);

  const ids = new Set<TUserId>(working.keys());
  for (const c of todayCitas) ids.add(c.usuarioId);

  const members: ITeamMemberToday[] = [];
  for (const usuarioId of ids) {
    const own = todayCitas.filter((c) => c.usuarioId === usuarioId);
    const booked = own.reduce((sum, c) => sum + durationMinutes(c), 0);
    const workingMinutes = working.get(usuarioId) ?? 0;
    const windows = windowIntervals(horariosByUsuario.get(usuarioId) ?? [], today.from);
    members.push({
      usuarioId,
      citas: own.length,
      bookedMinutes: booked,
      workingMinutes,
      ocupacion: occupancyPct({
        booked: Math.min(booked, workingMinutes),
        working: workingMinutes,
      }),
      nextFree: findNextFreeGap(
        windows,
        own.map((c) => ({ from: c.inicio.getTime(), to: c.fin.getTime() })),
        now.getTime(),
        minGapMinutes * MS_PER_MINUTE,
      ),
    });
  }
  return members.sort((a, b) => b.ocupacion - a.ocupacion || a.usuarioId - b.usuarioId);
}

// ── Masajista ────────────────────────────────────────────────────────────────

/** Summary of the current Mon..Sun week («Tu semana»). */
export function computeWeekSummary(citas: readonly IDashboardCita[], now: Date): IWeekSummary {
  const week = dayRange(startOfLocalWeek(startOfLocalDay(now)), DAYS_PER_WEEK);
  let total = 0;
  let completadas = 0;
  let minutos = 0;
  const servicioCount = new Map<string, number>();
  for (const c of citas) {
    if (!isInRange(c.inicio, week)) continue;
    if (isReservation(c.estado)) total++;
    if (c.estado === 'completada') completadas++;
    if (!isBillable(c.estado)) continue;
    minutos += durationMinutes(c);
    if (c.servicioNombre !== null) {
      servicioCount.set(c.servicioNombre, (servicioCount.get(c.servicioNombre) ?? 0) + 1);
    }
  }
  let servicioTop: string | null = null;
  let topCount = 0;
  for (const [nombre, count] of servicioCount) {
    if (
      count > topCount ||
      (count === topCount && servicioTop !== null && nombre.localeCompare(servicioTop) < 0)
    ) {
      servicioTop = nombre;
      topCount = count;
    }
  }
  return { citas: total, completadas, minutosEnSala: minutos, servicioTop };
}

/**
 * The next `dayCount` days starting tomorrow, each with its non-cancelled citas
 * sorted by time. Days without citas are kept so the view shows them as free.
 */
export function selectUpcomingDays<T extends IDashboardCita>(
  citas: readonly T[],
  now: Date,
  dayCount: number,
): IUpcomingDay<T>[] {
  const range = dayRange(addLocalDays(startOfLocalDay(now), 1), dayCount);
  const byDay = new Map<string, T[]>();
  for (const c of citas) {
    if (c.estado === 'cancelada' || !isInRange(c.inicio, range)) continue;
    const key = localDayKey(c.inicio);
    const list = byDay.get(key);
    if (list) list.push(c);
    else byDay.set(key, [c]);
  }
  return range.days.map((date) => ({
    date,
    citas: (byDay.get(localDayKey(date)) ?? []).sort(
      (a, b) => a.inicio.getTime() - b.inicio.getTime(),
    ),
  }));
}
