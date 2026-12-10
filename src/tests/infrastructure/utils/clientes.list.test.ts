import { describe, it, expect } from 'vitest';
import {
  isInSegment,
  filterBySegment,
  countBySegment,
  matchesClienteSearch,
  sortClientes,
  pageCount,
  clampPage,
  paginate,
  computeClientesKPI,
} from '@infra/utils/clientes.list';
import type { IClienteTableRow } from '@infra/pages/ClientesPage/Clientes.types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const NOW = new Date(2026, 5, 15, 12, 0, 0);
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * DAY_MS);

let nextId = 1;
const row = (overrides: Partial<IClienteTableRow> = {}): IClienteTableRow => ({
  clienteId: nextId++,
  nombreCompleto: 'Cliente Base',
  telefono: '+34 611 234 567',
  email: 'base@example.com',
  segmento: 'activo',
  activo: true,
  ultimaVisita: null,
  ritualFavorito: null,
  duracionRitual: null,
  frecuenciaVisitas: 0,
  gastoAnual: 0,
  totalVisitasAnio: 0,
  proximaCita: null,
  createdAt: daysAgo(400),
  ...overrides,
});

const names = (rows: readonly IClienteTableRow[]): string[] => rows.map((r) => r.nombreCompleto);

// ── Segments ──────────────────────────────────────────────────────────────────

describe('isInSegment', () => {
  it('«todos» includes every client active in DB, whatever its derived segment', () => {
    expect(isInSegment(row({ segmento: 'inactivo', activo: true }), 'todos')).toBe(true);
  });

  it('«todos» excludes clients deactivated in DB', () => {
    expect(isInSegment(row({ segmento: 'inactivo', activo: false }), 'todos')).toBe(false);
  });

  it('a concrete segment matches only rows with that derived segment', () => {
    expect(isInSegment(row({ segmento: 'vip' }), 'vip')).toBe(true);
    expect(isInSegment(row({ segmento: 'vip' }), 'nuevo')).toBe(false);
  });

  it('«inactivo» includes clients deactivated in DB', () => {
    expect(isInSegment(row({ segmento: 'inactivo', activo: false }), 'inactivo')).toBe(true);
  });
});

describe('filterBySegment', () => {
  it('returns only the rows of the requested segment, order preserved', () => {
    const rows = [
      row({ nombreCompleto: 'A', segmento: 'vip' }),
      row({ nombreCompleto: 'B', segmento: 'nuevo' }),
      row({ nombreCompleto: 'C', segmento: 'vip' }),
    ];
    expect(names(filterBySegment(rows, 'vip'))).toEqual(['A', 'C']);
  });

  it('returns an empty list when no row matches', () => {
    expect(filterBySegment([row({ segmento: 'activo' })], 'en_riesgo')).toEqual([]);
  });
});

describe('countBySegment', () => {
  it('counts every tab over the full set; deactivated rows count as inactivo but not todos', () => {
    const counts = countBySegment([
      row({ segmento: 'vip' }),
      row({ segmento: 'activo' }),
      row({ segmento: 'nuevo' }),
      row({ segmento: 'en_riesgo' }),
      row({ segmento: 'inactivo', activo: true }),
      row({ segmento: 'inactivo', activo: false }),
    ]);
    expect(counts).toEqual({ todos: 5, vip: 1, activo: 1, nuevo: 1, en_riesgo: 1, inactivo: 2 });
  });

  it('all zeros for an empty list', () => {
    expect(countBySegment([])).toEqual({
      todos: 0,
      vip: 0,
      activo: 0,
      nuevo: 0,
      en_riesgo: 0,
      inactivo: 0,
    });
  });
});

// ── Search ────────────────────────────────────────────────────────────────────

