/**
 * centros.view — pure view helpers of the CentrosPage (Fase 6).
 * Filters (city, search), tabs (Todos / Abiertos hoy / Con suite pareja /
 * Con incidencias), sorting, open status and display strings.
 */
import { describe, it, expect } from 'vitest';
import type { ICentro } from '@domain/models';
import type { TCentroId } from '@domain/types';
import type { ICentroStats } from '@infra/hooks/useCentrosPage';
import {
  applyCentrosFilters,
  centroDisplayName,
  centroOpenStatus,
  countTabs,
  formatClock,
  formatOpeningHours,
  foundingCentroId,
  listCiudades,
  matchesTab,
  salaCode,
  sortCentros,
} from '@infra/pages/CentrosPage/centros.view';

// ── Fixtures ────────────────────────────────────────────────────────────────

function centro(overrides: Partial<ICentro> = {}): ICentro {
  return {
    id: 1,
    nombre: 'Centro',
    direccion: 'Calle Mayor 1',
    ciudad: 'Madrid',
    codigoPostal: '28001',
    telefono: null,
    email: null,
    activo: true,
    createdAt: new Date(2024, 0, 1),
    updatedAt: new Date(2024, 0, 1),
    ...overrides,
  };
}

function stats(overrides: Partial<ICentroStats> = {}): ICentroStats {
  return {
    salaCount: 3,
    salasInactivas: 0,
    tieneSuitePareja: false,
    staffCount: 2,
    ocupacion: { ocupadas: 0, disponibles: 69, pct: 0 },
    ocupacionPct: 0,
    abiertoHoy: true,
    abiertoAhora: true,
    ...overrides,
  };
}

const SOL = centro({ id: 1, nombre: 'Sol', ciudad: 'Madrid', direccion: 'Puerta del Sol 3' });
const MAR = centro({ id: 2, nombre: 'Mar', ciudad: 'Málaga', direccion: 'Paseo Marítimo 9' });
const RIO = centro({ id: 3, nombre: 'Río', ciudad: 'Sevilla', direccion: 'Calle Betis 4' });
const ALL = [SOL, MAR, RIO];

// ── listCiudades ────────────────────────────────────────────────────────────

describe('centros.view — listCiudades', () => {
  it('returns distinct cities sorted for the locale', () => {
    const list = listCiudades([...ALL, centro({ id: 4, ciudad: 'Madrid' })], 'es');
    expect(list).toEqual(['Madrid', 'Málaga', 'Sevilla']);
  });

  it('trims and drops empty cities', () => {
    const list = listCiudades([centro({ ciudad: '  Cádiz ' }), centro({ ciudad: '   ' })], 'es');
    expect(list).toEqual(['Cádiz']);
  });
});

// ── applyCentrosFilters ─────────────────────────────────────────────────────

describe('centros.view — applyCentrosFilters', () => {
  it('returns every centre with no city and empty search', () => {
    expect(applyCentrosFilters(ALL, { ciudad: '', search: '' })).toEqual(ALL);
  });

  it('filters by exact city', () => {
    expect(applyCentrosFilters(ALL, { ciudad: 'Málaga', search: '' })).toEqual([MAR]);
  });

  it('searches by name, case-insensitive', () => {
    expect(applyCentrosFilters(ALL, { ciudad: '', search: 'SOL' })).toEqual([SOL]);
  });

  it('searches by city, accent-insensitive', () => {
    expect(applyCentrosFilters(ALL, { ciudad: '', search: 'malaga' })).toEqual([MAR]);
  });

  it('searches by address', () => {
    expect(applyCentrosFilters(ALL, { ciudad: '', search: 'betis' })).toEqual([RIO]);
  });

  it('matches an accented name with an unaccented query («rio» → Río)', () => {
    expect(applyCentrosFilters(ALL, { ciudad: '', search: 'rio' })).toEqual([RIO]);
  });

  it('ignores surrounding whitespace in the query', () => {
    expect(applyCentrosFilters(ALL, { ciudad: '', search: '   ' })).toEqual(ALL);
  });

  it('combines city and search (AND)', () => {
    expect(applyCentrosFilters(ALL, { ciudad: 'Madrid', search: 'betis' })).toEqual([]);
  });
});

// ── matchesTab / countTabs ──────────────────────────────────────────────────

describe('centros.view — matchesTab', () => {
  it('«todos» matches any centre, even without stats', () => {
    expect(matchesTab('todos', undefined)).toBe(true);
  });

  it('«abiertos» matches only centres open today', () => {
    expect(matchesTab('abiertos', stats({ abiertoHoy: true }))).toBe(true);
    expect(matchesTab('abiertos', stats({ abiertoHoy: false }))).toBe(false);
    expect(matchesTab('abiertos', undefined)).toBe(false);
  });

  it('«suite_pareja» matches centres with an active sala of capacity ≥ 2', () => {
    expect(matchesTab('suite_pareja', stats({ tieneSuitePareja: true }))).toBe(true);
    expect(matchesTab('suite_pareja', stats({ tieneSuitePareja: false }))).toBe(false);
    expect(matchesTab('suite_pareja', undefined)).toBe(false);
  });

  it('«incidencias» matches centres with at least one inactive sala', () => {
    expect(matchesTab('incidencias', stats({ salasInactivas: 1 }))).toBe(true);
    expect(matchesTab('incidencias', stats({ salasInactivas: 0 }))).toBe(false);
    expect(matchesTab('incidencias', undefined)).toBe(false);
  });
});

