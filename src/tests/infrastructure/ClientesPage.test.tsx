/**
 * ClientesPage.test.tsx — integration tests of the redesigned client list
 * (Fase 3): header + KPI, segment chips with counts, client-side search / sort /
 * pagination (10 per page), list ↔ grid view, CSV export, list states and the
 * detail panel (sheet below xl, docked ≥ xl).
 *
 * Mocking strategy:
 *   - `useClientes` / `useClienteDetalle` are mocked so the page receives a
 *     controlled row set (the list logic itself is real).
 *   - `downloadCsv` is mocked (DOM download) — `buildClientesCsv` is real.
 *   - TanStack Router `useNavigate` is stubbed; `window.matchMedia` is
 *     overridden per test to drive the viewport (mobile / wide).
 *
 * [TESTABILITY GAP] @testing-library/user-event is not installed — fireEvent
 * is used. The search is debounced (150 ms), so assertions after typing wait
 * with `findBy*` / `waitFor`.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { lightTheme } from '@infra/styles/themes/light.theme';
import { ToastProvider } from '@infra/components/ui/common/Toast';
import enClientes from '@infra/i18n/locales/en/clientes.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import { MOCK_LUCIA_DETALLE } from '@infra/pages/ClientesPage/Clientes.fixtures';
import type { IClienteTableRow, IClientesKPIData } from '@infra/pages/ClientesPage/Clientes.types';
import type { IUseClientesResult } from '@infra/hooks/useClientes';
import type { IUseClienteDetalleResult } from '@infra/hooks/useClienteDetalle';
import type { TClienteId } from '@domain/types';

// ── Module-level mocks ────────────────────────────────────────────────────────

const mockNavigate = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
  useSearch: () => ({}),
  useParams: () => ({}),
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@app/stores/useThemeStore', () => ({
  useIsDark: vi.fn(() => false),
  useThemeActions: vi.fn(() => ({ toggleTheme: vi.fn(), setTheme: vi.fn() })),
}));

vi.mock('@infra/hooks/useClientes', () => ({ useClientes: vi.fn() }));
vi.mock('@infra/hooks/useClienteDetalle', () => ({ useClienteDetalle: vi.fn() }));
vi.mock('@infra/utils/csv.download', () => ({ downloadCsv: vi.fn() }));

vi.mock('@infra/i18n/namespace-loader', () => ({
  loadNamespaces: vi.fn(() => Promise.resolve()),
  loadNamespace: vi.fn(() => Promise.resolve()),
}));

import { useClientes } from '@infra/hooks/useClientes';
import { useClienteDetalle } from '@infra/hooks/useClienteDetalle';
import { downloadCsv } from '@infra/utils/csv.download';
import { useUserStore } from '@app/stores/useUserStore';
import { ClientesPage } from '@infra/pages/ClientesPage/ClientesPage';

// ── i18n ──────────────────────────────────────────────────────────────────────

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['clientes', 'common'],
  defaultNS: 'clientes',
  resources: { en: { clientes: enClientes, common: enCommon } },
  interpolation: { escapeValue: false },
});

function Wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={testI18n}>
        <StyledThemeProvider theme={lightTheme}>
          <ToastProvider>{children}</ToastProvider>
        </StyledThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

// ── Fixtures ──────────────────────────────────────────────────────────────────

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number): Date => new Date(Date.now() - days * DAY_MS);

const makeRow = (id: number, overrides: Partial<IClienteTableRow> = {}): IClienteTableRow => ({
  clienteId: id,
  nombreCompleto: `Cliente ${String(id).padStart(2, '0')}`,
  telefono: `+34 600 000 ${String(id).padStart(3, '0')}`,
  email: `cliente${String(id)}@example.com`,
  segmento: 'activo',
  activo: true,
  ultimaVisita: daysAgo(id),
  ritualFavorito: 'Tradicional Tailandés',
  duracionRitual: null,
  frecuenciaVisitas: 1,
  gastoAnual: 100 + id,
  totalVisitasAnio: 4,
  proximaCita: null,
  createdAt: daysAgo(400),
  ...overrides,
});

/**
 * 23 clients: 1 VIP (Lucía), 1 at risk (Óscar), 1 deactivated (Diego), 20 active.
 * «All» (activo = true) therefore lists 22 → 3 pages of 10.
 */