describe('matchesClienteSearch', () => {
  const lucia = row({
    nombreCompleto: 'Lucía Ramos',
    email: 'Lucia.Ramos@Email.com',
    telefono: '+34 611 234 567',
  });

  it.each([[''], ['   ']])('an empty / whitespace query (%j) matches every row', (q) => {
    expect(matchesClienteSearch(lucia, q)).toBe(true);
  });

  it('is case-insensitive on the name', () => {
    expect(matchesClienteSearch(lucia, 'RAMOS')).toBe(true);
  });

  it('is accent-insensitive both ways (query without accent, query with accent)', () => {
    expect(matchesClienteSearch(lucia, 'lucia')).toBe(true);
    expect(matchesClienteSearch(row({ nombreCompleto: 'Lucia Ramos' }), 'Lucía')).toBe(true);
  });

  it('matches on email', () => {
    expect(matchesClienteSearch(lucia, 'ramos@email')).toBe(true);
  });

  it('matches the phone by digits only, ignoring spaces and prefix', () => {
    expect(matchesClienteSearch(lucia, '611 23')).toBe(true);
    expect(matchesClienteSearch(lucia, '611234567')).toBe(true);
  });

  it('does not match a non-numeric query against the phone', () => {
    expect(matchesClienteSearch(lucia, 'xyz')).toBe(false);
  });

  it('a null email never matches but does not throw', () => {
    expect(matchesClienteSearch(row({ nombreCompleto: 'Ana', email: null }), 'example')).toBe(
      false,
    );
  });

  it('returns false when nothing matches', () => {
    expect(matchesClienteSearch(lucia, '999')).toBe(false);
  });
});

// ── Sort ──────────────────────────────────────────────────────────────────────

describe('sortClientes', () => {
  it('does not mutate the input array', () => {
    const rows = [row({ nombreCompleto: 'B' }), row({ nombreCompleto: 'A' })];
    const copy = [...rows];
    sortClientes(rows, 'nombre');
    expect(rows).toEqual(copy);
  });

  it('nombre → ascending, locale «es», case/accent-insensitive', () => {
    const rows = [
      row({ nombreCompleto: 'Óscar' }),
      row({ nombreCompleto: 'ana' }),
      row({ nombreCompleto: 'Beatriz' }),
    ];
    expect(names(sortClientes(rows, 'nombre'))).toEqual(['ana', 'Beatriz', 'Óscar']);
  });

  it('ultimaVisita → most recent first, nulls last', () => {
    const rows = [
      row({ nombreCompleto: 'Null', ultimaVisita: null }),
      row({ nombreCompleto: 'Old', ultimaVisita: daysAgo(90) }),
      row({ nombreCompleto: 'Recent', ultimaVisita: daysAgo(2) }),
    ];
    expect(names(sortClientes(rows, 'ultimaVisita'))).toEqual(['Recent', 'Old', 'Null']);
  });

  it('proximaCita → soonest first, nulls last', () => {
    const rows = [
      row({ nombreCompleto: 'None', proximaCita: null }),
      row({ nombreCompleto: 'Later', proximaCita: { inicio: daysAgo(-10) } }),
      row({ nombreCompleto: 'Soon', proximaCita: { inicio: daysAgo(-1) } }),
    ];
    expect(names(sortClientes(rows, 'proximaCita'))).toEqual(['Soon', 'Later', 'None']);
  });

  it('gastoAnual → highest first', () => {
    const rows = [
      row({ nombreCompleto: 'Low', gastoAnual: 10 }),
      row({ nombreCompleto: 'High', gastoAnual: 900 }),
    ];
    expect(names(sortClientes(rows, 'gastoAnual'))).toEqual(['High', 'Low']);
  });

  it('frecuencia → highest frecuenciaVisitas first', () => {
    const rows = [
      row({ nombreCompleto: 'Rare', frecuenciaVisitas: 0.2 }),
      row({ nombreCompleto: 'Often', frecuenciaVisitas: 3.5 }),
    ];
    expect(names(sortClientes(rows, 'frecuencia'))).toEqual(['Often', 'Rare']);
  });

  it('ties (including two null dates) fall back to name ascending — deterministic order', () => {
    const rows = [
      row({ nombreCompleto: 'Zoe', gastoAnual: 50, ultimaVisita: null }),
      row({ nombreCompleto: 'Ana', gastoAnual: 50, ultimaVisita: null }),
      row({ nombreCompleto: 'Marta', gastoAnual: 50, ultimaVisita: null }),
    ];
    expect(names(sortClientes(rows, 'gastoAnual'))).toEqual(['Ana', 'Marta', 'Zoe']);
    expect(names(sortClientes(rows, 'ultimaVisita'))).toEqual(['Ana', 'Marta', 'Zoe']);
  });
});

// ── Pagination ────────────────────────────────────────────────────────────────

