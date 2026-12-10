/**
 * ProximosDiasPanel.test.tsx — masajista «Próximos días»: next three citas
 * after today flattened from `upcomingDays`.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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

import { ProximosDiasPanel } from '@infra/pages/DashboardOverviewPage/ProximosDiasPanel';
import type { IUpcomingDay } from '@domain/index';
import type { IDashboardCitaView } from '@infra/hooks/useDashboardData';
import { OverviewWrapper, RAW_KEY_PATTERN, at, citaView, panelAlert } from './overview.testkit';

// Tue 8 (two citas), Wed 9 (free), Thu 10 (two citas).
const DAYS: readonly IUpcomingDay<IDashboardCitaView>[] = [
  {
    date: at(0, 0, 8),
    citas: [
      citaView({ id: 1, inicio: at(10, 0, 8), fin: at(11, 0, 8), clienteNombre: 'Lucía Gómez' }),
      citaView({
        id: 2,
        inicio: at(12, 0, 8),
        fin: at(12, 45, 8),
        clienteNombre: null,
        servicioNombre: null,
      }),
    ],
  },
  { date: at(0, 0, 9), citas: [] },
  {
    date: at(0, 0, 10),
    citas: [
      citaView({
        id: 3,
        inicio: at(9, 30, 10),
        fin: at(10, 30, 10),
        clienteNombre: 'Pablo Sanz',
        salaNombre: null,
      }),
      citaView({ id: 4, inicio: at(17, 0, 10), fin: at(18, 0, 10), clienteNombre: 'Cuarta Cita' }),
    ],
  },
];

function renderPanel(
  props: Partial<{
    days: readonly IUpcomingDay<IDashboardCitaView>[];
    isLoading: boolean;
    isError: boolean;
  }> = {},
): ReturnType<typeof render> {
  return render(
    <ProximosDiasPanel
      days={props.days ?? DAYS}
      isLoading={props.isLoading ?? false}
      isError={props.isError ?? false}
    />,
    { wrapper: OverviewWrapper },
  );
}

describe('ProximosDiasPanel', () => {
  it('lists at most the next three citas across days', () => {
    renderPanel();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByText(/Cuarta Cita/)).not.toBeInTheDocument();
  });

  it('formats each item as «HH:MM – HH:MM · cliente»', () => {
    renderPanel();
    expect(screen.getByText('10:00 – 11:00 · Lucía Gómez')).toBeInTheDocument();
    expect(screen.getByText('09:30 – 10:30 · Pablo Sanz')).toBeInTheDocument();
  });

  it('falls back to «Cliente sin nombre»', () => {
    renderPanel();
    expect(screen.getByText('12:00 – 12:45 · Cliente sin nombre')).toBeInTheDocument();
  });

  it('gives each item a full date for screen readers', () => {
    renderPanel();
    const full = new Intl.DateTimeFormat('es', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(at(10, 0, 8));
    expect(screen.getAllByText(full).length).toBeGreaterThan(0);
  });

  it('joins service and sala with « · »', () => {
    renderPanel();
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent(
      /Lucía GómezMasaje tailandés · Sala Lotus$/,
    );
  });

  it('shows only the service when there is no sala', () => {
    renderPanel();
    expect(screen.getAllByRole('listitem')[2]).toHaveTextContent(/Pablo SanzMasaje tailandés$/);
  });

  it('shows only the sala, without a leading separator, when there is no service', () => {
    renderPanel();
    const item = screen.getAllByRole('listitem')[1];
    expect(item).toHaveTextContent(/Cliente sin nombreSala Lotus$/);
  });

  it('shows the empty state when the next days are free', () => {
    renderPanel({ days: [{ date: at(0, 0, 8), citas: [] }] });
    expect(screen.getByText('Sin citas próximas')).toBeInTheDocument();
  });

  it('shows a busy skeleton while loading', () => {
    renderPanel({ isLoading: true });
    expect(screen.getByRole('region', { name: 'Próximos días' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('shows an alert when the data failed', () => {
    renderPanel({ isError: true });
    expect(panelAlert()).toHaveTextContent('No se pudieron cargar los datos');
  });

  it('resolves every i18n key', () => {
    const { container } = renderPanel();
    expect(container.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
