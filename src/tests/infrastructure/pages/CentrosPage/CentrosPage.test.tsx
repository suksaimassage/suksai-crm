/**
 * CentrosPage.test.tsx — page-level behaviour of «Centros & salas» (Fase 6).
 *
 *   - RBAC: superadmin manages; recepcionista sees the page read-only («Read
 *     only» chip, no revenue, no edit/add buttons, no sala menus).
 *   - Toolbar: tabs (All / Open today / With couples suite / With incidents)
 *     with counters, city filter, sort, search and the «/» shortcut.
 *   - Detail: banner status, mini KPIs, sala views (Grid / List / Schedule).
 *   - Page states: error, empty network, no results + clear filters.
 *
 * Data hooks are mocked with the shared fixtures; the modals are stubs.
 * [TESTABILITY GAP] `@testing-library/user-event` is not installed in the repo,
 * so interactions use `fireEvent`.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enDashboard from '@infra/i18n/locales/en/dashboard.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import type { TNombreRol } from '@domain/types';
import type { IUseCentrosPageResult } from '@infra/hooks/useCentrosPage';
import type { IUseCentroDetailResult } from '@infra/hooks/useCentroDetail';
import {
  makeCentro,
  makeCentroDetailResult,
  makeCentroStats,
  makeCentrosPageResult,
  makeDaySlots,
  makeNetworkKPIs,
  makeSala,
} from '../../../fixtures/centros.fixtures';

vi.setConfig({ testTimeout: 15_000 });

// ── Fixtures ──────────────────────────────────────────────────────────────────

const MADRID = makeCentro({
  id: 1,
  nombre: 'Suksai Madrid',
  ciudad: 'Madrid',
  direccion: 'Calle Mayor 10',
  createdAt: new Date(2020, 0, 1),
});
const MALAGA = makeCentro({
  id: 2,
  nombre: 'Suksai Málaga',
  ciudad: 'Málaga',
  direccion: 'Paseo Marítimo 9',
  telefono: null,
  createdAt: new Date(2023, 0, 1),
});
const SEVILLA = makeCentro({
  id: 3,
  nombre: 'Suksai Sevilla',
  ciudad: 'Sevilla',
  direccion: 'Calle Betis 4',
  createdAt: new Date(2024, 0, 1),
});

const STATS = new Map([
  [1, makeCentroStats({ tieneSuitePareja: true, ocupacionPct: 30, salaCount: 2 })],
  [
    2,
    makeCentroStats({
      abiertoHoy: false,
      abiertoAhora: false,
      salasInactivas: 1,
      ocupacionPct: 80,
      salaCount: 1,
    }),
  ],
  [3, makeCentroStats({ ocupacionPct: 10, salaCount: 5 })],
]);

const LOTUS = makeSala({ id: 10, nombre: 'Lotus', capacidad: 2, descripcion: 'Aromaterapia' });
const ORCHID = makeSala({ id: 11, nombre: 'Orchid', activa: false });

// ── Mocks (state read at call time) ──────────────────────────────────────────

let mockRoles: readonly TNombreRol[] = ['superadmin'];
let pageResult: IUseCentrosPageResult;
let detailResult: IUseCentroDetailResult;

vi.mock('@app/stores/useUserStore', () => ({
  useUserStore: (selector: (s: { user: { roles: readonly TNombreRol[] } }) => unknown) =>
    selector({ user: { roles: mockRoles } }),
}));

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('@infra/hooks/useCentrosPage', () => ({
  useCentrosPage: () => pageResult,
}));

vi.mock('@infra/hooks/useCentroDetail', () => ({
  useCentroDetail: () => detailResult,
}));

vi.mock('@infra/hooks/useUpdateSala', () => ({
  useUpdateSala: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('@infra/hooks/useDeleteSala', () => ({
  useDeleteSala: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('@infra/hooks/useActiveCitasBySala', () => ({
  useActiveCitasBySala: () => ({ check: vi.fn().mockResolvedValue(0) }),
}));

vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
  ToastProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('@infra/components/ui/domain/modals/CentroModal', () => ({
  CentroModal: ({ open, mode }: { open: boolean; mode: string }) =>
    open ? <div data-testid="centro-modal">{`centro-modal:${mode}`}</div> : null,
}));

vi.mock('@infra/components/ui/domain/modals/SalaModal', () => ({
  SalaModal: ({ open, mode }: { open: boolean; mode: string }) =>
    open ? <div data-testid="sala-modal">{`sala-modal:${mode}`}</div> : null,
}));

// ── i18n ──────────────────────────────────────────────────────────────────────

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['dashboard', 'common'],
  defaultNS: 'dashboard',
  resources: { en: { dashboard: enDashboard, common: enCommon } },
  interpolation: { escapeValue: false },
});

import { CentrosPage } from '@infra/pages/CentrosPage/CentrosPage';

function Wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={testI18n}>
        <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

function renderPage() {
  return render(<CentrosPage />, { wrapper: Wrapper });
}

const centreList = () => screen.getByRole('list', { name: 'Centres list' });
const listedNames = () =>
  within(centreList())
    .getAllByRole('button')
    .map((b) => (/Studio Suksai (Madrid|Málaga|Sevilla)/.exec(b.textContent) ?? [])[1]);
const tab = (name: RegExp) =>
  within(screen.getByRole('group', { name: 'Filter centres' })).getByRole('button', { name });
const bannerTitle = () => screen.getByRole('region', { name: /^Studio Suksai/ });

beforeEach(() => {
  mockRoles = ['superadmin'];
  pageResult = makeCentrosPageResult([MADRID, MALAGA, SEVILLA], STATS, {
    networkKPIs: makeNetworkKPIs({ centrosTotales: 3, centrosActivos: 3, salasTotales: 8 }),
  });
  detailResult = makeCentroDetailResult([LOTUS, ORCHID]);
});

afterEach(() => {
  vi.useRealTimers();
});

// ── RBAC ──────────────────────────────────────────────────────────────────────

describe('CentrosPage — superadmin', () => {
  it('shows «New centre» and no «Read only» chip', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /new centre/i })).toBeInTheDocument();
    expect(screen.queryByText('Read only')).not.toBeInTheDocument();
  });

  it('«New centre» opens the CentroModal in create mode', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /new centre/i }));
    expect(screen.getByTestId('centro-modal')).toHaveTextContent('centro-modal:create');
  });

  it('«Add centre» in the list opens the CentroModal in create mode', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /add centre/i }));
    expect(screen.getByTestId('centro-modal')).toHaveTextContent('centro-modal:create');
  });

  it('shows «Revenue today» in euros', () => {
    renderPage();
    const kpis = screen.getByLabelText("Today's centre indicators");
    expect(within(kpis).getByText('Revenue today')).toBeInTheDocument();
    expect(within(kpis).getByText('€120')).toBeInTheDocument();
  });

  it('shows edit centre, add room and the sala menus', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Edit centre Suksai Madrid' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add room/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /more options for lotus/i })).toBeInTheDocument();
  });

  it('a user that is both superadmin and recepcionista can manage (role union)', () => {
    mockRoles = ['recepcionista', 'superadmin'];
    renderPage();
    expect(screen.getByRole('button', { name: /new centre/i })).toBeInTheDocument();
  });
});

describe('CentrosPage — recepcionista (read only)', () => {
  beforeEach(() => {
    mockRoles = ['recepcionista'];
  });

  it('shows the «Read only» chip with its explanation', () => {
    renderPage();
    const chip = screen.getByText('Read only');
    expect(chip.closest('[title]')).toHaveAttribute(
      'title',
      'Your role can view centres and their rooms, but not change them',
    );
  });

  it('does not show «New centre» nor «Add centre»', () => {
    renderPage();
    expect(screen.queryByRole('button', { name: /new centre/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add centre/i })).not.toBeInTheDocument();
  });

  it('does not show revenue, but shows the other mini KPIs', () => {
    renderPage();
    const kpis = screen.getByLabelText("Today's centre indicators");
    expect(within(kpis).queryByText('Revenue today')).not.toBeInTheDocument();
    expect(within(kpis).getByText('Sessions today')).toBeInTheDocument();
    expect(within(kpis).getByText('Occupancy')).toBeInTheDocument();
  });

  it('has no edit centre, add room or sala menu buttons', () => {
    renderPage();
    expect(screen.queryByRole('button', { name: /edit centre/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add room/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /more options for/i })).not.toBeInTheDocument();
  });

  it('has no add room button in the list view either', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(screen.getByRole('table', { name: 'Rooms of Suksai Madrid' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add room/i })).not.toBeInTheDocument();
  });

  it('shows «No rooms» for a centre without salas', () => {
    detailResult = makeCentroDetailResult([]);
    renderPage();
    expect(screen.getByText('No rooms')).toBeInTheDocument();
  });
});

// ── Header & KPIs ─────────────────────────────────────────────────────────────

describe('CentrosPage — header and network KPIs', () => {
  it('summarises studios and rooms in the eyebrow', () => {
    renderPage();
    expect(screen.getByText('Suksai network · 3 studios · 8 rooms')).toBeInTheDocument();
  });

  it('breaks total rooms down per studio', () => {
    pageResult = {
      ...pageResult,
      networkKPIs: makeNetworkKPIs({
        salasPorCentro: [
          { centroId: 1, count: 3 },
          { centroId: 2, count: 2 },
        ],
      }),
    };
    renderPage();
    expect(screen.getByText('3 + 2 per studio')).toBeInTheDocument();
  });

  it('shows occupancy as slots, not appointments', () => {
    renderPage();
    expect(screen.getByText('4 of 46 slots')).toBeInTheDocument();
  });
});

// ── Toolbar ───────────────────────────────────────────────────────────────────

describe('CentrosPage — tabs', () => {
  it('«All» is pressed by default and lists every centre', () => {
    renderPage();
    expect(tab(/^all/i)).toHaveAttribute('aria-pressed', 'true');
    expect(listedNames()).toEqual(['Madrid', 'Málaga', 'Sevilla']);
  });

  it('announces the counter of each tab', () => {
    renderPage();
    // jsdom's name computation inserts a space before the visually-hidden
    // counter («All , 3 centres»); the assertion tolerates it.
    expect(tab(/^all/i)).toHaveAccessibleName(/^All\s?, 3 centres$/);
    expect(tab(/open today/i)).toHaveAccessibleName(/^Open today\s?, 2 centres$/);
    expect(tab(/couples suite/i)).toHaveAccessibleName(/^With couples suite\s?, 1 centre$/);
    expect(tab(/incidents/i)).toHaveAccessibleName(/^With incidents\s?, 1 centre$/);
  });

  it('«Open today» hides centres closed today', () => {
    renderPage();
    fireEvent.click(tab(/open today/i));
    expect(tab(/open today/i)).toHaveAttribute('aria-pressed', 'true');
    expect(listedNames()).toEqual(['Madrid', 'Sevilla']);
  });

  it('«With couples suite» keeps centres with an active double room', () => {
    renderPage();
    fireEvent.click(tab(/couples suite/i));
    expect(listedNames()).toEqual(['Madrid']);
  });

  it('«With incidents» keeps centres with inactive rooms', () => {
    renderPage();
    fireEvent.click(tab(/incidents/i));
    expect(listedNames()).toEqual(['Málaga']);
  });

  it('the selected centre follows the filter when it is hidden', () => {
    renderPage();
    fireEvent.click(tab(/incidents/i));
    expect(bannerTitle()).toHaveAccessibleName('Studio Suksai Málaga');
  });
});

describe('CentrosPage — search, city and sort', () => {
  it('searches by address', () => {
    renderPage();
    fireEvent.change(screen.getByRole('searchbox', { name: /search centre/i }), {
      target: { value: 'betis' },
    });
    expect(listedNames()).toEqual(['Sevilla']);
  });

  it('search updates the tab counters', () => {
    renderPage();
    fireEvent.change(screen.getByRole('searchbox', { name: /search centre/i }), {
      target: { value: 'malaga' },
    });
    expect(tab(/^all/i)).toHaveAccessibleName(/^All\s?, 1 centre$/);
  });

  it('«/» focuses the search box', () => {
    renderPage();
    fireEvent.keyDown(document, { key: '/' });
    expect(screen.getByRole('searchbox', { name: /search centre/i })).toHaveFocus();
  });

  it('filters by city', () => {
    renderPage();
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by city' }), {
      target: { value: 'Sevilla' },
    });
    expect(listedNames()).toEqual(['Sevilla']);
  });

  it('sorts by occupancy, highest first', () => {
    renderPage();
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort centres' }), {
      target: { value: 'ocupacionDesc' },
    });
    expect(listedNames()).toEqual(['Málaga', 'Madrid', 'Sevilla']);
  });

  it('sorts by rooms, most first', () => {
    renderPage();
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort centres' }), {
      target: { value: 'salasDesc' },
    });
    expect(listedNames()).toEqual(['Sevilla', 'Madrid', 'Málaga']);
  });

  it('shows «No centre matches» with «Clear filters» that restores the list', () => {
    renderPage();
    fireEvent.change(screen.getByRole('searchbox', { name: /search centre/i }), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText('No centre matches the filters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(listedNames()).toEqual(['Madrid', 'Málaga', 'Sevilla']);
    expect(screen.getByRole('searchbox', { name: /search centre/i })).toHaveValue('');
  });
});

// ── Selection & banner ────────────────────────────────────────────────────────

describe('CentrosPage — selection and banner', () => {
  it('selects the first centre by default', () => {
    renderPage();
    expect(within(centreList()).getAllByRole('button')[0]).toHaveAttribute('aria-pressed', 'true');
    expect(bannerTitle()).toHaveAccessibleName('Studio Suksai Madrid');
  });

  it('marks the oldest centre as founding studio', () => {
    renderPage();
    expect(screen.getByText('Founding studio · since 2020')).toBeInTheDocument();
  });

  it('shows «Open now» and the shared opening hours', () => {
    renderPage();
    expect(within(bannerTitle()).getByText('Open now')).toBeInTheDocument();
    expect(within(bannerTitle()).getByText('Mon–Sat · 10:00–21:30')).toBeInTheDocument();
  });

  it('selecting another centre shows it, closed and as a network studio', () => {
    renderPage();
    fireEvent.click(within(centreList()).getAllByRole('button')[1]);
    expect(bannerTitle()).toHaveAccessibleName('Studio Suksai Málaga');
    expect(within(bannerTitle()).getByText('Closed')).toBeInTheDocument();
    expect(screen.getByText('Network studio · since 2023')).toBeInTheDocument();
  });
});

// ── Sala views ────────────────────────────────────────────────────────────────

describe('CentrosPage — sala views', () => {
  it('grid view is the default and shows each sala card', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute('aria-pressed', 'true');
    const lotus = screen.getByRole('article', { name: 'Lotus' });
    expect(within(lotus).getByText('Aromaterapia · 2 places')).toBeInTheDocument();
    expect(within(lotus).getByText('RM · 01')).toBeInTheDocument();
    expect(within(lotus).getByText('2 / 23 slots')).toBeInTheDocument();
  });

  it('labels an inactive sala «Inactive» and a running one «In session»', () => {
    detailResult = makeCentroDetailResult([LOTUS, ORCHID], {
      salaSlots: new Map([
        [10, makeDaySlots(10, 3, { enSesion: true })],
        [11, makeDaySlots(11, 0)],
      ]),
    });
    renderPage();
    expect(
      within(screen.getByRole('article', { name: 'Lotus' })).getByText('In session'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('article', { name: 'Orchid' })).getByText('Inactive'),
    ).toBeInTheDocument();
  });

  it('list view renders a table of the salas', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    const table = screen.getByRole('table', { name: 'Rooms of Suksai Madrid' });
    expect(within(table).getByText('Lotus')).toBeInTheDocument();
    expect(within(table).getByText('Orchid')).toBeInTheDocument();
  });

  it('schedule view shows the «Now» line inside opening hours', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 7, 12, 0));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    const schedule = screen.getByRole('group', { name: "Today's slots per room" });
    expect(within(schedule).getByText('Now · 12:00')).toBeInTheDocument();
    expect(within(schedule).getByRole('img', { name: /^Lotus\./ })).toBeInTheDocument();
  });

  it('schedule view hides the «Now» line on Sunday', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 13, 12, 0));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    expect(screen.queryByText(/^Now · /)).not.toBeInTheDocument();
  });

  it('shows the detail error state when the salas fail to load', () => {
    detailResult = makeCentroDetailResult([], { isError: true });
    renderPage();
    expect(screen.getByText('Error loading rooms')).toBeInTheDocument();
  });

  it('a manager sees «Add room» instead of «No rooms» for an empty centre', () => {
    detailResult = makeCentroDetailResult([]);
    renderPage();
    expect(screen.queryByText('No rooms')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add room/i })).toBeInTheDocument();
  });
});

// ── Page states ───────────────────────────────────────────────────────────────

describe('CentrosPage — page states', () => {
  it('shows the error state when the network fails to load', () => {
    pageResult = makeCentrosPageResult([], new Map(), { isError: true });
    renderPage();
    expect(screen.getByText('Error loading centers')).toBeInTheDocument();
  });

  it('shows the empty state when there are no centres', () => {
    pageResult = makeCentrosPageResult([], new Map());
    renderPage();
    expect(screen.getByText('No centers registered')).toBeInTheDocument();
  });
});
