/**
 * useCentroDeletion.test.tsx — centro delete flow (Fase 6): active-citas guard
 * (next 30 days) → «Cannot be deleted» or confirmation → soft delete.
 *
 * Dependencies are mocked at the module boundary (`useDeleteCentro`,
 * `useActiveCitasByCentro`); the real state machine runs.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { TCentroId } from '@domain/types';

const mockDeleteMutateAsync = vi.fn<(id: TCentroId) => Promise<void>>();
const mockCheck = vi.fn<(centroId: TCentroId) => Promise<number>>();
let mockIsPending = false;

vi.mock('@infra/hooks/useDeleteCentro', () => ({
  useDeleteCentro: () => ({
    mutateAsync: mockDeleteMutateAsync,
    get isPending() {
      return mockIsPending;
    },
  }),
}));

vi.mock('@infra/hooks/useActiveCitasByCentro', () => ({
  useActiveCitasByCentro: () => ({ check: mockCheck }),
}));

import { useCentroDeletion } from '@infra/hooks/useCentroDeletion';

const CENTRO_ID: TCentroId = 7;

beforeEach(() => {
  vi.clearAllMocks();
  mockIsPending = false;
  mockDeleteMutateAsync.mockResolvedValue(undefined);
});

describe('useCentroDeletion — initial state', () => {
  it('starts with every dialog closed and nothing in flight', () => {
    const { result } = renderHook(() => useCentroDeletion());
    expect(result.current).toMatchObject({
      isChecking: false,
      guardOpen: false,
      guardCount: 0,
      confirmOpen: false,
      isDeleting: false,
    });
  });

  it('passes the delete mutation pending flag through as isDeleting', () => {
    mockIsPending = true;
    const { result } = renderHook(() => useCentroDeletion());
    expect(result.current.isDeleting).toBe(true);
  });
});

describe('useCentroDeletion — requestDelete', () => {
  it('checks the active citas of the centro', async () => {
    mockCheck.mockResolvedValue(0);
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    expect(mockCheck).toHaveBeenCalledWith(CENTRO_ID);
  });

  it('is checking while the guard is in flight', async () => {
    let resolveCheck: (n: number) => void = () => undefined;
    mockCheck.mockReturnValue(
      new Promise<number>((resolve) => {
        resolveCheck = resolve;
      }),
    );
    const { result } = renderHook(() => useCentroDeletion());
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.requestDelete(CENTRO_ID);
    });
    expect(result.current.isChecking).toBe(true);
    await act(async () => {
      resolveCheck(0);
      await pending;
    });
    expect(result.current.isChecking).toBe(false);
  });

  it('with active citas opens the guard with the count (no confirmation)', async () => {
    mockCheck.mockResolvedValue(5);
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    expect(result.current.guardOpen).toBe(true);
    expect(result.current.guardCount).toBe(5);
    expect(result.current.confirmOpen).toBe(false);
  });

  it('without active citas opens the confirmation', async () => {
    mockCheck.mockResolvedValue(0);
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    expect(result.current.confirmOpen).toBe(true);
    expect(result.current.guardOpen).toBe(false);
  });

  it('a failed check fails open to the confirmation', async () => {
    mockCheck.mockRejectedValue(new Error('network'));
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    expect(result.current.confirmOpen).toBe(true);
    expect(result.current.isChecking).toBe(false);
  });
});

describe('useCentroDeletion — confirmDelete', () => {
  it('returns false and does not delete when nothing was requested', async () => {
    const { result } = renderHook(() => useCentroDeletion());
    let ok = true;
    await act(async () => {
      ok = await result.current.confirmDelete();
    });
    expect(ok).toBe(false);
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled();
  });

  it('deactivates the requested centro, closes the confirmation and returns true', async () => {
    mockCheck.mockResolvedValue(0);
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    let ok = false;
    await act(async () => {
      ok = await result.current.confirmDelete();
    });
    expect(ok).toBe(true);
    expect(mockDeleteMutateAsync).toHaveBeenCalledWith(CENTRO_ID);
    expect(result.current.confirmOpen).toBe(false);
  });

  it('keeps the confirmation open and returns false when the delete fails', async () => {
    mockCheck.mockResolvedValue(0);
    mockDeleteMutateAsync.mockRejectedValue(new Error('rls'));
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    let ok = true;
    await act(async () => {
      ok = await result.current.confirmDelete();
    });
    expect(ok).toBe(false);
    expect(result.current.confirmOpen).toBe(true);
  });

  it('a retry after a failure deletes the same centro', async () => {
    mockCheck.mockResolvedValue(0);
    mockDeleteMutateAsync.mockRejectedValueOnce(new Error('rls'));
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    await act(() => result.current.confirmDelete());
    await act(() => result.current.confirmDelete());
    expect(mockDeleteMutateAsync).toHaveBeenLastCalledWith(CENTRO_ID);
    expect(result.current.confirmOpen).toBe(false);
  });
});

describe('useCentroDeletion — closing', () => {
  it('closeGuard closes the guard, clears the count and forgets the centro', async () => {
    mockCheck.mockResolvedValue(2);
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    act(() => {
      result.current.closeGuard();
    });
    expect(result.current.guardOpen).toBe(false);
    expect(result.current.guardCount).toBe(0);
    let ok = true;
    await act(async () => {
      ok = await result.current.confirmDelete();
    });
    expect(ok).toBe(false);
  });

  it('cancelConfirm closes the confirmation without deleting', async () => {
    mockCheck.mockResolvedValue(0);
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    act(() => {
      result.current.cancelConfirm();
    });
    expect(result.current.confirmOpen).toBe(false);
    await act(() => result.current.confirmDelete());
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled();
  });

  it('reset closes every dialog', async () => {
    mockCheck.mockResolvedValue(3);
    const { result } = renderHook(() => useCentroDeletion());
    await act(() => result.current.requestDelete(CENTRO_ID));
    act(() => {
      result.current.reset();
    });
    expect(result.current).toMatchObject({
      guardOpen: false,
      guardCount: 0,
      confirmOpen: false,
    });
  });
});
