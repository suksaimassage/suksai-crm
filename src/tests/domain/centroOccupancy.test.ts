/**
 * centroOccupancy — pure domain rules for Centros & Salas (Fase 6).
 *
 * Opening hours Mon–Sat 10:00–21:30, 23 slots of 30 min per sala, occupancy =
 * ocupadas / (libres + ocupadas). TZ pinned to Europe/Madrid by vitest config;
 * every date here is built from LOCAL parts.
 *
 * Reference week: 2026-12-07 is a Monday, 2026-12-12 Saturday, 2026-12-13 Sunday.
 */
import { describe, it, expect } from 'vitest';
import {
  CENTRO_OPENING_HOURS,
  CENTRO_OPEN_HOUR,
  CENTRO_SLOT_MINUTES,
  CENTRO_SLOTS_PER_DAY,
  SUITE_PAREJA_MIN_CAPACIDAD,
  buildSalaDaySlots,
  centroSlotStarts,
  countSesiones,
  isCentroOpenAt,
  isCentroOpenOn,
  isCentroOpeningDay,
  isSuitePareja,
  minutesOfDay,
  summarizeOccupancy,
  sumIngresoCompletadas,
} from '@domain/services/centroOccupancy';
import type { ICentroDayCita, ISalaDaySlots } from '@domain/services/centroOccupancy';
import type { TEstadoCita } from '@domain/types';

// ── Fixtures ────────────────────────────────────────────────────────────────

const MONDAY = new Date(2026, 11, 7);
const SATURDAY = new Date(2026, 11, 12);
const SUNDAY = new Date(2026, 11, 13);

function at(day: Date, hours: number, minutes = 0): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);
}

function cita(overrides: Partial<ICentroDayCita> = {}): ICentroDayCita {
  return {
    centroId: 1,
    salaId: 10,
    inicio: at(MONDAY, 10),
    fin: at(MONDAY, 11),
    estado: 'confirmada',
    precio: 50,
    ...overrides,
  };
}

const SALA_ACTIVA = { id: 10, activa: true } as const;
const SALA_INACTIVA = { id: 11, activa: false } as const;

const CTX = { day: MONDAY, now: at(MONDAY, 9), centroActivo: true } as const;

// ── Opening hours ───────────────────────────────────────────────────────────

