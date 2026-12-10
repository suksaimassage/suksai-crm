/**
 * TherapistHeroBanner.test.tsx
 *
 * «Mi día» header card (redesign Fase 2): eyebrow with the long date, `h1`
 * greeting by time of day (gender-neutral), summary and the shared controls.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { TherapistHeroBanner } from '@infra/pages/AgendaPage/components/therapist/TherapistHeroBanner';
import { makeTherapistWrapper } from '../../../fixtures/therapistAgenda.fixtures';

const wrapper = makeTherapistWrapper();

type TProps = ComponentProps<typeof TherapistHeroBanner>;

function renderBanner(overrides: Partial<TProps> = {}) {
  const props: TProps = {
    titleId: 'hero-title',
    firstName: 'Malee',
    now: new Date(2026, 11, 6, 9, 0),
    clientCount: 3,
    nextStart: '11:30',
    controls: <button type="button">Mi día</button>,
    ...overrides,
  };
  return render(<TherapistHeroBanner {...props} />, { wrapper });
}

describe('TherapistHeroBanner — greeting', () => {
  it.each([
    [0, 0, 'Buenos días, Malee.'],
    [9, 0, 'Buenos días, Malee.'],
    [11, 59, 'Buenos días, Malee.'],
    [12, 0, 'Buenas tardes, Malee.'],
    [19, 59, 'Buenas tardes, Malee.'],
    [20, 0, 'Buenas noches, Malee.'],
    [23, 30, 'Buenas noches, Malee.'],
  ])('at %i:%i greets «%s» as the level-1 heading', (h, m, greeting) => {
    renderBanner({ now: new Date(2026, 11, 6, h, m) });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(greeting);
  });

  it('labels the header card with the greeting', () => {
    renderBanner();
    expect(screen.getByRole('region', { name: 'Buenos días, Malee.' })).toBeInTheDocument();
  });

  it('puts the given titleId on the heading', () => {
    renderBanner({ titleId: 'my-title' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('id', 'my-title');
  });
});

describe('TherapistHeroBanner — eyebrow', () => {
  it('shows «Tu jornada · <long date>»', () => {
    renderBanner();
    expect(screen.getByText('Tu jornada · domingo, 6 de diciembre')).toBeInTheDocument();
  });
});

describe('TherapistHeroBanner — summary', () => {
  it('reads the client count and the next cita', () => {
    renderBanner();
    expect(
      screen.getByText('Hoy te acompañan 3 clientes. Tu próxima cita es a las 11:30.'),
    ).toBeInTheDocument();
  });

  it('uses the singular for one client', () => {
    renderBanner({ clientCount: 1, nextStart: null });
    expect(screen.getByText('Hoy te acompaña 1 cliente.')).toBeInTheDocument();
  });

  it('omits the next-cita sentence when none is left', () => {
    renderBanner({ nextStart: null });
    expect(screen.getByText('Hoy te acompañan 3 clientes.')).toBeInTheDocument();
    expect(screen.queryByText(/próxima cita/)).not.toBeInTheDocument();
  });

  it('says there are no citas when the count is 0', () => {
    renderBanner({ clientCount: 0, nextStart: null });
    expect(screen.getByText('Hoy no tienes citas.')).toBeInTheDocument();
  });
});

describe('TherapistHeroBanner — controls', () => {
  it('renders the controls passed in', () => {
    renderBanner();
    expect(screen.getByRole('button', { name: 'Mi día' })).toBeInTheDocument();
  });
});
