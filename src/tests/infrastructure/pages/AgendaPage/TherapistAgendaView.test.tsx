/**
 * TherapistAgendaView.test.tsx
 *
 * Integration test of the masajista agenda (redesign Fase 2). The data hooks and
 * the user store are mocked; every presentational child (banners, timeline,
 * rails, week grid) and the REAL CitaQuickEditModal render, with the real es
 * copy. The clock is pinned to Sunday 6 Dec 2026, 11:15 (only `Date` is faked,
 * so the minute ticker's timers stay real and are cleared on unmount).
 *
 * Scenario
 *   today (Sun 6)   10:00 Ana Pasada (completada) · 12:00 Marta Prueba (confirmada)
 *                   · 13:00 Cancelada (cancelada)
 *   this week       + Mon 30: Luis Lunes (completada, Masaje de Pies, Sala Bambú)
 *   next week       Mon 7 ×2, Tue 8 ×1, Wed 9 ×1 — all in Sala Bambú
 *   horarios        Mon/Tue/Thu/Fri/Sat 10–19, Sun 10–14 + 15–19, Wed off
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';

import { ToastProvider } from '@infra/components/ui/common/Toast';
import type { IAgendaAppointment, IAgendaTherapistWeekDay } from '@domain/models/agenda.models';
import type { IHorarioTrabajo } from '@domain/models';
import type { TDiaSemana } from '@domain/types';
import {
  makeAppt,
  makeHorario,
  makeTherapistWrapper,
  makeWeek,
} from '../../../fixtures/therapistAgenda.fixtures';

// ── Scenario fixtures ────────────────────────────────────────────────────────

const ANA = makeAppt({
  id: 1,
  startTime: '10:00',
  endTime: '11:00',
  durationMin: 60,
  clientName: 'Ana Pasada',
  estado: 'completada',
  sala: 'Sala Loto',
});
const MARTA = makeAppt({
  id: 2,
  startTime: '12:00',
  endTime: '12:45',
  durationMin: 45,
  clientName: 'Marta Prueba',
  estado: 'confirmada',
  sala: 'Sala Loto',
});
const CANCELADA = makeAppt({
  id: 3,
  startTime: '13:00',
  endTime: '14:00',
  clientName: 'Cliente Cancelada',
  estado: 'cancelada',
  sala: 'Sala Loto',
});
const LUIS = makeAppt({
  id: 20,
  startTime: '10:00',
  endTime: '11:00',
  clientName: 'Luis Lunes',
  serviceName: 'Masaje de Pies',
  estado: 'completada',
  sala: 'Sala Bambú',
});
const nextWeekAppt = (id: number, clientName: string, startTime: string, endTime: string) =>
  makeAppt({ id, clientName, startTime, endTime, sala: 'Sala Bambú', estado: 'confirmada' });

const TODAY_APPTS: IAgendaAppointment[] = [ANA, MARTA, CANCELADA];

const THIS_WEEK = (): IAgendaTherapistWeekDay[] =>
  makeWeek('2026-11-30', {
    '2026-11-30': { appointments: [LUIS], isPast: true },
    '2026-12-06': { appointments: TODAY_APPTS, isToday: true },
  });
const NEXT_WEEK = (): IAgendaTherapistWeekDay[] =>
  makeWeek('2026-12-07', {
    '2026-12-07': {
      appointments: [
        nextWeekAppt(32, 'Beatriz Dos', '12:00', '13:00'),
        nextWeekAppt(31, 'Alba Uno', '10:00', '11:00'),
      ],
    },
    '2026-12-08': { appointments: [nextWeekAppt(33, 'Carla Tres', '09:00', '10:00')] },
    '2026-12-09': { appointments: [nextWeekAppt(34, 'Diana Cuatro', '09:00', '10:00')] },
  });

const HORARIOS: IHorarioTrabajo[] = [
  ...([1, 2, 4, 5, 6] as const).map((dia: TDiaSemana) =>
    makeHorario({ id: dia, diaSemana: dia, horaInicio: '10:00', horaFin: '19:00' }),
  ),
  makeHorario({ id: 7, diaSemana: 7, horaInicio: '10:00', horaFin: '14:00' }),
  makeHorario({ id: 8, diaSemana: 7, horaInicio: '15:00', horaFin: '19:00' }),
];

// ── Mutable hook state ───────────────────────────────────────────────────────

interface IDayState {
  appointments: readonly IAgendaAppointment[];
  horarios: readonly IHorarioTrabajo[];
  horariosLoaded: boolean;
  isLoading: boolean;
  isError: boolean;
}

let dayState: IDayState;
let weeks: Record<string, IAgendaTherapistWeekDay[]>;
let weekLoading: boolean;
let currentUser: Record<string, unknown> | null;

const mockUseTherapistAgendaData = vi.fn((_userId: unknown, _date: unknown) => ({
  ...dayState,
  stats: { citasTotal: 0, citasCompletadas: 0, horasEnSala: 0, propinas: 0, valoracionMedia: 0 },
  notes: null,
  reviews: [],
  sala: '—',
  therapistCount: 0,
}));
const mockUseTherapistWeekData = vi.fn((_therapistId: unknown, weekStart: unknown) => ({
  weekDays: weeks[String(weekStart)] ?? [],
  balance: {
    citasTotal: 0,
    citasCompletadas: 0,
    horasEnSala: 0,
    propinas: 0,
    valoracionMedia: 0,
    weekLabel: '',
  },
  isLoading: weekLoading,
  isError: false,
}));

vi.mock('@app/stores/useUserStore', () => ({
  useUserStore: (selector: (s: unknown) => unknown): unknown => selector({ user: currentUser }),
}));
vi.mock('@infra/hooks/useTherapistAgendaData', () => ({
  useTherapistAgendaData: (userId: unknown, date: unknown): unknown =>
    mockUseTherapistAgendaData(userId, date),
}));
vi.mock('@infra/hooks/useTherapistWeekData', () => ({
  useTherapistWeekData: (therapistId: unknown, weekStart: unknown): unknown =>
    mockUseTherapistWeekData(therapistId, weekStart),
}));
// The real quick-edit modal renders; only its mutations are stubbed.
vi.mock('@infra/hooks/useUpdateCitaNotas', () => ({
  useUpdateCitaNotas: (): unknown => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('@infra/hooks/useChangeCitaEstado', () => ({
  useChangeCitaEstado: (): unknown => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { TherapistAgendaView } from '@infra/pages/AgendaPage/views/TherapistAgendaView';

// ── Render helpers ───────────────────────────────────────────────────────────

const BaseWrapper = makeTherapistWrapper();
const Wrapper = ({ children }: { readonly children: ReactNode }): ReactElement => (
  <BaseWrapper>
    <ToastProvider>{children}</ToastProvider>
  </BaseWrapper>
);

const renderView = () => render(<TherapistAgendaView />, { wrapper: Wrapper });

const switchTo = (label: 'Mi día' | 'Mi semana'): void => {
  fireEvent.click(screen.getByRole('button', { name: label }));
};

/** `<dd>` value paired with a `<dt>` label inside a named region. */
function valueOf(regionName: string, label: string): string | null | undefined {
  const term = within(screen.getByRole('region', { name: regionName })).getByText(label);
  return (term.nextElementSibling ?? term.previousElementSibling)?.textContent;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 6, 11, 15));
  mockUseTherapistAgendaData.mockClear();
  mockUseTherapistWeekData.mockClear();
  dayState = {
    appointments: TODAY_APPTS,
    horarios: HORARIOS,
    horariosLoaded: true,
    isLoading: false,
    isError: false,
  };
  weeks = { '2026-11-30': THIS_WEEK(), '2026-12-07': NEXT_WEEK() };
  weekLoading = false;
  currentUser = {
    id: 9,
    nombre: 'Malee Demo',
    apellidos: 'Suksai',
    email: 'm@example.test',
    roles: ['masajista'],
    isActive: true,
    centroPrincipalNombre: 'Centro Norte',
  };
});

