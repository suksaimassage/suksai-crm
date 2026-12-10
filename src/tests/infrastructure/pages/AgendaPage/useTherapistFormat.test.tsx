/**
 * useTherapistFormat.test.tsx
 *
 * Locale-aware formatters of the masajista agenda, run against a REAL i18next
 * instance (es + en agenda bundles) and the real Intl APIs.
 */

import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useTherapistFormat } from '@infra/pages/AgendaPage/components/therapist/useTherapistFormat';
import {
  createTherapistI18n,
  makeTherapistWrapper,
} from '../../../fixtures/therapistAgenda.fixtures';

const WED_2_DEC = new Date(2026, 11, 2);
const SUN_6_DEC = new Date(2026, 11, 6);

function renderFormat(lng: 'es' | 'en' = 'es') {
  const instance = createTherapistI18n(lng);
  const view = renderHook(() => useTherapistFormat(), { wrapper: makeTherapistWrapper(instance) });
  return { ...view, instance };
}

describe('useTherapistFormat — duration', () => {
  it.each([
    [0, '0m'],
    [45, '45m'],
    [60, '1h'],
    [180, '3h'],
    [165, '2h 45m'],
    [588, '9h 48m'],
  ])('%i min → %s', (minutes, expected) => {
    const { result } = renderFormat();
    expect(result.current.duration(minutes)).toBe(expected);
  });

  it('clamps negative minutes to 0m', () => {
    const { result } = renderFormat();
    expect(result.current.duration(-30)).toBe('0m');
  });
});

describe('useTherapistFormat — durationMin', () => {
  it('formats an appointment length', () => {
    const { result } = renderFormat();
    expect(result.current.durationMin(60)).toBe('60 min');
  });

  it('rounds fractional minutes', () => {
    const { result } = renderFormat();
    expect(result.current.durationMin(44.6)).toBe('45 min');
  });
});

describe('useTherapistFormat — inTime', () => {
  it.each([
    [30, 'en 30 min'],
    [0, 'en 0 min'],
    [60, 'en 1 h'],
    [120, 'en 2 h'],
    [65, 'en 1 h 5 min'],
  ])('%i min → %s', (minutes, expected) => {
    const { result } = renderFormat();
    expect(result.current.inTime(minutes)).toBe(expected);
  });
});

describe('useTherapistFormat — dates (es)', () => {
  it('dayLong renders weekday, day and month', () => {
    const { result } = renderFormat();
    expect(result.current.dayLong(SUN_6_DEC)).toBe('domingo, 6 de diciembre');
  });

  it('range joins two short dates with an en dash and no abbreviation dots', () => {
    const { result } = renderFormat();
    const label = result.current.range(new Date(2026, 10, 30), SUN_6_DEC);
    expect(label).toBe('30 nov – 6 dic');
    expect(label).not.toContain('.');
  });

  it('weekdayShort strips the abbreviation dot', () => {
    const { result } = renderFormat();
    expect(result.current.weekdayShort(WED_2_DEC)).toBe('mié');
  });

  it('weekdayNarrow returns one letter', () => {
    const { result } = renderFormat();
    expect(result.current.weekdayNarrow(WED_2_DEC)).toBe('X');
  });

  it('weekdayLong returns the full weekday', () => {
    const { result } = renderFormat();
    expect(result.current.weekdayLong(WED_2_DEC)).toBe('miércoles');
  });

  it('list joins with the locale conjunction', () => {
    const { result } = renderFormat();
    expect(result.current.list(['miércoles', 'domingo'])).toBe('miércoles y domingo');
  });

  it('list of one item is the item itself', () => {
    const { result } = renderFormat();
    expect(result.current.list(['miércoles'])).toBe('miércoles');
  });

  it('exposes the active locale', () => {
    const { result } = renderFormat();
    expect(result.current.locale).toBe('es');
  });
});

describe('useTherapistFormat — English locale', () => {
  it('uses the en copy for relative times', () => {
    const { result } = renderFormat('en');
    expect(result.current.inTime(30)).toBe('in 30 min');
  });

  it('formats weekdays in English', () => {
    const { result } = renderFormat('en');
    expect(result.current.weekdayLong(WED_2_DEC)).toBe('Wednesday');
  });

  it('joins lists with "and"', () => {
    const { result } = renderFormat('en');
    expect(result.current.list(['Wednesday', 'Sunday'])).toBe('Wednesday and Sunday');
  });

  it('re-formats after a language switch', async () => {
    const { result, instance } = renderFormat('es');
    expect(result.current.weekdayLong(WED_2_DEC)).toBe('miércoles');
    await act(async () => {
      await instance.changeLanguage('en');
    });
    expect(result.current.locale).toBe('en');
    expect(result.current.weekdayLong(WED_2_DEC)).toBe('Wednesday');
  });
});
