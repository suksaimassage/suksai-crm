/**
 * agenda.dayGrid.test.ts
 *
 * Pure unit tests for the admin Day/Week grid derivations
 * (src/infrastructure/utils/agenda.dayGrid.ts): time parsing, occupancy %
 * (capped at 100, null without a schedule, excluding cancelled / no-show citas
 * and non-bookable blocks), "Descanso" gaps between working windows, free
 * 30-min slot starts for the «+ Añadir cita» affordance, and the overlap lanes
 * of the single-column (phone) Day view. No React, no DOM, no mocks.
 */

import { describe, it, expect } from 'vitest';
import {
  appointmentRange,
  assignOverlapLanes,
  computeOccupancyPct,
  countsTowardOccupancy,
  deriveBreakGaps,
  findFreeSlotStarts,
  isNonBookableBlock,
  minutesToTime,
  scheduledMinutes,
  timeToMinutes,
} from '@infra/utils/agenda.dayGrid';
import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { IWorkingWindow } from '@domain/index';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeAppt = (overrides: Partial<IAgendaAppointment> = {}): IAgendaAppointment => ({
  id: 1,
  therapistId: 10,
  startTime: '10:00',
  endTime: '11:00',
  durationMin: 60,
  clientName: 'Cliente',
  visitInfo: null,
  serviceName: 'Masaje',
  sala: 'Sala 1',
  salaId: 1,
  centroId: 1,
  centroName: 'Centro',
  estado: 'confirmada',
  timelineState: 'done',
  evtVariant: 'gold',
  notes: null,
  tags: [],
  precioFinal: 6000,
  ...overrides,
});

const win = (horaInicio: string, horaFin: string): IWorkingWindow => ({ horaInicio, horaFin });

const DAY_START = 10 * 60;
const DAY_END = 21 * 60;

// ── Time helpers ──────────────────────────────────────────────────────────────

describe('timeToMinutes', () => {
  it.each([
    ['00:00', 0],
    ['10:00', 600],
    ['13:30', 810],
    ['13:30:45', 810],
    ['21:00', 1260],
  ])('%s → %d', (time, expected) => {
    expect(timeToMinutes(time)).toBe(expected);
  });

  it('malformed parts count as 0 (never NaN)', () => {
    expect(timeToMinutes('')).toBe(0);
    expect(timeToMinutes('12')).toBe(720);
    expect(timeToMinutes('xx:15')).toBe(15);
  });
});

describe('minutesToTime', () => {
  it.each([
    [0, '00:00'],
    [600, '10:00'],
    [605, '10:05'],
    [810, '13:30'],
    [1260, '21:00'],
  ])('%d → %s (zero-padded)', (min, expected) => {
    expect(minutesToTime(min)).toBe(expected);
  });

  it('round-trips with timeToMinutes', () => {
    expect(minutesToTime(timeToMinutes('17:45'))).toBe('17:45');
  });
});

// ── Block / occupancy predicates ──────────────────────────────────────────────

describe('isNonBookableBlock', () => {
  it('true only for the "break" variant', () => {
    expect(isNonBookableBlock(makeAppt({ evtVariant: 'break' }))).toBe(true);
    expect(isNonBookableBlock(makeAppt({ evtVariant: 'gold' }))).toBe(false);
    expect(isNonBookableBlock(makeAppt({ evtVariant: 'unassigned' }))).toBe(false);
  });
});

describe('countsTowardOccupancy', () => {
  it.each(['sin_asignar', 'pendiente', 'confirmada', 'en_curso', 'completada'] as const)(
    'a %s cita counts',
    (estado) => {
      expect(countsTowardOccupancy(makeAppt({ estado }))).toBe(true);
    },
  );

  it.each(['cancelada', 'no_presentado'] as const)('a %s cita does NOT count', (estado) => {
    expect(countsTowardOccupancy(makeAppt({ estado }))).toBe(false);
  });

  it('a non-bookable block does NOT count', () => {
    expect(countsTowardOccupancy(makeAppt({ evtVariant: 'break' }))).toBe(false);
  });
});

describe('scheduledMinutes', () => {
  it('sums every window', () => {
    expect(scheduledMinutes([win('10:00', '14:00'), win('15:00', '20:00')])).toBe(540);
  });

  it('ignores inverted / zero-length rows', () => {
    expect(
      scheduledMinutes([win('14:00', '10:00'), win('12:00', '12:00'), win('10:00', '11:00')]),
    ).toBe(60);
  });

  it('no windows → 0', () => {
    expect(scheduledMinutes([])).toBe(0);
  });
});

// ── Occupancy % ───────────────────────────────────────────────────────────────

