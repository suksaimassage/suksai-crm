/**
 * TherapistUpcomingList.test.tsx
 *
 * Date-badged list shared by «Próximos días» (Mi día) and «Por venir» (Mi semana).
 */

import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { TherapistUpcomingList } from '@infra/pages/AgendaPage/components/therapist/TherapistUpcomingList';
import type { IUpcomingCita } from '@infra/pages/AgendaPage/components/therapist/TherapistUpcomingList';
import { makeTherapistWrapper } from '../../../fixtures/therapistAgenda.fixtures';

function makeItem(overrides: Partial<IUpcomingCita> = {}): IUpcomingCita {
  return {
    id: 1,
    date: new Date(2026, 11, 7),
    isToday: false,
    startTime: '10:00',
    endTime: '11:00',
    client: 'Pablo Demo',
    service: 'Masaje Tailandés Tradicional',
    sala: 'Sala Loto',
    ...overrides,
  };
}

const wrapper = makeTherapistWrapper();

describe('TherapistUpcomingList — empty', () => {
  it('renders the empty label and no list', () => {
    render(<TherapistUpcomingList items={[]} emptyLabel="Nada por aquí." />, { wrapper });
    expect(screen.getByText('Nada por aquí.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});

describe('TherapistUpcomingList — items', () => {
  it('renders one list item per cita', () => {
    render(
      <TherapistUpcomingList
        items={[makeItem({ id: 1 }), makeItem({ id: 2, client: 'Marta Prueba' })]}
        emptyLabel="—"
      />,
      { wrapper },
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('renders the time range and client as the title', () => {
    render(<TherapistUpcomingList items={[makeItem()]} emptyLabel="—" />, { wrapper });
    expect(screen.getByText('10:00 – 11:00 · Pablo Demo')).toBeInTheDocument();
  });

  it('renders service · sala as the meta line', () => {
    render(<TherapistUpcomingList items={[makeItem()]} emptyLabel="—" />, { wrapper });
    expect(screen.getByText('Masaje Tailandés Tradicional · Sala Loto')).toBeInTheDocument();
  });

  it('renders only the service when the sala is unknown', () => {
    render(<TherapistUpcomingList items={[makeItem({ sala: null })]} emptyLabel="—" />, {
      wrapper,
    });
    expect(screen.getByText('Masaje Tailandés Tradicional')).toBeInTheDocument();
    expect(screen.queryByText(/ · Sala/)).not.toBeInTheDocument();
  });

  it('does not render the empty label when there are items', () => {
    render(<TherapistUpcomingList items={[makeItem()]} emptyLabel="Nada por aquí." />, {
      wrapper,
    });
    expect(screen.queryByText('Nada por aquí.')).not.toBeInTheDocument();
  });
});

describe('TherapistUpcomingList — date badge', () => {
  it('exposes the full weekday + day as an image label', () => {
    render(<TherapistUpcomingList items={[makeItem()]} emptyLabel="—" />, { wrapper });
    expect(screen.getByRole('img', { name: 'lunes 7' })).toBeInTheDocument();
  });

  it('shows the short weekday and day number visually (hidden from AT)', () => {
    render(<TherapistUpcomingList items={[makeItem()]} emptyLabel="—" />, { wrapper });
    const badge = screen.getByRole('img', { name: 'lunes 7' });
    expect(within(badge).getByText('lun')).toHaveAttribute('aria-hidden', 'true');
    expect(within(badge).getByText('7')).toHaveAttribute('aria-hidden', 'true');
  });
});
