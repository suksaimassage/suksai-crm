/**
 * TherapistRail.test.tsx
 *
 * Side panels of «Mi día» (redesign Fase 2): «Tu turno» stats, «Tu horario»
 * (Turno / Descanso / Sala habitual / Centro with «—» fallbacks) and «Próximos
 * días» with the «VER AGENDA» link-button.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { TherapistRail } from '@infra/pages/AgendaPage/components/therapist/TherapistRail';
import type { IUpcomingCita } from '@infra/pages/AgendaPage/components/therapist/TherapistUpcomingList';
import { makeTherapistWrapper } from '../../../fixtures/therapistAgenda.fixtures';

const wrapper = makeTherapistWrapper();

type TProps = ComponentProps<typeof TherapistRail>;

const UPCOMING: IUpcomingCita = {
  id: 10,
  date: new Date(2026, 11, 7),
  isToday: false,
  startTime: '10:00',
  endTime: '11:00',
  client: 'Pablo Demo',
  service: 'Masaje de Pies',
  sala: 'Sala Loto',
};

function renderRail(overrides: Partial<TProps> = {}) {
  const props: TProps = {
    citasHechas: 2,
    citasHoy: 5,
    minutesToday: 165,
    weekMasajesCount: 12,
    masajeMasRealizado: 'Masaje Tailandés Tradicional',
    schedule: {
      turno: '10:00 – 19:00',
      descanso: '14:00 – 15:00',
      salaHabitual: 'Sala Loto',
      centro: 'Centro Test',
    },
    upcoming: [UPCOMING],
    onSeeAgenda: vi.fn(),
    ...overrides,
  };
  return render(<TherapistRail {...props} />, { wrapper });
}

/** Value (`<dd>`) paired with a `<dt>` label inside a region. */
function valueOf(regionName: string, label: string): string | null | undefined {
  const region = screen.getByRole('region', { name: regionName });
  return (
    within(region).getByText(label).nextElementSibling?.textContent ??
    within(region).getByText(label).previousElementSibling?.textContent
  );
}

describe('TherapistRail — panels', () => {
  it.each(['Tu turno', 'Tu horario', 'Próximos días'])(
    'renders «%s» as a level-2 heading naming its region',
    (title) => {
      renderRail();
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
    },
  );

  it('is a complementary landmark', () => {
    renderRail();
    expect(screen.getByRole('complementary')).toBeInTheDocument();
  });
});

describe('TherapistRail — «Tu turno»', () => {
  it('shows done / total citas', () => {
    renderRail();
    expect(valueOf('Tu turno', 'Citas hechas')).toBe('2/5');
  });

  it('shows the time in sala today', () => {
    renderRail();
    expect(valueOf('Tu turno', 'En sala hoy')).toBe('2h 45m');
  });

  it('shows the week massage count', () => {
    renderRail();
    expect(valueOf('Tu turno', 'Masajes semana')).toBe('12');
  });

  it('shows the most performed massage with its full name as title', () => {
    renderRail();
    const value = within(screen.getByRole('region', { name: 'Tu turno' })).getByText(
      'Masaje Tailandés Tradicional',
    );
    expect(value).toHaveAttribute('title', 'Masaje Tailandés Tradicional');
  });

  it('shows «—» without a most performed massage', () => {
    renderRail({ masajeMasRealizado: null });
    expect(valueOf('Tu turno', 'Más realizado')).toBe('—');
  });

  it('shows 0/0 and 0m on an empty day', () => {
    renderRail({ citasHechas: 0, citasHoy: 0, minutesToday: 0 });
    expect(valueOf('Tu turno', 'Citas hechas')).toBe('0/0');
    expect(valueOf('Tu turno', 'En sala hoy')).toBe('0m');
  });
});

describe('TherapistRail — «Tu horario»', () => {
  it('lists turno, descanso, sala habitual and centro', () => {
    renderRail();
    expect(valueOf('Tu horario', 'Turno')).toBe('10:00 – 19:00');
    expect(valueOf('Tu horario', 'Descanso')).toBe('14:00 – 15:00');
    expect(valueOf('Tu horario', 'Sala habitual')).toBe('Sala Loto');
    expect(valueOf('Tu horario', 'Centro')).toBe('Centro Test');
  });

  it('shows «—» for an unknown schedule, sala and centro', () => {
    renderRail({ schedule: { turno: null, descanso: null, salaHabitual: null, centro: null } });
    expect(valueOf('Tu horario', 'Turno')).toBe('—');
    expect(valueOf('Tu horario', 'Descanso')).toBe('—');
    expect(valueOf('Tu horario', 'Sala habitual')).toBe('—');
    expect(valueOf('Tu horario', 'Centro')).toBe('—');
  });

  it('shows «Libre» on a day without shift', () => {
    renderRail({ schedule: { turno: '', descanso: '', salaHabitual: null, centro: null } });
    expect(valueOf('Tu horario', 'Turno')).toBe('Libre');
  });

  it('shows «Sin descanso» for a continuous shift', () => {
    renderRail({
      schedule: { turno: '10:00 – 19:00', descanso: '', salaHabitual: null, centro: null },
    });
    expect(valueOf('Tu horario', 'Descanso')).toBe('Sin descanso');
  });
});

describe('TherapistRail — «Próximos días»', () => {
  it('lists the upcoming citas', () => {
    renderRail();
    const region = screen.getByRole('region', { name: 'Próximos días' });
    expect(within(region).getByText('10:00 – 11:00 · Pablo Demo')).toBeInTheDocument();
  });

  it('shows the empty message without upcoming citas', () => {
    renderRail({ upcoming: [] });
    expect(screen.getByText('No tienes citas en los próximos días.')).toBeInTheDocument();
  });

  it('«Ver agenda» calls onSeeAgenda', () => {
    const onSeeAgenda = vi.fn();
    renderRail({ onSeeAgenda });
    const button = screen.getByRole('button', { name: 'Ver agenda de tu semana' });
    expect(button).toHaveTextContent('Ver agenda');
    fireEvent.click(button);
    expect(onSeeAgenda).toHaveBeenCalledTimes(1);
  });
});
