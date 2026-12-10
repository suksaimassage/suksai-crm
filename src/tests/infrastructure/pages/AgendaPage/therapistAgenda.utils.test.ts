/**
 * therapistAgenda.utils.test.ts
 *
 * Pure helpers of the masajista agenda (redesign Fase 2). No mocks: the domain
 * predicates (`isReservation` / `isBillable`) run for real. Suite TZ is pinned to
 * Europe/Madrid (vite.config.ts) so the local-date cases exercise a non-UTC zone.
 */

import { describe, it, expect } from 'vitest';
import {
  WEEK_TONES,
  addDaysToKey,
  dateFromKey,
  formatSpan,
  isActiveCita,
  isCitaRow,
  isVisibleCita,
  isTerminalEstado,
  localKey,
  minutesInRoom,
  minutesOfDay,
  minutesToTime,
  mostFrequentSala,
  mostFrequentService,
  scheduleBreaks,
  shiftSpan,
  shortClientName,
  timeToMinutes,
  trimSeconds,
  weekToneOf,
  windowsToSpans,
} from '@infra/pages/AgendaPage/components/therapist/therapistAgenda.utils';
import type { TEstadoCita } from '@domain/types';
import { makeAppt } from '../../../fixtures/therapistAgenda.fixtures';

// ── Clock ────────────────────────────────────────────────────────────────────

describe('timeToMinutes', () => {
  it.each([
    ['00:00', 0],
    ['10:30', 630],
    ['23:59', 1439],
    ['09:05:00', 545],
  ])('parses %s → %i', (input, expected) => {
    expect(timeToMinutes(input)).toBe(expected);
  });

  it.each([['abc'], ['10'], ['xx:30'], ['']])('returns 0 for malformed input %j', (input) => {
    expect(timeToMinutes(input)).toBe(0);
  });
});

describe('minutesToTime', () => {
  it.each([
    [0, '00:00'],
    [545, '09:05'],
    [1439, '23:59'],
  ])('formats %i → %s', (input, expected) => {
    expect(minutesToTime(input)).toBe(expected);
  });

  it('wraps past midnight (1440 → 00:00)', () => {
    expect(minutesToTime(1440)).toBe('00:00');
  });

  it('clamps negative values to 00:00', () => {
    expect(minutesToTime(-15)).toBe('00:00');
  });

  it('rounds fractional minutes', () => {
    expect(minutesToTime(89.6)).toBe('01:30');
  });
});

describe('trimSeconds', () => {
  it('drops the seconds of a Postgres time', () => {
    expect(trimSeconds('14:00:00')).toBe('14:00');
  });

  it('leaves an HH:MM string unchanged', () => {
    expect(trimSeconds('09:30')).toBe('09:30');
  });
});

describe('minutesOfDay', () => {
  it('counts local minutes since midnight', () => {
    expect(minutesOfDay(new Date(2026, 11, 6, 9, 45))).toBe(585);
  });

  it('is 0 at local midnight', () => {
    expect(minutesOfDay(new Date(2026, 11, 6, 0, 0))).toBe(0);
  });
});

describe('localKey', () => {
  it('builds YYYY-MM-DD from local date parts', () => {
    expect(localKey(new Date(2026, 11, 6, 15, 0))).toBe('2026-12-06');
  });

  it('keeps the LOCAL day just after midnight (toISOString would give the previous day)', () => {
    const d = new Date(2026, 0, 1, 0, 30); // 00:30 Madrid = 23:30 UTC on Dec 31
    expect(localKey(d)).toBe('2026-01-01');
  });

  it('zero-pads month and day', () => {
    expect(localKey(new Date(2026, 2, 5))).toBe('2026-03-05');
  });
});

describe('dateFromKey', () => {
  it('returns local midnight of the key', () => {
    const d = dateFromKey('2026-12-06');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2026, 11, 6, 0, 0,
    ]);
  });

  it('round-trips through localKey', () => {
    expect(localKey(dateFromKey('2026-02-28'))).toBe('2026-02-28');
  });
});

