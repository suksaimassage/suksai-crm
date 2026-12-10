/**
 * dashboardOverview.utils.test.ts — pure presentation helpers of the overview.
 */

import { describe, it, expect } from 'vitest';
import {
  computeKpiDelta,
  dayPartOf,
  densityLevelOf,
  firstNameOf,
  initialsOf,
  isSameLocalDay,
  minutesBetween,
  minutesUntil,
  shareOf,
  weekdayKeyOf,
} from '@infra/pages/DashboardOverviewPage/dashboardOverview.utils';
import type { IKpiValue } from '@domain/index';

const kpi = (value: number, previous: number): IKpiValue => ({ value, previous, series: [] });

describe('computeKpiDelta', () => {
  it('returns null when the baseline is 0 (no infinite relative change)', () => {
    expect(computeKpiDelta(kpi(5, 0), 'percent')).toBeNull();
  });

  it('returns null in points mode too when the baseline is 0', () => {
    expect(computeKpiDelta(kpi(40, 0), 'points')).toBeNull();
  });

  it('computes a relative change rounded to one decimal in percent mode', () => {
    expect(computeKpiDelta(kpi(12, 10), 'percent')).toEqual({ value: 20, direction: 'up' });
  });

  it('rounds the relative change to one decimal', () => {
    // (10 − 3) / 3 = 233.33… %
    expect(computeKpiDelta(kpi(10, 3), 'percent')).toEqual({ value: 233.3, direction: 'up' });
  });

  it('computes an absolute difference in points mode', () => {
    expect(computeKpiDelta(kpi(55, 60), 'points')).toEqual({ value: -5, direction: 'down' });
  });

  it('reports a flat direction when the value equals the baseline', () => {
    expect(computeKpiDelta(kpi(7, 7), 'percent')).toEqual({ value: 0, direction: 'flat' });
  });
});

describe('initialsOf', () => {
  it.each([
    ['Óscar Ejemplo', 'ÓE'],
    ['Ana María López', 'AL'],
    ['ana', 'A'],
    ['  lucía   gómez  ', 'LG'],
  ])('«%s» → «%s»', (input, expected) => {
    expect(initialsOf(input)).toBe(expected);
  });

  it.each([[null], [undefined], ['   ']])('falls back to «·» for %j', (input) => {
    expect(initialsOf(input)).toBe('·');
  });
});

describe('firstNameOf', () => {
  it('returns the first word of the name', () => {
    expect(firstNameOf('  Daniel Demo ')).toBe('Daniel');
  });

  it.each([[null], [undefined]])('returns an empty string for %j', (input) => {
    expect(firstNameOf(input)).toBe('');
  });
});

describe('dayPartOf', () => {
  it.each([
    [0, 'morning'],
    [11, 'morning'],
    [12, 'afternoon'],
    [19, 'afternoon'],
    [20, 'evening'],
    [23, 'evening'],
  ] as const)('%i:00 → %s', (hour, expected) => {
    expect(dayPartOf(new Date(2026, 11, 7, hour, 0))).toBe(expected);
  });
});

describe('minutesUntil', () => {
  const now = new Date(2026, 11, 7, 9, 0, 0);

  it('rounds partial minutes up', () => {
    expect(minutesUntil(new Date(2026, 11, 7, 9, 29, 1), now)).toBe(30);
  });

  it('never goes negative for a past target', () => {
    expect(minutesUntil(new Date(2026, 11, 7, 8, 0), now)).toBe(0);
  });
});

describe('minutesBetween', () => {
  it('returns whole minutes between two instants', () => {
    expect(minutesBetween(new Date(2026, 11, 7, 9, 0), new Date(2026, 11, 7, 10, 30))).toBe(90);
  });

  it('never goes negative when the range is inverted', () => {
    expect(minutesBetween(new Date(2026, 11, 7, 10, 0), new Date(2026, 11, 7, 9, 0))).toBe(0);
  });
});

describe('isSameLocalDay', () => {
  it('is true for two instants of the same local day', () => {
    expect(isSameLocalDay(new Date(2026, 11, 7, 0, 5), new Date(2026, 11, 7, 23, 55))).toBe(true);
  });

  it('is false across local midnight (no UTC shift)', () => {
    expect(isSameLocalDay(new Date(2026, 11, 7, 23, 59), new Date(2026, 11, 8, 0, 1))).toBe(false);
  });
});

describe('weekdayKeyOf', () => {
  it.each([
    [1, 'mon'],
    [7, 'sun'],
    [0, 'mon'],
    [9, 'sun'],
  ] as const)('ISO weekday %i → %s (clamped)', (input, expected) => {
    expect(weekdayKeyOf(input)).toBe(expected);
  });
});

describe('densityLevelOf', () => {
  it.each([
    [0, 9, 0],
    [3, 0, 0],
    [1, 9, 1],
    [3, 9, 1],
    [4, 9, 2],
    [6, 9, 2],
    [7, 9, 3],
    [9, 9, 3],
  ] as const)('value %i of max %i → level %i', (value, max, expected) => {
    expect(densityLevelOf(value, max)).toBe(expected);
  });
});

describe('shareOf', () => {
  it('returns the rounded proportion against the max', () => {
    expect(shareOf(50, 200)).toBe(25);
  });

  it('returns 0 when max is not positive', () => {
    expect(shareOf(10, 0)).toBe(0);
  });

  it('clamps to 0–100', () => {
    expect(shareOf(300, 100)).toBe(100);
    expect(shareOf(-5, 100)).toBe(0);
  });
});
