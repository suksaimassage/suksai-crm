/**
 * AgendaAdminRail.test.tsx
 *
 * Side rail of the studio agenda (Fase 2 — rediseño Penpot). Two cards only:
 *   (a) the month mini calendar (`AgendaMiniCalendar`, covered in depth by its
 *       own test file — here we only check it is mounted and wired), and
 *   (b) «Por confirmar»: pending + unassigned citas of the active day with
 *       Reasignar/Asignar + Confirmar, and «Ver todas».
 * The old «Lista de espera», alerts panel and «Leyenda» are gone.
 *
 * `useAdminMonthData` (consumed by the mini calendar) is mocked. Date is faked
 * (Date only) so the «Hoy» label is deterministic. Real i18n + theme; fireEvent.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esAgenda from '@infra/i18n/locales/es/agenda.json';
import type { IAgendaAppointment, IAgendaTherapist } from '@domain/models/agenda.models';

vi.mock('@infra/hooks/useAdminMonthData', () => ({
  useAdminMonthData: vi.fn(() => ({
    cells: [],
    footerKpis: { totalCitas: 0, monthLabel: '', ocupacionPct: null, peakDays: [] },
    isLoading: false,
    isError: false,
  })),
}));

import { AgendaAdminRail } from '@infra/pages/AgendaPage/components/admin/AgendaAdminRail';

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

const TODAY = '2026-12-09';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

// ── Fixtures ──────────────────────────────────────────────────────────────────

function makePending(overrides: Partial<IAgendaAppointment> = {}): IAgendaAppointment {
  return {
    id: 1,
    therapistId: 10,
    startTime: '14:30',
    endTime: '16:00',
    durationMin: 90,
    clientName: 'Lucía Reyes',
    visitInfo: null,
    serviceName: 'Aromaterapia',
    sala: 'Suite',
    salaId: 2,
    centroId: 1,
    centroName: 'Centro Test',
    estado: 'pendiente',
    timelineState: 'pending',
    evtVariant: 'pending',
    notes: null,
    tags: [],
    precioFinal: 6500,
    ...overrides,
  };
}

const THERAPISTS: IAgendaTherapist[] = [
  {
    id: 10,
    nombre: 'Som',
    apellidos: 'Ongkham',
    initials: 'SO',
    sala: 'Suite',
    appointmentCount: 1,
    isActive: true,
    isAvailableOnDate: true,
  },
];

function baseProps(overrides: Partial<React.ComponentProps<typeof AgendaAdminRail>> = {}) {
  return {
    centroId: 1,
    activeDate: TODAY,
    dateMode: 'day' as const,
    pendingAppointments: [makePending()] as readonly IAgendaAppointment[],
    therapists: THERAPISTS,
    canManage: true,
    optimisticId: null,
    onDayNavigate: vi.fn(),
    onConfirm: vi.fn(),
    onReassign: vi.fn(),
    onViewAllPending: vi.fn(),
    ...overrides,
  };
}

// ── Structure ─────────────────────────────────────────────────────────────────

describe('AgendaAdminRail — structure', () => {
  it('is an aside labelled «Panel lateral de la agenda»', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    expect(
      screen.getByRole('complementary', { name: 'Panel lateral de la agenda' }),
    ).toBeInTheDocument();
  });

  it('renders the mini calendar card (month title of the active date)', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('Diciembre 2026')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Diciembre 2026' })).toBeInTheDocument();
  });

  it('clicking a day in the mini calendar calls onDayNavigate with that date', () => {
    const onDayNavigate = vi.fn();
    render(<AgendaAdminRail {...baseProps({ onDayNavigate })} />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: /^martes, 15 de diciembre/ }));
    expect(onDayNavigate).toHaveBeenCalledWith('2026-12-15');
  });

  it('renders the «Por confirmar» card title', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('Por confirmar')).toBeInTheDocument();
  });

  it('no longer renders «Lista de espera», alerts or the legend', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    expect(screen.queryByText('Lista de espera')).not.toBeInTheDocument();
    expect(screen.queryByText('Alertas del día')).not.toBeInTheDocument();
    expect(screen.queryByText('Leyenda de rituales')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

// ── Pending items ────────────────────────────────────────────────────────────────

describe('AgendaAdminRail — pending items', () => {
  it('renders the client name of each pending cita', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('Lucía Reyes')).toBeInTheDocument();
  });

  it('renders «Hoy HH:MM · con Terapeuta» when the active date is today', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('Hoy 14:30 · con Som Ongkham')).toBeInTheDocument();
  });

  it('uses the active date (not «Hoy») when it is another day', () => {
    render(<AgendaAdminRail {...baseProps({ activeDate: '2026-12-10' })} />, {
      wrapper: Wrapper,
    });
    expect(screen.queryByText(/^Hoy 14:30/)).not.toBeInTheDocument();
    expect(screen.getByText(/10 dic.* 14:30 · con Som Ongkham/)).toBeInTheDocument();
  });

  it('an unassigned cita reads «sin terapeuta» and offers «Asignar»', () => {
    render(
      <AgendaAdminRail
        {...baseProps({
          pendingAppointments: [makePending({ therapistId: null, estado: 'sin_asignar' })],
        })}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByText('Hoy 14:30 · sin terapeuta')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Asignar terapeuta a la cita de Lucía Reyes' }),
    ).toBeInTheDocument();
  });

  it('a sin_asignar cita has no «Confirmar» (only pendiente can be confirmed)', () => {
    render(
      <AgendaAdminRail
        {...baseProps({
          pendingAppointments: [makePending({ therapistId: null, estado: 'sin_asignar' })],
        })}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.queryByRole('button', { name: /Confirmar la cita/ })).not.toBeInTheDocument();
  });

  it('falls back to «Sin cliente» when the cita has no client', () => {
    render(
      <AgendaAdminRail
        {...baseProps({ pendingAppointments: [makePending({ clientName: null })] })}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByText('Sin cliente')).toBeInTheDocument();
  });

  it('shows the empty message when there are no pending citas', () => {
    render(<AgendaAdminRail {...baseProps({ pendingAppointments: [] })} />, { wrapper: Wrapper });
    expect(screen.getByText('No hay citas por confirmar')).toBeInTheDocument();
  });
});

// ── Actions ─────────────────────────────────────────────────────────────────────

describe('AgendaAdminRail — actions', () => {
  it('clicking Confirmar calls onConfirm with the cita id', () => {
    const onConfirm = vi.fn();
    render(
      <AgendaAdminRail
        {...baseProps({ pendingAppointments: [makePending({ id: 55 })], onConfirm })}
      />,
      { wrapper: Wrapper },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar la cita de Lucía Reyes' }));
    expect(onConfirm).toHaveBeenCalledWith(55);
  });

  it('clicking Reasignar calls onReassign with the cita id', () => {
    const onReassign = vi.fn();
    render(
      <AgendaAdminRail
        {...baseProps({ pendingAppointments: [makePending({ id: 55 })], onReassign })}
      />,
      { wrapper: Wrapper },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reasignar la cita de Lucía Reyes' }));
    expect(onReassign).toHaveBeenCalledWith(55);
  });

  it('clicking Asignar (unassigned cita) also calls onReassign', () => {
    const onReassign = vi.fn();
    render(
      <AgendaAdminRail
        {...baseProps({
          pendingAppointments: [makePending({ id: 77, therapistId: null })],
          onReassign,
        })}
      />,
      { wrapper: Wrapper },
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Asignar terapeuta a la cita de Lucía Reyes' }),
    );
    expect(onReassign).toHaveBeenCalledWith(77);
  });

  it('disables both actions of the row being optimistically confirmed', () => {
    render(
      <AgendaAdminRail
        {...baseProps({ pendingAppointments: [makePending({ id: 55 })], optimisticId: 55 })}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByRole('button', { name: 'Confirmar la cita de Lucía Reyes' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reasignar la cita de Lucía Reyes' })).toBeDisabled();
  });

  it('hides Confirmar/Reasignar when canManage is false (read-only)', () => {
    render(<AgendaAdminRail {...baseProps({ canManage: false })} />, { wrapper: Wrapper });
    expect(screen.queryByRole('button', { name: /Confirmar la cita/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reasignar la cita/ })).not.toBeInTheDocument();
    expect(screen.getByText('Lucía Reyes')).toBeInTheDocument();
  });

  it('«Ver todas» calls onViewAllPending', () => {
    const onViewAllPending = vi.fn();
    render(<AgendaAdminRail {...baseProps({ onViewAllPending })} />, { wrapper: Wrapper });
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver todas las citas por confirmar en la lista' }),
    );
    expect(onViewAllPending).toHaveBeenCalledTimes(1);
  });
});

// ── a11y ────────────────────────────────────────────────────────────────────────

describe('AgendaAdminRail — a11y', () => {
  it('the pending card is a region labelled by its title', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    expect(screen.getByRole('region', { name: 'Por confirmar' })).toBeInTheDocument();
  });

  it('exposes a polite aria-live region with the pending count', () => {
    render(<AgendaAdminRail {...baseProps()} />, { wrapper: Wrapper });
    const region = screen.getByRole('region', { name: 'Por confirmar' });
    const live = within(region)
      .getAllByText('1 cita por confirmar')
      .find((el) => el.getAttribute('aria-live') === 'polite');
    expect(live).toBeDefined();
  });

  it('pluralises the count for several citas', () => {
    render(
      <AgendaAdminRail
        {...baseProps({
          pendingAppointments: [makePending({ id: 1 }), makePending({ id: 2, clientName: 'Ana' })],
        })}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getAllByText('2 citas por confirmar').length).toBeGreaterThanOrEqual(1);
  });
});
