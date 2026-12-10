/**
 * agenda.dayGrid.ts — pure derivations for the admin Day/Week grid redesign.
 *
 * No React, no DOM: every function maps already-loaded agenda data (appointments
 * + optional working windows) to display values, so the grids stay declarative
 * and these rules stay unit-testable in isolation.
 *
 *  - occupancy per therapist (booked minutes / scheduled minutes)
 *  - "Descanso" gaps between consecutive working windows
 *  - free 30-min slot starts (for the "+ Añadir cita" affordance)
 *  - overlap lanes (single-column mobile Day view, where several therapists'
 *    citas share one track)
 */

import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { IWorkingWindow } from '@domain/index';
import type { TCitaId } from '@domain/types';

/** A half-open minute range [startMin, endMin) measured from 00:00. */
export interface IMinuteRange {
  readonly startMin: number;
  readonly endMin: number;
}

/** A derived break between two working windows (HH:MM strings). */
export interface IAgendaBreakGap {
  readonly start: string;
  readonly end: string;
}

/** Horizontal lane placement for one cita inside a shared track. */
export interface IAgendaLane {
  readonly lane: number;
  readonly lanes: number;
}

/** "HH:MM" or "HH:MM:SS" → minutes from 00:00 (malformed parts count as 0). */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':');
  // `|| 0` is a value fallback: a missing part parses to NaN at runtime.
  return (parseInt(h, 10) || 0) * 60 + (parseInt(m, 10) || 0);
}

/** Minutes from 00:00 → "HH:MM". */
export function minutesToTime(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** A 'break' variant cita is a non-bookable block, not a real appointment. */
export function isNonBookableBlock(appt: IAgendaAppointment): boolean {
  return appt.evtVariant === 'break';
}

/**
 * Does this cita consume therapist time for the occupancy metric? Excludes
 * non-bookable blocks and the estados that free the slot again (cancelled and
 * no-show).
 */
export function countsTowardOccupancy(appt: IAgendaAppointment): boolean {
  if (isNonBookableBlock(appt)) return false;
  return appt.estado !== 'cancelada' && appt.estado !== 'no_presentado';
}

/** Total scheduled minutes of a set of working windows (inverted rows ignored). */
export function scheduledMinutes(windows: readonly IWorkingWindow[]): number {
  return windows.reduce((sum, w) => {
    const span = timeToMinutes(w.horaFin) - timeToMinutes(w.horaInicio);
    return span > 0 ? sum + span : sum;
  }, 0);
}

/**
 * Occupancy % for one therapist on one day: booked minutes (see
 * `countsTowardOccupancy`) / scheduled minutes, rounded and capped at 100.
 * Returns null when there is no schedule to divide by (unknown, not 0%).
 */
export function computeOccupancyPct(
  appointments: readonly IAgendaAppointment[],
  windows: readonly IWorkingWindow[],
): number | null {
  const total = scheduledMinutes(windows);
  if (total <= 0) return null;
  const booked = appointments
    .filter(countsTowardOccupancy)
    .reduce((sum, a) => sum + Math.max(0, a.durationMin), 0);
  return Math.min(100, Math.round((booked / total) * 100));
}

/**
 * Gaps between consecutive working windows ("split shift" breaks). Windows are
 * sorted by start; overlapping/touching windows produce no gap.
 */
export function deriveBreakGaps(windows: readonly IWorkingWindow[]): readonly IAgendaBreakGap[] {
  const sorted = [...windows]
    .map((w) => ({ startMin: timeToMinutes(w.horaInicio), endMin: timeToMinutes(w.horaFin) }))
    .filter((r) => r.endMin > r.startMin)
    .sort((a, b) => a.startMin - b.startMin);
  const gaps: IAgendaBreakGap[] = [];
  if (sorted.length === 0) return [];
  let cursor = sorted[0].endMin;
  for (const range of sorted.slice(1)) {
    if (range.startMin > cursor) {
      gaps.push({ start: minutesToTime(cursor), end: minutesToTime(range.startMin) });
    }
    cursor = Math.max(cursor, range.endMin);
  }
  return gaps;
}

function overlaps(a: IMinuteRange, b: IMinuteRange): boolean {
  return a.startMin < b.endMin && b.startMin < a.endMin;
}

/**
 * Start minutes of every free `slotMin` slot inside [dayStartMin, dayEndMin).
 * A slot is free when it overlaps no `occupied` range and — when `windows` is
 * non-empty — lies entirely inside one working window. With no windows the whole
 * grid range is eligible (schedule unknown → don't hide the affordance).
 */
export function findFreeSlotStarts(
  occupied: readonly IMinuteRange[],
  windows: readonly IWorkingWindow[],
  dayStartMin: number,
  dayEndMin: number,
  slotMin: number,
): readonly number[] {
  const windowRanges = windows.map((w) => ({
    startMin: timeToMinutes(w.horaInicio),
    endMin: timeToMinutes(w.horaFin),
  }));
  const free: number[] = [];
  for (let start = dayStartMin; start + slotMin <= dayEndMin; start += slotMin) {
    const slot = { startMin: start, endMin: start + slotMin };
    if (occupied.some((r) => overlaps(slot, r))) continue;
    if (
      windowRanges.length > 0 &&
      !windowRanges.some((w) => slot.startMin >= w.startMin && slot.endMin <= w.endMin)
    ) {
      continue;
    }
    free.push(start);
  }
  return free;
}

/** The minute range a cita occupies on the grid. */
export function appointmentRange(appt: IAgendaAppointment): IMinuteRange {
  const startMin = timeToMinutes(appt.startTime);
  return { startMin, endMin: startMin + Math.max(0, appt.durationMin) };
}

/**
 * Greedy lane assignment for citas sharing one track: each cita takes the first
 * lane free at its start; every member of an overlapping group reports the
 * group's lane count so they split the width evenly.
 */
export function assignOverlapLanes(
  appointments: readonly IAgendaAppointment[],
): ReadonlyMap<TCitaId, IAgendaLane> {
  const sorted = [...appointments].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
  );
  const result = new Map<TCitaId, IAgendaLane>();
  let group: { id: TCitaId; lane: number }[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -Infinity;

  const flush = (): void => {
    const lanes = Math.max(1, laneEnds.length);
    for (const member of group) result.set(member.id, { lane: member.lane, lanes });
    group = [];
    laneEnds = [];
  };

  for (const appt of sorted) {
    const { startMin, endMin } = appointmentRange(appt);
    if (startMin >= groupEnd && group.length > 0) flush();
    let lane = laneEnds.findIndex((end) => end <= startMin);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(endMin);
    } else {
      laneEnds[lane] = endMin;
    }
    group.push({ id: appt.id, lane });
    groupEnd = group.length === 1 ? endMin : Math.max(groupEnd, endMin);
  }
  if (group.length > 0) flush();
  return result;
}
