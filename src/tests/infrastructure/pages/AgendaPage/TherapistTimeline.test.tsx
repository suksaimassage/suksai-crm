/**
 * TherapistTimeline.test.tsx
 *
 * «Tu jornada» panel of «Mi día» (redesign Fase 2): pill «N citas · Xh Ym en
 * sala», ordered citas + «Descanso» rows (schedule gaps and placeholder rows),
 * «AHORA · hh:mm» marker, next-cita relative time and «hh:mm · Fin de turno».
 * Real i18n (es); `now` is passed as a prop so no clock mocking is needed.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { TherapistTimeline } from '@infra/pages/AgendaPage/components/therapist/TherapistTimeline';
import type { ITimeSpan } from '@infra/pages/AgendaPage/components/therapist/therapistAgenda.utils';
import { makeAppt, makeTherapistWrapper } from '../../../fixtures/therapistAgenda.fixtures';

const wrapper = makeTherapistWrapper();

/** Sunday 6 Dec 2026, 11:15 local. */
const NOW = new Date(2026, 11, 6, 11, 15);
/** 10:00–14:00 + 15:00–19:00 → a 14:00–15:00 «Descanso». */
const SPLIT_SHIFT: readonly ITimeSpan[] = [
  { from: 600, to: 840 },
  { from: 900, to: 1140 },
];

const MORNING = makeAppt({
  id: 1,
  startTime: '10:00',
  endTime: '11:00',
  durationMin: 60,
  clientName: 'Ana Pasada',
  estado: 'completada',
});
const NOON = makeAppt({
  id: 2,
  startTime: '12:00',
  endTime: '12:45',
  durationMin: 45,
  clientName: 'Marta Prueba',
  estado: 'confirmada',
});
const AFTERNOON = makeAppt({
  id: 3,
  startTime: '16:00',
  endTime: '17:00',
  durationMin: 60,
  clientName: 'Pablo Tarde',
  estado: 'pendiente',
});

type TProps = ComponentProps<typeof TherapistTimeline>;

function renderTimeline(overrides: Partial<TProps> = {}) {
  const props: TProps = {
    appointments: [MORNING, NOON, AFTERNOON],
    workingSpans: SPLIT_SHIFT,
    now: NOW,
    ...overrides,
  };
  return render(<TherapistTimeline {...props} />, { wrapper });
}

const rowTexts = (): string[] =>
  Array.from(screen.getByRole('list', { name: 'Tu jornada' }).children).map((li) => li.textContent);

// ── Structure ────────────────────────────────────────────────────────────────

