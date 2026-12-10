/**
 * AgendaHoyPanel.test.tsx — «Agenda de hoy» timeline.
 *
 * Covers: AHORA marker placement inside the ordered list, next-cita countdown,
 * progress bar values, therapist/sala meta («Sin asignar»), masajista variant,
 * empty / loading / error states. Real i18n (es) + light theme.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type * as TanstackRouter from '@tanstack/react-router';
import type { ReactNode } from 'react';

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof TanstackRouter>();
  return {
    ...actual,
    Link: ({
      to,
      children,
      ...rest
    }: {
      to: string;
      children?: ReactNode;
      [k: string]: unknown;
    }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  };
});

import { AgendaHoyPanel } from '@infra/pages/DashboardOverviewPage/AgendaHoyPanel';
import type { IDashboardCitaView } from '@infra/hooks/useDashboardData';
import { OverviewWrapper, RAW_KEY_PATTERN, at, citaView, panelAlert } from './overview.testkit';

interface IRenderOptions {
  readonly citas?: readonly IDashboardCitaView[];
  readonly nextCita?: IDashboardCitaView | null;
  readonly now?: Date;
  readonly showTherapist?: boolean;
  readonly isLoading?: boolean;
  readonly isError?: boolean;
}

function renderPanel({
  citas = [],
  nextCita = null,
  now = at(10, 30),
  showTherapist = true,
  isLoading = false,
  isError = false,
}: IRenderOptions = {}): ReturnType<typeof render> {
  return render(
    <AgendaHoyPanel
      citas={citas}
      nextCita={nextCita}
      now={now}
      showTherapist={showTherapist}
      isLoading={isLoading}
      isError={isError}
    />,
    { wrapper: OverviewWrapper },
  );
}

// 09:00–10:00 done · 10:00–11:00 in progress · 11:00–12:00 next
const done = citaView({
  id: 1,
  inicio: at(9),
  fin: at(10),
  estado: 'completada',
  clienteNombre: 'Marta Ruiz',
});
const inProgress = citaView({ id: 2, inicio: at(10), fin: at(11), clienteNombre: 'Lucía Gómez' });
const next = citaView({
  id: 3,
  inicio: at(11),
  fin: at(11, 45),
  estado: 'pendiente',
  clienteNombre: 'Pablo Sanz',
});
const DAY = [done, inProgress, next];

const timeline = (): HTMLElement => screen.getByRole('list', { name: 'Citas de hoy' });
const rows = (): HTMLElement[] => within(timeline()).getAllByRole('listitem');

describe('AgendaHoyPanel — timeline', () => {
  it('renders the panel as a region named by its title', () => {
    renderPanel({ citas: DAY, nextCita: next });
    expect(screen.getByRole('region', { name: 'Agenda de hoy' })).toBeInTheDocument();
  });

  it('places the AHORA marker before the first cita that has not started', () => {
    renderPanel({ citas: DAY, nextCita: next });
    const items = rows();
    expect(items).toHaveLength(4);
    expect(items[1]).toHaveTextContent('Lucía Gómez');
    expect(items[2]).toHaveTextContent('Ahora · 10:30');
    expect(items[3]).toHaveTextContent('Pablo Sanz');
  });

  it('places the AHORA marker at the end when every cita has started', () => {
    renderPanel({ citas: DAY, nextCita: null, now: at(13) });
    expect(rows().at(-1)).toHaveTextContent('Ahora · 13:00');
  });

  it('places the AHORA marker first when no cita has started yet', () => {
    renderPanel({ citas: DAY, nextCita: done, now: at(8) });
    expect(rows()[0]).toHaveTextContent('Ahora · 08:00');
  });

  it('shows the countdown «en N min» on the next cita only', () => {
    renderPanel({ citas: DAY, nextCita: next });
    expect(within(rows()[3]).getByText('en 30 min')).toBeInTheDocument();
    expect(screen.getAllByText(/^en \d/)).toHaveLength(1);
  });

  it('formats a countdown longer than an hour as «en H h M min»', () => {
    renderPanel({ citas: DAY, nextCita: next, now: at(9, 55) });
    expect(screen.getByText('en 1 h 5 min')).toBeInTheDocument();
  });

  it('shows start time, duration and estado chip for each cita', () => {
    renderPanel({ citas: DAY, nextCita: next });
    const last = rows()[3];
    expect(within(last).getByText('11:00')).toBeInTheDocument();
    expect(within(last).getByText('45 min')).toBeInTheDocument();
    expect(within(last).getByText('Pendiente')).toBeInTheDocument();
    expect(within(rows()[0]).getByText('1h')).toBeInTheDocument();
  });

  it('exposes the past state of a finished cita through its estado chip', () => {
    renderPanel({ citas: DAY, nextCita: next });
    expect(within(rows()[0]).getByText('Completada')).toBeInTheDocument();
  });

  it('falls back to «Cliente sin nombre» when the cita has no client name', () => {
    renderPanel({ citas: [citaView({ clienteNombre: null })] });
    expect(screen.getByText('Cliente sin nombre')).toBeInTheDocument();
  });
});

describe('AgendaHoyPanel — progress', () => {
  it('counts completed and already-finished citas as done', () => {
    renderPanel({ citas: DAY, nextCita: next, now: at(11, 30) });
    const bar = screen.getByRole('progressbar', { name: 'Progreso de la agenda de hoy' });
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuemax', '3');
  });

  it('announces the progress as «X de Y citas atendidas»', () => {
    renderPanel({ citas: DAY, nextCita: next });
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      '1 de 3 citas atendidas',
    );
  });
});

describe('AgendaHoyPanel — therapist meta', () => {
  it('shows the therapist first name and the sala in the centre view', () => {
    renderPanel({ citas: [inProgress] });
    expect(screen.getByText('Ana · Sala Lotus')).toBeInTheDocument();
  });

  it('shows «Sin asignar» when the cita has no therapist', () => {
    renderPanel({
      citas: [citaView({ usuarioId: null, terapeutaNombre: null, estado: 'pendiente' })],
    });
    expect(screen.getByText('Sin asignar')).toBeInTheDocument();
  });

  it('shows only the sala in the masajista view', () => {
    renderPanel({ citas: [inProgress], showTherapist: false });
    expect(screen.getByText('Sala Lotus')).toBeInTheDocument();
    expect(screen.queryByText(/Ana/)).not.toBeInTheDocument();
  });

  it('omits the meta line in the masajista view when there is no sala', () => {
    renderPanel({ citas: [citaView({ salaNombre: null })], showTherapist: false });
    expect(screen.queryByText('Sala Lotus')).not.toBeInTheDocument();
  });
});

describe('AgendaHoyPanel — states', () => {
  it('shows the empty state when there are no citas today', () => {
    renderPanel();
    expect(screen.getByText('Sin citas hoy')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('marks the panel busy and hides the list while loading', () => {
    renderPanel({ citas: DAY, isLoading: true });
    expect(screen.getByRole('region', { name: 'Agenda de hoy' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByRole('list', { name: 'Citas de hoy' })).not.toBeInTheDocument();
  });

  it('shows an alert when the data failed', () => {
    renderPanel({ citas: DAY, isError: true });
    expect(panelAlert()).toHaveTextContent('No se pudieron cargar los datos');
  });

  it('links to the agenda', () => {
    renderPanel();
    expect(screen.getByRole('link', { name: 'Ver agenda' })).toHaveAttribute(
      'href',
      '/dashboard/agenda',
    );
  });

  it('resolves every i18n key', () => {
    const { container } = renderPanel({ citas: DAY, nextCita: next });
    expect(container.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