describe('computeOccupancyPct', () => {
  const EIGHT_HOURS = [win('10:00', '18:00')]; // 480 min

  it('null when there is no schedule (unknown, not 0%)', () => {
    expect(computeOccupancyPct([makeAppt()], [])).toBeNull();
  });

  it('null when the schedule has zero usable minutes', () => {
    expect(computeOccupancyPct([makeAppt()], [win('14:00', '10:00')])).toBeNull();
  });

  it('0 when scheduled but nothing is booked', () => {
    expect(computeOccupancyPct([], EIGHT_HOURS)).toBe(0);
  });

  it('booked / scheduled minutes, rounded (120 / 480 → 25)', () => {
    const appts = [makeAppt({ id: 1 }), makeAppt({ id: 2, startTime: '12:00', endTime: '13:00' })];
    expect(computeOccupancyPct(appts, EIGHT_HOURS)).toBe(25);
  });

  it('rounds to the nearest integer (90 / 480 = 18.75 → 19)', () => {
    expect(computeOccupancyPct([makeAppt({ durationMin: 90 })], EIGHT_HOURS)).toBe(19);
  });

  it('is capped at 100 when bookings exceed the schedule', () => {
    const appts = [makeAppt({ durationMin: 300 }), makeAppt({ id: 2, durationMin: 300 })];
    expect(computeOccupancyPct(appts, EIGHT_HOURS)).toBe(100);
  });

  it('excludes cancelled and no-show citas and non-bookable blocks', () => {
    const appts = [
      makeAppt({ id: 1, durationMin: 120 }),
      makeAppt({ id: 2, durationMin: 120, estado: 'cancelada' }),
      makeAppt({ id: 3, durationMin: 120, estado: 'no_presentado' }),
      makeAppt({ id: 4, durationMin: 120, evtVariant: 'break' }),
    ];
    expect(computeOccupancyPct(appts, EIGHT_HOURS)).toBe(25);
  });

  it('a negative duration contributes 0 (never lowers occupancy)', () => {
    const appts = [makeAppt({ id: 1, durationMin: 120 }), makeAppt({ id: 2, durationMin: -60 })];
    expect(computeOccupancyPct(appts, EIGHT_HOURS)).toBe(25);
  });

  it('a split shift divides by the sum of both windows', () => {
    // 10–14 + 16–20 = 480 min; 240 booked → 50 %.
    const appts = [makeAppt({ durationMin: 240 })];
    expect(computeOccupancyPct(appts, [win('10:00', '14:00'), win('16:00', '20:00')])).toBe(50);
  });
});

// ── "Descanso" gaps ───────────────────────────────────────────────────────────

describe('deriveBreakGaps', () => {
  it('no windows → no gaps', () => {
    expect(deriveBreakGaps([])).toEqual([]);
  });

  it('a single window → no gaps', () => {
    expect(deriveBreakGaps([win('10:00', '20:00')])).toEqual([]);
  });

  it('a split shift yields the gap between the windows', () => {
    expect(deriveBreakGaps([win('10:00', '14:00'), win('15:00', '20:00')])).toEqual([
      { start: '14:00', end: '15:00' },
    ]);
  });

  it('sorts unordered windows before computing gaps', () => {
    expect(
      deriveBreakGaps([win('17:00', '20:00'), win('10:00', '12:00'), win('13:00', '16:00')]),
    ).toEqual([
      { start: '12:00', end: '13:00' },
      { start: '16:00', end: '17:00' },
    ]);
  });

  it('touching windows produce no gap', () => {
    expect(deriveBreakGaps([win('10:00', '14:00'), win('14:00', '18:00')])).toEqual([]);
  });

  it('overlapping / nested windows produce no gap and extend the cursor', () => {
    expect(
      deriveBreakGaps([win('10:00', '16:00'), win('11:00', '12:00'), win('17:00', '20:00')]),
    ).toEqual([{ start: '16:00', end: '17:00' }]);
  });

  it('ignores inverted rows', () => {
    expect(
      deriveBreakGaps([win('10:00', '12:00'), win('15:00', '13:00'), win('14:00', '18:00')]),
    ).toEqual([{ start: '12:00', end: '14:00' }]);
  });
});

// ── Free slots for «+ Añadir cita» ────────────────────────────────────────────

describe('findFreeSlotStarts', () => {
  const range = (startMin: number, endMin: number) => ({ startMin, endMin });

  it('no windows (schedule unknown) → every 30-min slot of the grid is free', () => {
    const free = findFreeSlotStarts([], [], DAY_START, DAY_END, 30);
    expect(free).toHaveLength(22);
    expect(free[0]).toBe(600);
    expect(free.at(-1)).toBe(1230); // 20:30 — the last slot that fits before 21:00
  });

  it('skips slots overlapping an occupied range (half-open: a cita ending at 11:00 frees 11:00)', () => {
    const free = findFreeSlotStarts([range(600, 660)], [], DAY_START, 12 * 60, 30);
    expect(free).toEqual([660, 690]);
  });

  it('a 15-min cita still blocks the whole 30-min slot it touches', () => {
    const free = findFreeSlotStarts([range(610, 625)], [], DAY_START, 11 * 60, 30);
    expect(free).toEqual([630]);
  });

  it('with windows, only slots fully inside a window are offered', () => {
    const free = findFreeSlotStarts(
      [],
      [win('12:00', '13:00'), win('15:30', '16:30')],
      DAY_START,
      DAY_END,
      30,
    );
    expect(free.map(minutesToTime)).toEqual(['12:00', '12:30', '15:30', '16:00']);
  });

  it('a window that ends mid-slot does not offer that partial slot', () => {
    const free = findFreeSlotStarts([], [win('10:00', '11:15')], DAY_START, DAY_END, 30);
    expect(free.map(minutesToTime)).toEqual(['10:00', '10:30']);
  });

  it('combines windows and occupied ranges', () => {
    const free = findFreeSlotStarts(
      [range(660, 720)],
      [win('10:00', '12:30')],
      DAY_START,
      DAY_END,
      30,
    );
    expect(free.map(minutesToTime)).toEqual(['10:00', '10:30', '12:00']);
  });

  it('fully booked → empty list', () => {
    expect(findFreeSlotStarts([range(600, 720)], [], DAY_START, 12 * 60, 30)).toEqual([]);
  });
});

