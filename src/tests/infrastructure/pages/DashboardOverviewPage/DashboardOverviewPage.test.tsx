/**
 * DashboardOverviewPage.test.tsx — redesigned Dashboard (Fase 1), page level.
 *
 * Replaces the legacy src/tests/infrastructure/DashboardOverviewPage.test.tsx
 * (it imported hooks deleted by the redesign).
 *
 * Mocking strategy — hook boundary only:
 *   - useDashboardData (own suite: useDashboardData.test.tsx) → fixtures
 *   - useUsuarioCentros, useDashboardTopClientes, useCentroMasajistas,
 *     useConfirmCita, useReassignCita → stable stubs
 *   - useUserStore → selector-pattern stub; Toast context → spies
 *   - @tanstack/react-router Link → plain anchor
 * Real: i18next (es bundles), styled theme, permission services, every panel.
 * Clock: only `Date` is faked (vi.setSystemTime) so the page's minute ticker
 * timers stay real and are cleared on unmount.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type * as TanstackRouter from '@tanstack/react-router';
import type * as ToastModule from '@infra/components/ui/common/Toast';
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

vi.mock('@infra/components/ui/common/Toast', async (importOriginal) => {
  const actual = await importOriginal<typeof ToastModule>();
  return { ...actual, useToast: () => ({ success: vi.fn(), error: vi.fn() }) };
});

vi.mock('@app/stores/useUserStore', () => ({ useUserStore: vi.fn() }));
vi.mock('@infra/hooks/useDashboardData', () => ({ useDashboardData: vi.fn() }));
vi.mock('@infra/hooks/useUsuarioCentros', () => ({ useUsuarioCentros: vi.fn() }));
vi.mock('@infra/hooks/useDashboardTopClientes', () => ({ useDashboardTopClientes: vi.fn() }));
vi.mock('@infra/hooks/useCentroMasajistas', () => ({ useCentroMasajistas: vi.fn() }));
vi.mock('@infra/hooks/useConfirmCita', () => ({ useConfirmCita: vi.fn() }));
vi.mock('@infra/hooks/useReassignCita', () => ({ useReassignCita: vi.fn() }));

import { useUserStore } from '@app/stores/useUserStore';
import { useDashboardData } from '@infra/hooks/useDashboardData';
import type { IUseDashboardDataResult } from '@infra/hooks/useDashboardData';
import { useUsuarioCentros } from '@infra/hooks/useUsuarioCentros';
import type { IUseUsuarioCentrosResult } from '@infra/hooks/useUsuarioCentros';
import { useDashboardTopClientes } from '@infra/hooks/useDashboardTopClientes';
import { useCentroMasajistas } from '@infra/hooks/useCentroMasajistas';
import { useConfirmCita } from '@infra/hooks/useConfirmCita';
import { useReassignCita } from '@infra/hooks/useReassignCita';
import { DashboardOverviewPage } from '@infra/pages/DashboardOverviewPage/DashboardOverviewPage';
import type { TNombreRol } from '@domain/types';
import type { IAuthenticatedUser } from '@domain/ports';
import { OverviewWrapper, RAW_KEY_PATTERN, at, citaView, dashboardData } from './overview.testkit';

// ── Users ─────────────────────────────────────────────────────────────────────

function userWith(roles: readonly TNombreRol[]): IAuthenticatedUser {
  return {
    id: 42,
    nombre: 'Daniel Demo',
    apellidos: 'Pruebas',
    email: 'daniel@test.local',
    roles,
    isActive: true,
    centroPrincipalNombre: 'Ibiza',
  };
}

function mockUser(user: IAuthenticatedUser | null): void {
  vi.mocked(useUserStore).mockImplementation((selector) =>
    selector({ user } as unknown as Parameters<typeof selector>[0]),
  );
}

// ── Data ──────────────────────────────────────────────────────────────────────

const CENTROS: IUseUsuarioCentrosResult = {
  centros: [
    { id: 5, nombre: 'Ibiza', esPrincipal: true },
    { id: 6, nombre: 'Madrid', esPrincipal: false },
  ],
  isLoading: false,
  isError: false,
};

// Clock 09:00 · 08:00 done · 09:30 next (pending) · 12:00 confirmed.
const DONE = citaView({ id: 1, inicio: at(8), fin: at(9), estado: 'completada' });
const NEXT = citaView({
  id: 2,
  inicio: at(9, 30),
  fin: at(10, 30),
  estado: 'pendiente',
  clienteNombre: 'Pablo Sanz',
});
const LATER = citaView({ id: 3, inicio: at(12), fin: at(13), estado: 'confirmada' });

const DAY_DATA = dashboardData({
  agendaHoy: [DONE, NEXT, LATER],
  pendientes: [NEXT],
  nextCita: NEXT,
});

function mockData(data: IUseDashboardDataResult = DAY_DATA): void {
  vi.mocked(useDashboardData).mockReturnValue(data);
}

function mockCentros(result: IUseUsuarioCentrosResult = CENTROS): void {
  vi.mocked(useUsuarioCentros).mockReturnValue(result);
}

const renderPage = (): ReturnType<typeof render> =>
  render(<DashboardOverviewPage />, { wrapper: OverviewWrapper });

/** Scope / period of the latest `useDashboardData` call. */
function lastDataCall(): readonly unknown[] {
  const calls = vi.mocked(useDashboardData).mock.calls;
  const last = calls.at(-1);
  if (last === undefined) throw new Error('useDashboardData was not called');
  return last;
}