afterEach(() => {
  vi.useRealTimers();
});

// ════════════════════════════════════════════════════════════════════════════
// Data wiring
// ════════════════════════════════════════════════════════════════════════════

describe('TherapistAgendaView — data wiring', () => {
  it('reads today’s agenda of the signed-in therapist', () => {
    renderView();
    expect(mockUseTherapistAgendaData).toHaveBeenLastCalledWith(9, '2026-12-06');
  });

  it('reads this week and next week (Monday-first local keys)', () => {
    renderView();
    const weekStarts = mockUseTherapistWeekData.mock.calls.map((c) => c[1]);
    expect(weekStarts).toContain('2026-11-30');
    expect(weekStarts).toContain('2026-12-07');
    expect(mockUseTherapistWeekData).toHaveBeenLastCalledWith(9, expect.any(String));
  });

  it('passes a null id when there is no signed-in user', () => {
    currentUser = null;
    renderView();
    expect(mockUseTherapistAgendaData).toHaveBeenLastCalledWith(null, '2026-12-06');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Header + segmented control
// ════════════════════════════════════════════════════════════════════════════

describe('TherapistAgendaView — header', () => {
  it('greets by time of day with the first name as the only level-1 heading (Mi día)', () => {
    renderView();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Buenos días, Malee.');
  });

  it('says «Buenas tardes» in the afternoon', () => {
    vi.setSystemTime(new Date(2026, 11, 6, 16, 0));
    renderView();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Buenas tardes, Malee.');
  });

  it('says «Buenas noches» at night', () => {
    vi.setSystemTime(new Date(2026, 11, 6, 21, 0));
    renderView();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Buenas noches, Malee.');
  });

  it('summarises today without cancelled citas and with the next one', () => {
    renderView();
    expect(
      screen.getByText('Hoy te acompañan 2 clientes. Tu próxima cita es a las 12:00.'),
    ).toBeInTheDocument();
  });

  it('shows the long date in the eyebrow', () => {
    renderView();
    expect(screen.getByText('Tu jornada · domingo, 6 de diciembre')).toBeInTheDocument();
  });

  it('groups Mi día / Mi semana with Mi día pressed', () => {
    renderView();
    const group = screen.getByRole('group', { name: 'Vista de tu agenda' });
    expect(within(group).getByRole('button', { name: 'Mi día' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(group).getByRole('button', { name: 'Mi semana' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('switching to Mi semana presses it and changes the level-1 heading', () => {
    renderView();
    switchTo('Mi semana');
    expect(screen.getByRole('button', { name: 'Mi semana' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu semana, Malee.');
  });

  it('switching back to Mi día restores the greeting', () => {
    renderView();
    switchTo('Mi semana');
    switchTo('Mi día');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Buenos días, Malee.');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Mi día
// ════════════════════════════════════════════════════════════════════════════

describe('TherapistAgendaView — Mi día panels', () => {
  it('renders the card titles as level-2 headings', () => {
    renderView();
    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(['Tu jornada', 'Tu turno', 'Tu horario', 'Próximos días']);
  });

  it('shows the day pill without cancelled citas', () => {
    renderView();
    expect(screen.getByText('2 citas · 1h 45m en sala')).toBeInTheDocument();
  });

  it('builds «Tu turno» from today and this week', () => {
    renderView();
    expect(valueOf('Tu turno', 'Citas hechas')).toBe('1/2');
    expect(valueOf('Tu turno', 'En sala hoy')).toBe('1h 45m');
    expect(valueOf('Tu turno', 'Masajes semana')).toBe('3');
    expect(valueOf('Tu turno', 'Más realizado')).toBe('Masaje Tailandés Tradicional');
  });

  it('derives «Tu horario» from the therapist’s horarios', () => {
    renderView();
    expect(valueOf('Tu horario', 'Turno')).toBe('10:00 – 19:00');
    expect(valueOf('Tu horario', 'Descanso')).toBe('14:00 – 15:00');
  });

  it('uses the most frequent sala of this and next week as «Sala habitual»', () => {
    renderView();
    expect(valueOf('Tu horario', 'Sala habitual')).toBe('Sala Bambú');
  });

  it('uses the principal centro of the user', () => {
    renderView();
    expect(valueOf('Tu horario', 'Centro')).toBe('Centro Norte');
  });

  it('falls back to the centro of today’s citas', () => {
    currentUser = { ...currentUser, centroPrincipalNombre: null };
    renderView();
    expect(valueOf('Tu horario', 'Centro')).toBe('Centro Test');
  });

  it('renders the schedule break and the end of shift in the timeline', () => {
    renderView();
    expect(screen.getByText('Descanso · 14:00 – 15:00')).toBeInTheDocument();
    expect(screen.getByText('19:00 · Fin de turno')).toBeInTheDocument();
    expect(screen.getByText('Ahora · 11:15')).toBeInTheDocument();
  });

  it('shows «—» for turno and descanso while the schedule is unknown', () => {
    dayState = { ...dayState, horariosLoaded: false, horarios: [] };
    renderView();
    expect(valueOf('Tu horario', 'Turno')).toBe('—');
    expect(valueOf('Tu horario', 'Descanso')).toBe('—');
    expect(screen.queryByText(/Fin de turno/)).not.toBeInTheDocument();
  });

  it('shows «Libre» / «Sin descanso» on a day without working window', () => {
    dayState = {
      ...dayState,
      horarios: HORARIOS.filter((h) => h.diaSemana !== 7),
    };
    renderView();
    expect(valueOf('Tu horario', 'Turno')).toBe('Libre');
    expect(valueOf('Tu horario', 'Descanso')).toBe('Sin descanso');
  });

  it('shows «—» as sala habitual when no cita has a sala', () => {
    dayState = { ...dayState, appointments: [] };
    weeks = {};
    renderView();
    expect(valueOf('Tu horario', 'Sala habitual')).toBe('—');
  });

  it('lists at most three upcoming citas from later days, in order', () => {
    renderView();
    const region = screen.getByRole('region', { name: 'Próximos días' });
    expect(
      within(region)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      expect.stringContaining('10:00 – 11:00 · Alba Uno'),
      expect.stringContaining('12:00 – 13:00 · Beatriz Dos'),
      expect.stringContaining('09:00 – 10:00 · Carla Tres'),
    ]);
  });

  it('does not list today’s citas in «Próximos días»', () => {
    renderView();
    const region = screen.getByRole('region', { name: 'Próximos días' });
    expect(within(region).queryByText(/Marta Prueba/)).not.toBeInTheDocument();
  });

  it('«Ver agenda» switches to Mi semana', () => {
    renderView();
    fireEvent.click(screen.getByRole('button', { name: 'Ver agenda de tu semana' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu semana, Malee.');
  });

  it('shows the loading state of the day', () => {
    dayState = { ...dayState, isLoading: true };
    renderView();
    expect(screen.getByRole('status')).toHaveTextContent('Cargando agenda…');
  });

  it('shows the error state of the day', () => {
    dayState = { ...dayState, isError: true };
    renderView();
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar tu jornada.');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Mi semana
// ════════════════════════════════════════════════════════════════════════════

describe('TherapistAgendaView — Mi semana panels', () => {
  it('renders the card titles as level-2 headings', () => {
    renderView();
    switchTo('Mi semana');
    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(['Tu semana', 'Tu balance', 'Por venir', 'Horas en sala']);
  });

  it('shows the week range in the eyebrow', () => {
    renderView();
    switchTo('Mi semana');
    expect(screen.getByText('Tu semana · 30 nov – 6 dic')).toBeInTheDocument();
  });

  it('summarises the week (no cancelled) and the day off from the horarios', () => {
    renderView();
    switchTo('Mi semana');
    expect(screen.getByText('3 citas y 2h 45m en sala. Libras el miércoles.')).toBeInTheDocument();
  });

  it('omits the day-off sentence while the schedule is unknown', () => {
    dayState = { ...dayState, horariosLoaded: false, horarios: [] };
    renderView();
    switchTo('Mi semana');
    expect(screen.getByText('3 citas y 2h 45m en sala.')).toBeInTheDocument();
  });

  it('marks the day off as «Libranza» in the week list', () => {
    renderView();
    switchTo('Mi semana');
    // < md list = the second «Citas de la semana» list (the one jsdom exposes).
    const list = screen.getByRole('list', { name: 'Citas de la semana' });
    expect(within(list).getByText('Libranza')).toBeInTheDocument();
  });

  it('builds «Tu balance»', () => {
    renderView();
    switchTo('Mi semana');
    expect(valueOf('Tu balance', 'Citas')).toBe('3');
    expect(valueOf('Tu balance', 'Completadas')).toBe('2');
    expect(valueOf('Tu balance', 'En sala')).toBe('2h 45m');
    expect(valueOf('Tu balance', 'Más realizado')).toBe('Masaje Tailandés Tradicional');
  });

  it('«Por venir» lists the rest of this week, today’s later citas included', () => {
    renderView();
    switchTo('Mi semana');
    const region = screen.getByRole('region', { name: 'Por venir' });
    expect(
      within(region)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([expect.stringContaining('12:00 – 12:45 · Marta Prueba')]);
  });

  it('shows the week loading state', () => {
    weekLoading = true;
    renderView();
    switchTo('Mi semana');
    expect(screen.getByRole('status')).toHaveTextContent('Cargando agenda…');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Quick edit
// ════════════════════════════════════════════════════════════════════════════

describe('TherapistAgendaView — quick edit', () => {
  it('does not render the modal initially', () => {
    renderView();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('«Completar» on a Mi día card opens the modal for that cita', () => {
    renderView();
    fireEvent.click(
      screen.getByRole('button', { name: 'Completar la cita de Marta Prueba a las 12:00' }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Marta Prueba · 12:00–12:45')).toBeInTheDocument();
  });

  it('«Nota» on a Mi día card opens the modal too', () => {
    renderView();
    fireEvent.click(
      screen.getByRole('button', { name: 'Nota de la cita de Marta Prueba a las 12:00' }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('a terminal card re-opens the modal', () => {
    renderView();
    fireEvent.click(
      screen.getByRole('button', { name: 'Abrir la cita de Ana Pasada a las 10:00' }),
    );
    expect(screen.getByText('Ana Pasada · 10:00–11:00')).toBeInTheDocument();
  });

  it('closing the modal unmounts it', () => {
    renderView();
    fireEvent.click(
      screen.getByRole('button', { name: 'Completar la cita de Marta Prueba a las 12:00' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('a Mi semana block opens the modal for that cita', () => {
    renderView();
    switchTo('Mi semana');
    // jsdom exposes the < md chip (the ≥ md block is display:none there).
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Luis Lunes, 10:00 – 11:00, Masaje de Pies, Completada',
      }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Luis Lunes · 10:00–11:00')).toBeInTheDocument();
  });
});
