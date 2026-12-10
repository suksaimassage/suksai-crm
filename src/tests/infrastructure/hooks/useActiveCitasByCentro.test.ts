/**
 * useActiveCitasByCentro.test.ts — delete guard of a centro: counts its active
 * citas from now to now + 30 days through the cita adapter.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';

const mockCount = vi.fn();

vi.mock('@infra/adapters/SupabaseCitaAdapter', () => ({
  SupabaseCitaAdapter: class {
    countActiveCitasByCentro(...args: unknown[]) {
      return mockCount(...args);
    }
  },
}));

import { useActiveCitasByCentro } from '@infra/hooks/useActiveCitasByCentro';

const NOW = new Date(2026, 11, 7, 12, 0);

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useActiveCitasByCentro', () => {
  it('counts the centro citas in the window [now, now + 30 days]', async () => {
    mockCount.mockResolvedValue(4);
    const { result } = renderHook(() => useActiveCitasByCentro());
    await result.current.check(3);
    expect(mockCount).toHaveBeenCalledWith(3, NOW, new Date(2027, 0, 6, 12, 0));
  });

  it('returns the count from the adapter', async () => {
    mockCount.mockResolvedValue(4);
    const { result } = renderHook(() => useActiveCitasByCentro());
    await expect(result.current.check(3)).resolves.toBe(4);
  });

  it('propagates adapter errors (the caller fails open)', async () => {
    mockCount.mockRejectedValue(new Error('rls'));
    const { result } = renderHook(() => useActiveCitasByCentro());
    await expect(result.current.check(3)).rejects.toThrow('rls');
  });
});