describe('pageCount', () => {
  it.each([
    [0, 10, 1],
    [1, 10, 1],
    [10, 10, 1],
    [11, 10, 2],
    [25, 10, 3],
  ])('pageCount(%i, %i) = %i', (total, perPage, expected) => {
    expect(pageCount(total, perPage)).toBe(expected);
  });

  it('returns 1 for a non-positive perPage', () => {
    expect(pageCount(50, 0)).toBe(1);
    expect(pageCount(50, -5)).toBe(1);
  });
});

describe('clampPage', () => {
  it('keeps a valid page', () => {
    expect(clampPage(2, 25, 10)).toBe(2);
  });

  it('clamps a page past the end to the last page (filters shrank the list)', () => {
    expect(clampPage(9, 25, 10)).toBe(3);
  });

  it.each([[0], [-3], [Number.NaN], [Number.POSITIVE_INFINITY]])(
    'returns 1 for an invalid page (%s)',
    (page) => {
      expect(clampPage(page, 25, 10)).toBe(1);
    },
  );

  it('floors a fractional page', () => {
    expect(clampPage(2.7, 25, 10)).toBe(2);
  });

  it('returns 1 for an empty list', () => {
    expect(clampPage(4, 0, 10)).toBe(1);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);

  it('slices the requested 1-based page', () => {
    expect(paginate(items, 2, 10)).toEqual({
      rows: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      page: 2,
      totalPages: 3,
      total: 25,
    });
  });

  it('returns the partial last page', () => {
    expect(paginate(items, 3, 10).rows).toEqual([21, 22, 23, 24, 25]);
  });

  it('clamps an out-of-range page to the last page', () => {
    const result = paginate(items, 99, 10);
    expect(result.page).toBe(3);
    expect(result.rows).toEqual([21, 22, 23, 24, 25]);
  });

  it('empty input → page 1 of 1 with no rows', () => {
    expect(paginate([], 3, 10)).toEqual({ rows: [], page: 1, totalPages: 1, total: 0 });
  });

  it('non-positive perPage returns every row on a single page', () => {
    const result = paginate(items, 1, 0);
    expect(result.rows).toHaveLength(25);
    expect(result.totalPages).toBe(1);
  });
});

// ── KPI ───────────────────────────────────────────────────────────────────────

describe('computeClientesKPI', () => {
  it('derives every KPI from the rows and passes recurrenciaPct through', () => {
    const kpi = computeClientesKPI(
      [
        row({ activo: true, createdAt: daysAgo(5), totalVisitasAnio: 2, gastoAnual: 100 }),
        row({ activo: true, createdAt: daysAgo(400), totalVisitasAnio: 1, gastoAnual: 51.25 }),
        row({ activo: true, createdAt: daysAgo(400), segmento: 'inactivo' }),
        row({ activo: false, createdAt: daysAgo(3), segmento: 'inactivo' }),
      ],
      67,
      NOW,
    );

    expect(kpi).toEqual({
      totalClientes: 3,
      nuevos30Dias: 1, // the deactivated new client is excluded
      nuevosPctTotal: 33, // round(1 / 3 × 100)
      inactivos: 2,
      recurrenciaPct: 67,
      gastoMedioCliente: 75.63, // (100 + 51.25) / 2 = 75.625 → 75.63
    });
  });

  it('a client created exactly 30 days ago still counts as new', () => {
    const kpi = computeClientesKPI([row({ createdAt: daysAgo(30) })], 0, NOW);
    expect(kpi.nuevos30Dias).toBe(1);
  });

  it('gastoMedioCliente ignores clients without visits this year', () => {
    const kpi = computeClientesKPI(
      [row({ totalVisitasAnio: 0, gastoAnual: 0 }), row({ totalVisitasAnio: 3, gastoAnual: 90 })],
      0,
      NOW,
    );
    expect(kpi.gastoMedioCliente).toBe(90);
  });

  it('empty list → zeros, no division by zero', () => {
    expect(computeClientesKPI([], 12, NOW)).toEqual({
      totalClientes: 0,
      nuevos30Dias: 0,
      nuevosPctTotal: 0,
      inactivos: 0,
      recurrenciaPct: 12,
      gastoMedioCliente: 0,
    });
  });
});