const ROWS: readonly IClienteTableRow[] = [
  makeRow(1, {
    nombreCompleto: 'Lucía Ramos',
    segmento: 'vip',
    email: 'lucia.ramos@email.com',
    telefono: '+34 611 234 567',
    gastoAnual: 1900,
  }),
  makeRow(2, { nombreCompleto: 'Diego Romero', segmento: 'inactivo', activo: false }),
  makeRow(3, { nombreCompleto: 'Óscar Núñez', segmento: 'en_riesgo' }),
  ...Array.from({ length: 20 }, (_, i) => makeRow(i + 4)),
];

const KPI: IClientesKPIData = {
  totalClientes: 22,
  nuevos30Dias: 3,
  nuevosPctTotal: 14,
  inactivos: 1,
  recurrenciaPct: 40,
  gastoMedioCliente: 180,
};

const mockRefetch = vi.fn();

const clientesResult = (overrides: Partial<IUseClientesResult> = {}): IUseClientesResult => ({
  rows: ROWS,
  kpi: KPI,
  isLoading: false,
  isError: false,
  refetch: mockRefetch,
  ...overrides,
});

const detalleFor = (id: TClienteId | null): IUseClienteDetalleResult => ({
  detalle:
    id === null
      ? null
      : {
          ...MOCK_LUCIA_DETALLE,
          cliente: { ...MOCK_LUCIA_DETALLE.cliente, id },
        },
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
});

// ── Viewport ──────────────────────────────────────────────────────────────────

type TViewport = 'tablet' | 'mobile' | 'wide';

const setViewport = (viewport: TViewport): void => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string): MediaQueryList => ({
      matches:
        (viewport === 'mobile' && query.includes('max-width')) ||
        (viewport === 'wide' && query.includes('min-width')),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
};

const originalMatchMedia = window.matchMedia;

// ── Helpers ───────────────────────────────────────────────────────────────────

const renderPage = () => render(<ClientesPage />, { wrapper: Wrapper });

const rowButtons = (): HTMLElement[] =>
  screen.queryAllByRole('button', { name: /^View details of /i });

const rowNames = (): string[] =>
  rowButtons().map((b) => (b.getAttribute('aria-label') ?? '').replace('View details of ', ''));

const chipGroup = (): HTMLElement => screen.getByRole('group', { name: 'Filter by segment' });

const chip = (name: RegExp): HTMLElement => within(chipGroup()).getByRole('button', { name });

const searchBox = (): HTMLElement => screen.getByRole('searchbox', { name: 'Client search' });

const rangeText = (): string => screen.getByText(/^Showing \d+–\d+ of \d+ clients?$/).textContent;

beforeEach(() => {
  vi.clearAllMocks();
  setViewport('tablet');
  vi.mocked(useClientes).mockReturnValue(clientesResult());
  vi.mocked(useClienteDetalle).mockImplementation(detalleFor);
  useUserStore.setState({
    user: {
      id: 1,
      nombre: 'Test Admin',
      apellidos: '',
      email: 'admin@test.com',
      roles: ['superadmin'],
      isActive: true,
      centroPrincipalNombre: null,
    },
    status: 'authenticated',
    expiresAt: Date.now() + 3_600_000,
  });
});

afterEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: originalMatchMedia,
  });
});

// ── Header + KPI ──────────────────────────────────────────────────────────────

describe('ClientesPage — header and KPI', () => {
  it('renders the title and the KPI-driven summary', () => {
    renderPage();
    expect(screen.getByText('Clients.')).toBeInTheDocument();
    expect(screen.getByText('22 clients · 3 new in the last 30 days')).toBeInTheDocument();
  });

  it('renders the 4 KPI cards', () => {
    renderPage();
    expect(screen.getByText('Total Clients')).toBeInTheDocument();
    expect(screen.getByText('New (30 days)')).toBeInTheDocument();
    expect(screen.getByText('Recurrence')).toBeInTheDocument();
    expect(screen.getByText('Avg. Spend')).toBeInTheDocument();
  });

  it('calls useClientes with no arguments', () => {
    renderPage();
    expect(useClientes).toHaveBeenCalledWith();
  });
});

