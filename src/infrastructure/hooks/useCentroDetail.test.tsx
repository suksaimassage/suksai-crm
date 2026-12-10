/**
 * useCentroDetail.test.tsx — salas of one centre + today's slot occupancy
 * and day totals (Fase 6).
 *
 * Citas come from the network day query (`fetchNetworkTodayCitas`) filtered
 * by centre in memory. Every test passes an explicit `now` so the slot math
 * is deterministic (TZ pinned to Europe/Madrid).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { ISala } from '@domain/models';
import type { ICentroDayCita } from '@domain/services/centroOccupancy';

// ── Adapter mocks ─────────────────────────────────────────────────────────────

const mockSalaFindByCentro = vi.fn();
const mockFetchNetworkTodayCitas = vi.fn();

vi.mock('@infra/adapters/SupabaseSalaAdapter', () => ({
  SupabaseSalaAdapter: class {
    findByCentro(...args: unknown[]) {
      return mockSalaFindByCentro(...args);
    }
  },
}));

vi.mock('@infra/adapters/SupabaseDashboardAdapter', () => ({
  SupabaseDashboardAdapter: class {
    fetchNetworkTodayCitas(...args: unknown[]) {
      return mockFetchNetworkTodayCitas(...args);
    }
  },
}));

// ── Import after mocks ────────────────────────────────────────────────────────

import { useCentroDetail } from './useCentroDetail';

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** Monday 2026-12-07 10:30 local. */
const NOW = new Date(2026, 11, 7, 10, 30);
const SUNDAY = new Date(2026, 11, 13, 10, 30);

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

function makeSala(id: number, activa = true): ISala {
  return { id, centroId: 1, nombre: `Sala ${id}`, capacidad: 1, activa, descripcion: null };
}

/** 10:00–11:00 by default (2 slots, running at NOW). */
function makeCita(salaId: number | null, overrides: Partial<ICentroDayCita> = {}): ICentroDayCita {
  return {
    centroId: 1,
    salaId,
    inicio: at(10),
    fin: at(11),
    estado: 'confirmada',
    precio: 40,
    ...overrides,
  };
}

async function renderLoaded(
  centroId: number | null = 1,
  options: { centroActivo?: boolean; now?: Date } = { now: NOW },
) {
  const hook = renderHook(() => useCentroDetail(centroId, options), {
    wrapper: createWrapper(),
  });
  await waitFor(() => {
    expect(hook.result.current.isLoading).toBe(false);
  });
  return hook.result;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockSalaFindByCentro.mockResolvedValue([]);
  mockFetchNetworkTodayCitas.mockResolvedValue([]);
});

// ── Disabled ──────────────────────────────────────────────────────────────────

describe('useCentroDetail — disabled when centroId is null', () => {
  it('does not call any adapter', async () => {
    await renderLoaded(null);
    expect(mockSalaFindByCentro).not.toHaveBeenCalled();
    expect(mockFetchNetworkTodayCitas).not.toHaveBeenCalled();
  });

  it('returns empty salas and zeroed KPIs', async () => {
    const result = await renderLoaded(null);
    expect(result.current.salas).toHaveLength(0);
    expect(result.current.detailKPIs).toEqual({
      salaCount: 0,
      ocupacion: { ocupadas: 0, disponibles: 0, pct: 0 },
      ocupacionPct: 0,
      sesionesHoy: 0,
      ingresoHoyEuros: 0,
    });
  });
});

// ── Fetching ──────────────────────────────────────────────────────────────────

describe('useCentroDetail — fetching', () => {
  it('calls findByCentro with the centroId', async () => {
    await renderLoaded(5);
    expect(mockSalaFindByCentro).toHaveBeenCalledWith(5);
  });

  it('loads the network citas of the given day', async () => {
    await renderLoaded(1);
    expect(mockFetchNetworkTodayCitas).toHaveBeenCalledWith(NOW);
  });

  it('exposes the salas in adapter order and their count', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(3), makeSala(1)]);
    const result = await renderLoaded();
    expect(result.current.salas.map((s) => s.id)).toEqual([3, 1]);
    expect(result.current.detailKPIs.salaCount).toBe(2);
  });

  it('defaults centroActivo to true and now to the current time', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    try {
      mockSalaFindByCentro.mockResolvedValue([makeSala(1)]);
      mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(1)]);
      const result = await renderLoaded(1, {});
      expect(result.current.salaSlots.get(1)?.enSesion).toBe(true);
      expect(result.current.detailKPIs.ocupacion.disponibles).toBe(23);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ── Slots ─────────────────────────────────────────────────────────────────────

