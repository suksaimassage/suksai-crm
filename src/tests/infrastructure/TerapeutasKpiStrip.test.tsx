/**
 * TerapeutasKpiStrip.test.tsx
 *
 * Component tests for the TerapeutasKpiStrip (redesign Fase 5): four KPI cards
 * «Equipo activo», «En sala · ahora», «Horas · semana», «Horas · mes avg» with
 * subtitles, initials avatars and decorative bars.
 *
 * Mounted with the REAL Spanish `terapeutas` catalog (i18next plurals and
 * interpolation are part of the behaviour under test).
 */

import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import { theme } from '@infra/styles/themes/light.theme';
import esTerapeutas from '@infra/i18n/locales/es/terapeutas.json';
import { TerapeutasKpiStrip } from '@infra/components/ui/domain/TerapeutasKpiStrip/TerapeutasKpiStrip';
import type { ITerapeutasKpiMiembro } from '@infra/components/ui/domain/TerapeutasKpiStrip/TerapeutasKpiStrip';

// ── i18n (real ES catalog) ───────────────────────────────────────────────────

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['terapeutas'],
  defaultNS: 'terapeutas',
  resources: { es: { terapeutas: esTerapeutas } },
  interpolation: { escapeValue: false },
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <ThemeProvider theme={theme}>{children}</ThemeProvider>
  </I18nextProvider>
);

// ── Fixtures ─────────────────────────────────────────────────────────────────

const defaultProps = {
  totalActivos: 5,
  totalEquipo: 7,
  enSalaAhora: 2,
  horasSemana: 40,
  avgHorasAlMes: 24,
  isLoading: false,
};

function miembro(id: number, initials: string, horasSemana = 10): ITerapeutasKpiMiembro {
  return { id, nombre: `Persona ${String(id)}`, initials, tone: 'gold', horasSemana };
}

const region = () => screen.getByRole('region', { name: 'Indicadores del equipo' });
const card = (label: string): HTMLElement => {
  const el = screen.getByText(label).closest('li');
  if (el === null) throw new Error(`no KPI card for ${label}`);
  return el;
};

// ── Loaded state ─────────────────────────────────────────────────────────────