describe('addDaysToKey', () => {
  it.each([
    ['2026-11-30', 7, '2026-12-07'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-12-06', 0, '2026-12-06'],
  ])('%s + %i → %s', (key, days, expected) => {
    expect(addDaysToKey(key, days)).toBe(expected);
  });

  it('is DST-safe across the spring-forward night (29 Mar 2026)', () => {
    expect(addDaysToKey('2026-03-28', 2)).toBe('2026-03-30');
  });

  it('is DST-safe across the fall-back night (25 Oct 2026)', () => {
    expect(addDaysToKey('2026-10-24', 2)).toBe('2026-10-26');
  });
});

// ── Cita classification ──────────────────────────────────────────────────────

describe('isCitaRow', () => {
  it('is true for a real cita', () => {
    expect(isCitaRow(makeAppt({ evtVariant: 'jungle' }))).toBe(true);
  });

  it.each([['break'], ['sand']] as const)('is false for a %s placeholder row', (variant) => {
    expect(isCitaRow(makeAppt({ evtVariant: variant }))).toBe(false);
  });
});

describe('isActiveCita', () => {
  it.each<[TEstadoCita, boolean]>([
    ['sin_asignar', true],
    ['pendiente', true],
    ['confirmada', true],
    ['en_curso', true],
    ['completada', true],
    ['no_presentado', false],
    ['cancelada', false],
  ])('estado %s → %s', (estado, expected) => {
    expect(isActiveCita(makeAppt({ estado }))).toBe(expected);
  });

  it('is false for a break row even if its estado is a reservation', () => {
    expect(isActiveCita(makeAppt({ evtVariant: 'break', estado: 'confirmada' }))).toBe(false);
  });
});

describe('isVisibleCita', () => {
  it.each<[TEstadoCita, boolean]>([
    ['pendiente', true],
    ['completada', true],
    ['no_presentado', true],
    ['cancelada', false],
  ])('estado %s → %s', (estado, expected) => {
    expect(isVisibleCita(makeAppt({ estado }))).toBe(expected);
  });

  it('is false for a break row', () => {
    expect(isVisibleCita(makeAppt({ evtVariant: 'break', estado: 'confirmada' }))).toBe(false);
  });
});

describe('isTerminalEstado', () => {
  it.each<[TEstadoCita, boolean]>([
    ['completada', true],
    ['cancelada', true],
    ['no_presentado', true],
    ['sin_asignar', false],
    ['pendiente', false],
    ['confirmada', false],
    ['en_curso', false],
  ])('estado %s → %s', (estado, expected) => {
    expect(isTerminalEstado(estado)).toBe(expected);
  });
});

describe('minutesInRoom', () => {
  it('returns 0 for no rows', () => {
    expect(minutesInRoom([])).toBe(0);
  });

  it('sums durations of billable citas only', () => {
    const rows = [
      makeAppt({ id: 1, durationMin: 60, estado: 'completada' }),
      makeAppt({ id: 2, durationMin: 45, estado: 'confirmada' }),
      makeAppt({ id: 3, durationMin: 90, estado: 'cancelada' }),
      makeAppt({ id: 4, durationMin: 30, estado: 'no_presentado' }),
      makeAppt({ id: 5, durationMin: 60, evtVariant: 'break' }),
      makeAppt({ id: 6, durationMin: 120, evtVariant: 'sand' }),
    ];
    expect(minutesInRoom(rows)).toBe(105);
  });
});

describe('mostFrequentService', () => {
  it('returns null when there is no billable cita', () => {
    expect(mostFrequentService([makeAppt({ estado: 'cancelada' })])).toBeNull();
  });

  it('returns null for an empty list', () => {
    expect(mostFrequentService([])).toBeNull();
  });

  it('returns the most frequent service', () => {
    const rows = [
      makeAppt({ id: 1, serviceName: 'Reflexología' }),
      makeAppt({ id: 2, serviceName: 'Masaje Tradicional' }),
      makeAppt({ id: 3, serviceName: 'Masaje Tradicional' }),
    ];
    expect(mostFrequentService(rows)).toBe('Masaje Tradicional');
  });

  it('breaks ties alphabetically regardless of input order', () => {
    const rows = [
      makeAppt({ id: 1, serviceName: 'Ritual' }),
      makeAppt({ id: 2, serviceName: 'Aromaterapia' }),
    ];
    expect(mostFrequentService(rows)).toBe('Aromaterapia');
  });

  it('ignores no-shows, cancelled citas and placeholder rows', () => {
    const rows = [
      makeAppt({ id: 1, serviceName: 'Pies', estado: 'no_presentado' }),
      makeAppt({ id: 2, serviceName: 'Pies', estado: 'cancelada' }),
      makeAppt({ id: 3, serviceName: 'Pies', evtVariant: 'break' }),
      makeAppt({ id: 5, serviceName: 'Pies', evtVariant: 'sand' }),
      makeAppt({ id: 4, serviceName: 'Espalda' }),
    ];
    expect(mostFrequentService(rows)).toBe('Espalda');
  });
});

describe('mostFrequentSala', () => {
  it('returns null when no cita has a sala', () => {
    expect(
      mostFrequentSala([makeAppt({ sala: null }), makeAppt({ id: 2, sala: '  ' })]),
    ).toBeNull();
  });

  it('returns the most used sala', () => {
    const rows = [
      makeAppt({ id: 1, sala: 'Sala Bambú' }),
      makeAppt({ id: 2, sala: 'Sala Loto' }),
      makeAppt({ id: 3, sala: 'Sala Loto' }),
    ];
    expect(mostFrequentSala(rows)).toBe('Sala Loto');
  });

  it('does not count cancelled citas', () => {
    const rows = [
      makeAppt({ id: 1, sala: 'Sala Bambú' }),
      makeAppt({ id: 2, sala: 'Sala Loto', estado: 'cancelada' }),
      makeAppt({ id: 3, sala: 'Sala Loto', estado: 'cancelada' }),
    ];
    expect(mostFrequentSala(rows)).toBe('Sala Bambú');
  });

  it('breaks ties alphabetically', () => {
    const rows = [makeAppt({ id: 1, sala: 'Sala Loto' }), makeAppt({ id: 2, sala: 'Sala Bambú' })];
    expect(mostFrequentSala(rows)).toBe('Sala Bambú');
  });
});

describe('shortClientName', () => {
  it.each([
    [null, '—'],
    ['', '—'],
    ['   ', '—'],
    ['Nuria', 'Nuria'],
    ['Nuria Demo', 'Nuria D.'],
    ['Nuria demo López', 'Nuria D.'],
    ['  ana   maría  ', 'ana M.'],
  ])('%j → %s', (input, expected) => {
    expect(shortClientName(input)).toBe(expected);
  });
});

// ── Week tones ───────────────────────────────────────────────────────────────

describe('WEEK_TONES', () => {
  it('lists the five legend families in order', () => {
    expect(WEEK_TONES).toEqual(['tradicional', 'piesEspalda', 'ritual', 'noShow', 'libranza']);
  });
});

describe('weekToneOf', () => {
  it.each([
    ['Masaje de Pies', 'piesEspalda'],
    ['Reflexología Podal', 'piesEspalda'],
    ['Masaje de Espalda', 'piesEspalda'],
    ['Cuello y Hombros', 'piesEspalda'],
    ['Masaje de Cabeza', 'piesEspalda'],
    ['MASAJE DE PIES', 'piesEspalda'],
    ['Ritual Suksai', 'ritual'],
    ['Masaje en Pareja', 'ritual'],
    ['Aromaterapia', 'ritual'],
    ['Masaje Tailandés Tradicional', 'tradicional'],
    ['Otro servicio', 'tradicional'],
  ])('service %j → %s', (serviceName, expected) => {
    expect(weekToneOf(makeAppt({ serviceName }))).toBe(expected);
  });

  it('pies/espalda keywords win over ritual keywords', () => {
    expect(weekToneOf(makeAppt({ serviceName: 'Ritual de Pies' }))).toBe('piesEspalda');
  });

  it('a no-show overrides the service family', () => {
    expect(weekToneOf(makeAppt({ serviceName: 'Ritual', estado: 'no_presentado' }))).toBe('noShow');
  });
});

// ── Schedule ─────────────────────────────────────────────────────────────────

describe('windowsToSpans', () => {
  it('converts and sorts windows by start', () => {
    expect(
      windowsToSpans([
        { horaInicio: '15:00:00', horaFin: '19:00:00' },
        { horaInicio: '10:00', horaFin: '14:00' },
      ]),
    ).toEqual([
      { from: 600, to: 840 },
      { from: 900, to: 1140 },
    ]);
  });

  it('drops empty or inverted windows', () => {
    expect(
      windowsToSpans([
        { horaInicio: '10:00', horaFin: '10:00' },
        { horaInicio: '12:00', horaFin: '11:00' },
      ]),
    ).toEqual([]);
  });

  it('returns [] for no windows', () => {
    expect(windowsToSpans([])).toEqual([]);
  });
});

describe('shiftSpan', () => {
  it('is null without spans', () => {
    expect(shiftSpan([])).toBeNull();
  });

  it('spans first start → last end', () => {
    expect(
      shiftSpan([
        { from: 600, to: 840 },
        { from: 900, to: 1140 },
      ]),
    ).toEqual({ from: 600, to: 1140 });
  });
});

describe('scheduleBreaks', () => {
  it('returns [] without spans', () => {
    expect(scheduleBreaks([])).toEqual([]);
  });

  it('returns [] for a single window', () => {
    expect(scheduleBreaks([{ from: 600, to: 1140 }])).toEqual([]);
  });

  it('returns the gap between two windows', () => {
    expect(
      scheduleBreaks([
        { from: 600, to: 840 },
        { from: 900, to: 1140 },
      ]),
    ).toEqual([{ from: 840, to: 900 }]);
  });

  it('returns no gap for touching windows', () => {
    expect(
      scheduleBreaks([
        { from: 600, to: 840 },
        { from: 840, to: 1140 },
      ]),
    ).toEqual([]);
  });

  it('returns no gap for overlapping / nested windows', () => {
    expect(
      scheduleBreaks([
        { from: 600, to: 1000 },
        { from: 700, to: 800 },
        { from: 900, to: 1100 },
      ]),
    ).toEqual([]);
  });

  it('returns one gap per hole across three windows', () => {
    expect(
      scheduleBreaks([
        { from: 540, to: 600 },
        { from: 660, to: 720 },
        { from: 780, to: 840 },
      ]),
    ).toEqual([
      { from: 600, to: 660 },
      { from: 720, to: 780 },
    ]);
  });
});

describe('formatSpan', () => {
  it('formats with an en dash', () => {
    expect(formatSpan({ from: 600, to: 1140 })).toBe('10:00 – 19:00');
  });
});
