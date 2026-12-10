import { describe, it, expect } from 'vitest';
import i18n from 'i18next';
import enClientes from '@infra/i18n/locales/en/clientes.json';
import {
  buildCsvFilename,
  calendarDayDiff,
  formatNextCita,
  formatRelativeVisit,
  getFrequencyView,
  getServiceAccent,
  resolveClientesLocale,
} from '@infra/pages/ClientesPage/clientes.view';

const testI18n = i18n.createInstance();
await testI18n.init({
  lng: 'en',
  ns: ['clientes'],
  defaultNS: 'clientes',
  resources: { en: { clientes: enClientes } },
  interpolation: { escapeValue: false },
});
const t = testI18n.getFixedT('en', 'clientes');

const NOW = new Date(2026, 5, 15, 10, 0); // Mon 15 Jun 2026, local

describe('resolveClientesLocale', () => {
  it.each([
    ['en', 'en-GB'],
    ['en-US', 'en-GB'],
    ['es', 'es-ES'],
    ['ES-mx', 'es-ES'],
    ['fr', 'es-ES'],
  ])('%s → %s', (language, expected) => {
    expect(resolveClientesLocale(language)).toBe(expected);
  });
});

describe('calendarDayDiff', () => {
  it('counts calendar days, not 24 h blocks', () => {
    expect(calendarDayDiff(new Date(2026, 5, 14, 23, 59), new Date(2026, 5, 15, 0, 1))).toBe(1);
    expect(calendarDayDiff(new Date(2026, 5, 15, 0, 1), new Date(2026, 5, 15, 23, 59))).toBe(0);
  });

  it('is negative when `to` is earlier', () => {
    expect(calendarDayDiff(NOW, new Date(2026, 5, 12))).toBe(-3);
  });

  it('is DST-safe across the March change', () => {
    expect(calendarDayDiff(new Date(2026, 2, 28, 12), new Date(2026, 2, 30, 12))).toBe(2);
  });
});

describe('formatRelativeVisit', () => {
  it.each([
    [new Date(2026, 5, 15, 8, 0), 'today'],
    [new Date(2026, 5, 16, 8, 0), 'today'], // future clamps to today
    [new Date(2026, 5, 14, 22, 0), 'yesterday'],
    [new Date(2026, 5, 12), '3 days ago'],
    [new Date(2026, 4, 16), '1 month ago'], // 30 days → 1 month
    [new Date(2026, 2, 15), '3 months ago'],
    [new Date(2025, 5, 15), '1 year ago'],
    [new Date(2023, 5, 1), '3 years ago'],
  ])('%s → %s', (date, expected) => {
    expect(formatRelativeVisit(date, NOW, t)).toBe(expected);
  });
});

describe('formatNextCita', () => {
  it('today → «Today HH:MM» (24 h)', () => {
    expect(formatNextCita(new Date(2026, 5, 15, 17, 30), NOW, 'en-GB', t)).toBe('Today 17:30');
  });

  it('tomorrow → «tomorrow HH:MM»', () => {
    expect(formatNextCita(new Date(2026, 5, 16, 9, 5), NOW, 'en-GB', t)).toBe('tomorrow 09:05');
  });

  it('later → short date without punctuation', () => {
    expect(formatNextCita(new Date(2026, 5, 19, 9, 0), NOW, 'en-GB', t)).toBe('Fri 19 Jun');
  });
});

describe('getFrequencyView', () => {
  it.each([
    [4, 3, 'frecuencia.semanal'],
    [3, 3, 'frecuencia.frecuente'],
    [2, 3, 'frecuencia.regular'],
    [1, 2, 'frecuencia.mensual'],
    [0.2, 1, 'frecuencia.ocasional'],
    [0, 0, 'frecuencia.sinDatos'],
  ])('%d visits/month → level %d, %s', (visits, level, labelKey) => {
    expect(getFrequencyView(visits)).toEqual({ level, labelKey });
  });
});

describe('getServiceAccent', () => {
  it('is stable for the same name and within the 6 slots', () => {
    const accent = getServiceAccent('Tradicional Tailandés');
    expect(getServiceAccent('Tradicional Tailandés')).toBe(accent);
    expect(['a', 'b', 'c', 'd', 'e', 'f']).toContain(accent);
  });

  it('empty name → slot «a»', () => {
    expect(getServiceAccent('')).toBe('a');
  });
});

describe('buildCsvFilename', () => {
  it('uses the LOCAL date (no UTC shift just after midnight)', () => {
    expect(buildCsvFilename('clientes', new Date(2026, 0, 5, 0, 15))).toBe(
      'clientes-2026-01-05.csv',
    );
  });
});
