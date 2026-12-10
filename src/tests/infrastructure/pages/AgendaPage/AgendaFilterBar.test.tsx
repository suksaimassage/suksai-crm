/**
 * AgendaFilterBar.test.tsx
 *
 * Toolbar card of the studio agenda (Fase 2). Verifies:
 *   - Día / Semana / Mes / Lista segmented control (aria-pressed + callback),
 *   - ‹ › labels per view + «Hoy»,
 *   - the period label per view (day «mié, 9 dic», week/list range, month),
 *   - «Buscar cliente o cita» calls onSearchChange,
 *   - «Filtros · N» trigger opens the sheet; focus returns on close,
 *   - disabled (no centre) hides filters + search.
 *
 * Real child components (AgendaFilterMenu, AgendaFiltersSheet, Input). Real
 * i18n (es) + theme; fireEvent.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esAgenda from '@infra/i18n/locales/es/agenda.json';
import esCommon from '@infra/i18n/locales/es/common.json';
import type { IAgendaCalendarFilters } from '@domain/models/agenda.models';
import type { TAgendaDateMode } from '@domain/types';
import { AgendaFilterBar } from '@infra/pages/AgendaPage/components/admin/AgendaFilterBar';
import type { IAgendaFilterOption } from '@infra/pages/AgendaPage/components/admin/AgendaFilterMenu';

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['agenda', 'common'],
  defaultNS: 'agenda',
  resources: { es: { agenda: esAgenda, common: esCommon } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

const ESTADO_OPTIONS: IAgendaFilterOption[] = [
  { value: 'pendiente', label: 'Por confirmar', estado: 'pendiente' },
  { value: 'confirmada', label: 'Confirmada', estado: 'confirmada' },
];

function makeFilters(overrides: Partial<IAgendaCalendarFilters> = {}): IAgendaCalendarFilters {
  return {
    dateMode: 'day',
    activeDate: '2026-12-09', // miércoles
    selectedTerapeutas: [],
    selectedServicio: null,
    selectedEstado: null,
    selectedSala: null,
    ...overrides,
  };
}

function makeProps(overrides: Partial<React.ComponentProps<typeof AgendaFilterBar>> = {}) {
  return {
    filters: makeFilters(),
    centroOptions: [{ value: '1', label: 'Centro Madrid' }],
    centroValue: '1',
    terapeutaOptions: [
      { value: '1', label: 'Naree' },
      { value: '2', label: 'Som' },
    ],
    servicioOptions: [{ value: 'Masaje', label: 'Masaje' }],
    estadoOptions: ESTADO_OPTIONS,
    optionsLoading: false,
    disabled: false,
    searchValue: '',
    activeFilterCount: 0,
    resultCount: 5,
    onDateModeChange: vi.fn(),
    onPrevPeriod: vi.fn(),
    onNextPeriod: vi.fn(),
    onTodayClick: vi.fn(),
    onActiveDateChange: vi.fn(),
    onCentroChange: vi.fn(),
    onTerapeutasChange: vi.fn(),
    onServicioChange: vi.fn(),
    onEstadoChange: vi.fn(),
    onSearchChange: vi.fn(),
    onClearFilters: vi.fn(),
    ...overrides,
  };
}

function renderBar(overrides: Partial<React.ComponentProps<typeof AgendaFilterBar>> = {}) {
  const props = makeProps(overrides);
  const utils = render(<AgendaFilterBar {...props} />, { wrapper: Wrapper });
  return { ...utils, props };
}

const dateButton = (): HTMLElement =>
  screen.getByRole('button', { name: /^Abrir selector de fecha: / });

/**
 * «Filtros · N» is mobile-only: its base style is `display: none` and only the
 * `below.md` media query shows it. jsdom does not evaluate media queries, so the
 * button is outside the accessibility tree here (and its computed name is
 * empty) → query hidden buttons and match the aria-label.
 */
const filtersButton = (name: string): HTMLElement => {
  const btn = screen
    .getAllByRole('button', { hidden: true })
    .find((b) => b.getAttribute('aria-label') === name);
  if (btn === undefined) throw new Error(`«${name}» button not found`);
  return btn;
};

// ── Structure ───────────────────────────────────────────────────────────────────

describe('AgendaFilterBar — structure', () => {
  it('is a toolbar labelled «Herramientas de la agenda»', () => {
    renderBar();
    expect(screen.getByRole('toolbar', { name: 'Herramientas de la agenda' })).toBeInTheDocument();
  });

  it('does not render «Nueva cita» (it moved to the header)', () => {
    renderBar();
    expect(screen.queryByRole('button', { name: 'Nueva cita' })).not.toBeInTheDocument();
  });
});

// ── Segmented control ───────────────────────────────────────────────────────────

describe('AgendaFilterBar — Día / Semana / Mes / Lista', () => {
  it('renders the four modes inside a labelled group', () => {
    renderBar();
    const group = screen.getByRole('group', { name: 'Vista de fecha' });
    expect(group).toHaveTextContent('DíaSemanaMesLista');
  });

  it.each<[TAgendaDateMode, string]>([
    ['day', 'Día'],
    ['week', 'Semana'],
    ['month', 'Mes'],
    ['list', 'Lista'],
  ])('mode %s → only «%s» is aria-pressed', (mode, label) => {
    renderBar({ filters: makeFilters({ dateMode: mode }) });
    const pressed = ['Día', 'Semana', 'Mes', 'Lista'].filter(
      (name) => screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true',
    );
    expect(pressed).toEqual([label]);
  });

  it('clicking a mode calls onDateModeChange with it', () => {
    const { props } = renderBar();
    fireEvent.click(screen.getByRole('button', { name: 'Semana' }));
    expect(props.onDateModeChange).toHaveBeenCalledWith('week');
  });
});

