/**
 * RitualesPage.test.tsx — «Masajes & servicios.» catalogue page (Fase 4 redesign,
 * route `/dashboard/rituales`, superadmin manages).
 *
 * Covers: header / KPIs, estado tabs with counters, centro / duración /
 * categoría / búsqueda filters, active-filter chips, sort, grid ⇄ list view,
 * the «…» actions menu (keyboard + per-estado actions), «Eliminar» opening the
 * archive dialog, estado mutations + toasts, complementos section, read-only
 * roles, and the loading / error / empty states.
 *
 * Strategy: data / mutation hooks are mocked at the module boundary; the real
 * page, toolbar, rail, cards, menu and ArchiveServicioDialog render with the
 * real en/rituales.json. ServicioModal is stubbed (it has its own suite).
 *
 * [TESTABILITY GAP] user-event is not installed — fireEvent is used.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configure, render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enRituales from '@infra/i18n/locales/en/rituales.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import type { IServicioCatalogo } from '@domain/models';
import type { TNombreRol } from '@domain/types';
import { CATALOGO, CENTROS, TIPOS, makeServicio } from '../fixtures/rituales.fixtures';

// ── Mocks ─────────────────────────────────────────────────────────────────────

interface ICatalogoMock {
  servicios: readonly IServicioCatalogo[];
  tipoServicios: typeof TIPOS;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<void>;
}

const mockRefetch = vi.fn<() => Promise<void>>();
let catalogo: ICatalogoMock;
let roles: readonly TNombreRol[] = ['superadmin'];

const mockUseReservasMes = vi.fn<(centroId: number | null) => unknown>();
const mockDesactivar = vi.fn();
const mockActivar = vi.fn();
const mockArchivar = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@infra/hooks/useCatalogoServicios', () => ({
  useCatalogoServicios: (): unknown => catalogo,
}));
vi.mock('@infra/hooks/useCentrosActivos', () => ({
  useCentrosActivos: (): unknown => ({ data: CENTROS, isLoading: false, isError: false }),
}));
vi.mock('@infra/hooks/useReservasMes', () => ({
  useReservasMes: (centroId: number | null): unknown => mockUseReservasMes(centroId),
}));
vi.mock('@infra/hooks/useTipoServicios', () => ({
  useTipoServicios: (): unknown => ({ tipoServicios: TIPOS, isLoading: false, isError: false }),
}));
vi.mock('@infra/hooks/useServicioEstado', () => ({
  useDesactivarServicio: (): unknown => ({ mutateAsync: mockDesactivar, isPending: false }),
  useActivarServicio: (): unknown => ({ mutateAsync: mockActivar, isPending: false }),
  useArchivarServicio: (): unknown => ({
    mutateAsync: mockArchivar,
    isPending: false,
    isError: false,
    reset: vi.fn(),
  }),
}));
vi.mock('@app/stores/useUserStore', () => ({
  useUserStore: (selector: (s: { user: { roles: readonly TNombreRol[] } }) => unknown): unknown =>
    selector({ user: { roles } }),
}));
vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: (): unknown => ({ success: mockToastSuccess, error: mockToastError }),
}));
vi.mock('@infra/components/ui/core/Layout', () => ({
  PageLayout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Section: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Container: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
// ServicioModal has its own suite — stub it to observe what the page opens.
vi.mock('@infra/components/ui/domain/modals/ServicioModal', () => ({
  ServicioModal: ({
    mode,
    servicioId,
    onClose,
  }: {
    mode: string;
    servicioId?: number;
    onClose: () => void;
  }) => (
    <div role="dialog" aria-label={`servicio-modal ${mode}`}>
      <span>{`servicioId:${String(servicioId)}`}</span>
      <button type="button" onClick={onClose}>
        stub-close
      </button>
    </div>
  ),
}));

import { RitualesPage } from '@infra/pages/RitualesPage';

// ── i18n + wrapper ────────────────────────────────────────────────────────────

// Async UI settles slower when the whole related suite runs in parallel threads.
configure({ asyncUtilTimeout: 5000 });

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['rituales', 'common'],
  defaultNS: 'rituales',
  resources: { en: { rituales: enRituales, common: enCommon } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

const renderPage = () => render(<RitualesPage />, { wrapper: Wrapper });

// ── Query helpers ─────────────────────────────────────────────────────────────

const tabs = (): HTMLElement => screen.getByRole('group', { name: 'Filter by status' });
const tab = (label: RegExp): HTMLElement => within(tabs()).getByRole('button', { name: label });
// Counters are an aria-hidden badge + visually-hidden text; the computed name
// has a space before the comma («Active massages , 2 massages»), hence `\s*`.
const results = (): HTMLElement =>
  screen.getByRole('region', { name: /massages\s*, \d+ massages?$/ });
/** Estado tab by label + count, e.g. `tabWithCount('Active', '3 massages')`. */
const tabWithCount = (label: string, count: string): HTMLElement =>
  tab(new RegExp(`^${label}\\s*, ${count}$`));
