/**
 * TherapistWeekGrid.test.tsx — canonical suite of «Tu semana» (redesign Fase 2).
 *
 * Days × hours grid (≥ md) and per-day list (< md). jsdom does not match the
 * ≥ md media queries, so the desktop grid and the legend are display:none there:
 * role queries pass `hidden: true` and are scoped to the desktop grid (first
 * «Citas de la semana» list) or the mobile list (second one).
 * Block geometry (% left/width, lanes) is CSS and is not asserted here.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { TherapistWeekGrid } from '@infra/pages/AgendaPage/components/therapist/TherapistWeekGrid';
import {
  makeAppt,
  makeTherapistWrapper,
  makeWeek,
} from '../../../fixtures/therapistAgenda.fixtures';

const wrapper = makeTherapistWrapper();

const WEEK_START = '2026-11-30'; // Monday
const TODAY = '2026-12-06'; // Sunday
/** Sunday 6 Dec 2026, 11:15. */
const NOW = new Date(2026, 11, 6, 11, 15);

const NURIA = makeAppt({ id: 1, clientName: 'Nuria Demo', serviceName: 'Masaje Tailandés' });
const PABLO = makeAppt({
  id: 2,
  startTime: '10:30',
  endTime: '11:30',
  clientName: 'Pablo Ruiz',
  serviceName: 'Masaje de Pies',
  estado: 'pendiente',
});

type TProps = ComponentProps<typeof TherapistWeekGrid>;

function renderGrid(overrides: Partial<TProps> = {}) {
  const props: TProps = {
    weekDays: makeWeek(WEEK_START, {
      '2026-11-30': { appointments: [NURIA, PABLO] },
      [TODAY]: { isToday: true },
    }),
    libranzaDates: new Set<string>(['2026-12-02']),
    rangeLabel: '30 nov – 6 dic',
    now: NOW,
    ...overrides,
  };
  return render(<TherapistWeekGrid {...props} />, { wrapper });
}

