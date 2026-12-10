/**
 * useCentrosPage.test.tsx — network data of the Centros page (Fase 6).
 *
 * Occupancy is slot-based (23 × 30-min slots per active sala, Mon–Sat
 * 10:00–21:30), so every test passes an explicit `now` to the hook to stay
 * deterministic. TZ is pinned to Europe/Madrid by the vitest config.
 *
 * Mock strategy: the adapters are mocked as classes (`new XAdapter()` runs at
 * module load); module-level vi.fn() refs configure each test.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { IPaginatedResult } from '@domain/types';
import type { ICentro } from '@domain/models';
import type { ICentroDayCita } from '@domain/services/centroOccupancy';

// ── Adapter mocks ─────────────────────────────────────────────────────────────

const mockCentroFindAll = vi.fn();
const mockFetchAllSalas = vi.fn();
const mockFetchNetworkTodayCitas = vi.fn();
const mockFetchStaffByCentros = vi.fn();

vi.mock('@infra/adapters/SupabaseCentroAdapter', () => ({
  SupabaseCentroAdapter: class {
    findAll(...args: unknown[]) {
      return mockCentroFindAll(...args);
    }
  },
}));

vi.mock('@infra/adapters/SupabaseDashboardAdapter', () => ({
  SupabaseDashboardAdapter: class {
    fetchAllSalas(...args: unknown[]) {
      return mockFetchAllSalas(...args);
    }
    fetchNetworkTodayCitas(...args: unknown[]) {
      return mockFetchNetworkTodayCitas(...args);
    }
    fetchStaffByCentros(...args: unknown[]) {
      return mockFetchStaffByCentros(...args);
    }
  },
}));

// ── Import after mocks ────────────────────────────────────────────────────────

import { useCentrosPage } from './useCentrosPage';

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** Monday 2026-12-07 12:00 local — inside opening hours. */
const NOW = new Date(2026, 11, 7, 12, 0);
/** Monday 08:00 — opening day, before opening. */
const MONDAY_EARLY = new Date(2026, 11, 7, 8, 0);
/** Sunday 2026-12-13 12:00 — closed all day. */
const SUNDAY = new Date(2026, 11, 13, 12, 0);

function at(hours: number, minutes = 0): Date {
  return new Date(2026, 11, 7, hours, minutes);
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function makePaginatedCentros(centros: ICentro[]): IPaginatedResult<ICentro> {
  return { data: centros, total: centros.length, page: 1, perPage: 100, totalPages: 1 };
}

function makeCentro(overrides: Partial<ICentro> = {}): ICentro {
  return {
    id: 1,
    nombre: 'Centro Test',
    direccion: 'Calle Test 1',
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

function makeSalaRaw(id: number, centroId: number | null, activa = true, capacidad = 1) {
  return { id, centro_id: centroId, nombre: `Sala ${id}`, activa, capacidad };
}

/** One cita 10:00–11:00 by default = 2 occupied slots. */
function makeCita(
  centroId: number,
  salaId: number | null,
  overrides: Partial<ICentroDayCita> = {},
): ICentroDayCita {
  return {
    centroId,
    salaId,
    inicio: at(10),
    fin: at(11),
    estado: 'confirmada',
    precio: 50,
    ...overrides,
  };
}

function makeStaff(centroId: number | null, usuarioId: number) {
  return { centro_id: centroId, usuario_id: usuarioId };
}

function mockData({
  centros = [] as ICentro[],
  salas = [] as ReturnType<typeof makeSalaRaw>[],
  citas = [] as ICentroDayCita[],
  staff = [] as ReturnType<typeof makeStaff>[],
} = {}) {
  mockCentroFindAll.mockResolvedValue(makePaginatedCentros(centros));
  mockFetchAllSalas.mockResolvedValue(salas);
  mockFetchNetworkTodayCitas.mockResolvedValue(citas);
  mockFetchStaffByCentros.mockResolvedValue(staff);
}

async function renderLoaded(now: Date = NOW) {
  const hook = renderHook(() => useCentrosPage(now), { wrapper: createWrapper() });
  await waitFor(() => {
    expect(hook.result.current.isLoading).toBe(false);
  });
  return hook.result;
}

beforeEach(() => {
  vi.clearAllMocks();
});

// ── Loading / error ───────────────────────────────────────────────────────────

describe('useCentrosPage — loading state', () => {
  it('isLoading is true while the centros query is pending', () => {
    mockData();
    mockCentroFindAll.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useCentrosPage(NOW), { wrapper: createWrapper() });
    expect(result.current.isLoading).toBe(true);
  });

  it('isLoading is true while the salas query is pending', () => {
    mockData();
    mockFetchAllSalas.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useCentrosPage(NOW), { wrapper: createWrapper() });
    expect(result.current.isLoading).toBe(true);
  });

  it('isLoading is true while the citas query is pending', () => {
    mockData();
    mockFetchNetworkTodayCitas.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useCentrosPage(NOW), { wrapper: createWrapper() });
    expect(result.current.isLoading).toBe(true);
  });

  it('isLoading is true while the staff query is pending', () => {
    mockData();
    mockFetchStaffByCentros.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useCentrosPage(NOW), { wrapper: createWrapper() });
    expect(result.current.isLoading).toBe(true);
  });

  it('isLoading becomes false once every query resolves', async () => {
    mockData();
    const result = await renderLoaded();
    expect(result.current.isError).toBe(false);
  });

  it('loads the network citas of the given day', async () => {
    mockData();
    await renderLoaded();
    expect(mockFetchNetworkTodayCitas).toHaveBeenCalledWith(NOW);
  });

  it('loads up to 100 centros in one page', async () => {
    mockData();
    await renderLoaded();
    expect(mockCentroFindAll).toHaveBeenCalledWith({ page: 1, perPage: 100 });
  });
});

