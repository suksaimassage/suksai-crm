/**
 * terapeutas.directory.test.ts
 *
 * Pure derivations of the Terapeutas directory (redesign Fase 5): stable tone
 * per therapist, initials, role helpers, weekly shift days (LOCAL dates),
 * «Top semana», revenue scale, currency text and KPI figures.
 * No mocks. vitest TZ is Europe/Madrid.
 */

import { describe, it, expect } from 'vitest';
import {
  ISO_WEEKDAYS,
  TERAPEUTA_TONES,
  buildTerapeutaToneMap,
  computeTerapeutasKpi,
  countByRol,
  countTurnosSemana,
  findTopSemanaId,
  formatEurosEnteros,
  isRecepcionOnly,
  isoWeekday,
  maxIngresosSemana,
  primaryRol,
  terapeutaInitials,
  toneForId,
  weekdaysWithShift,
} from '@infra/utils/terapeutas.directory';
import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';
import type { IHorarioRaw } from '@infra/adapters/SupabaseTerapeutasAdapter';

// ── Fixtures ────────────────────────────────────────────────────────────────

function makeAggregate(overrides: Partial<ITerapeutaAggregate> = {}): ITerapeutaAggregate {
  return {
    usuarioId: 1,
    nombre: 'Ana',
    apellidos: 'García',
    email: '',
    telefono: null,
    activo: true,
    createdAt: new Date(2024, 0, 1),
    estadoActual: 'disponible',
    salaActual: null,
    proximaCita: null,
    proximaCitaSala: null,
    horariosSemanales: [],
    totalHorasSemana: 0,
    sesionesEstaSemana: 0,
    ingresosSemana: 0,
    valoracionMedia: null,
    especialidades: [],
    roles: ['masajista'],
    servicioMasRealizado: null,
    ...overrides,
  };
}

let horarioId = 1;
function recurrente(dia: number | null): IHorarioRaw {
  return {
    id: horarioId++,
    usuario_id: 1,
    tipo: 'recurrente',
    dia_semana: dia,
    fecha: null,
    hora_inicio: '10:00:00',
    hora_fin: '14:00:00',
  };
}
function especifico(fecha: string | null): IHorarioRaw {
  return {
    id: horarioId++,
    usuario_id: 1,
    tipo: 'especifico',
    dia_semana: null,
    fecha,
    hora_inicio: '10:00:00',
    hora_fin: '14:00:00',
  };
}

// 2026-05-18 is a Monday → ISO week Mon 18 … Sun 24 May 2026.
const WEDNESDAY = new Date(2026, 4, 20, 15, 0);

// ── Tones ───────────────────────────────────────────────────────────────────

describe('toneForId', () => {
  it('round-robins over the six tones by id', () => {
    expect(toneForId(0)).toBe('gold');
    expect(toneForId(1)).toBe('jungle');
    expect(toneForId(6)).toBe('gold');
    expect(toneForId(7)).toBe('jungle');
  });

  it('is stable for negative / fractional ids', () => {
    expect(toneForId(-1)).toBe('jungle');
    expect(toneForId(2.9)).toBe('clay');
  });
});

describe('buildTerapeutaToneMap', () => {
  it('assigns tones by rank of id (not by list order)', () => {
    const map = buildTerapeutaToneMap([
      makeAggregate({ usuarioId: 30 }),
      makeAggregate({ usuarioId: 10 }),
      makeAggregate({ usuarioId: 20 }),
    ]);
    expect(map.get(10)).toBe('gold');
    expect(map.get(20)).toBe('jungle');
    expect(map.get(30)).toBe('clay');
  });

  it('keeps the same tone when the list is filtered/re-sorted (rank over the given team)', () => {
    const team = [1, 2, 3].map((id) => makeAggregate({ usuarioId: id }));
    const a = buildTerapeutaToneMap(team);
    const b = buildTerapeutaToneMap([...team].reverse());
    expect([...a.entries()]).toEqual([...b.entries()].sort((x, y) => x[0] - y[0]));
  });

  it('the first six therapists never share a tone; the 7th wraps', () => {
    const map = buildTerapeutaToneMap(
      Array.from({ length: 7 }, (_, i) => makeAggregate({ usuarioId: i + 1 })),
    );
    const firstSix = [1, 2, 3, 4, 5, 6].map((id) => map.get(id));
    expect(new Set(firstSix).size).toBe(6);
    expect(map.get(7)).toBe(TERAPEUTA_TONES[0]);
  });

  it('deduplicates repeated ids', () => {
    const map = buildTerapeutaToneMap([
      makeAggregate({ usuarioId: 5 }),
      makeAggregate({ usuarioId: 5 }),
    ]);
    expect(map.size).toBe(1);
  });
});

