/**
 * EquipoHoyPanel.test.tsx — «Equipo hoy».
 *
 * Free-gap wording: «Libre de X a Y» when the gap ends where one of the
 * therapist's citas starts, «Libre desde las X» when it runs to the end of the
 * working window, nothing when there is no gap.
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

import { EquipoHoyPanel } from '@infra/pages/DashboardOverviewPage/EquipoHoyPanel';
import type { IDashboardCitaView, ITeamMemberView } from '@infra/hooks/useDashboardData';
import {
  OverviewWrapper,
  RAW_KEY_PATTERN,
  at,
  citaView,
  panelAlert,
  teamMember,
} from './overview.testkit';

interface IRenderOptions {
  readonly team?: readonly ITeamMemberView[];
  readonly agendaHoy?: readonly IDashboardCitaView[];
  readonly showLink?: boolean;
  readonly isLoading?: boolean;
  readonly isError?: boolean;
}

function renderPanel({
  team = [teamMember()],
  agendaHoy = [],
  showLink = true,
  isLoading = false,
  isError = false,
}: IRenderOptions = {}): ReturnType<typeof render> {
  return render(
    <EquipoHoyPanel
      team={team}
      agendaHoy={agendaHoy}
      showLink={showLink}
      isLoading={isLoading}
      isError={isError}
    />,
    { wrapper: OverviewWrapper },
  );
}

describe('EquipoHoyPanel — free gap wording', () => {
  it('reads «Libre de X a Y» when the gap ends at one of the therapist’s citas', () => {
    renderPanel({
      team: [teamMember({ nextFree: { from: at(11, 30), to: at(16) } })],
      agendaHoy: [citaView({ usuarioId: 10, inicio: at(16), fin: at(17) })],
    });
    expect(screen.getByText('Libre de 11:30 a 16:00')).toBeInTheDocument();
  });

  it('reads «Libre desde las X» when the gap runs to the end of the window', () => {
    renderPanel({
      team: [teamMember({ nextFree: { from: at(12, 30), to: at(20) } })],
      agendaHoy: [citaView({ usuarioId: 10, inicio: at(10), fin: at(11) })],
    });
    expect(screen.getByText('Libre desde las 12:30')).toBeInTheDocument();
  });

  it('ignores another therapist’s cita that starts where the gap ends', () => {
    renderPanel({
      team: [teamMember({ nextFree: { from: at(11, 30), to: at(16) } })],
      agendaHoy: [citaView({ usuarioId: 99, inicio: at(16), fin: at(17) })],
    });
    expect(screen.getByText('Libre desde las 11:30')).toBeInTheDocument();
  });

  it('shows no free-time line when there is no gap', () => {
    renderPanel({ team: [teamMember({ nextFree: null })] });
    expect(screen.queryByText(/^Libre/)).not.toBeInTheDocument();
  });
});

describe('EquipoHoyPanel — member row', () => {
  it('shows the name, cita count and booked time', () => {
    renderPanel({ team: [teamMember({ citas: 2, bookedMinutes: 150 })] });
    expect(screen.getByText('Ana López')).toBeInTheDocument();
    expect(screen.getByText('2 citas · 2h 30m')).toBeInTheDocument();
  });

  it('uses the singular and omits the booked time when nothing is booked', () => {
    renderPanel({ team: [teamMember({ citas: 1, bookedMinutes: 0 })] });
    expect(screen.getByText('1 cita')).toBeInTheDocument();
  });

  it('exposes occupancy as a labelled meter', () => {
    renderPanel({ team: [teamMember({ ocupacion: 25 })] });
    const meter = screen.getByRole('meter', { name: 'Ocupación de Ana López' });
    expect(meter).toHaveAttribute('aria-valuenow', '25');
    expect(meter).toHaveAttribute('aria-valuemax', '100');
  });
});

describe('EquipoHoyPanel — link and states', () => {
  it('links to Terapeutas when allowed', () => {
    renderPanel({ showLink: true });
    expect(screen.getByRole('link', { name: 'Ver terapeutas' })).toHaveAttribute(
      'href',
      '/dashboard/terapeutas',
    );
  });

  it('hides the Terapeutas link when not allowed', () => {
    renderPanel({ showLink: false });
    expect(screen.queryByRole('link', { name: 'Ver terapeutas' })).not.toBeInTheDocument();
  });

  it('shows the empty state when nobody works today', () => {
    renderPanel({ team: [] });
    expect(screen.getByText('Sin equipo hoy')).toBeInTheDocument();
  });

  it('marks the panel busy while loading', () => {
    renderPanel({ isLoading: true });
    expect(screen.getByRole('region', { name: 'Equipo hoy' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Ana López')).not.toBeInTheDocument();
  });

  it('shows an alert when the data failed', () => {
    renderPanel({ isError: true });
    expect(panelAlert()).toHaveTextContent('No se pudieron cargar los datos');
  });

  it('resolves every i18n key', () => {
    const { container } = renderPanel({
      team: [teamMember({ nextFree: { from: at(12), to: at(20) } })],
    });
    expect(container.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