const kpiHeadings = (): (string | null)[] =>
  within(screen.getByRole('list', { name: 'Indicadores del periodo' }))
    .getAllByRole('heading')
    .map((h) => h.textContent);

const region = (name: string): HTMLElement | null => screen.queryByRole('region', { name });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at(9));
  mockUser(userWith(['superadmin']));
  mockData();
  mockCentros();
  vi.mocked(useDashboardTopClientes).mockReturnValue({
    data: [],
    isLoading: false,
    isError: false,
  });
  vi.mocked(useCentroMasajistas).mockReturnValue({
    masajistas: [],
    isLoading: false,
    isError: false,
  });
  vi.mocked(useConfirmCita).mockReturnValue({
    mutate: vi.fn(),
    isPending: false,
    variables: undefined,
  } as unknown as ReturnType<typeof useConfirmCita>);
  vi.mocked(useReassignCita).mockReturnValue({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
  } as unknown as ReturnType<typeof useReassignCita>);
});

afterEach(() => {
  vi.useRealTimers();
});

// ── Role matrix ───────────────────────────────────────────────────────────────

describe('DashboardOverviewPage — superadmin', () => {
  beforeEach(() => {
    mockUser(userWith(['superadmin']));
  });

  it('shows the four centre KPIs including Ingresos', () => {
    renderPage();
    expect(kpiHeadings()).toEqual([
      'Reservas hoy',
      'Ingresos hoy',
      'Ocupación hoy',
      'Completadas hoy',
    ]);
  });

  it('shows the centre selector', () => {
    renderPage();
    expect(screen.getByRole('combobox', { name: 'Centro' })).toBeInTheDocument();
  });

  it('shows the «Nuevo cliente» and «Nueva cita» actions', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Nuevo cliente' })).toHaveAttribute(
      'href',
      '/dashboard/clientes',
    );
    expect(screen.getByRole('link', { name: 'Nueva cita' })).toHaveAttribute(
      'href',
      '/dashboard/agenda',
    );
  });

  it('shows the centre panels', () => {
    renderPage();
    for (const name of [
      'Agenda de hoy',
      'Densidad de citas',
      'Equipo hoy',
      'Por confirmar',
      'Clientes relevantes',
    ]) {
      expect(region(name)).toBeInTheDocument();
    }
  });

  it('does not show the masajista panels', () => {
    renderPage();
    expect(region('Tu semana')).not.toBeInTheDocument();
    expect(region('Próximos días')).not.toBeInTheDocument();
  });

  it('links «Equipo hoy» to Terapeutas', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Ver terapeutas' })).toBeInTheDocument();
  });
});