// ── Initials ────────────────────────────────────────────────────────────────

describe('terapeutaInitials', () => {
  it('uses the first letter of the name and of the surname', () => {
    expect(terapeutaInitials('ana', 'garcía')).toBe('AG');
  });

  it('falls back to the first two words of the name when there is no surname', () => {
    expect(terapeutaInitials('Ana María', '')).toBe('AM');
  });

  it('falls back to the first two letters of a single-word name', () => {
    expect(terapeutaInitials('Somchai', '  ')).toBe('SO');
  });

  it('trims surrounding whitespace', () => {
    expect(terapeutaInitials('  Bruno ', ' Díaz ')).toBe('BD');
  });

  it('returns an empty string for an empty name', () => {
    expect(terapeutaInitials('', '')).toBe('');
  });
});

// ── Roles ───────────────────────────────────────────────────────────────────

describe('primaryRol / isRecepcionOnly / countByRol', () => {
  it('masajista wins over recepcionista', () => {
    expect(primaryRol(['recepcionista', 'masajista'])).toBe('masajista');
  });

  it('returns recepcionista when it is the only visible role', () => {
    expect(primaryRol(['superadmin', 'recepcionista'])).toBe('recepcionista');
  });

  it('returns null when neither visible role is present', () => {
    expect(primaryRol(['superadmin'])).toBeNull();
    expect(primaryRol([])).toBeNull();
  });

  it('isRecepcionOnly is true only for reception without masajista', () => {
    expect(isRecepcionOnly(['recepcionista'])).toBe(true);
    expect(isRecepcionOnly(['recepcionista', 'masajista'])).toBe(false);
    expect(isRecepcionOnly(['masajista'])).toBe(false);
  });

  it('countByRol counts each therapist once by its visible role', () => {
    expect(
      countByRol([
        makeAggregate({ roles: ['masajista'] }),
        makeAggregate({ roles: ['masajista', 'recepcionista'] }),
        makeAggregate({ roles: ['recepcionista'] }),
        makeAggregate({ roles: ['superadmin'] }),
      ]),
    ).toEqual({ masajistas: 2, recepcionistas: 1 });
  });
});

// ── Week ────────────────────────────────────────────────────────────────────

