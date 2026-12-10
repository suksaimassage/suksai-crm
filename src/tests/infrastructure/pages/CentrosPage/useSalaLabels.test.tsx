/**
 * useSalaLabels.test.tsx — display strings shared by the sala views (Fase 6).
 *
 *   kind     = description when present, otherwise the type from capacity
 *              (≥ 2 «Couples suite», else «Treatment room») — no places.
 *   subtitle = kind · N place(s).
 */

import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import enDashboard from '@infra/i18n/locales/en/dashboard.json';
import esDashboard from '@infra/i18n/locales/es/dashboard.json';
import { useSalaLabels } from '@infra/pages/CentrosPage/components/useSalaLabels';
import { makeDaySlots, makeSala } from '../../../fixtures/centros.fixtures';

function setup(lng: 'en' | 'es' = 'en') {
  const instance = i18n.createInstance();
  void instance.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    ns: ['dashboard'],
    defaultNS: 'dashboard',
    resources: { en: { dashboard: enDashboard }, es: { dashboard: esDashboard } },
    interpolation: { escapeValue: false },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nextProvider i18n={instance}>{children}</I18nextProvider>
  );
  return renderHook(() => useSalaLabels(), { wrapper }).result.current;
}

describe('useSalaLabels — tipo', () => {
  it('capacity 1 is a treatment room', () => {
    expect(setup().tipo(makeSala({ capacidad: 1 }))).toBe('Treatment room');
  });

  it('capacity 2 is a couples suite', () => {
    expect(setup().tipo(makeSala({ capacidad: 2 }))).toBe('Couples suite');
  });
});

describe('useSalaLabels — kind', () => {
  it('uses the description when present (trimmed)', () => {
    expect(setup().kind(makeSala({ descripcion: '  Aromaterapia  ' }))).toBe('Aromaterapia');
  });

  it('falls back to the type when the description is null', () => {
    expect(setup().kind(makeSala({ descripcion: null, capacidad: 2 }))).toBe('Couples suite');
  });

  it('falls back to the type when the description is blank', () => {
    expect(setup().kind(makeSala({ descripcion: '   ', capacidad: 1 }))).toBe('Treatment room');
  });

  it('never includes the places count', () => {
    expect(setup().kind(makeSala({ capacidad: 3 }))).not.toMatch(/place/);
  });
});

describe('useSalaLabels — subtitle', () => {
  it('description · 1 place', () => {
    expect(setup().subtitle(makeSala({ descripcion: 'Camilla doble', capacidad: 1 }))).toBe(
      'Camilla doble · 1 place',
    );
  });

  it('type · N places without description', () => {
    expect(setup().subtitle(makeSala({ capacidad: 2 }))).toBe('Couples suite · 2 places');
  });

  it('is localised (es)', () => {
    const subtitle = setup('es').subtitle(makeSala({ capacidad: 2 }));
    expect(subtitle).toMatch(/ · 2 /);
    expect(subtitle).not.toContain('places');
  });
});

describe('useSalaLabels — status, code and slots', () => {
  it.each([
    ['en_sesion', 'In session'],
    ['disponible', 'Available'],
    ['mantenimiento', 'Inactive'],
  ] as const)('status %s → «%s»', (status, text) => {
    expect(setup().status(status)).toBe(text);
  });

  it('formats the sala code', () => {
    expect(setup().code('04')).toBe('RM · 04');
  });

  it('formats the slot fraction from the day slots', () => {
    const labels = setup();
    const slots = makeDaySlots(1, 5);
    expect(labels.fraction(slots)).toBe('5 / 23 slots');
    expect(labels.fractionShort(slots)).toBe('5 / 23');
    expect(labels.barLabel(slots)).toBe('Today: 5 of 23 slots booked');
  });

  it('defaults to 0 of 23 when the slots are unknown', () => {
    expect(setup().fraction(undefined)).toBe('0 / 23 slots');
  });
});