// ── Segment chips ─────────────────────────────────────────────────────────────

describe('ClientesPage — segment chips', () => {
  it('renders the 6 chips; «All» is pressed initially', () => {
    renderPage();
    expect(within(chipGroup()).getAllByRole('button')).toHaveLength(6);
    expect(chip(/^All/)).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^VIP/)).toHaveAttribute('aria-pressed', 'false');
  });

  it('announces the per-segment counts computed over all rows', () => {
    renderPage();
    // jsdom's accessible-name algorithm inserts a space before the visually
    // hidden suffix («All , 22 clients»); \s* tolerates that artefact.
    expect(chip(/^All/)).toHaveAccessibleName(/^All\s*, 22 clients$/);
    expect(chip(/^VIP/)).toHaveAccessibleName(/^VIP\s*, 1 client$/);
    expect(chip(/^Active/)).toHaveAccessibleName(/^Active\s*, 20 clients$/);
    expect(chip(/^At risk/)).toHaveAccessibleName(/^At risk\s*, 1 client$/);
    expect(chip(/^Inactive/)).toHaveAccessibleName(/^Inactive\s*, 1 client$/);
  });

  it('an empty segment shows no counter', () => {
    renderPage();
    expect(chip(/^New/)).toHaveAccessibleName('New');
  });

  it('«All» excludes clients deactivated in DB', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Clients per page'), { target: { value: '50' } });
    expect(rowButtons()).toHaveLength(22);
    expect(rowNames()).not.toContain('Diego Romero');
  });

  it('clicking a chip filters the list and moves aria-pressed', () => {
    renderPage();
    fireEvent.click(chip(/^VIP/));

    expect(chip(/^VIP/)).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^All/)).toHaveAttribute('aria-pressed', 'false');
    expect(rowNames()).toEqual(['Lucía Ramos']);
  });

  it('«Inactive» lists the deactivated client', () => {
    renderPage();
    fireEvent.click(chip(/^Inactive/));
    expect(rowNames()).toEqual(['Diego Romero']);
  });

  it('counts stay computed over all rows while a segment is active', () => {
    renderPage();
    fireEvent.click(chip(/^VIP/));
    expect(chip(/^All/)).toHaveAccessibleName(/^All\s*, 22 clients$/);
  });
});

// ── Search ────────────────────────────────────────────────────────────────────

describe('ClientesPage — search', () => {
  it('has a labelled search box bound to the «/» shortcut', () => {
    renderPage();
    expect(searchBox()).toHaveAttribute('aria-keyshortcuts', '/');
  });

  it('«/» focuses the search box', () => {
    renderPage();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(searchBox()).toHaveFocus();
  });

  it('filters by name, accent- and case-insensitive', async () => {
    renderPage();
    fireEvent.change(searchBox(), { target: { value: 'LUCIA' } });
    await waitFor(() => {
      expect(rowNames()).toEqual(['Lucía Ramos']);
    });
  });

  it('filters by phone digits', async () => {
    renderPage();
    fireEvent.change(searchBox(), { target: { value: '611 234' } });
    await waitFor(() => {
      expect(rowNames()).toEqual(['Lucía Ramos']);
    });
  });

  it('search combines with the active segment', async () => {
    renderPage();
    fireEvent.click(chip(/^At risk/));
    fireEvent.change(searchBox(), { target: { value: 'lucia' } });
    expect(await screen.findByText('No results')).toBeInTheDocument();
  });

  it('no matches → «No results»; «Clear filters» restores the full list', async () => {
    renderPage();
    fireEvent.click(chip(/^VIP/));
    fireEvent.change(searchBox(), { target: { value: 'zzzz-no-match' } });

    expect(await screen.findByText('No results')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => {
      expect(rowButtons()).toHaveLength(10);
    });
    expect(searchBox()).toHaveValue('');
    expect(chip(/^All/)).toHaveAttribute('aria-pressed', 'true');
  });
});