function present<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Missing ${what}`);
  return value;
}

const weekLists = (): HTMLElement[] =>
  screen.getAllByRole('list', { hidden: true, name: 'Citas de la semana' });
/** ≥ md grid (rendered first). */
const desktop = (): HTMLElement => present(weekLists()[0], 'desktop grid');
/** < md list (rendered second). */
const mobile = (): HTMLElement => present(weekLists()[1], 'mobile list');
/** Day rows of a layout (direct children only). */
const rowsOf = (list: HTMLElement): HTMLElement[] =>
  Array.from(list.children).filter((el): el is HTMLElement => el instanceof HTMLElement);
const rowAt = (list: HTMLElement, index: number): HTMLElement =>
  present(rowsOf(list)[index], `day row ${String(index)}`);

// ── Panel ────────────────────────────────────────────────────────────────────

describe('TherapistWeekGrid — panel', () => {
  it('is a region titled by a level-2 «Tu semana» heading', () => {
    renderGrid();
    expect(screen.getByRole('heading', { level: 2, name: 'Tu semana' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Tu semana' })).toBeInTheDocument();
  });

  it('shows the range label as a pill', () => {
    renderGrid();
    expect(screen.getByText('30 nov – 6 dic')).toBeInTheDocument();
  });

  it('omits the pill for an empty range label', () => {
    renderGrid({ rangeLabel: '' });
    expect(screen.queryByText('30 nov – 6 dic')).not.toBeInTheDocument();
  });

  it('shows a polite loading status instead of the grid', () => {
    renderGrid({ isLoading: true });
    expect(screen.getByRole('status')).toHaveTextContent('Cargando agenda…');
    expect(
      screen.queryByRole('list', { hidden: true, name: 'Citas de la semana' }),
    ).not.toBeInTheDocument();
  });

  it('shows an error alert instead of the grid', () => {
    renderGrid({ isError: true });
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar tu semana.');
    expect(
      screen.queryByRole('list', { hidden: true, name: 'Citas de la semana' }),
    ).not.toBeInTheDocument();
  });
});

// ── Rows ─────────────────────────────────────────────────────────────────────

describe('TherapistWeekGrid — day rows (desktop)', () => {
  it('renders one row per day', () => {
    renderGrid();
    expect(rowsOf(desktop())).toHaveLength(7);
  });

  it('names each day for assistive tech', () => {
    renderGrid();
    expect(within(desktop()).getByText('lunes 30')).toBeInTheDocument();
    expect(within(desktop()).getByText('miércoles 2')).toBeInTheDocument();
  });

  it('marks today as «Hoy»', () => {
    renderGrid();
    expect(within(desktop()).getByText('domingo 6 · Hoy')).toBeInTheDocument();
  });

  it('shows «N citas» in the row meta', () => {
    renderGrid();
    expect(within(rowAt(desktop(), 0)).getByText('2 citas')).toBeInTheDocument();
  });

  it('uses the singular for one cita', () => {
    renderGrid({ weekDays: makeWeek(WEEK_START, { '2026-11-30': { appointments: [NURIA] } }) });
    expect(within(rowAt(desktop(), 0)).getByText('1 cita')).toBeInTheDocument();
  });

  it('draws a no-show but does not count it in «N citas»', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-11-30': {
          appointments: [
            NURIA,
            makeAppt({
              id: 9,
              clientName: 'Ausente Demo',
              startTime: '12:00',
              endTime: '13:00',
              estado: 'no_presentado',
            }),
          ],
        },
      }),
    });
    const row = rowAt(desktop(), 0);
    expect(within(row).getByText('1 cita')).toBeInTheDocument();
    expect(
      within(row).getByRole('button', { hidden: true, name: /^Ausente Demo/ }),
    ).toBeInTheDocument();
  });

  it('does not count cancelled citas nor render their block', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-11-30': {
          appointments: [
            NURIA,
            makeAppt({ id: 9, clientName: 'Cancelada Ya', estado: 'cancelada' }),
          ],
        },
      }),
    });
    expect(within(rowAt(desktop(), 0)).getByText('1 cita')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { hidden: true, name: /^Cancelada Ya/ }),
    ).not.toBeInTheDocument();
  });

  it('does not render placeholder break rows as blocks', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-11-30': {
          appointments: [makeAppt({ id: 9, clientName: 'Pausa', evtVariant: 'break' })],
        },
      }),
    });
    expect(screen.queryByRole('button', { hidden: true, name: /^Pausa/ })).not.toBeInTheDocument();
    expect(within(rowAt(desktop(), 0)).getByText('0 citas')).toBeInTheDocument();
  });
});

// ── Libranza ─────────────────────────────────────────────────────────────────

describe('TherapistWeekGrid — libranza', () => {
  it('renders a «Libranza» band and «Libre» meta on a day off', () => {
    renderGrid();
    const wednesday = rowAt(desktop(), 2);
    expect(within(wednesday).getByText('Libranza')).toBeInTheDocument();
    expect(within(wednesday).getByText('Libre')).toBeInTheDocument();
  });

  it('honours the day-level libranza flag', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, { '2026-12-03': { isLibranza: true } }),
      libranzaDates: new Set(),
    });
    expect(within(rowAt(desktop(), 3)).getByText('Libranza')).toBeInTheDocument();
  });

  it('a day off with real citas shows the citas, not the band', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, { '2026-12-02': { appointments: [NURIA] } }),
    });
    const wednesday = rowAt(desktop(), 2);
    expect(within(wednesday).queryByText('Libranza')).not.toBeInTheDocument();
    expect(within(wednesday).getByText('1 cita')).toBeInTheDocument();
  });

  it('a day off with only cancelled citas is still a libranza', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-12-02': { appointments: [makeAppt({ estado: 'cancelada' })] },
      }),
    });
    expect(within(rowAt(desktop(), 2)).getByText('Libranza')).toBeInTheDocument();
  });

  it('a working day without citas is not a libranza', () => {
    renderGrid();
    const tuesday = rowAt(desktop(), 1);
    expect(within(tuesday).queryByText('Libranza')).not.toBeInTheDocument();
    expect(within(tuesday).getByText('0 citas')).toBeInTheDocument();
  });
});

// ── Blocks ───────────────────────────────────────────────────────────────────

describe('TherapistWeekGrid — cita blocks (desktop)', () => {
  it('renders one block per active cita with a descriptive name', () => {
    renderGrid();
    expect(
      within(desktop()).getByRole('button', {
        hidden: true,
        name: 'Nuria Demo, 10:00 – 11:00, Masaje Tailandés, Confirmada',
      }),
    ).toBeInTheDocument();
    expect(
      within(desktop()).getByRole('button', {
        hidden: true,
        name: 'Pablo Ruiz, 10:30 – 11:30, Masaje de Pies, Por confirmar',
      }),
    ).toBeInTheDocument();
  });

  it('shows the start time and the short client name', () => {
    renderGrid();
    const block = within(desktop()).getByRole('button', { hidden: true, name: /^Nuria Demo/ });
    expect(within(block).getByText('10:00')).toBeInTheDocument();
    expect(within(block).getByText('Nuria D.')).toBeInTheDocument();
  });

  it('shows «No asistió» instead of the client for a no-show', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-11-30': { appointments: [makeAppt({ estado: 'no_presentado' })] },
      }),
    });
    const block = within(desktop()).getByRole('button', { hidden: true, name: /No presentado$/ });
    expect(within(block).getByText('No asistió')).toBeInTheDocument();
    expect(within(block).queryByText('Nuria D.')).not.toBeInTheDocument();
  });

  it('uses «—» for a cita without client', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-11-30': { appointments: [makeAppt({ clientName: null })] },
      }),
    });
    expect(
      within(desktop()).getByRole('button', { hidden: true, name: /^—, 10:00 – 11:00/ }),
    ).toBeInTheDocument();
  });

  it('renders overlapping citas as separate blocks', () => {
    renderGrid();
    expect(within(rowAt(desktop(), 0)).getAllByRole('button', { hidden: true })).toHaveLength(2);
  });

  it('clicking a block opens that cita', () => {
    const onAppointmentClick = vi.fn();
    renderGrid({ onAppointmentClick });
    fireEvent.click(within(desktop()).getByRole('button', { hidden: true, name: /^Pablo Ruiz/ }));
    expect(onAppointmentClick).toHaveBeenCalledWith(2);
  });

  it('does not throw without a click handler', () => {
    renderGrid();
    expect(() => {
      fireEvent.click(within(desktop()).getByRole('button', { hidden: true, name: /^Pablo Ruiz/ }));
    }).not.toThrow();
  });
});

// ── Hour range & now line ────────────────────────────────────────────────────

describe('TherapistWeekGrid — hour ruler', () => {
  it('spans 09:00–20:00 by default', () => {
    renderGrid();
    expect(screen.getByText('09:00')).toBeInTheDocument();
    expect(screen.getByText('20:00')).toBeInTheDocument();
    expect(screen.queryByText('08:00')).not.toBeInTheDocument();
    expect(screen.queryByText('21:00')).not.toBeInTheDocument();
  });

  it('widens to fit citas outside the default range', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-11-30': {
          appointments: [
            makeAppt({ id: 1, startTime: '08:15', endTime: '09:00', durationMin: 45 }),
            makeAppt({ id: 2, startTime: '21:00', endTime: '21:30', durationMin: 30 }),
          ],
        },
      }),
    });
    expect(screen.getByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('22:00')).toBeInTheDocument();
  });
});

describe('TherapistWeekGrid — now line', () => {
  it('marks «Ahora · hh:mm» on today’s row', () => {
    renderGrid();
    const today = rowAt(desktop(), 6);
    expect(
      within(today).getByRole('img', { hidden: true, name: 'Ahora · 11:15' }),
    ).toBeInTheDocument();
  });

  it('is rendered only once (today only)', () => {
    renderGrid();
    expect(screen.getAllByRole('img', { hidden: true, name: /^Ahora/ })).toHaveLength(1);
  });

  it('is hidden when the clock is outside the visible range', () => {
    renderGrid({ now: new Date(2026, 11, 6, 22, 0) });
    expect(screen.queryByRole('img', { hidden: true, name: /^Ahora/ })).not.toBeInTheDocument();
  });

  it('is hidden when today is not in the week', () => {
    renderGrid({ weekDays: makeWeek(WEEK_START) });
    expect(screen.queryByRole('img', { hidden: true, name: /^Ahora/ })).not.toBeInTheDocument();
  });
});

// ── Mobile list ──────────────────────────────────────────────────────────────

describe('TherapistWeekGrid — mobile list', () => {
  it('renders one entry per day', () => {
    renderGrid();
    expect(rowsOf(mobile())).toHaveLength(7);
  });

  it('renders «hh:mm · Nombre I.» chips for the citas', () => {
    renderGrid();
    expect(
      within(mobile()).getByRole('button', {
        hidden: true,
        name: 'Nuria Demo, 10:00 – 11:00, Masaje Tailandés, Confirmada',
      }),
    ).toHaveTextContent('10:00 · Nuria D.');
  });

  it('suffixes «no asistió» on a no-show chip', () => {
    renderGrid({
      weekDays: makeWeek(WEEK_START, {
        '2026-11-30': { appointments: [makeAppt({ estado: 'no_presentado' })] },
      }),
    });
    expect(
      within(mobile()).getByRole('button', { hidden: true, name: /No presentado$/ }),
    ).toHaveTextContent('10:00 · Nuria D. · no asistió');
  });

  it('shows «Libranza» on a day off', () => {
    renderGrid();
    expect(within(rowAt(mobile(), 2)).getByText('Libranza')).toBeInTheDocument();
  });

  it('shows «Sin citas» on a working day without citas', () => {
    renderGrid();
    expect(within(rowAt(mobile(), 1)).getByText('Sin citas')).toBeInTheDocument();
  });

  it('clicking a chip opens that cita', () => {
    const onAppointmentClick = vi.fn();
    renderGrid({ onAppointmentClick });
    fireEvent.click(within(mobile()).getByRole('button', { hidden: true, name: /^Nuria Demo/ }));
    expect(onAppointmentClick).toHaveBeenCalledWith(1);
  });

  it('marks today as «Hoy»', () => {
    renderGrid();
    expect(within(mobile()).getByText('domingo 6 · Hoy')).toBeInTheDocument();
  });
});

// ── Legend ───────────────────────────────────────────────────────────────────

describe('TherapistWeekGrid — legend', () => {
  it('lists the five colour families in order', () => {
    renderGrid();
    const legend = screen.getByLabelText('Leyenda de colores');
    expect(
      within(legend)
        .getAllByRole('listitem', { hidden: true })
        .map((li) => li.textContent),
    ).toEqual(['Tradicional', 'Pies / Espalda', 'Ritual', 'No asistió', 'Libranza']);
  });

  it('is rendered even for an empty week', () => {
    renderGrid({ weekDays: [] });
    expect(screen.getByLabelText('Leyenda de colores')).toBeInTheDocument();
  });
});