describe('TerapeutasKpiStrip — loaded state', () => {
  it('renders a labelled region with four KPI cards', () => {
    render(<TerapeutasKpiStrip {...defaultProps} />, { wrapper });
    const kpiList = within(region()).getAllByRole('list')[0];
    expect(kpiList).toBeDefined();

    expect(within(kpiList).getAllByRole('listitem', { hidden: false })).toHaveLength(4);
  });

  it('renders the four labels', () => {
    render(<TerapeutasKpiStrip {...defaultProps} />, { wrapper });
    for (const label of ['Equipo activo', 'En sala · ahora', 'Horas · semana', 'Horas · mes avg']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('Equipo activo shows «activos / equipo» visually and a sentence for AT', () => {
    render(<TerapeutasKpiStrip {...defaultProps} />, { wrapper });
    const kpi = card('Equipo activo');
    expect(within(kpi).getByText('5 / 7')).toHaveAttribute('aria-hidden', 'true');
    expect(within(kpi).getByText('5 de 7 terapeutas activos')).toBeInTheDocument();
  });

  it('Equipo activo subtitle counts inactive therapists (plural)', () => {
    render(<TerapeutasKpiStrip {...defaultProps} />, { wrapper });
    expect(within(card('Equipo activo')).getByText('2 inactivos')).toBeInTheDocument();
  });

  it('Equipo activo subtitle uses the singular for one inactive', () => {
    render(<TerapeutasKpiStrip {...defaultProps} totalEquipo={6} />, { wrapper });
    expect(within(card('Equipo activo')).getByText('1 inactivo')).toBeInTheDocument();
  });

  it('Equipo activo subtitle says «todos activos» when nobody is inactive', () => {
    render(<TerapeutasKpiStrip {...defaultProps} totalEquipo={5} />, { wrapper });
    expect(within(card('Equipo activo')).getByText('todos activos')).toBeInTheDocument();
  });

  it('En sala shows the count and «N en sesión»', () => {
    render(<TerapeutasKpiStrip {...defaultProps} />, { wrapper });
    const kpi = card('En sala · ahora');
    expect(within(kpi).getByText('2')).toBeInTheDocument();
    expect(within(kpi).getByText('2 en sesión')).toBeInTheDocument();
  });

  it('En sala says «nadie en sesión» at 0', () => {
    render(<TerapeutasKpiStrip {...defaultProps} enSalaAhora={0} />, { wrapper });
    expect(within(card('En sala · ahora')).getByText('nadie en sesión')).toBeInTheDocument();
  });

  it('Horas · semana renders whole hours with «h» and «suma del equipo»', () => {
    render(<TerapeutasKpiStrip {...defaultProps} horasSemana={37.6} />, { wrapper });
    const kpi = card('Horas · semana');
    expect(within(kpi).getByText('38 h')).toBeInTheDocument();
    expect(within(kpi).getByText('suma del equipo')).toBeInTheDocument();
  });

  it('Horas · mes avg renders whole hours and an AT sentence', () => {
    render(<TerapeutasKpiStrip {...defaultProps} avgHorasAlMes={108.4} />, { wrapper });
    const kpi = card('Horas · mes avg');
    expect(within(kpi).getByText('108 h')).toHaveAttribute('aria-hidden', 'true');
    expect(within(kpi).getByText('Horas · mes avg: 108 horas')).toBeInTheDocument();
    expect(within(kpi).getByText('media mensual')).toBeInTheDocument();
  });

  it('renders zero values', () => {
    render(
      <TerapeutasKpiStrip
        totalActivos={0}
        totalEquipo={0}
        enSalaAhora={0}
        horasSemana={0}
        avgHorasAlMes={0}
        isLoading={false}
      />,
      { wrapper },
    );
    expect(screen.getByText('0 / 0')).toBeInTheDocument();
    expect(screen.getByText('todos activos')).toBeInTheDocument();
    expect(within(card('Horas · semana')).getByText('0 h')).toBeInTheDocument();
  });

  it('has no aria-busy while loaded', () => {
    render(<TerapeutasKpiStrip {...defaultProps} />, { wrapper });
    expect(region()).not.toHaveAttribute('aria-busy');
  });
});

// ── Avatars ──────────────────────────────────────────────────────────────────

describe('TerapeutasKpiStrip — team avatars', () => {
  it('shows up to 4 initials avatars and a «+N» for the rest (decorative)', () => {
    const miembros = [1, 2, 3, 4, 5, 6].map((i) => miembro(i, `P${String(i)}`));
    render(<TerapeutasKpiStrip {...defaultProps} miembros={miembros} />, { wrapper });
    const kpi = card('Equipo activo');
    expect(within(kpi).getByText('P1')).toBeInTheDocument();
    expect(within(kpi).getByText('P4')).toBeInTheDocument();
    expect(within(kpi).queryByText('P5')).not.toBeInTheDocument();
    const more = within(kpi).getByText('+2');
    expect(more.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('names the whole team in the avatar stack tooltip', () => {
    const miembros = [miembro(1, 'AG'), miembro(2, 'BD')];
    render(<TerapeutasKpiStrip {...defaultProps} miembros={miembros} />, { wrapper });
    const stack = within(card('Equipo activo')).getByText('AG').closest('ul');
    expect(stack).toHaveAttribute('title', 'Equipo activo: Persona 1, Persona 2');
  });

  it('renders no avatar stack without miembros', () => {
    render(<TerapeutasKpiStrip {...defaultProps} />, { wrapper });
    expect(within(card('Equipo activo')).queryByRole('list', { hidden: true })).toBeNull();
  });
});

// ── Loading state ────────────────────────────────────────────────────────────

describe('TerapeutasKpiStrip — loading state', () => {
  it('marks the region aria-busy="true"', () => {
    render(<TerapeutasKpiStrip {...defaultProps} isLoading />, { wrapper });
    expect(region()).toHaveAttribute('aria-busy', 'true');
  });

  it('keeps the labels but hides the figures and subtitles', () => {
    render(<TerapeutasKpiStrip {...defaultProps} isLoading />, { wrapper });
    expect(screen.getByText('Equipo activo')).toBeInTheDocument();
    expect(screen.queryByText('5 / 7')).not.toBeInTheDocument();
    expect(screen.queryByText('40 h')).not.toBeInTheDocument();
    expect(screen.queryByText('2 inactivos')).not.toBeInTheDocument();
  });

  it('does not render avatars while loading', () => {
    render(<TerapeutasKpiStrip {...defaultProps} isLoading miembros={[miembro(1, 'AG')]} />, {
      wrapper,
    });
    expect(screen.queryByText('AG')).not.toBeInTheDocument();
  });

  it('shows the figures once loading finishes', () => {
    const { rerender } = render(<TerapeutasKpiStrip {...defaultProps} isLoading />, { wrapper });
    expect(screen.queryByText('5 / 7')).not.toBeInTheDocument();
    rerender(<TerapeutasKpiStrip {...defaultProps} isLoading={false} />);
    expect(screen.getByText('5 / 7')).toBeInTheDocument();
  });
});
