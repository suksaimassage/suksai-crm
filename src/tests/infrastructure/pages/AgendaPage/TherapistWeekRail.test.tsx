/**
 * TherapistWeekRail.test.tsx
 *
 * Side panels of «Mi semana» (redesign Fase 2): «Tu balance», «Por venir» and
 * «Horas en sala» (one bar per day with an accessible text alternative).
 */

import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { TherapistWeekRail } from '@infra/pages/AgendaPage/components/therapist/TherapistWeekRail';
import type { IWeekDayMinutes } from '@infra/pages/AgendaPage/components/therapist/TherapistWeekRail';
import type { IUpcomingCita } from '@infra/pages/AgendaPage/components/therapist/TherapistUpcomingList';
import { makeTherapistWrapper } from '../../../fixtures/therapistAgenda.fixtures';

const wrapper = makeTherapistWrapper();

type TProps = ComponentProps<typeof TherapistWeekRail>;

const DAY_MINUTES: IWeekDayMinutes[] = Array.from({ length: 7 }, (_, i) => ({
  dateStr: `2026-12-0${String(i + 1)}`,
  // Mon 30 Nov … Sun 6 Dec
  date: new Date(2026, 10, 30 + i),
  minutes: [120, 0, 45, 60, 0, 90, 0][i] ?? 0,
  isToday: i === 6,
}));

const UPCOMING: IUpcomingCita = {
  id: 10,
  date: new Date(2026, 11, 6),
  isToday: true,
  startTime: '17:00',
  endTime: '18:00',
  client: 'Marta Prueba',
  service: 'Ritual Suksai',
  sala: null,
};

function renderRail(overrides: Partial<TProps> = {}) {
  const props: TProps = {
    balance: {
      citas: 11,
      completadas: 7,
      minutesInRoom: 588,
      masajeMasRealizado: 'Masaje de Pies',
    },
    upcoming: [UPCOMING],
    dayMinutes: DAY_MINUTES,
    ...overrides,
  };
  return render(<TherapistWeekRail {...props} />, { wrapper });
}

function statValue(label: string): string | null | undefined {
  const region = screen.getByRole('region', { name: 'Tu balance' });
  return within(region).getByText(label).nextElementSibling?.textContent;
}

describe('TherapistWeekRail — panels', () => {
  it.each(['Tu balance', 'Por venir', 'Horas en sala'])(
    'renders «%s» as a level-2 heading naming its region',
    (title) => {
      renderRail();
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
    },
  );
});

describe('TherapistWeekRail — «Tu balance»', () => {
  it('shows citas, completadas and time in sala', () => {
    renderRail();
    expect(statValue('Citas')).toBe('11');
    expect(statValue('Completadas')).toBe('7');
    expect(statValue('En sala')).toBe('9h 48m');
  });

  it('shows the most performed massage with its full name as title', () => {
    renderRail();
    expect(statValue('Más realizado')).toBe('Masaje de Pies');
    expect(
      within(screen.getByRole('region', { name: 'Tu balance' })).getByText('Masaje de Pies'),
    ).toHaveAttribute('title', 'Masaje de Pies');
  });

  it('shows «—» without a most performed massage', () => {
    renderRail({
      balance: { citas: 0, completadas: 0, minutesInRoom: 0, masajeMasRealizado: null },
    });
    expect(statValue('Más realizado')).toBe('—');
    expect(statValue('En sala')).toBe('0m');
  });
});

describe('TherapistWeekRail — «Por venir»', () => {
  it('lists the upcoming citas', () => {
    renderRail();
    const region = screen.getByRole('region', { name: 'Por venir' });
    expect(within(region).getByText('17:00 – 18:00 · Marta Prueba')).toBeInTheDocument();
    expect(within(region).getByText('Ritual Suksai')).toBeInTheDocument();
  });

  it('shows the empty message when nothing is left this week', () => {
    renderRail({ upcoming: [] });
    expect(screen.getByText('No te quedan citas esta semana.')).toBeInTheDocument();
  });
});

describe('TherapistWeekRail — «Horas en sala»', () => {
  it('shows the week total in the header pill', () => {
    renderRail();
    const region = screen.getByRole('region', { name: 'Horas en sala' });
    expect(within(region).getByText('9h 48m')).toBeInTheDocument();
  });

  it('renders one bar per day', () => {
    renderRail();
    const region = screen.getByRole('region', { name: 'Horas en sala' });
    expect(within(region).getAllByText(/^\p{L}+: /u)).toHaveLength(7);
  });

  it('gives every bar a text alternative «día: tiempo»', () => {
    renderRail();
    expect(screen.getByText('lunes: 2h')).toBeInTheDocument();
    expect(screen.getByText('martes: 0m')).toBeInTheDocument();
    expect(screen.getByText('miércoles: 45m')).toBeInTheDocument();
    expect(screen.getByText('domingo: 0m')).toBeInTheDocument();
  });

  it('hides the visual bar and the narrow day letter from AT', () => {
    renderRail();
    const region = screen.getByRole('region', { name: 'Horas en sala' });
    for (const letter of within(region).getAllByText(/^[LMXJVSD]$/)) {
      expect(letter).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('renders without bars for an empty week', () => {
    renderRail({ dayMinutes: [] });
    const region = screen.getByRole('region', { name: 'Horas en sala' });
    expect(within(region).queryByText(/^\p{L}+: /u)).not.toBeInTheDocument();
  });
});