const complementos = (): HTMLElement => screen.getByRole('region', { name: 'Add-ons & extras.' });
const rail = (): HTMLElement => screen.getByRole('group', { name: 'Catalogue categories' });

/** Service names of the main section, in DOM order. */
const shownNames = (container: HTMLElement = results()): string[] =>
  within(container)
    .queryAllByRole('article')
    .map((article) => {
      const id = article.getAttribute('aria-labelledby') ?? '';
      return within(article).getByText((_c, el) => el?.id === id).textContent;
    });

const openMenu = (nombre: string): HTMLElement => {
  fireEvent.click(screen.getByRole('button', { name: `More actions for ${nombre}` }));
  return screen.getByRole('menu');
};

const menuLabels = (menu: HTMLElement): string[] =>
  within(menu)
    .getAllByRole('menuitem')
    .map((item) => item.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  roles = ['superadmin'];
  mockRefetch.mockResolvedValue(undefined);
  catalogo = {
    servicios: CATALOGO,
    tipoServicios: TIPOS,
    isLoading: false,
    isError: false,
    refetch: mockRefetch,
  };
  mockUseReservasMes.mockReturnValue({ data: 42, isLoading: false });
  mockDesactivar.mockResolvedValue(undefined);
  mockActivar.mockResolvedValue(undefined);
  mockArchivar.mockResolvedValue(undefined);
});

// ── Header + KPIs ─────────────────────────────────────────────────────────────

describe('RitualesPage — header & KPIs', () => {
  it('renders the page title as the h1', () => {
    renderPage();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Massages & services.' }),
    ).toBeInTheDocument();
  });

  it('superadmin sees «New massage», which opens the create modal', () => {
    renderPage();
    fireEvent.click(screen.getAllByRole('button', { name: 'New massage' })[0]);
    expect(screen.getByRole('dialog', { name: 'servicio-modal create' })).toBeInTheDocument();
  });

  it('KPI cards show activos of the carta, mean price and bookings of the month', () => {
    renderPage();
    const kpis = screen.getByRole('region', { name: 'Catalogue indicators' });
    expect(within(kpis).getByText('3 of 4 in the catalogue')).toBeInTheDocument();
    expect(within(kpis).getByText('€102')).toBeInTheDocument(); // (50 + 36 + 220) / 3
    expect(within(kpis).getByText('from €36 to €220')).toBeInTheDocument();
    expect(within(kpis).getByText('42')).toBeInTheDocument();
  });

  it('bookings follow the centro filter (null = every centro)', () => {
    renderPage();
    expect(mockUseReservasMes).toHaveBeenLastCalledWith(null);
    fireEvent.change(screen.getByLabelText('Filter by centre'), { target: { value: '20' } });
    expect(mockUseReservasMes).toHaveBeenLastCalledWith(20);
  });
});

// ── Tabs ──────────────────────────────────────────────────────────────────────

