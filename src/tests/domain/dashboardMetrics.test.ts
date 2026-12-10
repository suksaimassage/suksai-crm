/**
 * dashboardMetrics.test.ts
 *
 * Pure domain aggregation of the redesigned Dashboard (Fase 1). No mocks: the
 * real `resolveWorkingWindowsForDate` (OVERRIDE model) runs underneath.
 *
 * Vitest pins TZ = Europe/Madrid, so every fixture is built with LOCAL date
 * parts (`d(...)`) and especifico `fecha` is a UTC-midnight Date exactly like
 * the adapter's `new Date('YYYY-MM-DD')`.
 *
 * Calendar anchors used below (2026):
 *   - Wed 18 Mar 2026 (week Mon 16 → Sun 22)
 *   - Sun 29 Mar 2026: DST starts (23 h day)
 *   - Sun 25 Oct 2026: DST ends   (25 h day)
 */

import { describe, it, expect } from 'vitest';
import {
  addLocalDays,
  computeDashboardKpis,
  computeDensity,
  computeTeamToday,
  computeWeekSummary,
  DENSITY_FIRST_HOUR,
  DENSITY_LAST_HOUR,
  findNextCita,
  isBillable,
  isoWeekday,
  isReservation,
  localDayKey,
  MIN_FREE_GAP_MINUTES,
  PENDING_HORIZON_DAYS,
  resolveFetchWindow,
  resolvePeriodRanges,
  selectAgendaHoy,
  selectPendientes,
  selectUpcomingDays,
  startOfLocalDay,
} from '@domain/services/dashboardMetrics';
import type { IDashboardCita } from '@domain/services/dashboardMetrics';
import type { IHorarioTrabajo } from '@domain/models';
import type { TDiaSemana, TEstadoCita } from '@domain/types';

// ── Fixture helpers ───────────────────────────────────────────────────────────

const HOUR_MS = 3_600_000;

/** Local date (1-based month). */
function d(y: number, m: number, day: number, h = 0, min = 0): Date {
  return new Date(y, m - 1, day, h, min);
}

let nextCitaId = 1;

function cita(
  inicio: Date,
  minutes: number,
  overrides: Partial<IDashboardCita> = {},
): IDashboardCita {
  return {
    id: nextCitaId++,
    usuarioId: 1,
    clienteId: 1,
    inicio,
    fin: new Date(inicio.getTime() + minutes * 60_000),
    estado: 'confirmada',
    precio: null,
    servicioNombre: null,
    ...overrides,
  };
}

let nextHorarioId = 1;

function recurrente(
  usuarioId: number,
  diaSemana: TDiaSemana,
  horaInicio: string,
  horaFin: string,
  overrides: Partial<IHorarioTrabajo> = {},
): IHorarioTrabajo {
  return {
    id: nextHorarioId++,
    usuarioId,
    centroId: 10,
    tipo: 'recurrente',
    diaSemana,
    fecha: null,
    horaInicio,
    horaFin,
    activo: true,
    ...overrides,
  };
}

/** `fecha` = 'YYYY-MM-DD' → UTC-midnight Date, like SupabaseHorarioAdapter. */
function especifico(
  usuarioId: number,
  fecha: string,
  horaInicio: string,
  horaFin: string,
): IHorarioTrabajo {
  return {
    id: nextHorarioId++,
    usuarioId,
    centroId: 10,
    tipo: 'especifico',
    diaSemana: null,
    fecha: new Date(fecha),
    horaInicio,
    horaFin,
    activo: true,
  };
}

const WED = 3 as const;
/** Wed 18 Mar 2026, 12:00 local. */
const NOW = d(2026, 3, 18, 12);

// ════════════════════════════════════════════════════════════════════════════
// Local calendar helpers
// ════════════════════════════════════════════════════════════════════════════