// ── Pagination ────────────────────────────────────────────────────────────────

describe('ClientesPage — pagination (10 per page)', () => {
  it('shows the first 10 rows and the range', () => {
    renderPage();
    expect(rowButtons()).toHaveLength(10);
    expect(rangeText()).toBe('Showing 1–10 of 22 clients');
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
  });

  it('«Previous page» is disabled on page 1', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  });

  it('«Next page» moves to page 2 with different rows', () => {
    renderPage();
    const firstPage = rowNames();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(rangeText()).toBe('Showing 11–20 of 22 clients');
    expect(rowNames()).toHaveLength(10);
    expect(rowNames().some((n) => firstPage.includes(n))).toBe(false);
  });

  it('a page button jumps to the last (partial) page; «Next page» is then disabled', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));

    expect(rowButtons()).toHaveLength(2);
    expect(rangeText()).toBe('Showing 21–22 of 22 clients');
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('changing the page size returns to page 1', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    fireEvent.change(screen.getByLabelText('Clients per page'), { target: { value: '25' } });

    expect(rowButtons()).toHaveLength(22);
    expect(rangeText()).toBe('Showing 1–22 of 22 clients');
  });

  it('changing the segment returns to page 1', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    fireEvent.click(chip(/^Active/));

    expect(rangeText()).toBe('Showing 1–10 of 20 clients');
  });
});

// ── Sort ──────────────────────────────────────────────────────────────────────

describe('ClientesPage — sort', () => {
  it('defaults to «Last visit» (most recent first)', () => {
    renderPage();
    expect(screen.getByLabelText('Sort by')).toHaveValue('ultimaVisita');
    expect(rowNames()[0]).toBe('Lucía Ramos');
    expect(screen.getByRole('columnheader', { name: /last visit/i })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
  });

  it('the sort selector reorders the rows (Name ascending)', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'nombre' } });

    expect(rowNames()[0]).toBe('Cliente 04');
    expect(screen.getByRole('columnheader', { name: /^client/i })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });

  it('clicking a sortable column header sorts by it', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Client' }));
    expect(screen.getByLabelText('Sort by')).toHaveValue('nombre');
  });
});

// ── View toggle ───────────────────────────────────────────────────────────────

describe('ClientesPage — list / grid view', () => {
  it('starts in list view (table)', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('grid view replaces the table with cards; list view brings it back', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));

    expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lucía Ramos/ })).toBeInTheDocument();
    expect(rangeText()).toBe('Showing 1–10 of 22 clients');

    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('mobile shows cards (no table, no view toggle) and a compact range', () => {
    setViewport('mobile');
    renderPage();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Grid view' })).not.toBeInTheDocument();
    expect(screen.getByText('1–10 of 22')).toBeInTheDocument();
  });
});

// ── Export ────────────────────────────────────────────────────────────────────

describe('ClientesPage — export CSV', () => {
  it('downloads the visible (filtered) rows as CSV with a dated file name', () => {
    renderPage();
    fireEvent.click(chip(/^VIP/));
    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    expect(downloadCsv).toHaveBeenCalledTimes(1);
    const [filename, content] = vi.mocked(downloadCsv).mock.calls[0] ?? ['', ''];
    expect(filename).toMatch(/^clientes-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(content.startsWith('﻿')).toBe(true);
    const lines = content.trim().split('\r\n');
    expect(lines).toHaveLength(2); // header + Lucía
    expect(lines[0]).toContain('Name;Email;Phone;Status');
    expect(lines[1]).toContain('Lucía Ramos;lucia.ramos@email.com');
    expect(lines[1]).toContain(';1900.00'); // en → «.» decimals
  });

  it('exports every page, not just the current one', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /export/i }));
    const [, content] = vi.mocked(downloadCsv).mock.calls[0] ?? ['', ''];
    expect(content.trim().split('\r\n')).toHaveLength(23); // header + 22
  });

  it('Export is disabled while loading', () => {
    vi.mocked(useClientes).mockReturnValue(clientesResult({ isLoading: true, rows: [] }));
    renderPage();
    expect(screen.getByRole('button', { name: /export/i })).toBeDisabled();
  });

  it('Export is disabled when the filtered list is empty', async () => {
    renderPage();
    fireEvent.change(searchBox(), { target: { value: 'zzzz-no-match' } });
    await screen.findByText('No results');
    expect(screen.getByRole('button', { name: /export/i })).toBeDisabled();
  });
});