describe('centros.view — countTabs', () => {
  it('counts each tab over the given centres', () => {
    const map = new Map<TCentroId, ICentroStats>([
      [1, stats({ abiertoHoy: true, tieneSuitePareja: true })],
      [2, stats({ abiertoHoy: false, salasInactivas: 2 })],
      [3, stats({ abiertoHoy: true })],
    ]);
    expect(countTabs(ALL, map)).toEqual({
      todos: 3,
      abiertos: 2,
      suite_pareja: 1,
      incidencias: 1,
    });
  });

  it('returns zeros for an empty list', () => {
    expect(countTabs([], new Map())).toEqual({
      todos: 0,
      abiertos: 0,
      suite_pareja: 0,
      incidencias: 0,
    });
  });

  it('counts a centre without stats only under «todos»', () => {
    expect(countTabs([SOL], new Map())).toEqual({
      todos: 1,
      abiertos: 0,
      suite_pareja: 0,
      incidencias: 0,
    });
  });
});

// ── sortCentros ─────────────────────────────────────────────────────────────

describe('centros.view — sortCentros', () => {
  const map = new Map<TCentroId, ICentroStats>([
    [1, stats({ ocupacionPct: 40, salaCount: 2 })],
    [2, stats({ ocupacionPct: 80, salaCount: 2 })],
    [3, stats({ ocupacionPct: 40, salaCount: 5 })],
  ]);
  const names = (list: readonly ICentro[]): string[] => list.map((c) => c.nombre);

  it('sorts by name ascending', () => {
    expect(names(sortCentros(ALL, map, 'nombreAsc', 'es'))).toEqual(['Mar', 'Río', 'Sol']);
  });

  it('sorts by name descending', () => {
    expect(names(sortCentros(ALL, map, 'nombreDesc', 'es'))).toEqual(['Sol', 'Río', 'Mar']);
  });

  it('sorts by occupancy descending, ties by name', () => {
    expect(names(sortCentros(ALL, map, 'ocupacionDesc', 'es'))).toEqual(['Mar', 'Río', 'Sol']);
  });

  it('sorts by sala count descending, ties by name', () => {
    expect(names(sortCentros(ALL, map, 'salasDesc', 'es'))).toEqual(['Río', 'Mar', 'Sol']);
  });

  it('treats missing stats as 0', () => {
    const partial = new Map<TCentroId, ICentroStats>([[1, stats({ ocupacionPct: 10 })]]);
    expect(names(sortCentros(ALL, partial, 'ocupacionDesc', 'es'))).toEqual(['Sol', 'Mar', 'Río']);
    expect(names(sortCentros(ALL, new Map(), 'salasDesc', 'es'))).toEqual(['Mar', 'Río', 'Sol']);
  });

  it('does not mutate the input array', () => {
    const input = [...ALL];
    sortCentros(input, map, 'nombreAsc', 'es');
    expect(input).toEqual(ALL);
  });
});

// ── centroOpenStatus ────────────────────────────────────────────────────────

describe('centros.view — centroOpenStatus', () => {
  it('is «inactivo» for an inactive centre regardless of stats', () => {
    expect(centroOpenStatus(centro({ activo: false }), stats({ abiertoAhora: true }))).toBe(
      'inactivo',
    );
  });

  it('is «abierto» when the active centre is open now', () => {
    expect(centroOpenStatus(SOL, stats({ abiertoAhora: true }))).toBe('abierto');
  });

  it('is «cerrado» when the active centre is closed now', () => {
    expect(centroOpenStatus(SOL, stats({ abiertoAhora: false }))).toBe('cerrado');
  });

  it('is «cerrado» when there are no stats yet', () => {
    expect(centroOpenStatus(SOL, undefined)).toBe('cerrado');
  });
});

// ── Display strings ─────────────────────────────────────────────────────────

describe('centros.view — centroDisplayName', () => {
  it('prefixes the name', () => {
    expect(centroDisplayName('Centro', 'Estudio')).toBe('Estudio Centro');
  });

  it('does not double the prefix (case/accent insensitive)', () => {
    expect(centroDisplayName('estudio Sol', 'Estudio')).toBe('estudio Sol');
  });
});

describe('centros.view — foundingCentroId', () => {
  it('returns null with no centres', () => {
    expect(foundingCentroId([])).toBeNull();
  });

  it('returns the id of the oldest centre', () => {
    const list = [
      centro({ id: 7, createdAt: new Date(2025, 0, 1) }),
      centro({ id: 8, createdAt: new Date(2023, 5, 1) }),
      centro({ id: 9, createdAt: new Date(2024, 0, 1) }),
    ];
    expect(foundingCentroId(list)).toBe(8);
  });
});

describe('centros.view — salaCode', () => {
  it.each([
    [0, '01'],
    [8, '09'],
    [9, '10'],
    [99, '100'],
  ])('index %i → «%s»', (index, code) => {
    expect(salaCode(index)).toBe(code);
  });
});

describe('centros.view — formatClock', () => {
  it.each([
    [0, '00:00'],
    [600, '10:00'],
    [1290, '21:30'],
  ])('%i min → %s', (minutes, text) => {
    expect(formatClock(minutes)).toBe(text);
  });
});

describe('centros.view — formatOpeningHours', () => {
  it('collapses Mon–Sat into one range and appends the clock range (en)', () => {
    expect(formatOpeningHours('en')).toBe('Mon–Sat · 10:00–21:30');
  });

  it('localises weekday names (es) with capitalised initials', () => {
    expect(formatOpeningHours('es')).toMatch(/^Lun–Sáb · 10:00–21:30$/);
  });
});
