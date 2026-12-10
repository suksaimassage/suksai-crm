/**
 * useDashboardTopClientes.test.tsx
 *
 * «Clientes relevantes» aggregation. The adapter is class-mocked (never
 * Supabase); the hook's real grouping / ranking / next-vs-last logic runs.
 *
 * Contract under test (IDashboardClientRow):
 *   - LTV = sum of servicios.precio in euros, coercing PostgREST string numerics
 *   - visits = number of non-cancelled citas, rows without client skipped
 *   - ranking by LTV desc, top 10 only
 *   - nextAppointment = earliest cita ≥ now; lastAppointment = latest cita < now
 *   - disabled for a null centro; error flag on adapter failure
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const fetchTopClientData = vi.fn();
const fetchLastAppointmentsByClients = vi.fn();

vi.mock('@infra/adapters/SupabaseDashboardAdapter', () => ({
  SupabaseDashboardAdapter: class {
    fetchTopClientData(...args: unknown[]): unknown {
      return fetchTopClientData(...args);
    }
    fetchLastAppointmentsByClients(...args: unknown[]): unknown {
      return fetchLastAppointmentsByClients(...args);
    }
  },
}));

import { useDashboardTopClientes } from '@infra/hooks/useDashboardTopClientes';
import type {
  ICitaConClientePrecio,
  ILastAppointmentRaw,
} from '@infra/adapters/SupabaseDashboardAdapter';

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** Mon 7 Dec 2026, 12:00 local. */
const NOW = new Date(2026, 11, 7, 12, 0);

function cita(
  clienteId: number,
  precio: number | string | null,
  overrides: Partial<ICitaConClientePrecio> = {},
): ICitaConClientePrecio {
  return {
    id: clienteId * 100,
    cliente_id: clienteId,
    estado: 'completada',
    fecha_inicio: '2026-11-01T10:00:00.000Z',
    clientes: { id: clienteId, nombre: `Nombre${String(clienteId)}`, apellidos: 'Apellido' },
    // PostgREST may serialize numeric(10,2) as a string despite the generated type.
    servicios: { precio: precio as number | null },
    ...overrides,
  };
}

function appt(clienteId: number, fecha: string | null): ILastAppointmentRaw {
  return { cliente_id: clienteId, fecha_inicio: fecha, servicios: null, salas: null };
}

function wrapper({ children }: { readonly children: ReactNode }): ReactNode {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  fetchLastAppointmentsByClients.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('useDashboardTopClientes — disabled', () => {
  it('does not fetch and returns an empty list for a null centro', () => {
    const { result } = renderHook(() => useDashboardTopClientes(null), { wrapper });
    expect(fetchTopClientData).not.toHaveBeenCalled();
    expect(result.current).toEqual({ data: [], isLoading: false, isError: false });
  });
});

describe('useDashboardTopClientes — aggregation', () => {
  it('fetches the centre citas', async () => {
    fetchTopClientData.mockResolvedValue([]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(fetchTopClientData).toHaveBeenCalledWith(4);
  });

  it('returns an empty list without fetching dates when there are no citas', async () => {
    fetchTopClientData.mockResolvedValue([]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.data).toEqual([]);
    expect(fetchLastAppointmentsByClients).not.toHaveBeenCalled();
  });

  it('sums string and numeric prices into the LTV and counts visits', async () => {
    fetchTopClientData.mockResolvedValue([cita(1, '40.50'), cita(1, 30), cita(1, null)]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(1);
    });
    expect(result.current.data[0]).toMatchObject({
      id: 1,
      nombre: 'Nombre1',
      apellidos: 'Apellido',
      ltv: 70.5,
      numeroVisitas: 3,
    });
  });

  it('treats a non-numeric price as 0', async () => {
    fetchTopClientData.mockResolvedValue([cita(1, 'n/a'), cita(1, 25)]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(1);
    });
    expect(result.current.data[0]?.ltv).toBe(25);
  });

  it('skips rows without a client join', async () => {
    fetchTopClientData.mockResolvedValue([cita(1, 50), cita(2, 999, { clientes: null })]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(1);
    });
    expect(result.current.data[0]?.id).toBe(1);
  });

  it('maps null apellidos to an empty string', async () => {
    fetchTopClientData.mockResolvedValue([
      cita(1, 50, { clientes: { id: 1, nombre: 'Lucía', apellidos: null } }),
    ]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(1);
    });
    expect(result.current.data[0]?.apellidos).toBe('');
  });

  it('ranks by LTV descending and keeps the top 10', async () => {
    const rows = Array.from({ length: 12 }, (_, i) => cita(i + 1, (i + 1) * 10));
    fetchTopClientData.mockResolvedValue(rows);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(10);
    });
    expect(result.current.data.map((c) => c.id)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    expect(fetchLastAppointmentsByClients).toHaveBeenCalledWith(
      4,
      [12, 11, 10, 9, 8, 7, 6, 5, 4, 3],
    );
  });
});

describe('useDashboardTopClientes — next / last cita', () => {
  it('picks the earliest future cita as next and the latest past one as last', async () => {
    fetchTopClientData.mockResolvedValue([cita(1, 50)]);
    // Adapter contract: ordered by fecha_inicio DESC.
    fetchLastAppointmentsByClients.mockResolvedValue([
      appt(1, '2026-12-20T10:00:00.000Z'),
      appt(1, '2026-12-10T10:00:00.000Z'),
      appt(1, '2026-12-01T10:00:00.000Z'),
      appt(1, '2026-11-01T10:00:00.000Z'),
    ]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(1);
    });
    expect(result.current.data[0]).toMatchObject({
      nextAppointment: '2026-12-10T10:00:00.000Z',
      lastAppointment: '2026-12-01T10:00:00.000Z',
    });
  });

  it('counts a cita starting exactly now as the next one', async () => {
    fetchTopClientData.mockResolvedValue([cita(1, 50)]);
    fetchLastAppointmentsByClients.mockResolvedValue([appt(1, NOW.toISOString())]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(1);
    });
    expect(result.current.data[0]?.nextAppointment).toBe(NOW.toISOString());
    expect(result.current.data[0]?.lastAppointment).toBeNull();
  });

  it('leaves both dates null when the client has no dated cita', async () => {
    fetchTopClientData.mockResolvedValue([cita(1, 50), cita(2, 40)]);
    fetchLastAppointmentsByClients.mockResolvedValue([
      appt(1, null),
      appt(2, '2026-11-15T10:00:00.000Z'),
    ]);
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toHaveLength(2);
    });
    expect(result.current.data[0]).toMatchObject({
      id: 1,
      nextAppointment: null,
      lastAppointment: null,
    });
    expect(result.current.data[1]).toMatchObject({
      id: 2,
      nextAppointment: null,
      lastAppointment: '2026-11-15T10:00:00.000Z',
    });
  });
});

describe('useDashboardTopClientes — errors', () => {
  it('exposes isError when the adapter fails', async () => {
    fetchTopClientData.mockRejectedValue(new Error('network'));
    const { result } = renderHook(() => useDashboardTopClientes(4), { wrapper });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.data).toEqual([]);
  });
});