describe('useCentrosPage — error state', () => {
  it.each([
    ['centros', () => mockCentroFindAll.mockRejectedValue(new Error('x'))],
    ['salas', () => mockFetchAllSalas.mockRejectedValue(new Error('x'))],
    ['citas', () => mockFetchNetworkTodayCitas.mockRejectedValue(new Error('x'))],
    ['staff', () => mockFetchStaffByCentros.mockRejectedValue(new Error('x'))],
  ])('isError is true when the %s query fails', async (_label, fail) => {
    mockData();
    fail();
    const { result } = renderHook(() => useCentrosPage(NOW), { wrapper: createWrapper() });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });

  it('centros falls back to [] when the centros query fails', async () => {
    mockData();
    mockCentroFindAll.mockRejectedValue(new Error('fail'));
    const { result } = renderHook(() => useCentrosPage(NOW), { wrapper: createWrapper() });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.centros).toHaveLength(0);
    expect(result.current.networkKPIs.centrosTotales).toBe(0);
  });
});

// ── Centros ───────────────────────────────────────────────────────────────────

describe('useCentrosPage — centros and centre counts', () => {
  it('extracts centros from the .data field of the paginated result', async () => {
    mockData({ centros: [makeCentro({ id: 1, nombre: 'Centro Ibiza' })] });
    const result = await renderLoaded();
    expect(result.current.centros.map((c) => c.nombre)).toEqual(['Centro Ibiza']);
  });

  it('counts total and active centros', async () => {
    mockData({
      centros: [
        makeCentro({ id: 1, activo: true }),
        makeCentro({ id: 2, activo: false }),
        makeCentro({ id: 3, activo: true }),
      ],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.centrosTotales).toBe(3);
    expect(result.current.networkKPIs.centrosActivos).toBe(2);
  });
});

// ── Salas KPIs ────────────────────────────────────────────────────────────────

describe('useCentrosPage — sala KPIs', () => {
  it('salasTotales counts salas of listed centres regardless of activa', async () => {
    mockData({
      centros: [makeCentro({ id: 1 }), makeCentro({ id: 2 })],
      salas: [makeSalaRaw(1, 1, true), makeSalaRaw(2, 1, false), makeSalaRaw(3, 2, true)],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.salasTotales).toBe(3);
  });

  it('salasTotales ignores salas of unlisted centres and salas without centre', async () => {
    mockData({
      centros: [makeCentro({ id: 1 })],
      salas: [makeSalaRaw(1, 1), makeSalaRaw(2, 99), makeSalaRaw(3, null)],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.salasTotales).toBe(1);
  });

  it('enMantenimiento counts inactive salas of listed centres', async () => {
    mockData({
      centros: [makeCentro({ id: 1 }), makeCentro({ id: 2 })],
      salas: [
        makeSalaRaw(1, 1, true),
        makeSalaRaw(2, 1, false),
        makeSalaRaw(3, 2, false),
        makeSalaRaw(4, 99, false),
      ],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.enMantenimiento).toBe(2);
  });

  it('salasPorCentro lists centres with ≥ 1 sala in list order', async () => {
    mockData({
      centros: [makeCentro({ id: 1 }), makeCentro({ id: 2 }), makeCentro({ id: 3 })],
      salas: [makeSalaRaw(10, 3), makeSalaRaw(11, 3), makeSalaRaw(12, 1)],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.salasPorCentro).toEqual([
      { centroId: 1, count: 1 },
      { centroId: 3, count: 2 },
    ]);
  });
});

// ── Staff ─────────────────────────────────────────────────────────────────────

describe('useCentrosPage — staff', () => {
  it('personal counts each person once across centres', async () => {
    mockData({
      centros: [makeCentro({ id: 1 }), makeCentro({ id: 2 })],
      staff: [makeStaff(1, 10), makeStaff(2, 10), makeStaff(1, 11)],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.personal).toBe(2);
  });

  it('staffCount per centre counts distinct users of that centre', async () => {
    mockData({
      centros: [makeCentro({ id: 1 }), makeCentro({ id: 2 })],
      staff: [makeStaff(1, 10), makeStaff(1, 11), makeStaff(1, 11), makeStaff(2, 12)],
    });
    const result = await renderLoaded();
    expect(result.current.centroStats.get(1)?.staffCount).toBe(2);
    expect(result.current.centroStats.get(2)?.staffCount).toBe(1);
  });
});

// ── Occupancy ─────────────────────────────────────────────────────────────────

describe('useCentrosPage — occupancy (30-min slots)', () => {
  it('is 0 % with no salas', async () => {
    mockData({ centros: [makeCentro({ id: 1 })], citas: [makeCita(1, 1)] });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.ocupacionHoyPct).toBe(0);
    expect(result.current.centroStats.get(1)?.ocupacionPct).toBe(0);
  });

  it('computes occupied slots / bookable slots for one sala (2 / 23 → 9 %)', async () => {
    mockData({
      centros: [makeCentro({ id: 1 })],
      salas: [makeSalaRaw(10, 1)],
      citas: [makeCita(1, 10)],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.ocupacion).toEqual({ ocupadas: 2, disponibles: 23, pct: 9 });
    expect(result.current.centroStats.get(1)?.ocupacionPct).toBe(9);
  });

  it('counts every billable estado, not only en_curso', async () => {
    mockData({
      centros: [makeCentro({ id: 1 })],
      salas: [makeSalaRaw(10, 1)],
      citas: [
        makeCita(1, 10, { estado: 'pendiente', inicio: at(10), fin: at(11) }),
        makeCita(1, 10, { estado: 'completada', inicio: at(12), fin: at(13) }),
      ],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.ocupacion.ocupadas).toBe(4);
  });

  it('ignores cancelled and no-show citas', async () => {
    mockData({
      centros: [makeCentro({ id: 1 })],
      salas: [makeSalaRaw(10, 1)],
      citas: [
        makeCita(1, 10, { estado: 'cancelada' }),
        makeCita(1, 10, { estado: 'no_presentado' }),
      ],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.ocupacionHoyPct).toBe(0);
  });

  it('an inactive sala adds no bookable slot (does not dilute occupancy)', async () => {
    mockData({
      centros: [makeCentro({ id: 1 })],
      salas: [makeSalaRaw(10, 1, true), makeSalaRaw(11, 1, false)],
      citas: [makeCita(1, 10)],
    });
    const result = await renderLoaded();
    expect(result.current.networkKPIs.ocupacion.disponibles).toBe(23);
  });

  it('an inactive centre blocks all its slots', async () => {
    mockData({
      centros: [makeCentro({ id: 1, activo: false })],
      salas: [makeSalaRaw(10, 1)],
      citas: [makeCita(1, 10)],
    });
    const result = await renderLoaded();
    expect(result.current.centroStats.get(1)?.ocupacion).toEqual({
      ocupadas: 0,
      disponibles: 0,
      pct: 0,
    });
  });

  it('does not count citas of another centre', async () => {
    mockData({
      centros: [makeCentro({ id: 1 }), makeCentro({ id: 2 })],
      salas: [makeSalaRaw(10, 1), makeSalaRaw(20, 2)],
      citas: [makeCita(2, 20, { inicio: at(10), fin: at(21, 30) })],
    });
    const result = await renderLoaded();
    expect(result.current.centroStats.get(1)?.ocupacionPct).toBe(0);
    expect(result.current.centroStats.get(2)?.ocupacionPct).toBe(100);
    // network: 23 / 46 = 50 %
    expect(result.current.networkKPIs.ocupacionHoyPct).toBe(50);
  });

  it('is 0 % on Sunday (every slot blocked)', async () => {
    mockData({
      centros: [makeCentro({ id: 1 })],
      salas: [makeSalaRaw(10, 1)],
      citas: [
        makeCita(1, 10, {
          inicio: new Date(2026, 11, 13, 10),
          fin: new Date(2026, 11, 13, 11),
        }),
      ],
    });
    const result = await renderLoaded(SUNDAY);
    expect(result.current.networkKPIs.ocupacion.disponibles).toBe(0);
    expect(result.current.networkKPIs.ocupacionHoyPct).toBe(0);
  });
});

// ── Per-centre flags ──────────────────────────────────────────────────────────

describe('useCentrosPage — centroStats flags', () => {
  it('salaCount and salasInactivas per centre', async () => {
    mockData({
      centros: [makeCentro({ id: 1 }), makeCentro({ id: 2 })],
      salas: [makeSalaRaw(1, 1), makeSalaRaw(2, 1, false), makeSalaRaw(3, 2)],
    });
    const result = await renderLoaded();
    expect(result.current.centroStats.get(1)).toMatchObject({ salaCount: 2, salasInactivas: 1 });
    expect(result.current.centroStats.get(2)).toMatchObject({ salaCount: 1, salasInactivas: 0 });
  });

  it('tieneSuitePareja is true with an active sala of capacity ≥ 2', async () => {
    mockData({ centros: [makeCentro({ id: 1 })], salas: [makeSalaRaw(1, 1, true, 2)] });
    const result = await renderLoaded();
    expect(result.current.centroStats.get(1)?.tieneSuitePareja).toBe(true);
  });

  it('tieneSuitePareja is false when the only double sala is inactive', async () => {
    mockData({
      centros: [makeCentro({ id: 1 })],
      salas: [makeSalaRaw(1, 1, false, 2), makeSalaRaw(2, 1, true, 1)],
    });
    const result = await renderLoaded();
    expect(result.current.centroStats.get(1)?.tieneSuitePareja).toBe(false);
  });

  it('active centre on Monday 12:00 is open today and open now', async () => {
    mockData({ centros: [makeCentro({ id: 1 })] });
    const result = await renderLoaded(NOW);
    expect(result.current.centroStats.get(1)).toMatchObject({
      abiertoHoy: true,
      abiertoAhora: true,
    });
  });

  it('active centre on Monday 08:00 is open today but not open now', async () => {
    mockData({ centros: [makeCentro({ id: 1 })] });
    const result = await renderLoaded(MONDAY_EARLY);
    expect(result.current.centroStats.get(1)).toMatchObject({
      abiertoHoy: true,
      abiertoAhora: false,
    });
  });

  it('active centre on Sunday is neither open today nor open now', async () => {
    mockData({ centros: [makeCentro({ id: 1 })] });
    const result = await renderLoaded(SUNDAY);
    expect(result.current.centroStats.get(1)).toMatchObject({
      abiertoHoy: false,
      abiertoAhora: false,
    });
  });

  it('inactive centre is never open', async () => {
    mockData({ centros: [makeCentro({ id: 1, activo: false })] });
    const result = await renderLoaded(NOW);
    expect(result.current.centroStats.get(1)).toMatchObject({
      abiertoHoy: false,
      abiertoAhora: false,
    });
  });
});