describe('RitualesPage — estado tabs', () => {
  it('shows each tab with its counter; «Active» is pressed by default', () => {
    renderPage();
    expect(tabWithCount('Active', '3 massages')).toHaveAttribute('aria-pressed', 'true');
    expect(tabWithCount('Inactive', '1 massage')).toHaveAttribute('aria-pressed', 'false');
    expect(tabWithCount('Archived', '1 massage')).toBeInTheDocument();
    expect(tabWithCount('All', '4 massages')).toBeInTheDocument();
  });

  it('defaults to the active principales, sorted by name', () => {
    renderPage();
    expect(shownNames()).toEqual(['Aromaterapia Relax', 'Masaje Thai']);
    expect(screen.getByRole('heading', { level: 2, name: /^Active massages/ })).toBeInTheDocument();
  });

  it('«Archived» shows only archived services', () => {
    renderPage();
    fireEvent.click(tab(/^Archived/));
    expect(shownNames()).toEqual(['Masaje de Pies']);
    expect(tab(/^Archived/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('«All» shows activo + inactivo but never archivado', () => {
    renderPage();
    fireEvent.click(tab(/^All/));
    expect(shownNames()).toEqual(['Aromaterapia Relax', 'Masaje Thai', 'Ritual Lotus']);
  });

  it('tab counters follow the other filters (centro 20)', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Filter by centre'), { target: { value: '20' } });
    expect(tabWithCount('Active', '1 massage')).toBeInTheDocument();
    expect(tabWithCount('All', '2 massages')).toBeInTheDocument();
  });
});

// ── Filters ───────────────────────────────────────────────────────────────────

describe('RitualesPage — filters', () => {
  it('centro filter keeps only services assigned to that centro', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Filter by centre'), { target: { value: '20' } });
    expect(shownNames()).toEqual(['Aromaterapia Relax']);
  });

  it('duration filter buckets the services (≤ 45 min)', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Filter by duration'), {
      target: { value: 'hasta45' },
    });
    expect(shownNames()).toEqual(['Aromaterapia Relax']);
  });

  it('category rail filters and shows per-category counters', () => {
    renderPage();
    const aroma = within(rail()).getByRole('button', { name: 'Aromaterapia, 1 massage' });
    expect(
      within(rail()).getByRole('button', { name: 'All massages, 3 massages' }),
    ).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(aroma);
    expect(aroma).toHaveAttribute('aria-pressed', 'true');
    expect(shownNames()).toEqual(['Aromaterapia Relax']);
  });

  it('search matches name or category, accent-insensitive', () => {
    renderPage();
    const search = screen.getByRole('searchbox', { name: 'Search massage or category' });
    fireEvent.change(search, { target: { value: 'tailandes' } });
    expect(shownNames()).toEqual(['Masaje Thai']);
    fireEvent.change(search, { target: { value: 'AROMA' } });
    expect(shownNames()).toEqual(['Aromaterapia Relax']);
  });

  it('«/» focuses the search box', () => {
    renderPage();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(screen.getByRole('searchbox', { name: 'Search massage or category' })).toHaveFocus();
  });

  it('shows the result count (principales + complementos)', () => {
    renderPage();
    expect(screen.getByText('3 massages found')).toBeInTheDocument();
  });

  it('active filters render removable chips and «Clear filters» resets them', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Filter by centre'), { target: { value: '20' } });
    const chip = screen.getByRole('button', { name: 'Remove filter Centre: Suksai Norte' });
    expect(chip).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(
      screen.queryByRole('button', { name: 'Remove filter Centre: Suksai Norte' }),
    ).not.toBeInTheDocument();
    expect(shownNames()).toEqual(['Aromaterapia Relax', 'Masaje Thai']);
  });

  it('removing the estado chip switches to «All»', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Status: Active' }));
    expect(tab(/^All/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('no match → filtered empty state with a clear action', () => {
    renderPage();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search massage or category' }), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText('No massages match these filters')).toBeInTheDocument();
    const clears = screen.getAllByRole('button', { name: 'Clear filters' });
    fireEvent.click(clears[clears.length - 1]);
    expect(shownNames()).toEqual(['Aromaterapia Relax', 'Masaje Thai']);
  });
});

// ── Sort + view ───────────────────────────────────────────────────────────────

describe('RitualesPage — sort & view', () => {
  beforeEach(() => {
    catalogo = {
      ...catalogo,
      servicios: [
        makeServicio({ id: 11, nombre: 'Alfa', precioBase: 90, duracionMinutos: 30 }),
        makeServicio({ id: 12, nombre: 'Beta', precioBase: 20, duracionMinutos: 120 }),
        makeServicio({ id: 13, nombre: 'Gamma', precioBase: 50, duracionMinutos: 60 }),
      ],
    };
  });

  it('sorts by name by default, then by final price and by duration', () => {
    renderPage();
    expect(shownNames()).toEqual(['Alfa', 'Beta', 'Gamma']);

    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'precio' } });
    expect(shownNames()).toEqual(['Beta', 'Gamma', 'Alfa']);

    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'duracion' } });
    expect(shownNames()).toEqual(['Alfa', 'Gamma', 'Beta']);
  });

  it('grid view is the default; «List view» switches to rows', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(results()).getAllByRole('article')).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'List view' }));

    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(results()).queryAllByRole('article')).toHaveLength(0);
    const list = within(results()).getByRole('list', { name: 'Active massages' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });
});