describe('isoWeekday', () => {
  it('maps Monday → 1 and Sunday → 7', () => {
    expect(isoWeekday(new Date(2026, 4, 18))).toBe(1);
    expect(isoWeekday(new Date(2026, 4, 24))).toBe(7);
  });

  it('ISO_WEEKDAYS lists 1..7', () => {
    expect(ISO_WEEKDAYS).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe('weekdaysWithShift', () => {
  it('adds recurrente shifts by dia_semana', () => {
    const days = weekdaysWithShift([recurrente(1), recurrente(5)], WEDNESDAY);
    expect([...days].sort()).toEqual([1, 5]);
  });

  it('ignores recurrente rows with a null or out-of-range dia_semana', () => {
    expect(
      weekdaysWithShift([recurrente(null), recurrente(0), recurrente(8)], WEDNESDAY).size,
    ).toBe(0);
  });

  it('adds especifico shifts whose fecha falls inside the ISO week (Mon and Sun inclusive)', () => {
    const days = weekdaysWithShift([especifico('2026-05-18'), especifico('2026-05-24')], WEDNESDAY);
    expect([...days].sort()).toEqual([1, 7]);
  });

  it('ignores especifico shifts outside the week (previous Sunday, next Monday)', () => {
    const days = weekdaysWithShift([especifico('2026-05-17'), especifico('2026-05-25')], WEDNESDAY);
    expect(days.size).toBe(0);
  });

  it('reads fecha as a LOCAL date (Sunday stays Sunday, no UTC shift)', () => {
    // A Sunday-night "today" must still resolve to the Mon 18 – Sun 24 week.
    const sundayNight = new Date(2026, 4, 24, 23, 30);
    expect([...weekdaysWithShift([especifico('2026-05-24')], sundayNight)]).toEqual([7]);
  });

  it('accepts a timestamp-shaped fecha (only the date part is read)', () => {
    expect([...weekdaysWithShift([especifico('2026-05-20T00:00:00')], WEDNESDAY)]).toEqual([3]);
  });

  it('ignores a null or malformed fecha', () => {
    expect(weekdaysWithShift([especifico(null), especifico('20-05-2026')], WEDNESDAY).size).toBe(0);
  });

  it('counts a day once when several shifts fall on it', () => {
    expect(weekdaysWithShift([recurrente(3), especifico('2026-05-20')], WEDNESDAY).size).toBe(1);
  });
});

describe('countTurnosSemana', () => {
  it('sums shift-days across therapists', () => {
    expect(
      countTurnosSemana(
        [
          makeAggregate({ horariosSemanales: [recurrente(1), recurrente(2)] }),
          makeAggregate({ usuarioId: 2, horariosSemanales: [especifico('2026-05-20')] }),
          makeAggregate({ usuarioId: 3 }),
        ],
        WEDNESDAY,
      ),
    ).toBe(3);
  });
});

// ── Top semana ──────────────────────────────────────────────────────────────

describe('findTopSemanaId', () => {
  it('returns the active therapist with the most sessions', () => {
    expect(
      findTopSemanaId([
        makeAggregate({ usuarioId: 1, sesionesEstaSemana: 3 }),
        makeAggregate({ usuarioId: 2, sesionesEstaSemana: 9 }),
        makeAggregate({ usuarioId: 3, sesionesEstaSemana: 4 }),
      ]),
    ).toBe(2);
  });

  it('returns null on a tie for the maximum', () => {
    expect(
      findTopSemanaId([
        makeAggregate({ usuarioId: 1, sesionesEstaSemana: 5 }),
        makeAggregate({ usuarioId: 2, sesionesEstaSemana: 5 }),
      ]),
    ).toBeNull();
  });

  it('a tie below a later, higher maximum does not block the badge', () => {
    expect(
      findTopSemanaId([
        makeAggregate({ usuarioId: 1, sesionesEstaSemana: 2 }),
        makeAggregate({ usuarioId: 2, sesionesEstaSemana: 2 }),
        makeAggregate({ usuarioId: 3, sesionesEstaSemana: 6 }),
      ]),
    ).toBe(3);
  });

  it('returns null when nobody has sessions', () => {
    expect(findTopSemanaId([makeAggregate(), makeAggregate({ usuarioId: 2 })])).toBeNull();
  });

  it('ignores inactive therapists', () => {
    expect(
      findTopSemanaId([
        makeAggregate({ usuarioId: 1, activo: false, sesionesEstaSemana: 20 }),
        makeAggregate({ usuarioId: 2, sesionesEstaSemana: 3 }),
      ]),
    ).toBe(2);
  });
});

describe('maxIngresosSemana / formatEurosEnteros', () => {
  it('returns the highest weekly revenue (0 for an empty team)', () => {
    expect(
      maxIngresosSemana([
        makeAggregate({ ingresosSemana: 120 }),
        makeAggregate({ ingresosSemana: 625 }),
      ]),
    ).toBe(625);
    expect(maxIngresosSemana([])).toBe(0);
  });

  it('formats whole euros per locale (no decimals)', () => {
    // Intl inserts a (narrow) no-break space before € in es.
    expect(formatEurosEnteros(625.4, 'es').replace(/\s/g, ' ')).toBe('625 €');
    expect(formatEurosEnteros(625.6, 'en')).toBe('€626');
  });

  it('formats a non-finite value as 0', () => {
    expect(formatEurosEnteros(Number.NaN, 'en')).toBe('€0');
  });
});

// ── KPI figures ─────────────────────────────────────────────────────────────

describe('computeTerapeutasKpi', () => {
  it('derives team totals from ACTIVE therapists only (except totalEquipo)', () => {
    const kpi = computeTerapeutasKpi([
      makeAggregate({ usuarioId: 1, totalHorasSemana: 30, estadoActual: 'en_sala' }),
      makeAggregate({ usuarioId: 2, totalHorasSemana: 20 }),
      makeAggregate({
        usuarioId: 3,
        activo: false,
        estadoActual: 'en_sala',
        totalHorasSemana: 40,
      }),
    ]);
    expect(kpi.totalEquipo).toBe(3);
    expect(kpi.totalActivos).toBe(2);
    expect(kpi.enSalaAhora).toBe(1);
    expect(kpi.horasSemana).toBe(50);
    // (50 / 2) × 4.33 = 108.25 → 108
    expect(kpi.avgHorasAlMes).toBe(108);
  });

  it('returns zeros for an empty team (no division by zero)', () => {
    expect(computeTerapeutasKpi([])).toEqual({
      totalEquipo: 0,
      totalActivos: 0,
      enSalaAhora: 0,
      horasSemana: 0,
      avgHorasAlMes: 0,
    });
  });
});