describe('local calendar helpers', () => {
  it('startOfLocalDay returns local midnight of the same day', () => {
    expect(startOfLocalDay(d(2026, 3, 18, 23, 59))).toEqual(d(2026, 3, 18));
  });

  it('addLocalDays crosses month boundaries', () => {
    expect(addLocalDays(d(2026, 1, 31), 1)).toEqual(d(2026, 2, 1));
  });

  it('localDayKey zero-pads month and day without UTC shift', () => {
    // 00:30 local on 1 Mar is still 28 Feb in UTC.
    expect(localDayKey(d(2026, 3, 1, 0, 30))).toBe('2026-03-01');
  });

  it('isoWeekday maps Sunday to 7 and Monday to 1', () => {
    expect(isoWeekday(d(2026, 3, 22))).toBe(7);
    expect(isoWeekday(d(2026, 3, 16))).toBe(1);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Estado predicates
// ════════════════════════════════════════════════════════════════════════════

describe('isBillable / isReservation', () => {
  it.each<[TEstadoCita, boolean, boolean]>([
    ['sin_asignar', true, true],
    ['pendiente', true, true],
    ['confirmada', true, true],
    ['en_curso', true, true],
    ['completada', true, true],
    ['cancelada', false, false],
    ['no_presentado', false, true],
  ])('%s → billable=%s, reservation=%s', (estado, billable, reservation) => {
    expect(isBillable(estado)).toBe(billable);
    expect(isReservation(estado)).toBe(reservation);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// resolvePeriodRanges
// ════════════════════════════════════════════════════════════════════════════

describe('resolvePeriodRanges — hoy', () => {
  const ranges = resolvePeriodRanges('hoy', d(2026, 3, 18, 15, 30));

  it('current is today [00:00, tomorrow 00:00)', () => {
    expect(ranges.current.from).toEqual(d(2026, 3, 18));
    expect(ranges.current.to).toEqual(d(2026, 3, 19));
    expect(ranges.current.days).toEqual([d(2026, 3, 18)]);
  });

  it('previous is the same weekday last week', () => {
    expect(ranges.previous.from).toEqual(d(2026, 3, 11));
    expect(ranges.previous.to).toEqual(d(2026, 3, 12));
  });

  it('series is the last 7 days ending today', () => {
    expect(ranges.series).toHaveLength(7);
    expect(ranges.series[0]).toEqual(d(2026, 3, 12));
    expect(ranges.series[6]).toEqual(d(2026, 3, 18));
  });

  it('on the DST-start Sunday the day lasts 23 h but ends at next local midnight', () => {
    const dst = resolvePeriodRanges('hoy', d(2026, 3, 29, 12));
    expect(dst.current.to).toEqual(d(2026, 3, 30));
    expect(dst.current.to.getTime() - dst.current.from.getTime()).toBe(23 * HOUR_MS);
  });
});

describe('resolvePeriodRanges — semana', () => {
  it('a Wednesday resolves to Mon..Sun of its week and the previous Mon..Sun', () => {
    const r = resolvePeriodRanges('semana', d(2026, 3, 18, 9));
    expect(r.current.from).toEqual(d(2026, 3, 16));
    expect(r.current.to).toEqual(d(2026, 3, 23));
    expect(r.current.days).toHaveLength(7);
    expect(r.previous.from).toEqual(d(2026, 3, 9));
    expect(r.previous.to).toEqual(d(2026, 3, 16));
  });

  it('a Sunday belongs to the week that started the previous Monday', () => {
    const r = resolvePeriodRanges('semana', d(2026, 3, 22, 23, 59));
    expect(r.current.from).toEqual(d(2026, 3, 16));
  });

  it('a Monday at 00:00 starts its own week', () => {
    const r = resolvePeriodRanges('semana', d(2026, 3, 16));
    expect(r.current.from).toEqual(d(2026, 3, 16));
  });

  it('series is exactly the 7 days of the current week', () => {
    const r = resolvePeriodRanges('semana', NOW);
    expect(r.series).toEqual(r.current.days);
  });

  it('DST-start week (late March) keeps every day at local midnight and lasts 167 h', () => {
    const r = resolvePeriodRanges('semana', d(2026, 3, 29, 10));
    expect(r.current.from).toEqual(d(2026, 3, 23));
    expect(r.current.to).toEqual(d(2026, 3, 30));
    expect(r.current.days.every((day) => day.getHours() === 0)).toBe(true);
    expect(r.current.to.getTime() - r.current.from.getTime()).toBe(167 * HOUR_MS);
  });

  it('DST-end week (late October) keeps every day at local midnight and lasts 169 h', () => {
    const r = resolvePeriodRanges('semana', d(2026, 10, 25, 10));
    expect(r.current.from).toEqual(d(2026, 10, 19));
    expect(r.current.to).toEqual(d(2026, 10, 26));
    expect(r.current.days.every((day) => day.getHours() === 0)).toBe(true);
    expect(r.current.to.getTime() - r.current.from.getTime()).toBe(169 * HOUR_MS);
  });
});

describe('resolvePeriodRanges — mes', () => {
  it('March 2026 has 31 days and compares against February (28)', () => {
    const r = resolvePeriodRanges('mes', NOW);
    expect(r.current.from).toEqual(d(2026, 3, 1));
    expect(r.current.to).toEqual(d(2026, 4, 1));
    expect(r.current.days).toHaveLength(31);
    expect(r.previous.from).toEqual(d(2026, 2, 1));
    expect(r.previous.days).toHaveLength(28);
    expect(r.series).toHaveLength(31);
  });

  it('February 2024 (leap year) has 29 days', () => {
    const r = resolvePeriodRanges('mes', d(2024, 2, 10));
    expect(r.current.days).toHaveLength(29);
    expect(r.current.to).toEqual(d(2024, 3, 1));
  });

  it('January compares against the previous December', () => {
    const r = resolvePeriodRanges('mes', d(2026, 1, 15));
    expect(r.previous.from).toEqual(d(2025, 12, 1));
    expect(r.previous.to).toEqual(d(2026, 1, 1));
    expect(r.previous.days).toHaveLength(31);
  });

  it('April 2026 (30 days) compares against March (31)', () => {
    const r = resolvePeriodRanges('mes', d(2026, 4, 30, 23));
    expect(r.current.days).toHaveLength(30);
    expect(r.previous.days).toHaveLength(31);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// resolveFetchWindow
// ════════════════════════════════════════════════════════════════════════════

describe('resolveFetchWindow', () => {
  it('hoy: from last-week baseline to the end of the pending horizon', () => {
    const w = resolveFetchWindow('hoy', NOW);
    expect(w.from).toEqual(d(2026, 3, 11));
    expect(w.to).toEqual(addLocalDays(d(2026, 3, 18), PENDING_HORIZON_DAYS + 1));
    expect(w.to).toEqual(d(2026, 3, 26));
  });

  it('semana: from previous Monday; pending horizon outlasts the week', () => {
    const w = resolveFetchWindow('semana', NOW);
    expect(w.from).toEqual(d(2026, 3, 9));
    expect(w.to).toEqual(d(2026, 3, 26));
  });

  it('mes: from previous month start to end of month when it outlasts the horizon', () => {
    const w = resolveFetchWindow('mes', NOW);
    expect(w.from).toEqual(d(2026, 2, 1));
    expect(w.to).toEqual(d(2026, 4, 1));
  });

  it('mes near month end: the pending horizon spills into next month', () => {
    const w = resolveFetchWindow('mes', d(2026, 3, 28, 10));
    expect(w.to).toEqual(d(2026, 4, 5));
  });
});

// ════════════════════════════════════════════════════════════════════════════
// computeDashboardKpis
// ════════════════════════════════════════════════════════════════════════════

describe('computeDashboardKpis — counts and revenue', () => {
  // u1 Wed 10–14 (240 min), u2 Wed 10–12 (120 min) → 360 working minutes.
  const horarios = [recurrente(1, WED, '10:00', '14:00'), recurrente(2, WED, '10:00', '12:00')];
  const citas = [
    cita(d(2026, 3, 18, 10), 60, { usuarioId: 1, estado: 'confirmada', precio: 45 }),
    cita(d(2026, 3, 18, 11), 30, { usuarioId: 1, estado: 'cancelada', precio: 50 }),
    cita(d(2026, 3, 18, 10), 60, { usuarioId: 2, estado: 'no_presentado', precio: 30 }),
    cita(d(2026, 3, 18, 11), 60, { usuarioId: 2, estado: 'completada', precio: null }),
    cita(d(2026, 3, 18, 12), 45, { usuarioId: 1, estado: 'pendiente', precio: 20.25 }),
    // Baseline: Wed 11 Mar.
    cita(d(2026, 3, 11, 10), 120, { usuarioId: 1, estado: 'confirmada', precio: 60 }),
  ];
  const kpis = computeDashboardKpis(citas, horarios, 'hoy', NOW);

  it('reservas counts every estado except cancelada', () => {
    expect(kpis.reservas.value).toBe(4);
    expect(kpis.reservas.previous).toBe(1);
  });

  it('ingresos excludes cancelada/no_presentado, treats null precio as 0 and rounds to 1 decimal', () => {
    expect(kpis.ingresos.value).toBe(65.3);
    expect(kpis.ingresos.previous).toBe(60);
  });

  it('completadas counts only completada', () => {
    expect(kpis.completadas.value).toBe(1);
    expect(kpis.completadas.previous).toBe(0);
  });

  it('ocupacion = billable booked minutes / working minutes (165 / 360 → 46 %)', () => {
    expect(kpis.ocupacion.value).toBe(46);
    // Baseline: 120 / 360 → 33 %.
    expect(kpis.ocupacion.previous).toBe(33);
  });

  it('hoy series has 7 points ending today with that day values', () => {
    expect(kpis.reservas.series).toHaveLength(7);
    const last = kpis.reservas.series[6];
    expect(last.date).toEqual(d(2026, 3, 18));
    expect(last.value).toBe(4);
    expect(kpis.ingresos.series[6]?.value).toBe(65.3);
    expect(kpis.ocupacion.series[6]?.value).toBe(46);
    expect(kpis.completadas.series[6]?.value).toBe(1);
  });

  it('series excludes the baseline day (11 Mar is 7 days back)', () => {
    expect(kpis.reservas.series[0]?.date).toEqual(d(2026, 3, 12));
    expect(kpis.reservas.series.every((p) => p.value === 0 || p.date.getDate() === 18)).toBe(true);
  });
});

describe('computeDashboardKpis — occupancy rules', () => {
  it('caps booked minutes per therapist/day at their working minutes', () => {
    // u1 works 60, books 180; u2 works 60, books 0 → (60 + 0) / 120 = 50 %.
    const horarios = [recurrente(1, WED, '10:00', '11:00'), recurrente(2, WED, '10:00', '11:00')];
    const citas = [cita(d(2026, 3, 18, 9), 180, { usuarioId: 1 })];
    expect(computeDashboardKpis(citas, horarios, 'hoy', NOW).ocupacion.value).toBe(50);
  });

  it('never exceeds 100 %', () => {
    const horarios = [recurrente(1, WED, '10:00', '11:00')];
    const citas = [cita(d(2026, 3, 18, 10), 240, { usuarioId: 1 })];
    expect(computeDashboardKpis(citas, horarios, 'hoy', NOW).ocupacion.value).toBe(100);
  });

  it('a therapist without schedule adds neither booked nor working minutes', () => {
    const horarios = [recurrente(1, WED, '10:00', '11:00')];
    const citas = [
      cita(d(2026, 3, 18, 10), 30, { usuarioId: 1 }),
      cita(d(2026, 3, 18, 10), 60, { usuarioId: 3 }),
    ];
    expect(computeDashboardKpis(citas, horarios, 'hoy', NOW).ocupacion.value).toBe(50);
  });

  it('a cita without therapist does not count toward occupancy (but is a reserva)', () => {
    const horarios = [recurrente(1, WED, '10:00', '11:00')];
    const citas = [cita(d(2026, 3, 18, 10), 60, { usuarioId: null, estado: 'sin_asignar' })];
    const kpis = computeDashboardKpis(citas, horarios, 'hoy', NOW);
    expect(kpis.ocupacion.value).toBe(0);
    expect(kpis.reservas.value).toBe(1);
  });

  it('zero working minutes → 0 % even with citas', () => {
    const citas = [cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 })];
    expect(computeDashboardKpis(citas, [], 'hoy', NOW).ocupacion.value).toBe(0);
  });

  it('especifico REPLACES recurrente on its date (OVERRIDE model)', () => {
    // Recurrente Wed 10–14 (240) is overridden on 18 Mar by especifico 10–11 (60).
    const horarios = [
      recurrente(1, WED, '10:00', '14:00'),
      especifico(1, '2026-03-18', '10:00', '11:00'),
    ];
    const citas = [
      cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 }),
      cita(d(2026, 3, 11, 10), 60, { usuarioId: 1 }),
    ];
    const kpis = computeDashboardKpis(citas, horarios, 'hoy', NOW);
    expect(kpis.ocupacion.value).toBe(100);
    // 11 Mar has no especifico → recurrente applies: 60 / 240 = 25 %.
    expect(kpis.ocupacion.previous).toBe(25);
  });

  it('split especifico shifts on the same date add up', () => {
    const horarios = [
      especifico(1, '2026-03-18', '10:00', '11:00'),
      especifico(1, '2026-03-18', '16:00', '17:00'),
    ];
    const citas = [cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 })];
    expect(computeDashboardKpis(citas, horarios, 'hoy', NOW).ocupacion.value).toBe(50);
  });

  it('inactive schedules are ignored', () => {
    const horarios = [recurrente(1, WED, '10:00', '14:00', { activo: false })];
    const citas = [cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 })];
    expect(computeDashboardKpis(citas, horarios, 'hoy', NOW).ocupacion.value).toBe(0);
  });

  it('an inverted window counts as zero working minutes', () => {
    const horarios = [recurrente(1, WED, '14:00', '10:00')];
    const citas = [cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 })];
    expect(computeDashboardKpis(citas, horarios, 'hoy', NOW).ocupacion.value).toBe(0);
  });

  it('accepts HH:MM:SS and bare HH clock strings', () => {
    // 10:00:00–10:30:00 (30) + bare '11'–'12' (60) = 90 working; 45 booked → 50 %.
    const horarios = [
      especifico(1, '2026-03-18', '10:00:00', '10:30:00'),
      especifico(1, '2026-03-18', '11', '12'),
    ];
    const citas = [cita(d(2026, 3, 18, 10), 45, { usuarioId: 1 })];
    expect(computeDashboardKpis(citas, horarios, 'hoy', NOW).ocupacion.value).toBe(50);
  });

  it('a cita ending before it starts books 0 minutes', () => {
    const horarios = [recurrente(1, WED, '10:00', '11:00')];
    const bad: IDashboardCita = {
      ...cita(d(2026, 3, 18, 10), 0, { usuarioId: 1 }),
      fin: d(2026, 3, 18, 9),
    };
    expect(computeDashboardKpis([bad], horarios, 'hoy', NOW).ocupacion.value).toBe(0);
  });
});

describe('computeDashboardKpis — series lengths', () => {
  it('semana series has 7 points (Mon..Sun)', () => {
    const kpis = computeDashboardKpis([], [], 'semana', NOW);
    expect(kpis.reservas.series).toHaveLength(7);
    expect(kpis.reservas.series[0]?.date).toEqual(d(2026, 3, 16));
    expect(kpis.ocupacion.series[6]?.date).toEqual(d(2026, 3, 22));
  });

  it('mes series has one point per day of the month', () => {
    const kpis = computeDashboardKpis([], [], 'mes', d(2026, 2, 10));
    expect(kpis.ingresos.series).toHaveLength(28);
    expect(kpis.completadas.series).toHaveLength(28);
  });

  it('semana aggregates every day of the week', () => {
    const citas = [
      cita(d(2026, 3, 16, 10), 60, { precio: 10 }),
      cita(d(2026, 3, 22, 10), 60, { precio: 15 }),
      cita(d(2026, 3, 23, 10), 60, { precio: 99 }), // next week
    ];
    const kpis = computeDashboardKpis(citas, [], 'semana', NOW);
    expect(kpis.reservas.value).toBe(2);
    expect(kpis.ingresos.value).toBe(25);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// computeDensity
// ════════════════════════════════════════════════════════════════════════════

describe('computeDensity', () => {
  const week = { from: d(2026, 3, 16), to: d(2026, 3, 23) };

  it('returns all 84 cells (7 weekdays × hours 9–20) in weekday/hour order', () => {
    const r = computeDensity([], week);
    expect(r.cells).toHaveLength(7 * (DENSITY_LAST_HOUR - DENSITY_FIRST_HOUR + 1));
    expect(r.cells).toHaveLength(84);
    expect(r.cells[0]).toEqual({ weekday: 1, hour: 9, value: 0 });
    expect(r.cells[83]).toEqual({ weekday: 7, hour: 20, value: 0 });
  });

  it('empty range → max 0 and no peak', () => {
    const r = computeDensity([], week);
    expect(r.max).toBe(0);
    expect(r.peak).toBeNull();
  });

  it('counts by LOCAL weekday and start hour', () => {
    const r = computeDensity(
      [
        // 09:15 local Monday = 08:15 UTC: must land in hour 9.
        cita(d(2026, 3, 16, 9, 15), 60),
        cita(d(2026, 3, 16, 9, 30), 60, { estado: 'pendiente' }),
        cita(d(2026, 3, 18, 20, 59), 30, { estado: 'completada' }),
        cita(d(2026, 3, 22, 10), 60),
      ],
      week,
    );
    const at = (weekday: number, hour: number): number | undefined =>
      r.cells.find((c) => c.weekday === weekday && c.hour === hour)?.value;
    expect(at(1, 9)).toBe(2);
    expect(at(3, 20)).toBe(1);
    expect(at(7, 10)).toBe(1);
    expect(r.max).toBe(2);
    expect(r.peak).toEqual({ weekday: 1, hour: 9, value: 2 });
  });

  it('ignores hours outside 9–20', () => {
    const r = computeDensity([cita(d(2026, 3, 16, 8, 59), 60), cita(d(2026, 3, 16, 21), 60)], week);
    expect(r.max).toBe(0);
  });

  it('ignores non-billable citas', () => {
    const r = computeDensity(
      [
        cita(d(2026, 3, 17, 10), 60, { estado: 'cancelada' }),
        cita(d(2026, 3, 17, 11), 60, { estado: 'no_presentado' }),
      ],
      week,
    );
    expect(r.max).toBe(0);
  });

  it('ignores citas outside the half-open range', () => {
    const r = computeDensity([cita(d(2026, 3, 23, 10), 60), cita(d(2026, 3, 15, 10), 60)], week);
    expect(r.max).toBe(0);
  });

  it('on a tie the peak keeps the earliest weekday', () => {
    const r = computeDensity([cita(d(2026, 3, 17, 15), 60), cita(d(2026, 3, 16, 18), 60)], week);
    expect(r.peak).toEqual({ weekday: 1, hour: 18, value: 1 });
  });

  it('on a tie within the same weekday the peak keeps the earliest hour', () => {
    const r = computeDensity([cita(d(2026, 3, 18, 12), 60), cita(d(2026, 3, 18, 10), 60)], week);
    expect(r.peak).toEqual({ weekday: 3, hour: 10, value: 1 });
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Today selectors
// ════════════════════════════════════════════════════════════════════════════

describe('selectAgendaHoy', () => {
  it("returns today's non-cancelled citas sorted by start time", () => {
    const at12 = cita(d(2026, 3, 18, 12), 60);
    const at09 = cita(d(2026, 3, 18, 9), 60, { estado: 'pendiente' });
    const midnight = cita(d(2026, 3, 18), 60, { estado: 'no_presentado' });
    const result = selectAgendaHoy(
      [
        at12,
        cita(d(2026, 3, 18, 10), 60, { estado: 'cancelada' }),
        at09,
        cita(d(2026, 3, 17, 23, 59), 60),
        cita(d(2026, 3, 19), 60),
        midnight,
      ],
      NOW,
    );
    expect(result).toEqual([midnight, at09, at12]);
  });

  it('preserves the caller element type (extra fields kept)', () => {
    const view = { ...cita(d(2026, 3, 18, 10), 60), clienteNombre: 'Ana' };
    expect(selectAgendaHoy([view], NOW)[0]?.clienteNombre).toBe('Ana');
  });
});

describe('selectPendientes', () => {
  const now = d(2026, 3, 18, 15);

  it('includes pendientes from today 00:00 through the end of today + 7 days, sorted', () => {
    const earlyToday = cita(d(2026, 3, 18, 8), 60, { estado: 'pendiente' });
    const lastMinute = cita(d(2026, 3, 25, 23, 59), 60, { estado: 'pendiente' });
    const mid = cita(d(2026, 3, 20, 10), 60, { estado: 'pendiente' });
    const result = selectPendientes(
      [
        lastMinute,
        cita(d(2026, 3, 26), 60, { estado: 'pendiente' }),
        mid,
        cita(d(2026, 3, 17, 23, 59), 60, { estado: 'pendiente' }),
        earlyToday,
      ],
      now,
    );
    expect(result).toEqual([earlyToday, mid, lastMinute]);
  });

  it('excludes every estado other than pendiente', () => {
    const result = selectPendientes(
      [
        cita(d(2026, 3, 19, 10), 60, { estado: 'confirmada' }),
        cita(d(2026, 3, 19, 11), 60, { estado: 'sin_asignar' }),
      ],
      now,
    );
    expect(result).toEqual([]);
  });
});

describe('findNextCita', () => {
  it('returns the earliest pendiente/confirmada cita that starts after now', () => {
    const p13 = cita(d(2026, 3, 18, 13), 60, { estado: 'pendiente' });
    const result = findNextCita(
      [
        cita(d(2026, 3, 18, 11), 60, { estado: 'pendiente' }),
        cita(d(2026, 3, 18, 15), 60, { estado: 'confirmada' }),
        p13,
        cita(d(2026, 3, 18, 12, 30), 60, { estado: 'en_curso' }),
        cita(d(2026, 3, 18, 12, 10), 60, { estado: 'cancelada' }),
      ],
      NOW,
    );
    expect(result).toBe(p13);
  });

  it('keeps the earlier candidate when a later one comes after it in the input', () => {
    const first = cita(d(2026, 3, 18, 13), 60);
    expect(findNextCita([first, cita(d(2026, 3, 18, 15), 60)], NOW)).toBe(first);
  });

  it('a cita starting exactly at now is not "next"', () => {
    expect(findNextCita([cita(NOW, 60)], NOW)).toBeNull();
  });

  it('looks beyond today', () => {
    const later = cita(d(2026, 3, 21, 10), 60);
    expect(findNextCita([later], NOW)).toBe(later);
  });

  it('returns null with no candidates', () => {
    expect(findNextCita([], NOW)).toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// computeTeamToday
// ════════════════════════════════════════════════════════════════════════════

describe('computeTeamToday — members and occupancy', () => {
  const morning = d(2026, 3, 18, 8);

  it('includes therapists with schedule today and therapists with a billable cita today', () => {
    const team = computeTeamToday(
      [
        cita(d(2026, 3, 18, 10), 60, { usuarioId: 9 }),
        cita(d(2026, 3, 18, 10), 60, { usuarioId: 6, estado: 'cancelada' }),
        cita(d(2026, 3, 18, 10), 60, { usuarioId: null }),
        cita(d(2026, 3, 19, 10), 60, { usuarioId: 7 }),
      ],
      [recurrente(1, WED, '10:00', '14:00'), recurrente(2, 4, '10:00', '14:00')],
      morning,
    );
    expect(team.map((m) => m.usuarioId).sort()).toEqual([1, 9]);
  });

  it('a therapist with citas but no schedule has 0 working minutes, 0 % and no free gap', () => {
    const [member] = computeTeamToday(
      [cita(d(2026, 3, 18, 10), 60, { usuarioId: 9 })],
      [],
      morning,
    );
    expect(member).toEqual({
      usuarioId: 9,
      citas: 1,
      bookedMinutes: 60,
      workingMinutes: 0,
      ocupacion: 0,
      nextFree: null,
    });
  });

  it('occupancy = booked / working minutes, rounded', () => {
    const [member] = computeTeamToday(
      [
        cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 }),
        cita(d(2026, 3, 18, 12), 45, { usuarioId: 1 }),
      ],
      [recurrente(1, WED, '10:00', '14:00')],
      morning,
    );
    expect(member.citas).toBe(2);
    expect(member.bookedMinutes).toBe(105);
    expect(member.workingMinutes).toBe(240);
    expect(member.ocupacion).toBe(44);
  });

  it('occupancy is capped at 100 % when booked exceeds working', () => {
    const [member] = computeTeamToday(
      [cita(d(2026, 3, 18, 9), 180, { usuarioId: 1 })],
      [recurrente(1, WED, '10:00', '11:00')],
      morning,
    );
    expect(member.bookedMinutes).toBe(180);
    expect(member.ocupacion).toBe(100);
  });

  it('sorts by occupancy desc, then usuarioId asc', () => {
    const team = computeTeamToday(
      [
        cita(d(2026, 3, 18, 10), 60, { usuarioId: 3 }),
        cita(d(2026, 3, 18, 10), 30, { usuarioId: 2 }),
      ],
      [
        recurrente(1, WED, '10:00', '11:00'),
        recurrente(2, WED, '10:00', '11:00'),
        recurrente(3, WED, '10:00', '11:00'),
        recurrente(4, WED, '10:00', '11:00'),
      ],
      morning,
    );
    expect(team.map((m) => [m.usuarioId, m.ocupacion])).toEqual([
      [3, 100],
      [2, 50],
      [1, 0],
      [4, 0],
    ]);
  });
});

describe('computeTeamToday — nextFree', () => {
  const morning = d(2026, 3, 18, 8);
  const gapOf = (
    citas: readonly IDashboardCita[],
    horarios: readonly IHorarioTrabajo[],
    now: Date,
    minGap?: number,
  ): { from: Date; to: Date } | null =>
    computeTeamToday(citas, horarios, now, minGap).find((m) => m.usuarioId === 1)?.nextFree ?? null;

  it('uses MIN_FREE_GAP_MINUTES = 30 by default', () => {
    expect(MIN_FREE_GAP_MINUTES).toBe(30);
  });

  it('gap before the first cita', () => {
    expect(
      gapOf(
        [cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 })],
        [recurrente(1, WED, '09:00', '13:00')],
        morning,
      ),
    ).toEqual({ from: d(2026, 3, 18, 9), to: d(2026, 3, 18, 10) });
  });

  it('gap between citas (exactly the minimum length is accepted)', () => {
    expect(
      gapOf(
        [
          cita(d(2026, 3, 18, 9), 60, { usuarioId: 1 }),
          cita(d(2026, 3, 18, 10, 30), 90, { usuarioId: 1 }),
        ],
        [recurrente(1, WED, '09:00', '12:00')],
        morning,
      ),
    ).toEqual({ from: d(2026, 3, 18, 10), to: d(2026, 3, 18, 10, 30) });
  });

  it('a gap shorter than 30 min is skipped; next gap runs until window end', () => {
    expect(
      gapOf(
        [
          cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 }),
          cita(d(2026, 3, 18, 11, 15), 45, { usuarioId: 1 }),
        ],
        [recurrente(1, WED, '10:00', '14:00')],
        morning,
      ),
    ).toEqual({ from: d(2026, 3, 18, 12), to: d(2026, 3, 18, 14) });
  });

  it('a custom minGapMinutes accepts the shorter gap', () => {
    expect(
      gapOf(
        [
          cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 }),
          cita(d(2026, 3, 18, 11, 15), 45, { usuarioId: 1 }),
        ],
        [recurrente(1, WED, '10:00', '14:00')],
        morning,
        10,
      ),
    ).toEqual({ from: d(2026, 3, 18, 11), to: d(2026, 3, 18, 11, 15) });
  });

  it('split shifts: a fully booked first window falls through to the second one', () => {
    expect(
      gapOf(
        [cita(d(2026, 3, 18, 9), 60, { usuarioId: 1 })],
        [
          especifico(1, '2026-03-18', '16:00', '18:00'),
          especifico(1, '2026-03-18', '09:00', '10:00'),
        ],
        morning,
      ),
    ).toEqual({ from: d(2026, 3, 18, 16), to: d(2026, 3, 18, 18) });
  });

  it('none when the whole schedule is booked', () => {
    expect(
      gapOf(
        [cita(d(2026, 3, 18, 9), 60, { usuarioId: 1 })],
        [recurrente(1, WED, '09:00', '10:00')],
        morning,
      ),
    ).toBeNull();
  });

  it('starts from now: a cita already running pushes the gap to its end', () => {
    expect(
      gapOf(
        [cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 })],
        [recurrente(1, WED, '09:00', '13:00')],
        d(2026, 3, 18, 10, 20),
      ),
    ).toEqual({ from: d(2026, 3, 18, 11), to: d(2026, 3, 18, 13) });
  });

  it('starts from now: free time between now and the next cita', () => {
    expect(
      gapOf(
        [cita(d(2026, 3, 18, 10), 60, { usuarioId: 1 })],
        [recurrente(1, WED, '09:00', '13:00')],
        d(2026, 3, 18, 9, 10),
      ),
    ).toEqual({ from: d(2026, 3, 18, 9, 10), to: d(2026, 3, 18, 10) });
  });

  it('ignores citas that already ended and citas outside the window', () => {
    expect(
      gapOf(
        [
          cita(d(2026, 3, 18, 9), 30, { usuarioId: 1 }),
          cita(d(2026, 3, 18, 15), 60, { usuarioId: 1 }),
        ],
        [recurrente(1, WED, '09:00', '13:00')],
        d(2026, 3, 18, 11),
      ),
    ).toEqual({ from: d(2026, 3, 18, 11), to: d(2026, 3, 18, 13) });
  });

  it('none once the working window is over', () => {
    expect(gapOf([], [recurrente(1, WED, '09:00', '13:00')], d(2026, 3, 18, 12, 45))).toBeNull();
  });

  it('an inverted window yields no free gap (and no working minutes)', () => {
    const team = computeTeamToday(
      [cita(d(2026, 3, 18, 10), 30, { usuarioId: 1 })],
      [recurrente(1, WED, '14:00', '10:00')],
      morning,
    );
    expect(team[0]?.workingMinutes).toBe(0);
    expect(team[0]?.nextFree).toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// computeWeekSummary
// ════════════════════════════════════════════════════════════════════════════

describe('computeWeekSummary', () => {
  it('summarises the current Mon..Sun week', () => {
    const summary = computeWeekSummary(
      [
        cita(d(2026, 3, 16, 10), 60, { estado: 'completada', servicioNombre: 'Thai' }),
        cita(d(2026, 3, 17, 10), 90, { estado: 'confirmada', servicioNombre: 'Thai' }),
        cita(d(2026, 3, 18, 10), 30, { estado: 'pendiente', servicioNombre: 'Pies' }),
        cita(d(2026, 3, 19, 10), 60, { estado: 'cancelada', servicioNombre: 'Pies' }),
        cita(d(2026, 3, 20, 10), 60, { estado: 'no_presentado', servicioNombre: 'Pies' }),
        cita(d(2026, 3, 21, 10), 45, { estado: 'confirmada', servicioNombre: null }),
        cita(d(2026, 3, 15, 10), 60, { servicioNombre: 'Pies' }), // previous week
        cita(d(2026, 3, 23, 10), 60, { servicioNombre: 'Pies' }), // next week
      ],
      NOW,
    );
    expect(summary).toEqual({
      citas: 5,
      completadas: 1,
      minutosEnSala: 60 + 90 + 30 + 45,
      servicioTop: 'Thai',
    });
  });

  it('a Sunday "now" still uses the week that began on Monday', () => {
    const summary = computeWeekSummary([cita(d(2026, 3, 16, 10), 60)], d(2026, 3, 22, 20));
    expect(summary.citas).toBe(1);
  });

  it('servicioTop ties resolve alphabetically (later insertion wins when it sorts first)', () => {
    const summary = computeWeekSummary(
      [
        cita(d(2026, 3, 16, 10), 60, { servicioNombre: 'Thai' }),
        cita(d(2026, 3, 17, 10), 60, { servicioNombre: 'Aromaterapia' }),
      ],
      NOW,
    );
    expect(summary.servicioTop).toBe('Aromaterapia');
  });

  it('servicioTop ties resolve alphabetically (earlier insertion kept when it sorts first)', () => {
    const summary = computeWeekSummary(
      [
        cita(d(2026, 3, 16, 10), 60, { servicioNombre: 'Aromaterapia' }),
        cita(d(2026, 3, 17, 10), 60, { servicioNombre: 'Thai' }),
      ],
      NOW,
    );
    expect(summary.servicioTop).toBe('Aromaterapia');
  });

  it('empty week → zeros and no top service', () => {
    expect(computeWeekSummary([], NOW)).toEqual({
      citas: 0,
      completadas: 0,
      minutosEnSala: 0,
      servicioTop: null,
    });
  });
});

// ════════════════════════════════════════════════════════════════════════════
// selectUpcomingDays
// ════════════════════════════════════════════════════════════════════════════

describe('selectUpcomingDays', () => {
  const late = cita(d(2026, 3, 19, 17), 60);
  const early = cita(d(2026, 3, 19, 9), 60);
  const days = selectUpcomingDays(
    [
      late,
      cita(d(2026, 3, 18, 18), 60), // today: excluded
      early,
      cita(d(2026, 3, 21, 10), 60, { estado: 'cancelada' }),
      cita(d(2026, 3, 24, 10), 60), // beyond 5 days
    ],
    NOW,
    5,
  );

  it('returns dayCount days starting tomorrow', () => {
    expect(days.map((x) => x.date)).toEqual([
      d(2026, 3, 19),
      d(2026, 3, 20),
      d(2026, 3, 21),
      d(2026, 3, 22),
      d(2026, 3, 23),
    ]);
  });

  it('sorts each day citas by start time', () => {
    expect(days[0]?.citas).toEqual([early, late]);
  });

  it('keeps empty days and excludes cancelled citas', () => {
    expect(days[1]?.citas).toEqual([]);
    expect(days[2]?.citas).toEqual([]);
  });
});