describe('TherapistTimeline — structure', () => {
  it('is a region titled by a level-2 «Tu jornada» heading', () => {
    renderTimeline();
    expect(screen.getByRole('heading', { level: 2, name: 'Tu jornada' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Tu jornada' })).toBeInTheDocument();
  });

  it('renders the timeline as an ordered list named «Tu jornada»', () => {
    renderTimeline();
    const list = screen.getByRole('list', { name: 'Tu jornada' });
    expect(list.tagName).toBe('OL');
    expect(within(list).getAllByRole('article')).toHaveLength(2);
  });
});

// ── Pill ─────────────────────────────────────────────────────────────────────

describe('TherapistTimeline — pill', () => {
  it('shows «N citas · Xh Ym en sala»', () => {
    renderTimeline();
    expect(screen.getByText('3 citas · 2h 45m en sala')).toBeInTheDocument();
  });

  it('uses the singular for one cita', () => {
    renderTimeline({ appointments: [MORNING] });
    expect(screen.getByText('1 cita · 1h en sala')).toBeInTheDocument();
  });

  it('excludes cancelled citas from the count and the time', () => {
    renderTimeline({
      appointments: [MORNING, makeAppt({ id: 9, estado: 'cancelada', durationMin: 90 })],
    });
    expect(screen.getByText('1 cita · 1h en sala')).toBeInTheDocument();
  });

  it('excludes no-shows from the count and the time in sala', () => {
    renderTimeline({
      appointments: [
        MORNING,
        makeAppt({
          id: 9,
          startTime: '12:00',
          endTime: '12:30',
          estado: 'no_presentado',
          durationMin: 30,
        }),
      ],
    });
    expect(screen.getByText('1 cita · 1h en sala')).toBeInTheDocument();
  });

  it('does not count placeholder break rows', () => {
    renderTimeline({
      appointments: [
        MORNING,
        makeAppt({ id: 9, evtVariant: 'break', startTime: '14:00', endTime: '15:00' }),
      ],
    });
    expect(screen.getByText('1 cita · 1h en sala')).toBeInTheDocument();
  });

  it('is hidden while loading', () => {
    renderTimeline({ isLoading: true });
    expect(screen.queryByText(/en sala/)).not.toBeInTheDocument();
  });

  it('is hidden on error', () => {
    renderTimeline({ isError: true });
    expect(screen.queryByText(/en sala/)).not.toBeInTheDocument();
  });
});

// ── States ───────────────────────────────────────────────────────────────────

describe('TherapistTimeline — states', () => {
  it('shows a polite loading status', () => {
    renderTimeline({ isLoading: true });
    expect(screen.getByRole('status')).toHaveTextContent('Cargando agenda…');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows an error alert', () => {
    renderTimeline({ isError: true });
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar tu jornada.');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows the empty message without citas nor schedule', () => {
    renderTimeline({ appointments: [], workingSpans: null });
    expect(screen.getByText('Hoy no tienes citas.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows the shift (not the empty message) when there is a schedule but no citas', () => {
    renderTimeline({ appointments: [] });
    expect(screen.queryByText('Hoy no tienes citas.')).not.toBeInTheDocument();
    expect(screen.getByText('19:00 · Fin de turno')).toBeInTheDocument();
  });
});

// ── Schedule rows ────────────────────────────────────────────────────────────

describe('TherapistTimeline — schedule rows', () => {
  it('renders a «Descanso» row for the gap between working windows', () => {
    renderTimeline();
    expect(screen.getByText('Descanso · 14:00 – 15:00')).toBeInTheDocument();
  });

  it('renders no «Descanso» for a continuous shift', () => {
    renderTimeline({ workingSpans: [{ from: 600, to: 1140 }] });
    expect(screen.queryByText(/^Descanso/)).not.toBeInTheDocument();
  });

  it('closes with «hh:mm · Fin de turno» at the end of the last window', () => {
    renderTimeline();
    expect(screen.getByText('19:00 · Fin de turno')).toBeInTheDocument();
  });

  it('renders neither «Descanso» nor «Fin de turno» when the schedule is unknown', () => {
    renderTimeline({ workingSpans: null });
    expect(screen.queryByText(/^Descanso/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Fin de turno/)).not.toBeInTheDocument();
  });

  it('renders a placeholder «descanso» row with its own times', () => {
    renderTimeline({
      appointments: [
        makeAppt({ id: 7, evtVariant: 'break', startTime: '13:00', endTime: '13:30' }),
      ],
      workingSpans: null,
    });
    expect(screen.getByText('Descanso · 13:00 – 13:30')).toBeInTheDocument();
  });

  it('a placeholder row starting at the gap wins over the derived one (no duplicate)', () => {
    renderTimeline({
      appointments: [
        makeAppt({ id: 7, evtVariant: 'break', startTime: '14:00', endTime: '14:30' }),
      ],
    });
    expect(screen.getAllByText(/^Descanso/)).toHaveLength(1);
    expect(screen.getByText('Descanso · 14:00 – 14:30')).toBeInTheDocument();
  });

  it('orders citas and breaks by start time, with «Fin de turno» last', () => {
    renderTimeline({ now: new Date(2026, 11, 6, 8, 0) });
    expect(rowTexts()).toEqual([
      expect.stringContaining('Ana Pasada'),
      expect.stringContaining('Marta Prueba'),
      'Descanso · 14:00 – 15:00',
      expect.stringContaining('Pablo Tarde'),
      '19:00 · Fin de turno',
    ]);
  });
});

// ── «AHORA» marker ───────────────────────────────────────────────────────────

describe('TherapistTimeline — «AHORA» marker', () => {
  it('shows «Ahora · hh:mm» while the clock is inside the day', () => {
    renderTimeline();
    expect(screen.getByText('Ahora · 11:15')).toBeInTheDocument();
  });

  it('sits after everything that already started', () => {
    renderTimeline();
    const texts = rowTexts();
    const nowIdx = texts.indexOf('Ahora · 11:15');
    expect(texts[nowIdx - 1]).toContain('Ana Pasada');
    expect(texts[nowIdx + 1]).toContain('Marta Prueba');
  });

  it('is placed after the last entry (before «Fin de turno») late in the shift', () => {
    renderTimeline({ now: new Date(2026, 11, 6, 18, 0) });
    const texts = rowTexts();
    expect(texts.at(-2)).toBe('Ahora · 18:00');
    expect(texts.at(-1)).toBe('19:00 · Fin de turno');
  });

  it('is hidden before the day starts', () => {
    renderTimeline({ now: new Date(2026, 11, 6, 8, 0) });
    expect(screen.queryByText(/^Ahora/)).not.toBeInTheDocument();
  });

  it('is hidden after the shift ends', () => {
    renderTimeline({ now: new Date(2026, 11, 6, 20, 30) });
    expect(screen.queryByText(/^Ahora/)).not.toBeInTheDocument();
  });

  it('uses the citas span when the schedule is unknown', () => {
    renderTimeline({ workingSpans: null, now: new Date(2026, 11, 6, 12, 30) });
    expect(screen.getByText('Ahora · 12:30')).toBeInTheDocument();
  });
});

// ── Next / past ──────────────────────────────────────────────────────────────

describe('TherapistTimeline — next and past citas', () => {
  it('marks only the next cita with «· en X min»', () => {
    renderTimeline();
    expect(screen.getByText('Sala Loto · en 45 min')).toBeInTheDocument();
    expect(screen.getAllByText(/ · en /)).toHaveLength(1);
  });

  it('skips terminal and unassigned citas when choosing the next one', () => {
    renderTimeline({
      appointments: [
        makeAppt({
          id: 4,
          startTime: '11:30',
          endTime: '12:00',
          estado: 'completada',
          sala: 'Sala A',
        }),
        makeAppt({
          id: 5,
          startTime: '11:45',
          endTime: '12:15',
          estado: 'sin_asignar',
          sala: 'Sala B',
        }),
        makeAppt({
          id: 6,
          startTime: '13:15',
          endTime: '14:00',
          estado: 'confirmada',
          sala: 'Sala C',
        }),
      ],
    });
    expect(screen.getByText('Sala C · en 2 h')).toBeInTheDocument();
    expect(screen.getAllByText(/ · en /)).toHaveLength(1);
  });

  it('marks citas that already ended as past', () => {
    renderTimeline();
    expect(screen.getAllByText('Cita pasada.')).toHaveLength(1);
  });

  it('has no next cita when every cita already started', () => {
    renderTimeline({ now: new Date(2026, 11, 6, 18, 0) });
    expect(screen.queryByText(/ · en /)).not.toBeInTheDocument();
  });
});

// ── Interaction ──────────────────────────────────────────────────────────────

describe('TherapistTimeline — interaction', () => {
  it('forwards the cita id when a card action is used', () => {
    const onAppointmentClick = vi.fn();
    renderTimeline({ onAppointmentClick });
    fireEvent.click(
      screen.getByRole('button', { name: 'Completar la cita de Marta Prueba a las 12:00' }),
    );
    expect(onAppointmentClick).toHaveBeenCalledWith(2);
  });

  it('forwards the id of a terminal cita opened from its card', () => {
    const onAppointmentClick = vi.fn();
    renderTimeline({ onAppointmentClick });
    fireEvent.click(
      screen.getByRole('button', { name: 'Abrir la cita de Ana Pasada a las 10:00' }),
    );
    expect(onAppointmentClick).toHaveBeenCalledWith(1);
  });
});
