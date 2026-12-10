/**
 * overview.testkit.tsx
 *
 * Shared harness for the Dashboard overview tests (redesign Fase 1):
 *   - a real i18next instance with the actual es/dashboard.json + es/common.json
 *     bundles, so every test also proves the i18n keys resolve;
 *   - the styled-components light theme;
 *   - typed fixture builders for the `useDashboardData` view model.
 *
 * Not a test file itself (Vitest only collects `*.test.{ts,tsx}`).
 */

/* eslint-disable react-refresh/only-export-components -- test harness module, never hot-reloaded */

import type { ReactElement, ReactNode } from 'react';
import { screen } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import i18n from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { lightTheme } from '@infra/styles/themes/light.theme';
import esDashboard from '@infra/i18n/locales/es/dashboard.json';
import esCommon from '@infra/i18n/locales/es/common.json';
import type { IDashboardKpis, IKpiValue } from '@domain/index';
import type {
  IDashboardCitaView,
  ITeamMemberView,
  IUseDashboardDataResult,
} from '@infra/hooks/useDashboardData';

// ── i18n ──────────────────────────────────────────────────────────────────────

export const testI18n = i18n.createInstance();

void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['dashboard', 'common'],
  defaultNS: 'dashboard',
  resources: {
    es: { dashboard: esDashboard, common: esCommon },
  },
  interpolation: { escapeValue: false },
});

export const OverviewWrapper = ({ children }: { readonly children: ReactNode }): ReactElement => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

/**
 * Outer alert of a panel error state. `DashboardPanel.Message kind="error"`
 * wraps the DS `Empty` (itself role="alert") in another role="alert", so two
 * nested alerts exist; the outer one carries the whole message.
 */
export const panelAlert = (
  scope: { getAllByRole: typeof screen.getAllByRole } = screen,
): HTMLElement => scope.getAllByRole('alert')[0]; // getAllByRole throws when none exists

/** Matches any unresolved key of the namespaces the overview uses. */
export const RAW_KEY_PATTERN = /\b(overview|heatmap)\.[a-zA-Z]/;

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** Monday 7 Dec 2026 — local (Europe/Madrid) wall clock. */
export const at = (hour: number, minute = 0, day = 7): Date =>
  new Date(2026, 11, day, hour, minute);

export function citaView(overrides: Partial<IDashboardCitaView> = {}): IDashboardCitaView {
  return {
    id: 1,
    usuarioId: 10,
    clienteId: 100,
    inicio: at(10),
    fin: at(11),
    estado: 'confirmada',
    precio: 60,
    servicioNombre: 'Masaje tailandés',
    clienteNombre: 'Lucía Gómez',
    terapeutaNombre: 'Ana López',
    salaNombre: 'Sala Lotus',
    ...overrides,
  };
}

export function kpiValue(
  value: number,
  previous: number,
  series: readonly number[] = [],
): IKpiValue {
  return {
    value,
    previous,
    series: series.map((v, i) => ({ date: at(0, 0, 1 + i), value: v })),
  };
}

export function kpis(overrides: Partial<IDashboardKpis> = {}): IDashboardKpis {
  return {
    reservas: kpiValue(12, 10, [8, 10, 12]),
    ingresos: kpiValue(720, 600, [500, 600, 720]),
    ocupacion: kpiValue(65, 60, [50, 60, 65]),
    completadas: kpiValue(4, 2, [1, 2, 4]),
    ...overrides,
  };
}

export function teamMember(overrides: Partial<ITeamMemberView> = {}): ITeamMemberView {
  return {
    usuarioId: 10,
    nombre: 'Ana López',
    citas: 2,
    bookedMinutes: 120,
    workingMinutes: 480,
    ocupacion: 25,
    nextFree: null,
    ...overrides,
  };
}

export function dashboardData(
  overrides: Partial<IUseDashboardDataResult> = {},
): IUseDashboardDataResult {
  return {
    kpis: kpis(),
    density: { cells: [], max: 0, peak: null },
    agendaHoy: [],
    pendientes: [],
    nextCita: null,
    team: [],
    weekSummary: { citas: 0, completadas: 0, minutosEnSala: 0, servicioTop: null },
    upcomingDays: [],
    isLoading: false,
    isError: false,
    ...overrides,
  };
}
