/**
 * AgendaStudioHeader.test.tsx
 *
 * Heading of the studio agenda (Fase 2): eyebrow + «Agenda del estudio.», the
 * TODAY chips (citas hoy, por confirmar, € previstos — only when the role can
 * see revenue —, terapeutas A/T), the one-line mobile summary and «Nueva cita».
 *
 * The revenue gate is fed with the REAL `FeaturePermissionService.canSeeRevenue`
 * so the role matrix (superadmin sees €, recepcionista does not) is exercised.
 * Real i18n (es) + theme; fireEvent. Date faked (Date only) for the eyebrow.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esAgenda from '@infra/i18n/locales/es/agenda.json';
import type { TNombreRol } from '@domain/types';
import { FeaturePermissionService } from '@domain/services/FeaturePermissionService';
import { AgendaStudioHeader } from '@infra/pages/AgendaPage/components/admin/AgendaStudioHeader';
import { MOCK_KPIS } from '../../../fixtures/agenda.fixtures';

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['agenda'],
  defaultNS: 'agenda',
  resources: { es: { agenda: esAgenda } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0)); // miércoles 9 dic 2026
});

afterEach(() => {
  vi.useRealTimers();
});

// MOCK_KPIS: reservas-hoy 14 · por-confirmar 3 · terapeutas 4/5 · ingresos 1240 · lista-espera 2
function renderHeader(
  overrides: Partial<React.ComponentProps<typeof AgendaStudioHeader>> = {},
): ReturnType<typeof render> {
  return render(
    <AgendaStudioHeader
      titleId="agenda-title"
      kpis={MOCK_KPIS}
      showRevenue
      canCreate
      createDisabled={false}
      onNewAppointment={vi.fn()}
      {...overrides}
    />,
    { wrapper: Wrapper },
  );
}

function renderForRoles(roles: readonly TNombreRol[]): ReturnType<typeof render> {
  return renderHeader({ showRevenue: FeaturePermissionService.canSeeRevenue(roles) });
}

const chips = (): HTMLElement => screen.getByRole('list', { name: 'Resumen de hoy' });

// ── Heading ─────────────────────────────────────────────────────────────────────

describe('AgendaStudioHeader — heading', () => {
  it('renders «Agenda del estudio.» as the h1 with the given id', () => {
    renderHeader();
    const h1 = screen.getByRole('heading', { level: 1, name: 'Agenda del estudio.' });
    expect(h1).toHaveAttribute('id', 'agenda-title');
  });

  it('renders today in the date eyebrow', () => {
    renderHeader();
    expect(screen.getByText(/miércoles · 9 de diciembre de 2026/)).toBeInTheDocument();
  });
});

// ── Chips ───────────────────────────────────────────────────────────────────────

describe('AgendaStudioHeader — chips de hoy', () => {
  it('shows «citas hoy» with its value', () => {
    renderHeader();
    const item = within(chips()).getByText('citas hoy').closest('li');
    expect(item).toHaveTextContent('14');
  });

  it('uses the singular «cita hoy» for one cita', () => {
    renderHeader({
      kpis: [{ ...MOCK_KPIS[0], value: 1 }],
    });
    expect(within(chips()).getByText('cita hoy')).toBeInTheDocument();
  });

  it('shows «por confirmar» with its value', () => {
    renderHeader();
    const item = within(chips()).getByText('por confirmar').closest('li');
    expect(item).toHaveTextContent('3');
  });

  it('shows the active/total therapists as «A/T terapeutas»', () => {
    renderHeader();
    const item = within(chips()).getByText('terapeutas').closest('li');
    expect(item).toHaveTextContent('4/5');
  });

  it('shows only the value when the therapist KPI has no denominator', () => {
    renderHeader({
      kpis: [
        {
          id: 'terapeutas-activos',
          label: 'Terapeutas activos',
          value: 3,
          denominator: null,
          unit: null,
          subtext: null,
          isAccent: false,
        },
      ],
    });
    const item = within(chips()).getByText('terapeutas').closest('li');
    expect(item).toHaveTextContent('3terapeutas');
    expect(item).not.toHaveTextContent('/');
  });

  it('does not render a «Lista de espera» chip even if the KPI exists', () => {
    renderHeader();
    expect(screen.queryByText(/lista de espera/i)).not.toBeInTheDocument();
    expect(within(chips()).getAllByRole('listitem')).toHaveLength(4);
  });

  it('renders no chip list when there are no KPIs (loading / no centre)', () => {
    renderHeader({ kpis: [] });
    expect(screen.queryByRole('list', { name: 'Resumen de hoy' })).not.toBeInTheDocument();
  });
});

// ── Revenue gate by role ────────────────────────────────────────────────────────

describe('AgendaStudioHeader — € previstos por rol', () => {
  it('superadmin sees the «previstos» chip with the € amount', () => {
    renderForRoles(['superadmin']);
    const item = within(chips()).getByText('previstos').closest('li');
    expect(item?.textContent).toMatch(/1240\s?€|1\.240\s?€/);
  });

  it('recepcionista does NOT see the «previstos» chip', () => {
    renderForRoles(['recepcionista']);
    expect(within(chips()).queryByText('previstos')).not.toBeInTheDocument();
    expect(within(chips()).getAllByRole('listitem')).toHaveLength(3);
  });

  it('recepcionista + masajista still does NOT see revenue', () => {
    renderForRoles(['recepcionista', 'masajista']);
    expect(screen.queryByText(/previstos/)).not.toBeInTheDocument();
  });

  it('superadmin + masajista sees revenue (union of roles)', () => {
    renderForRoles(['superadmin', 'masajista']);
    expect(within(chips()).getByText('previstos')).toBeInTheDocument();
  });
});

// ── Mobile summary line ─────────────────────────────────────────────────────────

describe('AgendaStudioHeader — resumen móvil', () => {
  it('joins citas · por confirmar · previstos for a revenue role', () => {
    renderHeader({ showRevenue: true });
    expect(
      screen.getByText(/^14 citas · 3 por confirmar · (1240|1\.240)\s?€ previstos$/),
    ).toBeInTheDocument();
  });

  it('omits the € part when the role cannot see revenue', () => {
    renderHeader({ showRevenue: false });
    expect(screen.getByText('14 citas · 3 por confirmar')).toBeInTheDocument();
    expect(screen.queryByText(/previstos/)).not.toBeInTheDocument();
  });

  it('uses the singular «1 cita»', () => {
    renderHeader({
      showRevenue: false,
      kpis: [{ ...MOCK_KPIS[0], value: 1 }],
    });
    expect(screen.getByText('1 cita')).toBeInTheDocument();
  });

  it('renders no summary when there are no KPIs', () => {
    renderHeader({ kpis: [] });
    expect(screen.queryByText(/por confirmar/)).not.toBeInTheDocument();
  });
});

// ── Nueva cita ──────────────────────────────────────────────────────────────────

describe('AgendaStudioHeader — «Nueva cita»', () => {
  it('renders «Nueva cita» and calls onNewAppointment on click', () => {
    const onNewAppointment = vi.fn();
    renderHeader({ onNewAppointment });
    fireEvent.click(screen.getByRole('button', { name: 'Nueva cita' }));
    expect(onNewAppointment).toHaveBeenCalledTimes(1);
  });

  it('is disabled when createDisabled is true', () => {
    renderHeader({ createDisabled: true });
    expect(screen.getByRole('button', { name: 'Nueva cita' })).toBeDisabled();
  });

  it('is hidden when the user cannot create citas', () => {
    renderHeader({ canCreate: false });
    expect(screen.queryByRole('button', { name: 'Nueva cita' })).not.toBeInTheDocument();
  });
});