describe('centroOccupancy — opening hours constants', () => {
  it('opens Monday to Saturday (ISO 1–6), never Sunday', () => {
    expect(CENTRO_OPENING_HOURS.weekdays).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('opens at 10:00 and closes at 21:30', () => {
    expect(CENTRO_OPENING_HOURS.openMinutes).toBe(600);
    expect(CENTRO_OPENING_HOURS.closeMinutes).toBe(1290);
  });

  it('exposes 30-minute slots, opening hour 10 and 23 slots per day', () => {
    expect(CENTRO_SLOT_MINUTES).toBe(30);
    expect(CENTRO_OPEN_HOUR).toBe(10);
    expect(CENTRO_SLOTS_PER_DAY).toBe(23);
  });
});

describe('centroOccupancy — minutesOfDay', () => {
  it('returns minutes after local midnight', () => {
    expect(minutesOfDay(at(MONDAY, 0))).toBe(0);
    expect(minutesOfDay(at(MONDAY, 21, 30))).toBe(1290);
  });
});

describe('centroOccupancy — isCentroOpeningDay', () => {
  it.each([
    ['Monday', MONDAY],
    ['Saturday', SATURDAY],
  ])('is true on %s', (_label, day) => {
    expect(isCentroOpeningDay(day)).toBe(true);
  });

  it('is false on Sunday', () => {
    expect(isCentroOpeningDay(SUNDAY)).toBe(false);
  });
});

describe('centroOccupancy — isCentroOpenOn («Abierto hoy»)', () => {
  it('is true for an active centre on an opening day', () => {
    expect(isCentroOpenOn(true, MONDAY)).toBe(true);
  });

  it('is false for an inactive centre on an opening day', () => {
    expect(isCentroOpenOn(false, MONDAY)).toBe(false);
  });

  it('is false for an active centre on Sunday', () => {
    expect(isCentroOpenOn(true, SUNDAY)).toBe(false);
  });
});

describe('centroOccupancy — isCentroOpenAt («Abierto ahora»)', () => {
  it('is true at exactly 10:00 (opening is inclusive)', () => {
    expect(isCentroOpenAt(true, at(MONDAY, 10))).toBe(true);
  });

  it('is true at 21:29', () => {
    expect(isCentroOpenAt(true, at(MONDAY, 21, 29))).toBe(true);
  });

  it('is false at exactly 21:30 (closing is exclusive)', () => {
    expect(isCentroOpenAt(true, at(MONDAY, 21, 30))).toBe(false);
  });

  it('is false before opening (09:59)', () => {
    expect(isCentroOpenAt(true, at(MONDAY, 9, 59))).toBe(false);
  });

  it('is false on Sunday inside the usual hours', () => {
    expect(isCentroOpenAt(true, at(SUNDAY, 12))).toBe(false);
  });

  it('is false for an inactive centre inside opening hours', () => {
    expect(isCentroOpenAt(false, at(MONDAY, 12))).toBe(false);
  });
});

describe('centroOccupancy — centroSlotStarts', () => {
  const starts = centroSlotStarts(MONDAY);

  it('returns 23 slot starts', () => {
    expect(starts).toHaveLength(23);
  });

  it('starts at 10:00 local time of the given day', () => {
    expect(starts[0]).toEqual(at(MONDAY, 10));
  });

  it('last slot starts at 21:00 (ends at closing time 21:30)', () => {
    expect(starts[22]).toEqual(at(MONDAY, 21));
  });

  it('spaces consecutive slots by 30 minutes', () => {
    expect(starts[1].getTime() - starts[0].getTime()).toBe(30 * 60_000);
  });

  it('ignores the time part of the input day', () => {
    expect(centroSlotStarts(at(MONDAY, 18, 45))[0]).toEqual(at(MONDAY, 10));
  });
});

// ── Salas ───────────────────────────────────────────────────────────────────

describe('centroOccupancy — isSuitePareja', () => {
  it('uses a minimum capacity of 2', () => {
    expect(SUITE_PAREJA_MIN_CAPACIDAD).toBe(2);
  });

  it('is true for an active sala with capacity 2', () => {
    expect(isSuitePareja({ activa: true, capacidad: 2 })).toBe(true);
  });

  it('is true for an active sala with capacity above 2', () => {
    expect(isSuitePareja({ activa: true, capacidad: 4 })).toBe(true);
  });

  it('is false for an active sala with capacity 1', () => {
    expect(isSuitePareja({ activa: true, capacidad: 1 })).toBe(false);
  });

  it('is false for an inactive sala even with capacity 2', () => {
    expect(isSuitePareja({ activa: false, capacidad: 2 })).toBe(false);
  });
});

// ── buildSalaDaySlots ───────────────────────────────────────────────────────

describe('centroOccupancy — buildSalaDaySlots', () => {
  it('returns 23 free slots for an active sala without citas', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [], CTX);
    expect(result.salaId).toBe(10);
    expect(result.slots).toHaveLength(23);
    expect(result.slots.every((s) => s === 'libre')).toBe(true);
    expect(result.ocupadas).toBe(0);
    expect(result.disponibles).toBe(23);
    expect(result.enSesion).toBe(false);
  });

  it('marks the two slots covered by a one-hour cita as ocupada', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita()], CTX);
    expect(result.slots.slice(0, 3)).toEqual(['ocupada', 'ocupada', 'libre']);
    expect(result.ocupadas).toBe(2);
    expect(result.disponibles).toBe(23);
  });

  it('marks every slot a cita crosses, even partially (10:15–11:15 → 3 slots)', () => {
    const crossing = cita({ inicio: at(MONDAY, 10, 15), fin: at(MONDAY, 11, 15) });
    const result = buildSalaDaySlots(SALA_ACTIVA, [crossing], CTX);
    expect(result.slots.slice(0, 4)).toEqual(['ocupada', 'ocupada', 'ocupada', 'libre']);
    expect(result.ocupadas).toBe(3);
  });

  it('does not mark a slot that only touches the cita end (end is exclusive)', () => {
    const result = buildSalaDaySlots(
      SALA_ACTIVA,
      [cita({ inicio: at(MONDAY, 10), fin: at(MONDAY, 10, 30) })],
      CTX,
    );
    expect(result.slots[0]).toBe('ocupada');
    expect(result.slots[1]).toBe('libre');
  });

  it('ignores citas outside the opening hours', () => {
    const early = cita({ inicio: at(MONDAY, 8), fin: at(MONDAY, 9, 30) });
    const result = buildSalaDaySlots(SALA_ACTIVA, [early], CTX);
    expect(result.ocupadas).toBe(0);
  });

  it('ignores citas of a different sala', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita({ salaId: 99 })], CTX);
    expect(result.ocupadas).toBe(0);
  });

  it('ignores citas without sala', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita({ salaId: null })], CTX);
    expect(result.ocupadas).toBe(0);
  });

  it.each<TEstadoCita>(['cancelada', 'no_presentado'])(
    'ignores non-billable citas (%s)',
    (estado) => {
      const result = buildSalaDaySlots(SALA_ACTIVA, [cita({ estado })], CTX);
      expect(result.ocupadas).toBe(0);
    },
  );

  it.each<TEstadoCita>(['sin_asignar', 'pendiente', 'confirmada', 'en_curso', 'completada'])(
    'counts billable citas (%s)',
    (estado) => {
      const result = buildSalaDaySlots(SALA_ACTIVA, [cita({ estado })], CTX);
      expect(result.ocupadas).toBe(2);
    },
  );

  it('blocks every slot of an inactive sala (0 disponibles, 0 ocupadas)', () => {
    const result = buildSalaDaySlots(SALA_INACTIVA, [cita({ salaId: 11 })], CTX);
    expect(result.slots.every((s) => s === 'bloqueada')).toBe(true);
    expect(result.disponibles).toBe(0);
    expect(result.ocupadas).toBe(0);
  });

  it('blocks every slot when the centre is inactive', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita()], { ...CTX, centroActivo: false });
    expect(result.slots.every((s) => s === 'bloqueada')).toBe(true);
    expect(result.disponibles).toBe(0);
  });

  it('blocks every slot on Sunday (not an opening day)', () => {
    const sundayCita = cita({ inicio: at(SUNDAY, 10), fin: at(SUNDAY, 11) });
    const result = buildSalaDaySlots(SALA_ACTIVA, [sundayCita], {
      day: SUNDAY,
      now: at(SUNDAY, 10, 30),
      centroActivo: true,
    });
    expect(result.slots.every((s) => s === 'bloqueada')).toBe(true);
    expect(result.enSesion).toBe(false);
  });

  it('is enSesion when a billable cita is running at now', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita()], { ...CTX, now: at(MONDAY, 10, 30) });
    expect(result.enSesion).toBe(true);
  });

  it('is enSesion at the exact cita start (inclusive)', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita()], { ...CTX, now: at(MONDAY, 10) });
    expect(result.enSesion).toBe(true);
  });

  it('is not enSesion at the exact cita end (exclusive)', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita()], { ...CTX, now: at(MONDAY, 11) });
    expect(result.enSesion).toBe(false);
  });

  it('is not enSesion when the running cita is cancelled', () => {
    const result = buildSalaDaySlots(SALA_ACTIVA, [cita({ estado: 'cancelada' })], {
      ...CTX,
      now: at(MONDAY, 10, 30),
    });
    expect(result.enSesion).toBe(false);
  });

  it('is not enSesion for an inactive sala even with a running cita', () => {
    const result = buildSalaDaySlots(SALA_INACTIVA, [cita({ salaId: 11 })], {
      ...CTX,
      now: at(MONDAY, 10, 30),
    });
    expect(result.enSesion).toBe(false);
  });
});