// ── List states ───────────────────────────────────────────────────────────────

describe('ClientesPage — list states', () => {
  it('loading → status «Loading clients…» and aria-busy list', () => {
    vi.mocked(useClientes).mockReturnValue(clientesResult({ isLoading: true, rows: [] }));
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading clients…' })).toBeInTheDocument();
    expect(screen.getByLabelText('Clients', { selector: '[aria-busy]' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('error → alert with Retry calling refetch', () => {
    vi.mocked(useClientes).mockReturnValue(clientesResult({ isError: true, rows: [] }));
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent('Load error');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('no clients at all → «No clients yet» with a create action that opens the modal', () => {
    vi.mocked(useClientes).mockReturnValue(clientesResult({ rows: [] }));
    renderPage();
    const block = screen.getByText('No clients yet').closest('[role="status"]');
    expect(block).not.toBeNull();
    fireEvent.click(within(block as HTMLElement).getByRole('button', { name: /new client/i }));
    expect(screen.getByRole('dialog', { name: 'New client' })).toBeInTheDocument();
  });
});

// ── Row actions + detail panel ───────────────────────────────────────────────

describe('ClientesPage — detail panel', () => {
  it('clicking a row name loads the detail for that client', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'View details of Lucía Ramos' }));
    expect(useClienteDetalle).toHaveBeenLastCalledWith(1);
  });

  it('below xl the panel opens inside a modal sheet', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'View details of Lucía Ramos' }));

    const sheet = screen.getByRole('dialog', { name: 'Client detail' });
    expect(within(sheet).getByRole('complementary')).toBeInTheDocument();
  });

  it('≥ xl the panel is docked (no sheet dialog)', () => {
    setViewport('wide');
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'View details of Lucía Ramos' }));

    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Client detail' })).not.toBeInTheDocument();
  });

  it('the selected row is marked with aria-current', () => {
    setViewport('wide');
    renderPage();
    const trigger = screen.getByRole('button', { name: 'View details of Lucía Ramos' });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-current', 'true');
  });

  it('closing the panel returns focus to the row that opened it', async () => {
    setViewport('wide');
    renderPage();
    const trigger = screen.getByRole('button', { name: 'View details of Lucía Ramos' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: 'Close client panel' }));

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'View details of Lucía Ramos' })).toHaveFocus();
    });
  });

  it('Escape closes the sheet', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'View details of Lucía Ramos' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Client detail' })).not.toBeInTheDocument();
  });

  it('«Schedule» on a row navigates to the agenda with the clienteId', () => {
    renderPage();
    fireEvent.click(
      screen.getByRole('button', { name: 'Schedule an appointment for Lucía Ramos' }),
    );
    expect(mockNavigate).toHaveBeenCalledWith({
      to: '/dashboard/agenda',
      search: { clienteId: 1 },
    });
  });

  it('«Delete» from the panel opens the delete dialog for that client', () => {
    setViewport('wide');
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'View details of Lucía Ramos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Lucía Ramos' }));

    expect(screen.getByRole('dialog', { name: 'Delete client' })).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete Lucía Ramos?')).toBeInTheDocument();
  });

  it('«Edit» from the panel opens the edit modal', () => {
    setViewport('wide');
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'View details of Lucía Ramos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Lucía Ramos' }));

    expect(screen.getByRole('dialog', { name: 'Edit client' })).toBeInTheDocument();
  });
});

describe('ClientesPage — create', () => {
  it('«New client» in the header opens the create modal', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^new client$/i }));
    expect(screen.getByRole('dialog', { name: 'New client' })).toBeInTheDocument();
  });
});