// ── Period navigation ───────────────────────────────────────────────────────────

describe('AgendaFilterBar — navegación de periodo', () => {
  it('«Hoy» calls onTodayClick', () => {
    const { props } = renderBar();
    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(props.onTodayClick).toHaveBeenCalledTimes(1);
  });

  it('day view → «Día anterior» / «Día siguiente»', () => {
    const { props } = renderBar();
    fireEvent.click(screen.getByRole('button', { name: 'Día anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Día siguiente' }));
    expect(props.onPrevPeriod).toHaveBeenCalledTimes(1);
    expect(props.onNextPeriod).toHaveBeenCalledTimes(1);
  });

  it.each<[TAgendaDateMode, string, string]>([
    ['week', 'Semana anterior', 'Semana siguiente'],
    ['list', 'Semana anterior', 'Semana siguiente'],
    ['month', 'Mes anterior', 'Mes siguiente'],
  ])('%s view → arrows read «%s» / «%s»', (mode, prev, next) => {
    renderBar({ filters: makeFilters({ dateMode: mode }) });
    expect(screen.getByRole('button', { name: prev })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: next })).toBeInTheDocument();
  });
});

// ── Period label ────────────────────────────────────────────────────────────────

describe('AgendaFilterBar — etiqueta de fecha por vista', () => {
  it('day → short weekday + day + month («mié, 9 dic»)', () => {
    renderBar();
    expect(dateButton()).toHaveTextContent(/^mié,? 9 dic\.?$/);
  });

  it('week → Monday–Sunday range of the active date', () => {
    renderBar({ filters: makeFilters({ dateMode: 'week' }) });
    expect(dateButton()).toHaveTextContent(/^7 dic\.? – 13 dic\.?$/);
  });

  it('list → same week range as the week view', () => {
    renderBar({ filters: makeFilters({ dateMode: 'list' }) });
    expect(dateButton()).toHaveTextContent(/^7 dic\.? – 13 dic\.?$/);
  });

  it('week spanning two months shows both months', () => {
    renderBar({ filters: makeFilters({ dateMode: 'week', activeDate: '2026-12-02' }) });
    expect(dateButton()).toHaveTextContent(/^30 nov\.? – 6 dic\.?$/);
  });

  it('month → month + year without the «de» literal', () => {
    renderBar({ filters: makeFilters({ dateMode: 'month' }) });
    expect(dateButton()).toHaveTextContent(/^diciembre 2026$/);
  });

  it('the date button exposes the label in its accessible name', () => {
    renderBar({ filters: makeFilters({ dateMode: 'month' }) });
    expect(dateButton()).toHaveAccessibleName('Abrir selector de fecha: diciembre 2026');
  });

  it('clicking the date button opens the date picker dialog', () => {
    renderBar();
    expect(dateButton()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(dateButton());
    expect(dateButton()).toHaveAttribute('aria-expanded', 'true');
  });
});

// ── Search ──────────────────────────────────────────────────────────────────────

describe('AgendaFilterBar — buscador', () => {
  it('renders «Buscar cliente o cita» as a labelled search field', () => {
    renderBar();
    expect(screen.getByRole('search')).toBeInTheDocument();
    expect(screen.getByLabelText('Buscar cliente o cita')).toHaveAttribute('type', 'search');
  });

  it('typing calls onSearchChange with the value', () => {
    const { props } = renderBar();
    fireEvent.change(screen.getByLabelText('Buscar cliente o cita'), {
      target: { value: 'lucía' },
    });
    expect(props.onSearchChange).toHaveBeenCalledWith('lucía');
  });

  it('reflects the controlled searchValue', () => {
    renderBar({ searchValue: 'loto' });
    expect(screen.getByLabelText('Buscar cliente o cita')).toHaveValue('loto');
  });
});

// ── Filtros · N + sheet ─────────────────────────────────────────────────────────

describe('AgendaFilterBar — «Filtros · N» y hoja de filtros', () => {
  it('reads «Filtros» with no active filters', () => {
    renderBar();
    const btn = filtersButton('Filtros, 0 activos');
    expect(btn).toHaveTextContent(/^Filtros$/);
  });

  it('reads «Filtros · 2» with two active filters', () => {
    renderBar({ activeFilterCount: 2 });
    const btn = filtersButton('Filtros, 2 activos');
    expect(btn).toHaveTextContent('Filtros · 2');
  });

  it('uses the singular in the accessible name for one filter', () => {
    renderBar({ activeFilterCount: 1 });
    expect(filtersButton('Filtros, 1 activo')).toBeInTheDocument();
  });

  it('opens the filters sheet dialog', () => {
    renderBar();
    const btn = filtersButton('Filtros, 0 activos');
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(btn);
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeInTheDocument();
    expect(btn).toHaveAttribute('aria-expanded', 'true');
  });

  it('closing the sheet returns focus to the «Filtros» trigger', async () => {
    renderBar({ resultCount: 5 });
    const btn = filtersButton('Filtros, 0 activos');
    fireEvent.click(btn);
    fireEvent.click(screen.getByRole('button', { name: 'Ver 5 citas' }));
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(btn).toHaveFocus();
    });
  });
});

// ── Disabled (no centre) ────────────────────────────────────────────────────────

describe('AgendaFilterBar — disabled', () => {
  it('hides the filters group and the search when disabled', () => {
    renderBar({ disabled: true });
    expect(screen.queryByRole('group', { name: 'Filtros' })).not.toBeInTheDocument();
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });

  it('keeps the date navigation when disabled', () => {
    renderBar({ disabled: true });
    expect(screen.getByRole('button', { name: 'Hoy' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Vista de fecha' })).toBeInTheDocument();
  });
});