describe('appointmentRange', () => {
  it('start + duration as a half-open minute range', () => {
    expect(appointmentRange(makeAppt({ startTime: '13:30', durationMin: 90 }))).toEqual({
      startMin: 810,
      endMin: 900,
    });
  });

  it('a negative duration collapses to an empty range', () => {
    expect(appointmentRange(makeAppt({ startTime: '13:30', durationMin: -10 }))).toEqual({
      startMin: 810,
      endMin: 810,
    });
  });
});

// ── Overlap lanes (phone "Todos" track) ───────────────────────────────────────

describe('assignOverlapLanes', () => {
  it('empty input → empty map', () => {
    expect(assignOverlapLanes([]).size).toBe(0);
  });

  it('non-overlapping citas each get the full width (lane 0 of 1)', () => {
    const lanes = assignOverlapLanes([
      makeAppt({ id: 1, startTime: '10:00', durationMin: 60 }),
      makeAppt({ id: 2, startTime: '11:00', durationMin: 60 }),
    ]);
    expect(lanes.get(1)).toEqual({ lane: 0, lanes: 1 });
    expect(lanes.get(2)).toEqual({ lane: 0, lanes: 1 });
  });

  it('two overlapping citas split into two lanes', () => {
    const lanes = assignOverlapLanes([
      makeAppt({ id: 1, startTime: '10:00', durationMin: 60 }),
      makeAppt({ id: 2, startTime: '10:30', durationMin: 60 }),
    ]);
    expect(lanes.get(1)).toEqual({ lane: 0, lanes: 2 });
    expect(lanes.get(2)).toEqual({ lane: 1, lanes: 2 });
  });

  it('is order-independent (sorts by start time)', () => {
    const lanes = assignOverlapLanes([
      makeAppt({ id: 2, startTime: '10:30', durationMin: 60 }),
      makeAppt({ id: 1, startTime: '10:00', durationMin: 60 }),
    ]);
    expect(lanes.get(1)).toEqual({ lane: 0, lanes: 2 });
    expect(lanes.get(2)).toEqual({ lane: 1, lanes: 2 });
  });

  it('reuses a freed lane inside the same group; every member reports the group lane count', () => {
    // A 10:00–12:00 spans the group; B 10:00–10:30 and C 10:30–11:00 share lane 1.
    const lanes = assignOverlapLanes([
      makeAppt({ id: 1, startTime: '10:00', durationMin: 120 }),
      makeAppt({ id: 2, startTime: '10:00', durationMin: 30 }),
      makeAppt({ id: 3, startTime: '10:30', durationMin: 30 }),
    ]);
    expect(lanes.get(1)).toEqual({ lane: 0, lanes: 2 });
    expect(lanes.get(2)).toEqual({ lane: 1, lanes: 2 });
    expect(lanes.get(3)).toEqual({ lane: 1, lanes: 2 });
  });

  it('three mutually overlapping citas → three lanes', () => {
    const lanes = assignOverlapLanes([
      makeAppt({ id: 1, startTime: '10:00', durationMin: 90 }),
      makeAppt({ id: 2, startTime: '10:15', durationMin: 90 }),
      makeAppt({ id: 3, startTime: '10:30', durationMin: 90 }),
    ]);
    expect([lanes.get(1), lanes.get(2), lanes.get(3)]).toEqual([
      { lane: 0, lanes: 3 },
      { lane: 1, lanes: 3 },
      { lane: 2, lanes: 3 },
    ]);
  });

  it('a later non-overlapping cita starts a new group with its own lane count', () => {
    const lanes = assignOverlapLanes([
      makeAppt({ id: 1, startTime: '10:00', durationMin: 60 }),
      makeAppt({ id: 2, startTime: '10:30', durationMin: 60 }),
      makeAppt({ id: 3, startTime: '14:00', durationMin: 60 }),
    ]);
    expect(lanes.get(2)).toEqual({ lane: 1, lanes: 2 });
    expect(lanes.get(3)).toEqual({ lane: 0, lanes: 1 });
  });
});
