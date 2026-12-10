/**
 * useServicioMutations.test.tsx — write hooks of the Masajes catalogue:
 *   useCreateServicio   create + deduplicated centro assignment
 *   useUpdateServicio   update + centro diff against the STORED ids
 *   useServicioEstado   archivar / desactivar / activar (setEstado)
 * and the cache keys every mutation invalidates (catalogue, servicio-centros,
 * agenda picker).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MockInstance } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement, ReactNode } from 'react';
import type { ICreateServicioDTO, IServicio, IServicioCentro } from '@domain/models';
import type { TCentroId, TEstadoServicio } from '@domain/types';
import { BusinessRuleViolation } from '@domain/types';
import { makeServicio } from '../../fixtures/rituales.fixtures';

// ── Adapter mock ──────────────────────────────────────────────────────────────

const mockCreate = vi.fn<(dto: ICreateServicioDTO) => Promise<IServicio>>();
const mockUpdate = vi.fn<(id: number, dto: unknown) => Promise<IServicio>>();
const mockFindCentroIds = vi.fn<(id: number) => Promise<readonly TCentroId[]>>();
const mockAssign = vi.fn<(data: IServicioCentro) => Promise<IServicioCentro>>();
const mockRemove = vi.fn<(servicioId: number, centroId: number) => Promise<void>>();
const mockSetEstado = vi.fn<(id: number, estado: TEstadoServicio) => Promise<IServicio>>();

vi.mock('@infra/adapters/SupabaseServicioAdapter', () => ({
  SupabaseServicioAdapter: class {
    create = mockCreate;
    update = mockUpdate;
    findCentroIds = mockFindCentroIds;
    assignToCentro = mockAssign;
    removeFromCentro = mockRemove;
    setEstado = mockSetEstado;
  },
}));

const { useCreateServicio } = await import('@infra/hooks/useCreateServicio');
const { useUpdateServicio } = await import('@infra/hooks/useUpdateServicio');
const { useArchivarServicio, useDesactivarServicio, useActivarServicio } =
  await import('@infra/hooks/useServicioEstado');
const { RITUALES_QUERY_KEYS, AGENDA_SERVICIO_PICKER_KEY } =
  await import('@infra/hooks/rituales.queryKeys');

// ── Wrapper ───────────────────────────────────────────────────────────────────

type TInvalidateSpy = MockInstance<QueryClient['invalidateQueries']>;

function setup(): {
  qc: QueryClient;
  invalidate: TInvalidateSpy;
  wrapper: ({ children }: { children: ReactNode }) => ReactElement;
} {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(qc, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }): ReactElement => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, invalidate, wrapper };
}

const invalidatedKeys = (spy: TInvalidateSpy): unknown[] =>
  spy.mock.calls.map((call) => (call[0] as { queryKey: unknown }).queryKey);

const SERVICIO = makeServicio({ id: 7 });
const DTO: ICreateServicioDTO = {
  nombre: 'Masaje Thai',
  tipoServicioId: 1,
  duracionMinutos: 60,
  precioBase: 50,
};

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue(SERVICIO);
  mockUpdate.mockResolvedValue(SERVICIO);
  mockAssign.mockImplementation((data) => Promise.resolve(data));
  mockRemove.mockResolvedValue(undefined);
  mockSetEstado.mockResolvedValue(SERVICIO);
});

// ── useCreateServicio ─────────────────────────────────────────────────────────

describe('useCreateServicio', () => {
  it('creates the servicio and assigns each selected centro once (deduplicated)', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useCreateServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ dto: DTO, centroIds: [10, 20, 10] });
    });

    expect(mockCreate).toHaveBeenCalledWith(DTO);
    expect(mockAssign).toHaveBeenCalledTimes(2);
    expect(mockAssign).toHaveBeenCalledWith({
      servicioId: 7,
      centroId: 10,
      precioPersonalizado: null,
      activo: true,
    });
    expect(mockAssign).toHaveBeenCalledWith(expect.objectContaining({ centroId: 20 }));
  });

  it('no centros → no assignment', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useCreateServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ dto: DTO, centroIds: [] });
    });
    expect(mockAssign).not.toHaveBeenCalled();
  });

  it('invalidates catalogue, the servicio centros and the agenda picker', async () => {
    const { invalidate, wrapper } = setup();
    const { result } = renderHook(() => useCreateServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ dto: DTO, centroIds: [10] });
    });

    expect(invalidatedKeys(invalidate)).toEqual(
      expect.arrayContaining([
        RITUALES_QUERY_KEYS.catalogo,
        RITUALES_QUERY_KEYS.servicioCentros(7),
        AGENDA_SERVICIO_PICKER_KEY,
      ]),
    );
  });

  it('still invalidates the catalogue when an assignment fails (partial failure)', async () => {
    mockAssign.mockRejectedValue(new Error('assign failed'));
    const { invalidate, wrapper } = setup();
    const { result } = renderHook(() => useCreateServicio(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ dto: DTO, centroIds: [10] })).rejects.toThrow(
        'assign failed',
      );
    });

    await waitFor(() => {
      expect(invalidatedKeys(invalidate)).toContainEqual(RITUALES_QUERY_KEYS.catalogo);
    });
    // The servicio id is unknown on error → invalidates every servicio-centros query.
    expect(invalidatedKeys(invalidate)).toContainEqual(RITUALES_QUERY_KEYS.servicioCentrosAll);
  });
});

// ── useUpdateServicio ─────────────────────────────────────────────────────────

describe('useUpdateServicio', () => {
  it('without centroIds only updates the fields (assignments untouched)', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useUpdateServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ id: 7, dto: { nombre: 'Nuevo' } });
    });

    expect(mockUpdate).toHaveBeenCalledWith(7, { nombre: 'Nuevo' });
    expect(mockFindCentroIds).not.toHaveBeenCalled();
    expect(mockAssign).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('diffs the desired centros against the STORED ones (adds + removes only the delta)', async () => {
    mockFindCentroIds.mockResolvedValue([10, 20]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useUpdateServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ id: 7, dto: {}, centroIds: [20, 30] });
    });

    expect(mockFindCentroIds).toHaveBeenCalledWith(7);
    expect(mockAssign).toHaveBeenCalledTimes(1);
    expect(mockAssign).toHaveBeenCalledWith(
      expect.objectContaining({ servicioId: 7, centroId: 30 }),
    );
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith(7, 10);
  });

  it('same set → no insert / delete', async () => {
    mockFindCentroIds.mockResolvedValue([10, 20]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useUpdateServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ id: 7, dto: {}, centroIds: [20, 10, 10] });
    });

    expect(mockAssign).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });

  it('propagates a removal failure and still invalidates the catalogue', async () => {
    mockFindCentroIds.mockResolvedValue([10]);
    mockRemove.mockRejectedValue(
      new BusinessRuleViolation('0 rows', 'SERVICIO_CENTRO_NOT_REMOVED'),
    );
    const { invalidate, wrapper } = setup();
    const { result } = renderHook(() => useUpdateServicio(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ id: 7, dto: {}, centroIds: [] }),
      ).rejects.toBeInstanceOf(BusinessRuleViolation);
    });

    await waitFor(() => {
      expect(invalidatedKeys(invalidate)).toEqual(
        expect.arrayContaining([
          RITUALES_QUERY_KEYS.catalogo,
          RITUALES_QUERY_KEYS.servicioCentros(7),
          AGENDA_SERVICIO_PICKER_KEY,
        ]),
      );
    });
  });
});

// ── useServicioEstado ─────────────────────────────────────────────────────────

describe('useServicioEstado', () => {
  it.each([
    ['useArchivarServicio', useArchivarServicio, 'archivado'],
    ['useDesactivarServicio', useDesactivarServicio, 'inactivo'],
    ['useActivarServicio', useActivarServicio, 'activo'],
  ] as const)('%s sets estado %s', async (_name, useHook, estado) => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useHook(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(7);
    });

    expect(mockSetEstado).toHaveBeenCalledWith(7, estado);
  });

  it('on success invalidates catalogue, the servicio centros and the agenda picker', async () => {
    const { invalidate, wrapper } = setup();
    const { result } = renderHook(() => useArchivarServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(7);
    });

    expect(invalidatedKeys(invalidate)).toEqual([
      RITUALES_QUERY_KEYS.catalogo,
      RITUALES_QUERY_KEYS.servicioCentros(7),
      AGENDA_SERVICIO_PICKER_KEY,
    ]);
  });

  it('on error does not invalidate and exposes isError', async () => {
    mockSetEstado.mockRejectedValue(new Error('denied'));
    const { invalidate, wrapper } = setup();
    const { result } = renderHook(() => useDesactivarServicio(), { wrapper });

    act(() => {
      result.current.mutate(7);
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('an invalidated catalogue query is refetched (marked stale)', async () => {
    const { qc, wrapper } = setup();
    qc.setQueryData(RITUALES_QUERY_KEYS.catalogo, []);
    const { result } = renderHook(() => useActivarServicio(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(7);
    });

    expect(qc.getQueryState(RITUALES_QUERY_KEYS.catalogo)?.isInvalidated).toBe(true);
  });
});
