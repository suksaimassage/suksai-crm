/**
 * useCatalogoServicios.test.tsx — full Masajes catalogue + categories, and the
 * read hooks that share the rituales query keys (useServicioCentros,
 * useReservasMes).
 *
 * The Supabase adapters are mocked at class level (port implementations); the
 * hooks run against a real QueryClient.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement, ReactNode } from 'react';
import type { IServicioCatalogo, ITipoServicio } from '@domain/models';
import type { TCentroId } from '@domain/types';
import { CATALOGO, TIPOS } from '../../fixtures/rituales.fixtures';

// ── Adapter mocks ─────────────────────────────────────────────────────────────

const mockFindCatalogo = vi.fn<() => Promise<readonly IServicioCatalogo[]>>();
const mockFindCentroIds = vi.fn<(id: number) => Promise<readonly TCentroId[]>>();
const mockFindAllTipos = vi.fn<() => Promise<readonly ITipoServicio[]>>();
const mockCountReservasMes =
  vi.fn<(centroId: number | null, year: number, month: number) => Promise<number>>();

vi.mock('@infra/adapters/SupabaseServicioAdapter', () => ({
  SupabaseServicioAdapter: class {
    findCatalogo = mockFindCatalogo;
    findCentroIds = mockFindCentroIds;
  },
}));
vi.mock('@infra/adapters/SupabaseTipoServicioAdapter', () => ({
  SupabaseTipoServicioAdapter: class {
    findAll = mockFindAllTipos;
  },
}));
vi.mock('@infra/adapters/SupabaseCitaAdapter', () => ({
  SupabaseCitaAdapter: class {
    countReservasMes = mockCountReservasMes;
  },
}));

const { useCatalogoServicios } = await import('@infra/hooks/useCatalogoServicios');
const { useServicioCentros } = await import('@infra/hooks/useServicioCentros');
const { useReservasMes } = await import('@infra/hooks/useReservasMes');

// ── Wrapper ───────────────────────────────────────────────────────────────────

function setup(): {
  qc: QueryClient;
  wrapper: ({ children }: { children: ReactNode }) => ReactElement;
} {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }): ReactElement => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

// ── useCatalogoServicios ──────────────────────────────────────────────────────

describe('useCatalogoServicios', () => {
  it('is loading with empty lists while either read is pending', () => {
    mockFindCatalogo.mockReturnValue(new Promise(() => {}));
    mockFindAllTipos.mockResolvedValue(TIPOS);
    const { wrapper } = setup();

    const { result } = renderHook(() => useCatalogoServicios(), { wrapper });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.servicios).toEqual([]);
    expect(result.current.isError).toBe(false);
  });

  it('returns the whole catalogue (every estado) and the categories', async () => {
    mockFindCatalogo.mockResolvedValue(CATALOGO);
    mockFindAllTipos.mockResolvedValue(TIPOS);
    const { wrapper } = setup();

    const { result } = renderHook(() => useCatalogoServicios(), { wrapper });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.servicios).toEqual(CATALOGO);
    expect(result.current.tipoServicios).toEqual(TIPOS);
    expect(mockFindCatalogo).toHaveBeenCalledTimes(1);
  });

  it('caches the catalogue under ["rituales", "catalogo"]', async () => {
    mockFindCatalogo.mockResolvedValue(CATALOGO);
    mockFindAllTipos.mockResolvedValue(TIPOS);
    const { qc, wrapper } = setup();

    const { result } = renderHook(() => useCatalogoServicios(), { wrapper });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(qc.getQueryData(['rituales', 'catalogo'])).toEqual(CATALOGO);
  });

  it('isError when the catalogue read fails', async () => {
    mockFindCatalogo.mockRejectedValue(new Error('down'));
    mockFindAllTipos.mockResolvedValue(TIPOS);
    const { wrapper } = setup();

    const { result } = renderHook(() => useCatalogoServicios(), { wrapper });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.servicios).toEqual([]);
  });

  it('isError when the categories read fails', async () => {
    mockFindCatalogo.mockResolvedValue(CATALOGO);
    mockFindAllTipos.mockRejectedValue(new Error('tipos down'));
    const { wrapper } = setup();

    const { result } = renderHook(() => useCatalogoServicios(), { wrapper });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });

  it('refetch() retries both reads', async () => {
    mockFindCatalogo.mockRejectedValueOnce(new Error('down')).mockResolvedValue(CATALOGO);
    mockFindAllTipos.mockResolvedValue(TIPOS);
    const { wrapper } = setup();

    const { result } = renderHook(() => useCatalogoServicios(), { wrapper });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    await result.current.refetch();

    await waitFor(() => {
      expect(result.current.servicios).toEqual(CATALOGO);
    });
    expect(result.current.isError).toBe(false);
    expect(mockFindCatalogo).toHaveBeenCalledTimes(2);
    expect(mockFindAllTipos).toHaveBeenCalledTimes(2);
  });
});

// ── useServicioCentros ────────────────────────────────────────────────────────

describe('useServicioCentros', () => {
  it('does not query when servicioId is undefined (create mode)', () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useServicioCentros(undefined), { wrapper });

    expect(result.current.fetchStatus).toBe('idle');
    expect(mockFindCentroIds).not.toHaveBeenCalled();
  });

  it('reads the stored centro ids with ONE adapter call', async () => {
    mockFindCentroIds.mockResolvedValue([10, 20]);
    const { qc, wrapper } = setup();

    const { result } = renderHook(() => useServicioCentros(7), { wrapper });
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual([10, 20]);
    expect(mockFindCentroIds).toHaveBeenCalledTimes(1);
    expect(mockFindCentroIds).toHaveBeenCalledWith(7);
    expect(qc.getQueryData(['rituales', 'servicio-centros', 7])).toEqual([10, 20]);
  });
});

// ── useReservasMes ────────────────────────────────────────────────────────────

describe('useReservasMes', () => {
  it('null centro → counts across every centro for the current local month', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 2, 15, 12, 0, 0)); // 15 March 2026 (local)
    mockCountReservasMes.mockResolvedValue(42);
    const { qc, wrapper } = setup();

    const { result } = renderHook(() => useReservasMes(null), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toBe(42);
    });

    expect(mockCountReservasMes).toHaveBeenCalledWith(null, 2026, 3);
    expect(qc.getQueryData(['rituales', 'reservas-mes', null, 2026, 3])).toBe(42);
  });

  it('a centro id is forwarded to the adapter', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 31, 23, 30, 0)); // last day of December
    mockCountReservasMes.mockResolvedValue(3);
    const { wrapper } = setup();

    const { result } = renderHook(() => useReservasMes(10), { wrapper });
    await waitFor(() => {
      expect(result.current.data).toBe(3);
    });

    expect(mockCountReservasMes).toHaveBeenCalledWith(10, 2026, 12);
  });
});
