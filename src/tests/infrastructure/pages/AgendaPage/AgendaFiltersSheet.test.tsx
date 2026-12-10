/**
 * AgendaFiltersSheet.test.tsx
 *
 * Mobile bottom sheet with the agenda filters (Fase 2). Built on the shared
 * Modal. Verifies:
 *   - dialog named «Filtros» with the active-filter count subtitle,
 *   - Centro (single, cannot be deselected), Terapeutas (multi toggle),
 *     Servicio / Estado (single, deselectable) apply immediately,
 *   - search field calls onSearchChange,
 *   - «Limpiar» → onClear; «Ver N citas» / «Ver resultados» (Mes) → onClose,
 *   - focus moves into the sheet on open; Escape closes.
 *
 * Real Modal (portal) + Button/Input. Real i18n (es) + theme; fireEvent.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esAgenda from '@infra/i18n/locales/es/agenda.json';
import esCommon from '@infra/i18n/locales/es/common.json';
import { AgendaFiltersSheet } from '@infra/pages/AgendaPage/components/admin/AgendaFiltersSheet';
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

function makeProps(overrides: Partial<React.ComponentProps<typeof AgendaFiltersSheet>> = {}) {
  return {
    open: true,
    onClose: vi.fn(),
    centroOptions: [
      { value: '1', label: 'Centro Madrid' },
      { value: '2', label: 'Centro Valencia' },
    ],
    centroValue: '1',
    onCentroChange: vi.fn(),
    terapeutaOptions: [
      { value: '1', label: 'Naree' },
      { value: '2', label: 'Som' },
      { value: '3', label: 'Kanya' },
    ],
    selectedTerapeutas: [] as readonly string[],
    onTerapeutasChange: vi.fn(),
    servicioOptions: [{ value: 'Masaje Tailandés', label: 'Masaje Tailandés' }],
    selectedServicio: null,
    onServicioChange: vi.fn(),
    estadoOptions: ESTADO_OPTIONS,
    selectedEstado: null,
    onEstadoChange: vi.fn(),
    searchValue: '',
    onSearchChange: vi.fn(),
    activeFilterCount: 0,
    resultCount: 4,
    onClear: vi.fn(),
    ...overrides,
  };
}

function renderSheet(overrides: Partial<React.ComponentProps<typeof AgendaFiltersSheet>> = {}) {
  const props = makeProps(overrides);
  const utils = render(<AgendaFiltersSheet {...props} />, { wrapper: Wrapper });
  return { ...utils, props };
}

const section = (name: string): HTMLElement => screen.getByRole('group', { name });

// ── Dialog + count ──────────────────────────────────────────────────────────────

describe('AgendaFiltersSheet — diálogo y contador', () => {
  it('renders a modal dialog named «Filtros»', () => {
    renderSheet();
    const dialog = screen.getByRole('dialog', { name: 'Filtros' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('subtitle states «0 filtros activos» with none active', () => {
    renderSheet();
    expect(screen.getByText('0 filtros activos')).toBeInTheDocument();
  });

  it('subtitle uses the singular for one active filter', () => {
    renderSheet({ activeFilterCount: 1 });
    expect(screen.getByText('1 filtro activo')).toBeInTheDocument();
  });

  it('subtitle states «3 filtros activos»', () => {
    renderSheet({ activeFilterCount: 3 });
    expect(screen.getByText('3 filtros activos')).toBeInTheDocument();
  });

  it('terapeutas section shows «N de T» selected', () => {
    renderSheet({ selectedTerapeutas: ['1', '3'] });
    expect(screen.getByText('2 de 3')).toBeInTheDocument();
  });
});

// ── Choices ─────────────────────────────────────────────────────────────────────

describe('AgendaFiltersSheet — opciones', () => {
  it('the active centre is pressed', () => {
    renderSheet();
    expect(
      within(section('Centro')).getByRole('button', { name: 'Centro Madrid' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('picking another centre calls onCentroChange', () => {
    const { props } = renderSheet();
    fireEvent.click(within(section('Centro')).getByRole('button', { name: 'Centro Valencia' }));
    expect(props.onCentroChange).toHaveBeenCalledWith('2');
  });

  it('the active centre cannot be deselected', () => {
    const { props } = renderSheet();
    fireEvent.click(within(section('Centro')).getByRole('button', { name: 'Centro Madrid' }));
    expect(props.onCentroChange).not.toHaveBeenCalled();
  });

  it('terapeutas toggle on (adds to the selection)', () => {
    const { props } = renderSheet({ selectedTerapeutas: ['1'] });
    fireEvent.click(within(section('Terapeutas')).getByRole('button', { name: 'Som' }));
    expect(props.onTerapeutasChange).toHaveBeenCalledWith(['1', '2']);
  });

  it('terapeutas toggle off (removes from the selection)', () => {
    const { props } = renderSheet({ selectedTerapeutas: ['1', '2'] });
    fireEvent.click(within(section('Terapeutas')).getByRole('button', { name: 'Naree' }));
    expect(props.onTerapeutasChange).toHaveBeenCalledWith(['2']);
  });

  it('servicio: picking selects, picking again deselects', () => {
    const { props, rerender } = renderSheet();
    fireEvent.click(within(section('Servicio')).getByRole('button', { name: 'Masaje Tailandés' }));
    expect(props.onServicioChange).toHaveBeenLastCalledWith('Masaje Tailandés');
    rerender(<AgendaFiltersSheet {...props} selectedServicio="Masaje Tailandés" />);
    fireEvent.click(within(section('Servicio')).getByRole('button', { name: 'Masaje Tailandés' }));
    expect(props.onServicioChange).toHaveBeenLastCalledWith(null);
  });

  it('estado maps the option to its TEstadoCita', () => {
    const { props } = renderSheet();
    fireEvent.click(within(section('Estado')).getByRole('button', { name: 'Por confirmar' }));
    expect(props.onEstadoChange).toHaveBeenCalledWith('pendiente');
  });

  it('estado: picking the selected one again clears it', () => {
    const { props } = renderSheet({ selectedEstado: 'confirmada' });
    fireEvent.click(within(section('Estado')).getByRole('button', { name: 'Confirmada' }));
    expect(props.onEstadoChange).toHaveBeenCalledWith(null);
  });

  it('typing in «Buscar» calls onSearchChange', () => {
    const { props } = renderSheet();
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'reyes' } });
    expect(props.onSearchChange).toHaveBeenCalledWith('reyes');
  });
});

// ── Footer ──────────────────────────────────────────────────────────────────────

describe('AgendaFiltersSheet — pie', () => {
  it('«Limpiar» calls onClear (and does not close)', () => {
    const { props } = renderSheet({ activeFilterCount: 2 });
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(props.onClear).toHaveBeenCalledTimes(1);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('«Ver 4 citas» closes the sheet', () => {
    const { props } = renderSheet({ resultCount: 4 });
    fireEvent.click(screen.getByRole('button', { name: 'Ver 4 citas' }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('uses the singular «Ver 1 cita»', () => {
    renderSheet({ resultCount: 1 });
    expect(screen.getByRole('button', { name: 'Ver 1 cita' })).toBeInTheDocument();
  });

  it('month view (resultCount null) reads «Ver resultados»', () => {
    renderSheet({ resultCount: null });
    expect(screen.getByRole('button', { name: 'Ver resultados' })).toBeInTheDocument();
  });
});

// ── Focus / keyboard ────────────────────────────────────────────────────────────

describe('AgendaFiltersSheet — foco y teclado', () => {
  it('moves focus inside the sheet on open', () => {
    renderSheet();
    const dialog = screen.getByRole('dialog', { name: 'Filtros' });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('Escape calls onClose', () => {
    const { props } = renderSheet();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalled();
  });
});
