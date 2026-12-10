/**
 * useClientes.test.tsx
 *
 * Contract of `useClientes()` (no arguments): a single load of every client
 * with stats (`findAllWithStatsUnpaged`) plus the server-side recurrence KPI
 * (`findRecurrenciaPct`). Rows are mapped with `toClienteTableRow`; the KPI strip
 * is derived client-side with `computeClientesKPI`.
 *
 * Segment rules are covered in clientes.utils.test.ts and the KPI formulas in
 * clientes.list.test.ts — here we only check the hook wires them.
 *
 * Mock strategy: the adapter module is replaced by a real class (the hook calls
 * `new SupabaseClienteAdapter()` at import time) delegating to vi.fn() refs.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { IClienteWithStats } from '@infra/utils/clientes.stats';

// ── Adapter mock ──────────────────────────────────────────────────────────────

const mockFindAllWithStatsUnpaged = vi.fn<() => Promise<readonly IClienteWithStats[]>>();
const mockFindRecurrenciaPct = vi.fn<() => Promise<number>>();

vi.mock('@infra/adapters/SupabaseClienteAdapter', () => ({
  SupabaseClienteAdapter: class MockClienteAdapter {
    findAllWithStatsUnpaged(): Promise<readonly IClienteWithStats[]> {
      return mockFindAllWithStatsUnpaged();
    }
    findRecurrenciaPct(): Promise<number> {
      return mockFindRecurrenciaPct();
    }
  },
}));

import { useClientes, toClienteTableRow, CLIENTES_QUERY_KEYS } from '@infra/hooks/useClientes';

// ── Helpers ───────────────────────────────────────────────────────────────────

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number): Date => new Date(Date.now() - days * DAY_MS);

function makeStats(overrides: {
  id?: number;
  nombre?: string;
  apellidos?: string;
  email?: string | null;
  activo?: boolean;
  createdAt?: Date;
  ultimaVisita?: Date | null;
  gastoAnual?: number;
  totalVisitasAnio?: number;
  frecuenciaVisitas?: number;
  ritualFavorito?: string | null;
  proximaCita?: { inicio: Date } | null;
}): IClienteWithStats {
  const createdAt = overrides.createdAt ?? daysAgo(400);
  return {
    cliente: {
      id: overrides.id ?? 1,
      nombre: overrides.nombre ?? 'Test',
      apellidos: overrides.apellidos ?? 'User',
      email: overrides.email !== undefined ? overrides.email : 'test@example.com',
      telefono: '+34 600 000 000',
      fechaNacimiento: null,
      observaciones: null,
      activo: overrides.activo ?? true,
      createdAt,
      updatedAt: createdAt,
    },
    ultimaVisita: overrides.ultimaVisita !== undefined ? overrides.ultimaVisita : null,
    totalVisitasAnio: overrides.totalVisitasAnio ?? 0,
    frecuenciaVisitas: overrides.frecuenciaVisitas ?? 0,
    ritualFavorito: overrides.ritualFavorito ?? null,
    gastoAnual: overrides.gastoAnual ?? 0,
    proximaCita: overrides.proximaCita ?? null,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockFindAllWithStatsUnpaged.mockResolvedValue([]);
  mockFindRecurrenciaPct.mockResolvedValue(0);
});

// ── toClienteTableRow ────────────────────────────────────────────────────────

describe('toClienteTableRow', () => {
  it('maps every field of the stats row', () => {
    const ultima = daysAgo(10);
    const proxima = { inicio: daysAgo(-3) };
    const createdAt = daysAgo(400);
    const row = toClienteTableRow(
      makeStats({
        id: 7,
        nombre: 'Lucía',
        apellidos: 'Ramos',
        email: 'lucia@example.com',
        createdAt,
        ultimaVisita: ultima,
        gastoAnual: 320.5,
        totalVisitasAnio: 4,
        frecuenciaVisitas: 1.5,
        ritualFavorito: 'Tailandés',
        proximaCita: proxima,
      }),
    );

    expect(row).toEqual({
      clienteId: 7,
      nombreCompleto: 'Lucía Ramos',
      telefono: '+34 600 000 000',
      email: 'lucia@example.com',
      segmento: 'activo',
      activo: true,
      ultimaVisita: ultima,
      ritualFavorito: 'Tailandés',
      duracionRitual: null,
      frecuenciaVisitas: 1.5,
      gastoAnual: 320.5,
      totalVisitasAnio: 4,
      proximaCita: proxima,
      createdAt,
    });
  });

  it('trims the full name when apellidos is empty', () => {
    expect(toClienteTableRow(makeStats({ nombre: 'Ana', apellidos: '' })).nombreCompleto).toBe(
      'Ana',
    );
  });

  it('a client deactivated in DB maps to segmento «inactivo» and activo=false', () => {
    const row = toClienteTableRow(makeStats({ activo: false, gastoAnual: 5000 }));
    expect(row.segmento).toBe('inactivo');
    expect(row.activo).toBe(false);
  });

  it('spend in EUROS ≥ 1000 → segmento «vip»', () => {
    expect(toClienteTableRow(makeStats({ gastoAnual: 1000 })).segmento).toBe('vip');
  });
});

// ── Hook: data ────────────────────────────────────────────────────────────────

describe('useClientes — data', () => {
  it('query keys live under the shared «clientes» prefix', () => {
    expect(CLIENTES_QUERY_KEYS.list()).toEqual(['clientes', 'list', 'all']);
    expect(CLIENTES_QUERY_KEYS.recurrencia()).toEqual(['clientes', 'kpi', 'recurrencia']);
  });

  it('returns every client (active and deactivated) mapped to table rows', async () => {
    mockFindAllWithStatsUnpaged.mockResolvedValue([
      makeStats({ id: 1, nombre: 'Ana' }),
      makeStats({ id: 2, nombre: 'Bea', activo: false }),
    ]);

    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.rows).toHaveLength(2);
    });
    expect(result.current.rows.map((r) => [r.clienteId, r.activo])).toEqual([
      [1, true],
      [2, false],
    ]);
  });

  it('derives the KPI strip from the rows and takes recurrenciaPct from the RPC', async () => {
    mockFindAllWithStatsUnpaged.mockResolvedValue([
      makeStats({ id: 1, createdAt: daysAgo(3), totalVisitasAnio: 2, gastoAnual: 100 }),
      makeStats({ id: 2, totalVisitasAnio: 1, gastoAnual: 50 }),
      makeStats({ id: 3, activo: false }),
    ]);
    mockFindRecurrenciaPct.mockResolvedValue(42);

    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.kpi).toEqual({
      totalClientes: 2,
      nuevos30Dias: 1,
      nuevosPctTotal: 50,
      inactivos: 1,
      recurrenciaPct: 42,
      gastoMedioCliente: 75,
    });
  });

  it('empty adapter result → rows [] and zero KPIs', async () => {
    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.rows).toEqual([]);
    expect(result.current.kpi.totalClientes).toBe(0);
  });
});

// ── Hook: loading / error ────────────────────────────────────────────────────

describe('useClientes — loading state', () => {
  it('isLoading is true while the rows query is pending', () => {
    mockFindAllWithStatsUnpaged.mockReturnValue(new Promise(() => undefined));

    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    expect(result.current.isLoading).toBe(true);
  });

  it('isLoading stays true while only the recurrence query is pending', async () => {
    mockFindRecurrenciaPct.mockReturnValue(new Promise(() => undefined));
    mockFindAllWithStatsUnpaged.mockResolvedValue([makeStats({})]);

    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.rows).toHaveLength(1);
    });
    expect(result.current.isLoading).toBe(true);
  });
});

describe('useClientes — error state', () => {
  it('isError when the rows query fails; rows fall back to []', async () => {
    mockFindAllWithStatsUnpaged.mockRejectedValue(new Error('network'));

    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.rows).toEqual([]);
  });

  it('isError when the recurrence RPC fails; recurrenciaPct falls back to 0', async () => {
    mockFindRecurrenciaPct.mockRejectedValue(new Error('rpc'));
    mockFindAllWithStatsUnpaged.mockResolvedValue([makeStats({})]);

    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.kpi.recurrenciaPct).toBe(0);
  });
});

describe('useClientes — refetch', () => {
  it('refetch re-runs both adapter calls', async () => {
    const { result } = renderHook(() => useClientes(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(mockFindAllWithStatsUnpaged).toHaveBeenCalledTimes(1);
    expect(mockFindRecurrenciaPct).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(mockFindAllWithStatsUnpaged).toHaveBeenCalledTimes(2);
    });
    expect(mockFindRecurrenciaPct).toHaveBeenCalledTimes(2);
  });
});