// ── summarizeOccupancy ──────────────────────────────────────────────────────

function daySlots(ocupadas: number, disponibles: number): ISalaDaySlots {
  return { salaId: 1, slots: [], ocupadas, disponibles, enSesion: false };
}

describe('centroOccupancy — summarizeOccupancy', () => {
  it('returns 0 % with no salas (no bookable slot)', () => {
    expect(summarizeOccupancy([])).toEqual({ ocupadas: 0, disponibles: 0, pct: 0 });
  });

  it('returns 0 % when every sala is blocked', () => {
    expect(summarizeOccupancy([daySlots(0, 0), daySlots(0, 0)]).pct).toBe(0);
  });

  it('sums ocupadas and disponibles across salas', () => {
    const summary = summarizeOccupancy([daySlots(2, 23), daySlots(5, 23)]);
    expect(summary.ocupadas).toBe(7);
    expect(summary.disponibles).toBe(46);
  });

  it('computes ocupadas / disponibles as a rounded percentage', () => {
    // 7 / 46 = 15.2 % → 15
    expect(summarizeOccupancy([daySlots(2, 23), daySlots(5, 23)]).pct).toBe(15);
  });

  it('rounds half up (1 / 2 = 50, 1 / 8 = 12.5 → 13)', () => {
    expect(summarizeOccupancy([daySlots(1, 2)]).pct).toBe(50);
    expect(summarizeOccupancy([daySlots(1, 8)]).pct).toBe(13);
  });

  it('a blocked sala does not dilute the occupancy of the active ones', () => {
    const active = buildSalaDaySlots(SALA_ACTIVA, [cita()], CTX);
    const blocked = buildSalaDaySlots(SALA_INACTIVA, [], CTX);
    // 2 / 23 = 8.7 % → 9
    expect(summarizeOccupancy([active, blocked]).pct).toBe(9);
  });

  it('reaches 100 % when every bookable slot is occupied', () => {
    const allDay = cita({ inicio: at(MONDAY, 10), fin: at(MONDAY, 21, 30) });
    const full = buildSalaDaySlots(SALA_ACTIVA, [allDay], CTX);
    expect(summarizeOccupancy([full]).pct).toBe(100);
  });
});

