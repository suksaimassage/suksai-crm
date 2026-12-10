/**
 * therapistAgenda.fixtures.tsx
 *
 * Shared fixtures for the masajista agenda suites (redesign Fase 2): factories
 * for `IAgendaAppointment` / `IAgendaTherapistWeekDay` / `IHorarioTrabajo`, and a
 * wrapper with a REAL i18next instance loaded with the es/en `agenda` bundles so
 * the tests assert the copy the user actually reads.
 */

import type { ReactElement, ReactNode } from 'react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { i18n as II18n } from 'i18next';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esAgenda from '@infra/i18n/locales/es/agenda.json';
import enAgenda from '@infra/i18n/locales/en/agenda.json';
import type { IAgendaAppointment, IAgendaTherapistWeekDay } from '@domain/models/agenda.models';
import type { IHorarioTrabajo } from '@domain/models';

// ── i18n ─────────────────────────────────────────────────────────────────────

export function createTherapistI18n(lng: 'es' | 'en' = 'es'): II18n {
  const instance = i18n.createInstance();
  void instance.use(initReactI18next).init({
    lng,
    fallbackLng: 'es',
    ns: ['agenda', 'common'],
    defaultNS: 'agenda',
    resources: {
      es: { agenda: esAgenda, common: {} },
      en: { agenda: enAgenda, common: {} },
    },
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
}

export function makeTherapistWrapper(
  instance: II18n = createTherapistI18n(),
): (props: { readonly children: ReactNode }) => ReactElement {
  const TherapistWrapper = ({ children }: { readonly children: ReactNode }): ReactElement => (
    <I18nextProvider i18n={instance}>
      <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
    </I18nextProvider>
  );
  return TherapistWrapper;
}

// ── Factories ────────────────────────────────────────────────────────────────

export function makeAppt(overrides: Partial<IAgendaAppointment> = {}): IAgendaAppointment {
  return {
    id: 501,
    therapistId: 9,
    startTime: '10:00',
    endTime: '11:00',
    durationMin: 60,
    clientName: 'Nuria Demo',
    visitInfo: null,
    serviceName: 'Masaje Tailandés Tradicional',
    sala: 'Sala Loto',
    salaId: 1,
    centroId: 1,
    centroName: 'Centro Test',
    estado: 'confirmada',
    timelineState: 'pending',
    evtVariant: 'jungle',
    notes: null,
    tags: [],
    precioFinal: 5000,
    ...overrides,
  };
}

export function makeWeekDay(
  overrides: Partial<IAgendaTherapistWeekDay> = {},
): IAgendaTherapistWeekDay {
  return {
    dateStr: '2026-11-30',
    label: 'LUN',
    dateNumber: 30,
    dayOfWeek: 1,
    isToday: false,
    isPast: false,
    isLibranza: false,
    appointments: [],
    citaCount: 0,
    hoursWorked: 0,
    revenueForDay: 0,
    ...overrides,
  };
}

/** Seven consecutive days starting at `startKey` (local keys, Monday-first). */
export function makeWeek(
  startKey: string,
  perDay: Readonly<Record<string, Partial<IAgendaTherapistWeekDay>>> = {},
): IAgendaTherapistWeekDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startKey + 'T00:00:00');
    d.setDate(d.getDate() + i);
    const key = `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    return makeWeekDay({
      dateStr: key,
      dateNumber: d.getDate(),
      dayOfWeek: (i + 1) as IAgendaTherapistWeekDay['dayOfWeek'],
      ...perDay[key],
    });
  });
}

export function makeHorario(overrides: Partial<IHorarioTrabajo> = {}): IHorarioTrabajo {
  return {
    id: 1,
    usuarioId: 9,
    centroId: 1,
    tipo: 'recurrente',
    diaSemana: 1,
    fecha: null,
    horaInicio: '10:00',
    horaFin: '14:00',
    activo: true,
    ...overrides,
  };
}