// ── Cards ─────────────────────────────────────────────────────────────────────

describe('RitualesPage — service card', () => {
  it('shows code, duration, discount, centros and the final price', () => {
    renderPage();
    const card = screen.getByRole('article', { name: 'Aromaterapia Relax' });
    expect(within(card).getByText('AR · 02')).toBeInTheDocument();
    expect(within(card).getByText('45 min')).toBeInTheDocument();
    expect(within(card).getByText('−10 %')).toBeInTheDocument();
    expect(within(card).getByText('Available in 2 centres')).toBeInTheDocument();
    expect(within(card).getByText(/€36/)).toBeInTheDocument();
  });

  it('«Edit» on the card opens the edit modal for that service', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Masaje Thai' }));
    const modal = screen.getByRole('dialog', { name: 'servicio-modal edit' });
    expect(within(modal).getByText('servicioId:1')).toBeInTheDocument();
  });
});

// ── «…» menu ──────────────────────────────────────────────────────────────────

describe('RitualesPage — actions menu', () => {
  it('trigger exposes aria-haspopup/expanded and opening focuses the first item', async () => {
    renderPage();
    const trigger = screen.getByRole('button', { name: 'More actions for Masaje Thai' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    const menu = openMenu('Masaje Thai');

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => {
      expect(within(menu).getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    });
  });

  it('activo → Edit · Deactivate · Delete', () => {
    renderPage();
    expect(menuLabels(openMenu('Masaje Thai'))).toEqual(['Edit', 'Deactivate', 'Delete']);
  });

  it('inactivo → Edit · Activate · Delete', () => {
    renderPage();
    fireEvent.click(tab(/^Inactive/));
    expect(menuLabels(openMenu('Ritual Lotus'))).toEqual(['Edit', 'Activate', 'Delete']);
  });

  it('archivado → Edit · Restore (no Delete)', () => {
    renderPage();
    fireEvent.click(tab(/^Archived/));
    expect(menuLabels(openMenu('Masaje de Pies'))).toEqual(['Edit', 'Restore']);
  });

  it('ArrowDown / ArrowUp cycle, Home / End jump', async () => {
    renderPage();
    const menu = openMenu('Masaje Thai');
    const items = within(menu).getAllByRole('menuitem');
    await waitFor(() => {
      expect(items[0]).toHaveFocus();
    });

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    fireEvent.keyDown(menu, { key: 'ArrowDown' }); // wraps
    expect(items[0]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowUp' }); // wraps backwards
    expect(items[2]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(items[0]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'End' });
    expect(items[2]).toHaveFocus();
  });

  it('ArrowDown on the trigger opens the menu', () => {
    renderPage();
    const trigger = screen.getByRole('button', { name: 'More actions for Masaje Thai' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('Escape closes the menu and returns focus to the trigger', () => {
    renderPage();
    const menu = openMenu('Masaje Thai');
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More actions for Masaje Thai' })).toHaveFocus();
  });

  it('Tab closes the menu and returns focus to the trigger', () => {
    renderPage();
    const menu = openMenu('Masaje Thai');
    fireEvent.keyDown(menu, { key: 'Tab' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More actions for Masaje Thai' })).toHaveFocus();
  });

  it('a pointer down outside closes the menu', () => {
    renderPage();
    openMenu('Masaje Thai');
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('«Edit» from the menu opens the edit modal', () => {
    renderPage();
    const menu = openMenu('Masaje Thai');
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Edit' }));
    expect(screen.getByRole('dialog', { name: 'servicio-modal edit' })).toBeInTheDocument();
  });

  it('«Delete» opens the archive dialog for that service (no mutation yet)', () => {
    renderPage();
    const menu = openMenu('Masaje Thai');
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Delete' }));

    const dialog = screen.getByRole('dialog', { name: 'Delete service' });
    expect(within(dialog).getByText(/remove “Masaje Thai” from the menu/)).toBeInTheDocument();
    expect(within(dialog).getByText(/You can restore it from “Archived”/)).toBeInTheDocument();
    expect(mockArchivar).not.toHaveBeenCalled();
  });

  it('confirming the archive dialog archives the service', async () => {
    renderPage();
    fireEvent.click(within(openMenu('Masaje Thai')).getByRole('menuitem', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete service' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete service' }));
    await waitFor(() => {
      expect(mockArchivar).toHaveBeenCalledWith(1);
    });
  });

  it('«Deactivate» calls the mutation and toasts success', async () => {
    renderPage();
    fireEvent.click(within(openMenu('Masaje Thai')).getByRole('menuitem', { name: 'Deactivate' }));
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('“Masaje Thai” deactivated');
    });
    expect(mockDesactivar).toHaveBeenCalledWith(1);
  });

  it('«Activate» on an inactive service calls activar', async () => {
    renderPage();
    fireEvent.click(tab(/^Inactive/));
    fireEvent.click(within(openMenu('Ritual Lotus')).getByRole('menuitem', { name: 'Activate' }));
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('“Ritual Lotus” activated');
    });
    expect(mockActivar).toHaveBeenCalledWith(3);
  });

  it('«Restore» on an archived service calls activar with the restored toast', async () => {
    renderPage();
    fireEvent.click(tab(/^Archived/));
    fireEvent.click(within(openMenu('Masaje de Pies')).getByRole('menuitem', { name: 'Restore' }));
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('“Masaje de Pies” restored to the catalogue');
    });
    expect(mockActivar).toHaveBeenCalledWith(4);
  });

  it('a failed estado change shows an error toast with the reason', async () => {
    mockDesactivar.mockRejectedValue(new Error('RLS denied'));
    renderPage();
    fireEvent.click(within(openMenu('Masaje Thai')).getByRole('menuitem', { name: 'Deactivate' }));
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith('Could not change the massage status', {
        description: 'RLS denied',
      });
    });
  });
});

// ── Complementos ──────────────────────────────────────────────────────────────

describe('RitualesPage — complementos', () => {
  it('bono services render in their own section, not in the main one', () => {
    renderPage();
    expect(shownNames(complementos())).toEqual(['Bono Thai x5']);
    expect(shownNames()).not.toContain('Bono Thai x5');
  });

  it('complementos obey the filters (empty message when none match)', () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Filter by centre'), { target: { value: '20' } });
    expect(
      within(complementos()).getByText('No add-on matches the current filters.'),
    ).toBeInTheDocument();
  });

  it('offers a «Create new massage» tile that opens the create modal', () => {
    renderPage();
    fireEvent.click(within(complementos()).getByRole('button', { name: /Create new massage/ }));
    expect(screen.getByRole('dialog', { name: 'servicio-modal create' })).toBeInTheDocument();
  });
});

// ── Roles ─────────────────────────────────────────────────────────────────────

describe('RitualesPage — read-only role', () => {
  it('a non-superadmin sees no create button, no edit and no actions menu', () => {
    roles = ['recepcionista'];
    renderPage();
    expect(screen.queryByRole('button', { name: 'New massage' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Masaje Thai' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'More actions for Masaje Thai' }),
    ).not.toBeInTheDocument();
  });
});

// ── States ────────────────────────────────────────────────────────────────────

describe('RitualesPage — states', () => {
  it('loading: skeleton status, no cards, no complementos', () => {
    catalogo = { ...catalogo, servicios: [], isLoading: true };
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading massages…' })).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.queryByRole('region', { name: 'Add-ons & extras.' })).not.toBeInTheDocument();
  });

  it('error: alert with «Retry» that refetches', () => {
    catalogo = { ...catalogo, servicios: [], isError: true };
    renderPage();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Could not load the catalogue');
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('empty catalogue: absolute empty state with a create action', () => {
    catalogo = { ...catalogo, servicios: [] };
    renderPage();
    expect(screen.getByText('No massages yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'New massage' })).toHaveLength(2);
    expect(screen.queryByRole('region', { name: 'Add-ons & extras.' })).not.toBeInTheDocument();
  });

  it('empty catalogue for a read-only role: no create action', () => {
    roles = ['masajista'];
    catalogo = { ...catalogo, servicios: [] };
    renderPage();
    expect(screen.getByText('No massages yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New massage' })).not.toBeInTheDocument();
  });
});