// ── Day totals ──────────────────────────────────────────────────────────────

describe('centroOccupancy — countSesiones', () => {
  it('returns 0 for no citas', () => {
    expect(countSesiones([])).toBe(0);
  });

  it('excludes cancelada and no_presentado', () => {
    const citas = [
      cita({ estado: 'confirmada' }),
      cita({ estado: 'completada' }),
      cita({ estado: 'en_curso' }),
      cita({ estado: 'cancelada' }),
      cita({ estado: 'no_presentado' }),
    ];
    expect(countSesiones(citas)).toBe(3);
  });
});

describe('centroOccupancy — sumIngresoCompletadas', () => {
  it('returns 0 for no citas', () => {
    expect(sumIngresoCompletadas([])).toBe(0);
  });

  it('sums the euro price of completada citas only', () => {
    const citas = [
      cita({ estado: 'completada', precio: 50 }),
      cita({ estado: 'completada', precio: 35.5 }),
      cita({ estado: 'confirmada', precio: 80 }),
      cita({ estado: 'en_curso', precio: 60 }),
    ];
    expect(sumIngresoCompletadas(citas)).toBe(85.5);
  });

  it('skips completada citas without price', () => {
    const citas = [cita({ estado: 'completada', precio: null }), cita({ estado: 'completada' })];
    expect(sumIngresoCompletadas(citas)).toBe(50);
  });
});