describe('useCentroDetail — salaSlots', () => {
  it('builds 23 slots per sala with the occupied ones marked', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(1)]);
    mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(1)]);
    const result = await renderLoaded();
    const slots = result.current.salaSlots.get(1);
    expect(slots?.slots).toHaveLength(23);
    expect(slots?.ocupadas).toBe(2);
  });

  it('marks enSesion for a sala with a cita running now', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(1), makeSala(2)]);
    mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(1)]);
    const result = await renderLoaded();
    expect(result.current.salaSlots.get(1)?.enSesion).toBe(true);
    expect(result.current.salaSlots.get(2)?.enSesion).toBe(false);
  });

  it('ignores citas of other centres', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(1)]);
    mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(1, { centroId: 2 })]);
    const result = await renderLoaded();
    expect(result.current.salaSlots.get(1)?.ocupadas).toBe(0);
    expect(result.current.detailKPIs.sesionesHoy).toBe(0);
  });

  it('blocks every slot of an inactive sala', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(1, false)]);
    const result = await renderLoaded();
    expect(result.current.salaSlots.get(1)?.slots.every((s) => s === 'bloqueada')).toBe(true);
  });

  it('blocks every slot when the centre is inactive', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(1)]);
    mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(1)]);
    const result = await renderLoaded(1, { centroActivo: false, now: NOW });
    expect(result.current.salaSlots.get(1)?.disponibles).toBe(0);
    expect(result.current.detailKPIs.ocupacionPct).toBe(0);
  });

  it('blocks every slot on Sunday', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(1)]);
    const result = await renderLoaded(1, { now: SUNDAY });
    expect(result.current.salaSlots.get(1)?.disponibles).toBe(0);
  });
});

// ── KPIs ──────────────────────────────────────────────────────────────────────

describe('useCentroDetail — detailKPIs', () => {
  it('ocupacionPct = occupied / bookable slots of the centre (2 / 46 → 4 %)', async () => {
    mockSalaFindByCentro.mockResolvedValue([makeSala(1), makeSala(2)]);
    mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(1)]);
    const result = await renderLoaded();
    expect(result.current.detailKPIs.ocupacion).toEqual({ ocupadas: 2, disponibles: 46, pct: 4 });
    expect(result.current.detailKPIs.ocupacionPct).toBe(4);
  });

  it('ocupacionPct is 0 with no salas', async () => {
    mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(1)]);
    const result = await renderLoaded();
    expect(result.current.detailKPIs.ocupacionPct).toBe(0);
  });

  it('sesionesHoy counts every cita except cancelada / no_presentado (no truncation)', async () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      makeCita(1, { inicio: at(10 + (i % 10)), fin: at(11 + (i % 10)) }),
    );
    mockFetchNetworkTodayCitas.mockResolvedValue([
      ...many,
      makeCita(1, { estado: 'cancelada' }),
      makeCita(1, { estado: 'no_presentado' }),
    ]);
    const result = await renderLoaded();
    expect(result.current.detailKPIs.sesionesHoy).toBe(12);
  });

  it('sesionesHoy counts citas without sala', async () => {
    mockFetchNetworkTodayCitas.mockResolvedValue([makeCita(null)]);
    const result = await renderLoaded();
    expect(result.current.detailKPIs.sesionesHoy).toBe(1);
  });

  it('ingresoHoyEuros sums euro prices of completada citas only', async () => {
    mockFetchNetworkTodayCitas.mockResolvedValue([
      makeCita(1, { estado: 'completada', precio: 45 }),
      makeCita(1, { estado: 'completada', precio: 30.5 }),
      makeCita(1, { estado: 'confirmada', precio: 100 }),
      makeCita(1, { estado: 'completada', precio: null }),
    ]);
    const result = await renderLoaded();
    expect(result.current.detailKPIs.ingresoHoyEuros).toBe(75.5);
  });
});

// ── Errors ────────────────────────────────────────────────────────────────────

describe('useCentroDetail — error state', () => {
  it('isError is true when the sala adapter throws', async () => {
    mockSalaFindByCentro.mockRejectedValue(new Error('Sala error'));
    const { result } = renderHook(() => useCentroDetail(1, { now: NOW }), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });

  it('isError is true when the citas adapter throws', async () => {
    mockFetchNetworkTodayCitas.mockRejectedValue(new Error('Citas error'));
    const { result } = renderHook(() => useCentroDetail(1, { now: NOW }), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});
