/**
 * TherapistTimelineItem.test.tsx
 *
 * One cita of «Tu jornada» (redesign Fase 2): time + duration, card with client,
 * estado pill, service, sala («· en X min» for the next one), note or «Sin nota
 * todavía.», «Nota» / «Completar» on actionable citas, and a whole-card button
 * for terminal ones. Real i18n (es) — the assertions read the user's copy.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { TherapistTimelineItem } from '@infra/pages/AgendaPage/components/therapist/TherapistTimelineItem';
import type { TEstadoCita } from '@domain/types';
import { makeAppt, makeTherapistWrapper } from '../../../fixtures/therapistAgenda.fixtures';

const wrapper = makeTherapistWrapper();

type TProps = ComponentProps<typeof TherapistTimelineItem>;

function renderItem(overrides: Partial<TProps> = {}) {
  const props: TProps = {
    appointment: makeAppt(),
    isPast: false,
    startsInMinutes: null,
    ...overrides,
  };
  return render(
    <ol>
      <TherapistTimelineItem {...props} />
    </ol>,
    { wrapper },
  );
}

// ── Content ──────────────────────────────────────────────────────────────────

describe('TherapistTimelineItem — content', () => {
  it('renders the start time and the duration', () => {
    renderItem();
    expect(screen.getByText('10:00')).toBeInTheDocument();
    expect(screen.getByText('60 min')).toBeInTheDocument();
  });

  it('renders the client, the service and the sala', () => {
    renderItem();
    expect(screen.getByText('Nuria Demo')).toBeInTheDocument();
    expect(screen.getByText('Masaje Tailandés Tradicional')).toBeInTheDocument();
    expect(screen.getByText('Sala Loto')).toBeInTheDocument();
  });

  it('renders «—» when the client is unknown', () => {
    renderItem({ appointment: makeAppt({ clientName: null }) });
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('renders «—» when the sala is unknown', () => {
    renderItem({ appointment: makeAppt({ sala: null }) });
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('renders the note when there is one', () => {
    renderItem({ appointment: makeAppt({ notes: 'Primera visita' }) });
    expect(screen.getByText('Nota · Primera visita')).toBeInTheDocument();
  });

  it('renders «Sin nota todavía.» when the note is null', () => {
    renderItem();
    expect(screen.getByText('Nota · Sin nota todavía.')).toBeInTheDocument();
  });

  it('treats a whitespace-only note as no note', () => {
    renderItem({ appointment: makeAppt({ notes: '   ' }) });
    expect(screen.getByText('Nota · Sin nota todavía.')).toBeInTheDocument();
  });
});

// ── Estado pill ──────────────────────────────────────────────────────────────

describe('TherapistTimelineItem — estado pill', () => {
  it.each<[TEstadoCita, string]>([
    ['sin_asignar', 'Sin asignar'],
    ['pendiente', 'Por confirmar'],
    ['confirmada', 'Confirmada'],
    ['en_curso', 'En curso'],
    ['completada', 'Hecha'],
    ['cancelada', 'Cancelada'],
    ['no_presentado', 'No presentado'],
  ])('estado %s → «%s»', (estado, label) => {
    renderItem({ appointment: makeAppt({ estado }) });
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

// ── Next cita ────────────────────────────────────────────────────────────────

describe('TherapistTimelineItem — next cita', () => {
  it('appends «· en X min» to the sala line of the next cita', () => {
    renderItem({ startsInMinutes: 30 });
    expect(screen.getByText('Sala Loto · en 30 min')).toBeInTheDocument();
  });

  it('formats hours for a later next cita', () => {
    renderItem({ startsInMinutes: 65 });
    expect(screen.getByText('Sala Loto · en 1 h 5 min')).toBeInTheDocument();
  });

  it('does not show a relative time when it is not the next cita', () => {
    renderItem({ startsInMinutes: null });
    expect(screen.queryByText(/ · en /)).not.toBeInTheDocument();
  });
});

// ── Past ─────────────────────────────────────────────────────────────────────

describe('TherapistTimelineItem — past cita', () => {
  it('announces «Cita pasada.» with visually hidden text', () => {
    renderItem({ isPast: true });
    expect(screen.getByText('Cita pasada.')).toBeInTheDocument();
  });

  it('does not announce «Cita pasada.» for a future cita', () => {
    renderItem({ isPast: false });
    expect(screen.queryByText('Cita pasada.')).not.toBeInTheDocument();
  });
});

// ── Actionable (non-terminal) citas ──────────────────────────────────────────

describe('TherapistTimelineItem — actionable cita', () => {
  it('renders the card as an article', () => {
    renderItem();
    expect(screen.getByRole('article')).toBeInTheDocument();
  });

  it('renders «Nota» and «Completar» buttons with descriptive names', () => {
    renderItem();
    expect(
      screen.getByRole('button', { name: 'Nota de la cita de Nuria Demo a las 10:00' }),
    ).toHaveTextContent('Nota');
    expect(
      screen.getByRole('button', { name: 'Completar la cita de Nuria Demo a las 10:00' }),
    ).toHaveTextContent('Completar');
  });

  it('«Nota» opens the cita', () => {
    const onAppointmentClick = vi.fn();
    renderItem({ onAppointmentClick });
    fireEvent.click(screen.getByRole('button', { name: /^Nota de la cita/ }));
    expect(onAppointmentClick).toHaveBeenCalledWith(501);
  });

  it('«Completar» opens the cita', () => {
    const onAppointmentClick = vi.fn();
    renderItem({ onAppointmentClick });
    fireEvent.click(screen.getByRole('button', { name: /^Completar la cita/ }));
    expect(onAppointmentClick).toHaveBeenCalledWith(501);
  });

  it('does not throw without a click handler', () => {
    renderItem();
    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: /^Nota de la cita/ }));
    }).not.toThrow();
  });

  it('has no whole-card «Abrir» button', () => {
    renderItem();
    expect(screen.queryByRole('button', { name: /^Abrir la cita/ })).not.toBeInTheDocument();
  });

  it('uses «—» for the client in the button names when unknown', () => {
    renderItem({ appointment: makeAppt({ clientName: null }) });
    expect(
      screen.getByRole('button', { name: 'Nota de la cita de — a las 10:00' }),
    ).toBeInTheDocument();
  });
});

// ── Terminal citas ───────────────────────────────────────────────────────────

describe('TherapistTimelineItem — terminal cita', () => {
  it.each<TEstadoCita>(['completada', 'cancelada', 'no_presentado'])(
    '%s renders the whole card as an «Abrir» button',
    (estado) => {
      renderItem({ appointment: makeAppt({ estado }) });
      expect(
        screen.getByRole('button', { name: 'Abrir la cita de Nuria Demo a las 10:00' }),
      ).toBeInTheDocument();
    },
  );

  it.each<TEstadoCita>(['completada', 'cancelada', 'no_presentado'])(
    '%s has no «Nota» / «Completar» actions',
    (estado) => {
      renderItem({ appointment: makeAppt({ estado }) });
      expect(screen.queryByRole('button', { name: /^Nota de la cita/ })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^Completar la cita/ })).not.toBeInTheDocument();
    },
  );

  it('clicking the card re-opens the cita', () => {
    const onAppointmentClick = vi.fn();
    renderItem({ appointment: makeAppt({ estado: 'completada' }), onAppointmentClick });
    fireEvent.click(screen.getByRole('button', { name: /^Abrir la cita/ }));
    expect(onAppointmentClick).toHaveBeenCalledTimes(1);
    expect(onAppointmentClick).toHaveBeenCalledWith(501);
  });

  it('exposes «Cita pasada.», and the estado as the card description', () => {
    renderItem({ appointment: makeAppt({ estado: 'completada' }), isPast: true });
    const card = screen.getByRole('button', { name: /^Abrir la cita/ });
    expect(card).toHaveAccessibleDescription(/Cita pasada\./);
    expect(card).toHaveAccessibleDescription(/Hecha/);
  });
});
