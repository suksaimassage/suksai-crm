/**
 * TerapeutasPage.test.tsx
 *
 * Tests for the TerapeutasPage component (Option B / Tabs refactor).
 * Strategy:
 *   - Data hooks (useTerapeutas, useTerapeutasFilter, useCentrosActivos,
 *     useActiveCentroStore) are mocked at module level.
 *   - The real Tabs component provides the page-level tab semantics under test.
 *   - WorkScheduleSection is stubbed (its own test file covers it) so the
 *     'horarios' tab is isolated from hook/QueryClient wiring.
 *   - TerapeutaModal is stubbed but reflects its mode/open props so we can assert
 *     the edit flow opens.
 *   - i18n uses the real es/terapeutas.json. fireEvent (no user-event dep).
 *   - No snapshot tests. No CSS assertions. Behaviour only.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider } from 'react-i18next';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esTerapeutas from '@infra/i18n/locales/es/terapeutas.json';
import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';

// ── Module-level mocks ─────────────────────────────────────────────────────────

// Stubbed schedule section — its own suite covers behaviour. Marker lets us
// assert the 'horarios' tab actually mounted it.
vi.mock('@infra/pages/TerapeutasPage/components/WorkScheduleSection', () => ({
  WorkScheduleSection: ({ centroId }: { centroId: number | null }) => (
    <div data-testid="schedule-section">schedule:{String(centroId)}</div>
  ),
}));

// TerapeutaModal stub reflects open/mode so the edit flow is observable.
vi.mock('@infra/components/ui/domain/modals/TerapeutaModal', () => ({
  TerapeutaModal: ({ mode }: { mode: string }) => (
    <div data-testid="terapeuta-modal">modal:{mode}</div>
  ),
}));

vi.mock('@infra/hooks/useTerapeutas', () => ({
  useTerapeutas: vi.fn(),
}));

vi.mock('@infra/hooks/useTerapeutasFilter', () => ({
  useTerapeutasFilter: vi.fn(),
}));

vi.mock('@infra/hooks/useCentrosActivos', () => ({
  useCentrosActivos: vi.fn(),
}));

vi.mock('@app/stores/useActiveCentroStore', () => ({
  useActiveCentroStore: vi.fn(),
}));

// The browser download (Blob + anchor) is a DOM side effect; the CSV content is
// built by the real pure serializer and asserted through this spy.
vi.mock('@infra/utils/csv.download', () => ({
  downloadCsv: vi.fn(),
}));

// ── Imports after mocks ────────────────────────────────────────────────────────

import { useTerapeutas } from '@infra/hooks/useTerapeutas';
import { useTerapeutasFilter } from '@infra/hooks/useTerapeutasFilter';
import { useCentrosActivos } from '@infra/hooks/useCentrosActivos';
import { useActiveCentroStore } from '@app/stores/useActiveCentroStore';
import { downloadCsv } from '@infra/utils/csv.download';
import { TerapeutasPage } from '@infra/pages/TerapeutasPage/TerapeutasPage';

// ── i18next test instance ──────────────────────────────────────────────────────

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['terapeutas'],
  defaultNS: 'terapeutas',
  resources: { es: { terapeutas: esTerapeutas } },
  interpolation: { escapeValue: false },
});

// ── Wrapper ────────────────────────────────────────────────────────────────────

interface IWrapperProps {
  readonly children: ReactNode;
}

const Wrapper = ({ children }: IWrapperProps) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

// ── Aggregate fixture factory ──────────────────────────────────────────────────

let _uid = 1;

function makeAggregate(overrides: Partial<ITerapeutaAggregate> = {}): ITerapeutaAggregate {
  const id = _uid++;
  return {
    usuarioId: id,
    nombre: `Terapeuta ${id}`,
    apellidos: '',
    email: '',
    telefono: null,
    activo: true,
    createdAt: new Date('2023-01-01'),
    estadoActual: 'disponible',
    salaActual: null,
    proximaCita: null,
    proximaCitaSala: null,
    horariosSemanales: [],
    totalHorasSemana: 0,
    sesionesEstaSemana: 2,
    ingresosSemana: 120,
    valoracionMedia: null,
    especialidades: [],
    roles: ['masajista'],
    servicioMasRealizado: null,
    ...overrides,
  };
}

let agg1: ITerapeutaAggregate;
let agg2: ITerapeutaAggregate;

// ── Default mock return values ─────────────────────────────────────────────────

const defaultFilterState = {
  tab: 'todos' as const,
  search: '',
  especialidad: null,
  sort: 'nombre_asc' as const,
};

function setupMocks(
  overrides: {
    data?: readonly ITerapeutaAggregate[];
    isLoading?: boolean;
    isError?: boolean;
    filtered?: readonly ITerapeutaAggregate[];
    isDirty?: boolean;
    setTab?: () => void;
    setSearch?: () => void;
  } = {},
) {
  const data = overrides.data ?? [agg1, agg2];
  const filtered = overrides.filtered ?? data;

  vi.mocked(useCentrosActivos).mockReturnValue({
    data: [{ id: 10, nombre: 'Centro Test' }],
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useCentrosActivos>);

  vi.mocked(useActiveCentroStore).mockReturnValue({
    centroId: 10,
    setCentroId: vi.fn(),
    clearCentroId: vi.fn(),
  });

  vi.mocked(useTerapeutas).mockReturnValue({
    data,
    isLoading: overrides.isLoading ?? false,
    isError: overrides.isError ?? false,
    refetch: vi.fn(),
  });

  vi.mocked(useTerapeutasFilter).mockReturnValue({
    filtered,
    filterState: defaultFilterState,
    setTab: overrides.setTab ?? vi.fn(),
    setSearch: overrides.setSearch ?? vi.fn(),
    setEspecialidad: vi.fn(),
    setSort: vi.fn(),
    clearFilters: vi.fn(),
    isDirty: overrides.isDirty ?? false,
    counts: {
      todos: data.length,
      en_sala: data.filter((a) => a.estadoActual === 'en_sala').length,
      disponibles: data.filter((a) => a.estadoActual === 'disponible').length,
      descanso: data.filter((a) => a.estadoActual === 'descanso' || a.estadoActual === 'ausente')
        .length,
      inactivos: data.filter((a) => a.estadoActual === 'inactivo').length,
    },
    allEspecialidades: [],
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  _uid = 1;
  agg1 = makeAggregate({ estadoActual: 'disponible', nombre: 'Ana García' });
  agg2 = makeAggregate({ estadoActual: 'en_sala', nombre: 'Bruno Díaz' });
  setupMocks();
});

// ── Page header ────────────────────────────────────────────────────────────────

describe('TerapeutasPage — page header', () => {
  it('renders the page title from i18n', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Terapeutas');
  });

  it('renders the add-therapist action button', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByRole('button', { name: /Nuevo terapeuta/i })).toBeInTheDocument();
  });
});

// ── Page-level tabs (Directorio / Horarios) ──────────────────────────────────

describe('TerapeutasPage — page-level tabs', () => {
  it('renders a tablist with exactly two page tabs', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  it('renders the Directorio and Horarios tab labels', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByRole('tab', { name: /Directorio/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Horarios/i })).toBeInTheDocument();
  });

  it('Directorio is the active tab on first paint', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    const directorio = screen.getByRole('tab', { name: /Directorio/i });
    expect(directorio).toHaveAttribute('aria-selected', 'true');
  });

  it('does NOT mount the schedule section while Directorio is active (destroyOnHide)', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.queryByTestId('schedule-section')).not.toBeInTheDocument();
  });

  it('mounts the schedule section and passes the active centroId when Horarios is selected', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('tab', { name: /Horarios/i }));

    const section = screen.getByTestId('schedule-section');
    expect(section).toBeInTheDocument();
    expect(section).toHaveTextContent('schedule:10');
    expect(screen.getByRole('tab', { name: /Horarios/i })).toHaveAttribute('aria-selected', 'true');
  });
});

// ── Status filters (NOT a tab layer) ─────────────────────────────────────────

describe('TerapeutasPage — status filters', () => {
  it('exposes the status filters as a group, not a second tablist', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    // Exactly ONE tablist (the page tabs). The status filters are a group.
    expect(screen.getAllByRole('tablist')).toHaveLength(1);
    expect(
      screen.getByRole('group', { name: esTerapeutas.toolbar.statusFilter }),
    ).toBeInTheDocument();
  });

  it('renders status filters as aria-pressed toggle buttons (not role=tab)', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    const group = screen.getByRole('group', { name: esTerapeutas.toolbar.statusFilter });
    const toggles = within(group).getAllByRole('button');
    expect(toggles).toHaveLength(5);
    // Active "Todos" filter is pressed; the rest are not.
    const todos = within(group).getByRole('button', { name: /Todos/i });
    expect(todos).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls setTab when a status filter is clicked', () => {
    const setTab = vi.fn();
    setupMocks({ setTab });
    render(<TerapeutasPage />, { wrapper: Wrapper });

    const group = screen.getByRole('group', { name: esTerapeutas.toolbar.statusFilter });
    fireEvent.click(within(group).getByRole('button', { name: /En sala/i }));
    expect(setTab).toHaveBeenCalledWith('en_sala');
  });
});

// ── Loading skeleton ───────────────────────────────────────────────────────────

describe('TerapeutasPage — loading state', () => {
  it('renders the skeleton as a status and marks the Directorio section aria-busy', () => {
    setupMocks({ isLoading: true, data: [], filtered: [] });
    render(<TerapeutasPage />, { wrapper: Wrapper });

    expect(screen.getByRole('status', { name: esTerapeutas.page.loading })).toBeInTheDocument();
    const directorio = screen.getByRole('region', { name: esTerapeutas.directorio.title });
    expect(directorio).toHaveAttribute('aria-busy', 'true');
    // No cards and no «Sumar una nueva mano» band while loading.
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: esTerapeutas.card.add_label }),
    ).not.toBeInTheDocument();
  });

  it('skeleton grid aria-label uses the i18n loading key', () => {
    setupMocks({ isLoading: true, data: [], filtered: [] });
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.queryByLabelText(esTerapeutas.page.loading)).toBeInTheDocument();
  });
});

// ── Error state ────────────────────────────────────────────────────────────────

describe('TerapeutasPage — error state', () => {
  it('renders error state when isError=true', () => {
    setupMocks({ isError: true, data: [], filtered: [] });
    render(<TerapeutasPage />, { wrapper: Wrapper });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(esTerapeutas.error.title)).toBeInTheDocument();
  });

  it('renders retry button in error state', () => {
    setupMocks({ isError: true, data: [], filtered: [] });
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
  });

  it('calls refetch when retry button is clicked', () => {
    const refetchMock = vi.fn();
    setupMocks({ isError: true, data: [], filtered: [] });
    vi.mocked(useTerapeutas).mockReturnValue({
      data: [],
      isLoading: false,
      isError: true,
      refetch: refetchMock,
    });

    render(<TerapeutasPage />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));
    expect(refetchMock).toHaveBeenCalledOnce();
  });
});

// ── Empty state ────────────────────────────────────────────────────────────────

describe('TerapeutasPage — empty state', () => {
  it('renders empty state when no data and not loading/error', () => {
    setupMocks({ data: [], filtered: [] });
    render(<TerapeutasPage />, { wrapper: Wrapper });

    expect(screen.getByText(esTerapeutas.empty.title)).toBeInTheDocument();
    expect(screen.getByText(esTerapeutas.empty.description)).toBeInTheDocument();
  });

  it('renders filtered-empty state when isDirty=true and no results', () => {
    setupMocks({ data: [agg1, agg2], filtered: [], isDirty: true });
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByText(esTerapeutas.empty_filtered.title)).toBeInTheDocument();
  });
});

// ── Card grid ──────────────────────────────────────────────────────────────────

describe('TerapeutasPage — card grid', () => {
  it('exposes the card grid as a labelled list with one card per therapist', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    const list = screen.getByRole('list', { name: esTerapeutas.directorio.listLabel });
    expect(within(list).getAllByRole('article')).toHaveLength(2);
  });

  it('renders the «Directorio» heading with role chips and the result summary', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(
      screen.getByRole('heading', { name: esTerapeutas.directorio.title }),
    ).toBeInTheDocument();
    expect(screen.getByText('2 masajistas')).toBeInTheDocument();
    expect(screen.getByText('2 terapeutas · orden: Nombre · A–Z')).toBeInTheDocument();
  });

  it('switches to the list view and back (aria-pressed toggle)', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    // The toggle is `display:none` below md and shown by a min-width media query;
    // jsdom does not evaluate @media, so it is queried with `hidden: true`.
    const toggle = screen.getByRole('group', {
      name: esTerapeutas.directorio.view.label,
      hidden: true,
    });
    const gridBtn = within(toggle).getByRole('button', {
      name: esTerapeutas.directorio.view.grid,
      hidden: true,
    });
    const listBtn = within(toggle).getByRole('button', {
      name: esTerapeutas.directorio.view.list,
      hidden: true,
    });
    expect(gridBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(listBtn);
    expect(listBtn).toHaveAttribute('aria-pressed', 'true');
    // List view: compact rows (still one labelled article each) without the
    // card's L–D week list.
    const list = screen.getByRole('list', { name: esTerapeutas.directorio.listLabel });
    expect(within(list).getByRole('article', { name: 'Ana García' })).toBeInTheDocument();
    expect(within(list).getByRole('article', { name: 'Bruno Díaz' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: esTerapeutas.card.semana_aria })).toBeNull();

    fireEvent.click(gridBtn);
    expect(gridBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('list', { name: esTerapeutas.card.semana_aria })).toHaveLength(2);
  });

  it('the «Sumar una nueva mano» band opens the create modal', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: esTerapeutas.card.add_label }));
    expect(screen.getByTestId('terapeuta-modal')).toHaveTextContent('modal:create');
  });

  it('renders one card article per aggregate', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    const articles = screen.getAllByRole('article');
    expect(articles.length).toBeGreaterThanOrEqual(2);
  });

  it('renders therapist names in cards', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByText('Ana García')).toBeInTheDocument();
    expect(screen.getByText('Bruno Díaz')).toBeInTheDocument();
  });
});

// ── Card actions → page wiring ────────────────────────────────────────────────

describe('TerapeutasPage — card actions wiring', () => {
  it('switches to the Horarios tab when a card "Horario de trabajo" entry is selected', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });

    // Open the first card's actions menu.
    const triggers = screen.getAllByRole('button', { name: /Acciones de/i });
    fireEvent.click(triggers[0]);

    // Select "Horario de trabajo".
    fireEvent.click(screen.getByRole('menuitem', { name: esTerapeutas.card.menu.horario }));

    // The page must now show the schedule tab content.
    expect(screen.getByTestId('schedule-section')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Horarios/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('opens the edit modal when a card "Editar" entry is selected', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.queryByTestId('terapeuta-modal')).not.toBeInTheDocument();

    const triggers = screen.getAllByRole('button', { name: /Acciones de/i });
    fireEvent.click(triggers[0]);
    fireEvent.click(screen.getByRole('menuitem', { name: esTerapeutas.card.menu.editar }));

    const modal = screen.getByTestId('terapeuta-modal');
    expect(modal).toHaveTextContent('modal:edit');
  });
});

// ── Create modal ────────────────────────────────────────────────────────────

describe('TerapeutasPage — create modal', () => {
  it('opens the create modal when the header add button is clicked', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.queryByTestId('terapeuta-modal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Nuevo terapeuta/i }));
    expect(screen.getByTestId('terapeuta-modal')).toHaveTextContent('modal:create');
  });
});

// ── Search toolbar ─────────────────────────────────────────────────────────────

describe('TerapeutasPage — search toolbar', () => {
  it('renders the search input with its accessible name and the «/» shortcut', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    const search = screen.getByRole('searchbox', { name: esTerapeutas.toolbar.search_aria });
    expect(search).toHaveAttribute('placeholder', esTerapeutas.toolbar.search_placeholder);
    expect(search).toHaveAttribute('aria-keyshortcuts', '/');
  });

  it('pressing «/» outside a field focuses the search', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    const search = screen.getByRole('searchbox');
    expect(search).not.toHaveFocus();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(search).toHaveFocus();
  });

  it('«/» with a modifier (Ctrl+/) does not move focus', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    fireEvent.keyDown(document.body, { key: '/', ctrlKey: true });
    expect(screen.getByRole('searchbox')).not.toHaveFocus();
  });

  it('«/» is disabled while a modal is open', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: /Nuevo terapeuta/i }));
    fireEvent.keyDown(document.body, { key: '/' });
    expect(screen.getByRole('searchbox')).not.toHaveFocus();
  });

  it('calls setSearch on input change', () => {
    const setSearch = vi.fn();
    setupMocks({ setSearch });
    render(<TerapeutasPage />, { wrapper: Wrapper });

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Ana' } });
    expect(setSearch).toHaveBeenCalled();
  });
});

// ── KPI strip ──────────────────────────────────────────────────────────────────

describe('TerapeutasPage — KPI strip', () => {
  it('renders the KPI region', () => {
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByRole('region', { name: esTerapeutas.kpi.groupLabel })).toBeInTheDocument();
  });

  it('shows the active-team KPI computed from the loaded team', () => {
    setupMocks({
      data: [agg1, agg2, makeAggregate({ activo: false, estadoActual: 'inactivo' })],
    });
    render(<TerapeutasPage />, { wrapper: Wrapper });
    const region = screen.getByRole('region', { name: esTerapeutas.kpi.groupLabel });
    expect(within(region).getByText(esTerapeutas.kpi.equipo_activo)).toBeInTheDocument();
    expect(within(region).getByText('2 de 3 terapeutas activos')).toBeInTheDocument();
  });
});

// ── Export (CSV) ─────────────────────────────────────────────────────────────

describe('TerapeutasPage — export', () => {
  it('downloads the FILTERED list as a dated CSV', () => {
    setupMocks({ data: [agg1, agg2], filtered: [agg1] });
    render(<TerapeutasPage />, { wrapper: Wrapper });

    // Exportar lives in a slot hidden below md via a min-width media query that
    // jsdom does not evaluate → `hidden: true`.
    fireEvent.click(screen.getByRole('button', { name: /Exportar/, hidden: true }));

    expect(downloadCsv).toHaveBeenCalledOnce();
    const [filename, csv] = vi.mocked(downloadCsv).mock.calls[0] ?? ['', ''];
    expect(filename).toMatch(/^terapeutas-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(csv).toContain('Ana García');
    expect(csv).not.toContain('Bruno Díaz');
    // Translated headers + centro name + ES decimal comma.
    expect(csv).toContain('Nombre;Apellidos;Rol;Estado;Centro');
    expect(csv).toContain('Centro Test');
    expect(csv).toContain('"120,00"');
  });

  it('disables Exportar when the filtered list is empty', () => {
    setupMocks({ data: [agg1], filtered: [] });
    render(<TerapeutasPage />, { wrapper: Wrapper });
    expect(screen.getByRole('button', { name: /Exportar/, hidden: true })).toBeDisabled();
  });
});
