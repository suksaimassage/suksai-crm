/**
 * TherapistWeekBanner.test.tsx
 *
 * «Mi semana» header card (redesign Fase 2): eyebrow with the week range, `h1`
 * «Tu semana, {nombre}.», summary with citas / time in sala and the days off.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { TherapistWeekBanner } from '@infra/pages/AgendaPage/components/therapist/TherapistWeekBanner';
import { makeTherapistWrapper } from '../../../fixtures/therapistAgenda.fixtures';

const wrapper = makeTherapistWrapper();

type TProps = ComponentProps<typeof TherapistWeekBanner>;

function renderBanner(overrides: Partial<TProps> = {}) {
  const props: TProps = {
    titleId: 'week-title',
    firstName: 'Malee',
    weekStart: new Date(2026, 10, 30),
    weekEnd: new Date(2026, 11, 6),
    citas: 11,
    minutesInRoom: 588,
    daysOff: [new Date(2026, 11, 2)],
    controls: <button type="button">Mi semana</button>,
    ...overrides,
  };
  return render(<TherapistWeekBanner {...props} />, { wrapper });
}

describe('TherapistWeekBanner — heading', () => {
  it('renders «Tu semana, {nombre}.» as the level-1 heading', () => {
    renderBanner();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu semana, Malee.');
  });

  it('labels the header card with the heading', () => {
    renderBanner();
    expect(screen.getByRole('region', { name: 'Tu semana, Malee.' })).toBeInTheDocument();
  });
});

describe('TherapistWeekBanner — eyebrow', () => {
  it('shows «Tu semana · <range>»', () => {
    renderBanner();
    expect(screen.getByText('Tu semana · 30 nov – 6 dic')).toBeInTheDocument();
  });
});

describe('TherapistWeekBanner — summary', () => {
  it('reads citas, time in sala and the day off', () => {
    renderBanner();
    expect(screen.getByText('11 citas y 9h 48m en sala. Libras el miércoles.')).toBeInTheDocument();
  });

  it('uses the singular for one cita', () => {
    renderBanner({ citas: 1, minutesInRoom: 60, daysOff: [] });
    expect(screen.getByText('1 cita y 1h en sala.')).toBeInTheDocument();
  });

  it('joins several days off with «y»', () => {
    renderBanner({ daysOff: [new Date(2026, 11, 2), new Date(2026, 11, 6)] });
    expect(screen.getByText(/Libras el miércoles y domingo\.$/)).toBeInTheDocument();
  });

  it('omits the days-off sentence when there is none', () => {
    renderBanner({ daysOff: [] });
    expect(screen.queryByText(/Libras/)).not.toBeInTheDocument();
  });

  it('reads 0 citas and 0m for an empty week', () => {
    renderBanner({ citas: 0, minutesInRoom: 0, daysOff: [] });
    expect(screen.getByText('0 citas y 0m en sala.')).toBeInTheDocument();
  });
});

describe('TherapistWeekBanner — controls', () => {
  it('renders the controls passed in', () => {
    renderBanner();
    expect(screen.getByRole('button', { name: 'Mi semana' })).toBeInTheDocument();
  });
});