describe('DashboardOverviewPage — recepcionista', () => {
  beforeEach(() => {
    mockUser(userWith(['recepcionista']));
  });

  it('shows three KPIs without Ingresos', () => {
    renderPage();
    expect(kpiHeadings()).toEqual(['Reservas hoy', 'Ocupación hoy', 'Completadas hoy']);
  });

  it('keeps the centre selector, the actions and the centre panels', () => {
    renderPage();
    expect(screen.getByRole('combobox', { name: 'Centro' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nueva cita' })).toBeInTheDocument();
    expect(region('Equipo hoy')).toBeInTheDocument();
    expect(region('Por confirmar')).toBeInTheDocument();
    expect(region('Clientes relevantes')).toBeInTheDocument();
  });

  it('does not link «Equipo hoy» to Terapeutas (route is superadmin-only)', () => {
    renderPage();
    expect(screen.queryByRole('link', { name: 'Ver terapeutas' })).not.toBeInTheDocument();
  });
});

describe('DashboardOverviewPage — masajista only', () => {
  beforeEach(() => {
    mockUser(userWith(['masajista']));
  });

  it('shows «Mis citas», Ocupación and Completadas', () => {
    renderPage();
    expect(kpiHeadings()).toEqual(['Mis citas hoy', 'Ocupación hoy', 'Completadas hoy']);
  });

  it('hides the centre selector and the actions', () => {
    renderPage();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo cliente' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nueva cita' })).not.toBeInTheDocument();
  });

  it('hides Equipo hoy, Por confirmar and Clientes relevantes', () => {
    renderPage();
    expect(region('Equipo hoy')).not.toBeInTheDocument();
    expect(region('Por confirmar')).not.toBeInTheDocument();
    expect(region('Clientes relevantes')).not.toBeInTheDocument();
  });

  it('shows Agenda de hoy, Densidad, Tu semana and Próximos días', () => {
    renderPage();
    for (const name of ['Agenda de hoy', 'Densidad de citas', 'Tu semana', 'Próximos días']) {
      expect(region(name)).toBeInTheDocument();
    }
  });

  it('does not query the user’s centres', () => {
    renderPage();
    expect(useUsuarioCentros).toHaveBeenCalledWith(null);
  });

  it('scopes the data to the therapist (user id)', () => {
    renderPage();
    expect(lastDataCall()).toEqual([{ kind: 'terapeuta', usuarioId: 42 }, 'hoy', expect.any(Date)]);
  });
});

describe('DashboardOverviewPage — masajista + recepcionista', () => {
  beforeEach(() => {
    mockUser(userWith(['masajista', 'recepcionista']));
  });

  it('gets the centre dashboard (no revenue)', () => {
    renderPage();
    expect(kpiHeadings()).toEqual(['Reservas hoy', 'Ocupación hoy', 'Completadas hoy']);
    expect(screen.getByRole('combobox', { name: 'Centro' })).toBeInTheDocument();
    expect(region('Equipo hoy')).toBeInTheDocument();
    expect(region('Tu semana')).not.toBeInTheDocument();
  });

  it('scopes the data to the principal centre', () => {
    renderPage();
    expect(lastDataCall()[0]).toEqual({ kind: 'centro', centroId: 5 });
  });
});

// ── Scope / centre selector ───────────────────────────────────────────────────

