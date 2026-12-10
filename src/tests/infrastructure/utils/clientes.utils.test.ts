import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { deriveSegmento } from '@infra/utils/clientes.utils';
import { VIP_THRESHOLD_EUROS } from '@infra/pages/ClientesPage/Clientes.types';

const NOW = new Date(2026, 5, 15, 12, 0, 0);
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * DAY_MS);
const OLD_CLIENT = daysAgo(400);

describe('deriveSegmento', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('VIP threshold is 1000 € per year', () => {
    expect(VIP_THRESHOLD_EUROS).toBe(1000);
  });

  it('a client deactivated in DB is always «inactivo», even with VIP spend', () => {
    expect(deriveSegmento(false, 5000, daysAgo(2), daysAgo(1), 30)).toBe('inactivo');
  });

  it('spend ≥ 1000 € → «vip» (boundary included)', () => {
    expect(deriveSegmento(true, 1000, OLD_CLIENT, daysAgo(200), 5)).toBe('vip');
  });

  it('spend just below the threshold is not VIP', () => {
    expect(deriveSegmento(true, 999.99, OLD_CLIENT, daysAgo(10), 5)).toBe('activo');
  });

  it('created ≤ 30 days ago → «nuevo»', () => {
    expect(deriveSegmento(true, 0, daysAgo(30), null, 0)).toBe('nuevo');
  });

  it('fewer than 3 visits this year → «nuevo»', () => {
    expect(deriveSegmento(true, 0, OLD_CLIENT, daysAgo(200), 2)).toBe('nuevo');
  });

  it('3+ visits but no recorded last visit → «inactivo»', () => {
    expect(deriveSegmento(true, 0, OLD_CLIENT, null, 3)).toBe('inactivo');
  });

  it.each([
    [10, 'activo'],
    [60, 'activo'],
    [61, 'en_riesgo'],
    [90, 'en_riesgo'],
    [91, 'inactivo'],
  ] as const)('last visit %i days ago → %s', (days, expected) => {
    expect(deriveSegmento(true, 0, OLD_CLIENT, daysAgo(days), 3)).toBe(expected);
  });
});