describe('DashboardOverviewPage — centre scope', () => {
  it('queries the user’s centres with the user id', () => {
    renderPage();
    expect(useUsuarioCentros).toHaveBeenCalledWith(42);
  });

  it('defaults to the principal (first) centre', () => {
    renderPage();
    expect(lastDataCall()).toEqual([{ kind: 'centro', centroId: 5 }, 'hoy', expect.any(Date)]);
    expect(screen.getByRole('combobox', { name: 'Centro' })).toHaveValue('5');
  });

  it('lists every assigned centre as an option', () => {
    renderPage();
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Ibiza', 'Madrid']);
  });

  it('re-scopes the data and the client panel when another centre is picked', () => {
    renderPage();
    fireEvent.change(screen.getByRole('combobox', { name: 'Centro' }), {
      target: { value: '6' },
    });
    expect(lastDataCall()[0]).toEqual({ kind: 'centro', centroId: 6 });
    expect(useDashboardTopClientes).toHaveBeenLastCalledWith(6);
  });

  it('falls back to the default centre when the picked one is no longer listed', () => {
    const { rerender } = renderPage();
    fireEvent.change(screen.getByRole('combobox', { name: 'Centro' }), {
      target: { value: '6' },
    });
    mockCentros({ ...CENTROS, centros: [{ id: 5, nombre: 'Ibiza', esPrincipal: true }] });
    rerender(<DashboardOverviewPage />);
    expect(lastDataCall()[0]).toEqual({ kind: 'centro', centroId: 5 });
  });

  it('shows «Sin centro asignado» and no KPIs when the user has no centre', () => {
    mockCentros({ centros: [], isLoading: false, isError: false });
    renderPage();
    expect(screen.getByText('Sin centro asignado')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Indicadores del periodo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(lastDataCall()[0]).toBeNull();
  });

  it('does not fetch with a scope while the centres are loading', () => {
    mockCentros({ centros: [], isLoading: true, isError: false });
    renderPage();
    expect(lastDataCall()[0]).toBeNull();
    expect(screen.queryByText('Sin centro asignado')).not.toBeInTheDocument();
  });
});

// ── Period ────────────────────────────────────────────────────────────────────

describe('DashboardOverviewPage — period control', () => {
  const periodGroup = (): HTMLElement => screen.getByRole('group', { name: 'Periodo' });

  it('starts on «Hoy»', () => {
    renderPage();
    expect(within(periodGroup()).getByRole('button', { name: 'Hoy' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(lastDataCall()[1]).toBe('hoy');
  });

  it('switches to «Semana»: pressed state, KPI labels and hook period', () => {
    renderPage();
    fireEvent.click(within(periodGroup()).getByRole('button', { name: 'Semana' }));
    expect(within(periodGroup()).getByRole('button', { name: 'Semana' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(periodGroup()).getByRole('button', { name: 'Hoy' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(kpiHeadings()[0]).toBe('Reservas · semana');
    expect(lastDataCall()[1]).toBe('semana');
  });

  it('switches to «Mes»', () => {
    renderPage();
    fireEvent.click(within(periodGroup()).getByRole('button', { name: 'Mes' }));
    expect(kpiHeadings()[0]).toBe('Reservas · mes');
    expect(screen.getAllByText('vs mes anterior').length).toBeGreaterThan(0);
    expect(lastDataCall()[1]).toBe('mes');
  });
});

// ── Greeting ──────────────────────────────────────────────────────────────────

describe('DashboardOverviewPage — greeting', () => {
  it.each([
    [9, 'Buenos días, Daniel.'],
    [15, 'Buenas tardes, Daniel.'],
    [21, 'Buenas noches, Daniel.'],
  ])('at %i:00 greets «%s»', (hour, greeting) => {
    vi.setSystemTime(at(hour));
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: greeting })).toBeInTheDocument();
  });

  it('labels the page landmark with the greeting', () => {
    renderPage();
    expect(screen.getByRole('main', { name: 'Buenos días, Daniel.' })).toBeInTheDocument();
  });

  it('shows the long local date in the eyebrow', () => {
    renderPage();
    const weekday = new Intl.DateTimeFormat('es', { weekday: 'long' }).format(at(9));
    const date = new Intl.DateTimeFormat('es', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(at(9));
    expect(screen.getByText(`${weekday} · ${date}`)).toBeInTheDocument();
  });
});

describe('DashboardOverviewPage — summary line', () => {
  it('summarises the centre day: citas, por confirmar and next cita', () => {
    renderPage();
    expect(
      screen.getByText('3 citas hoy · 1 por confirmar · próxima en 30 min'),
    ).toBeInTheDocument();
  });

  it('uses singular «cita» for one cita', () => {
    mockData(dashboardData({ agendaHoy: [NEXT], pendientes: [NEXT, LATER], nextCita: NEXT }));
    renderPage();
    expect(
      screen.getByText('1 cita hoy · 2 por confirmar · próxima en 30 min'),
    ).toBeInTheDocument();
  });

  it('summarises completadas instead of por confirmar for the masajista', () => {
    mockUser(userWith(['masajista']));
    renderPage();
    expect(screen.getByText('3 citas hoy · 1 completada · próxima en 30 min')).toBeInTheDocument();
  });

  it('pluralises completadas', () => {
    mockUser(userWith(['masajista']));
    mockData(
      dashboardData({
        agendaHoy: [DONE, { ...LATER, estado: 'completada' }],
        nextCita: null,
      }),
    );
    renderPage();
    expect(screen.getByText('2 citas hoy · 2 completadas')).toBeInTheDocument();
  });

  it('omits «próxima en N min» when there is no next cita', () => {
    mockData(dashboardData({ agendaHoy: [DONE], pendientes: [], nextCita: null }));
    renderPage();
    expect(screen.getByText('1 cita hoy · 0 por confirmar')).toBeInTheDocument();
    expect(screen.queryByText(/próxima/)).not.toBeInTheDocument();
  });

  it('omits «próxima» when the next cita is on another day', () => {
    const tomorrow = citaView({ id: 9, inicio: at(10, 0, 8), fin: at(11, 0, 8) });
    mockData(dashboardData({ agendaHoy: [DONE], pendientes: [], nextCita: tomorrow }));
    renderPage();
    expect(screen.getByText('1 cita hoy · 0 por confirmar')).toBeInTheDocument();
  });

  it('formats a next cita over an hour away in hours and minutes', () => {
    const later = citaView({ id: 9, inicio: at(10, 15), fin: at(11) });
    mockData(dashboardData({ agendaHoy: [later], pendientes: [], nextCita: later }));
    renderPage();
    expect(
      screen.getByText('1 cita hoy · 0 por confirmar · próxima en 1 h 15 min'),
    ).toBeInTheDocument();
  });
});

// ── Loading / error ───────────────────────────────────────────────────────────

describe('DashboardOverviewPage — loading and error', () => {
  it('hides the summary and marks KPIs and panels busy while loading', () => {
    mockData(dashboardData({ kpis: null, isLoading: true }));
    renderPage();
    expect(screen.queryByText(/citas? hoy/)).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Indicadores del periodo' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(region('Agenda de hoy')).toHaveAttribute('aria-busy', 'true');
  });

  it('treats loading centres as loading', () => {
    mockCentros({ ...CENTROS, isLoading: true });
    renderPage();
    expect(screen.queryByText(/citas? hoy/)).not.toBeInTheDocument();
    expect(region('Agenda de hoy')).toHaveAttribute('aria-busy', 'true');
  });

  it('shows an error alert in the data panels when the data failed', () => {
    mockData(dashboardData({ isError: true }));
    renderPage();
    for (const name of ['Agenda de hoy', 'Densidad de citas', 'Equipo hoy', 'Por confirmar']) {
      const panel = region(name);
      if (panel === null) throw new Error(`${name} missing`);
      expect(within(panel).getAllByRole('alert')[0]).toHaveTextContent(
        'No se pudieron cargar los datos',
      );
    }
  });
});

// ── i18n ──────────────────────────────────────────────────────────────────────

describe('DashboardOverviewPage — i18n', () => {
  it.each([
    ['superadmin', ['superadmin']],
    ['masajista', ['masajista']],
  ] as const)('resolves every key for %s', (_label, roles) => {
    mockUser(userWith(roles));
    renderPage();
    expect(document.body.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
