/**
 * CentrosPageSalaMenu.test.tsx — sala «⋮» menu and banner actions of the
 * Centros page (redesign Fase 6).
 *
 *   - Banner: «View agenda» navigates to the Agenda filtered by the centre;
 *     «Edit centre» opens the CentroModal (managers only).
 *   - Sala grid card ⋮ menu (superadmin only): Edit / Deactivate↔Activate /
 *     Delete. Toggle goes through useUpdateSala; delete through the REAL
 *     useSalaDeletion composed with mocked useDeleteSala + useActiveCitasBySala.
 *
 * Mock strategy: data hooks return the shared fixtures
 * (`src/tests/fixtures/centros.fixtures.ts`); the modals are stubs (they own
 * their suites); the router's `useNavigate` is a spy.
 *
 * [TESTABILITY GAP] `@testing-library/user-event` is not installed in the repo,
 * so interactions use `fireEvent`.
 * [NEEDS MANUAL] The DropdownMenu panel is portal-rendered and positioned with
 * getBoundingClientRect (zeroed in jsdom): placement and the 44×44 hit area
 * must be checked visually.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enDashboard from '@infra/i18n/locales/en/dashboard.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import type { ISala } from '@domain/models';
import type { TNombreRol } from '@domain/types';
import {
  makeCentro,
  makeCentroDetailResult,
  makeCentroStats,
  makeCentrosPageResult,
  makeSala,
} from '../../../fixtures/centros.fixtures';

// Full-page renders recompute accessible names across the whole tree; under
// parallel full-suite load this can exceed the 5 s default.
vi.setConfig({ testTimeout: 15_000 });

// ── Fixtures ──────────────────────────────────────────────────────────────────

const CENTRO = makeCentro();
const SALA_ACTIVE = makeSala({
  id: 10,
  nombre: 'Lotus',
  capacidad: 2,
  descripcion: 'Aromaterapia',
});
const SALA_INACTIVE = makeSala({ id: 11, nombre: 'Orchid', activa: false });

// ── Mutable state read by the mocks at call time ─────────────────────────────

let mockRoles: readonly TNombreRol[] = ['superadmin'];
let mockSalas: readonly ISala[] = [SALA_ACTIVE, SALA_INACTIVE];

vi.mock('@app/stores/useUserStore', () => ({
  useUserStore: (selector: (s: { user: { roles: readonly TNombreRol[] } }) => unknown) =>
    selector({ user: { roles: mockRoles } }),
}));

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('@infra/hooks/useCentrosPage', () => ({
  useCentrosPage: () => makeCentrosPageResult([CENTRO], new Map([[1, makeCentroStats()]])),
}));

vi.mock('@infra/hooks/useCentroDetail', () => ({
  useCentroDetail: () => makeCentroDetailResult(mockSalas),
}));

// useUpdateSala.mutate invokes its callbacks so toast assertions are deterministic.
interface IMutateOpts {
  onSuccess?: () => void;
  onError?: (err: unknown) => void;
}
const mockUpdateMutate = vi.fn();
let updateFailure: unknown = null;

vi.mock('@infra/hooks/useUpdateSala', () => ({
  useUpdateSala: () => ({
    mutate: (vars: unknown, opts?: IMutateOpts) => {
      mockUpdateMutate(vars);
      if (updateFailure !== null) opts?.onError?.(updateFailure);
      else opts?.onSuccess?.();
    },
    isPending: false,
  }),
}));

// Dependencies of the REAL useSalaDeletion hook.
const mockDeleteMutateAsync = vi.fn();
const mockCheckCitas = vi.fn();

vi.mock('@infra/hooks/useDeleteSala', () => ({
  useDeleteSala: () => ({ mutateAsync: mockDeleteMutateAsync, isPending: false }),
}));

vi.mock('@infra/hooks/useActiveCitasBySala', () => ({
  useActiveCitasBySala: () => ({ check: mockCheckCitas }),
}));

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: () => ({ success: mockToastSuccess, error: mockToastError }),
  ToastProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('@infra/components/ui/domain/modals/CentroModal', () => ({
  CentroModal: ({ open, mode, centroId }: { open: boolean; mode: string; centroId?: number }) =>
    open ? (
      <div data-testid="centro-modal">{`centro-modal:${mode}:${String(centroId ?? 'none')}`}</div>
    ) : null,
}));

vi.mock('@infra/components/ui/domain/modals/SalaModal', () => ({
  SalaModal: ({
    open,
    mode,
    salaId,
    salaCode,
  }: {
    open: boolean;
    mode: string;
    salaId?: number;
    salaCode?: string;
  }) =>
    open ? (
      <div data-testid="sala-modal">
        {`sala-modal:${mode}:${String(salaId ?? 'none')}:${salaCode ?? 'none'}`}
      </div>
    ) : null,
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

// ── Import after mocks ────────────────────────────────────────────────────────

import { CentrosPage } from '@infra/pages/CentrosPage/CentrosPage';

function Wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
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

const menuTrigger = (salaNombre: string) =>
  screen.getByRole('button', { name: new RegExp(`more options for ${salaNombre}`, 'i') });

function openSalaMenu(salaNombre: string): HTMLElement {
  fireEvent.click(menuTrigger(salaNombre));
  return screen.getByRole('menu');
}

function chooseMenuItem(salaNombre: string, item: RegExp) {
  fireEvent.click(within(openSalaMenu(salaNombre)).getByRole('menuitem', { name: item }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockRoles = ['superadmin'];
  mockSalas = [SALA_ACTIVE, SALA_INACTIVE];
  updateFailure = null;
  mockCheckCitas.mockResolvedValue(0);
  mockDeleteMutateAsync.mockResolvedValue(undefined);
});

// ── Banner actions ────────────────────────────────────────────────────────────

describe('CentrosPage — banner actions', () => {
  it('does not render a «View map» page-header button', () => {
    renderPage();
    expect(screen.queryByRole('button', { name: /ver mapa|view map/i })).not.toBeInTheDocument();
  });

  it('renders «View agenda» named after the centre', () => {
    renderPage();
    expect(
      screen.getByRole('button', { name: 'View agenda of Suksai Madrid' }),
    ).toBeInTheDocument();
  });

  it('«View agenda» navigates to the Agenda filtered by the centre', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'View agenda of Suksai Madrid' }));
    expect(mockNavigate).toHaveBeenCalledWith({
      to: '/dashboard/agenda',
      search: { centroId: 1 },
    });
  });

  it('«View agenda» is also available to recepcionista (read only)', () => {
    mockRoles = ['recepcionista'];
    renderPage();
    expect(
      screen.getByRole('button', { name: 'View agenda of Suksai Madrid' }),
    ).toBeInTheDocument();
  });

  it('«Edit centre» opens the CentroModal in edit mode for the centre', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Edit centre Suksai Madrid' }));
    expect(screen.getByTestId('centro-modal')).toHaveTextContent('centro-modal:edit:1');
  });
});

// ── RBAC gate ─────────────────────────────────────────────────────────────────

describe('CentrosPage — sala menu RBAC gate', () => {
  it('renders the ⋮ trigger for each sala when superadmin', () => {
    renderPage();
    expect(menuTrigger('Lotus')).toBeInTheDocument();
    expect(menuTrigger('Orchid')).toBeInTheDocument();
  });

  it('does not render any ⋮ trigger for recepcionista', () => {
    mockRoles = ['recepcionista'];
    renderPage();
    expect(screen.queryByRole('button', { name: /more options for/i })).not.toBeInTheDocument();
  });
});

// ── Menu entries & Edit ───────────────────────────────────────────────────────

describe('CentrosPage — sala menu entries', () => {
  it('offers Edit / Deactivate / Delete for an ACTIVE sala', () => {
    renderPage();
    const menu = openSalaMenu('Lotus');
    expect(within(menu).getByRole('menuitem', { name: /^edit$/i })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /^deactivate$/i })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /^delete$/i })).toBeInTheDocument();
    expect(within(menu).queryByRole('menuitem', { name: /^activate$/i })).not.toBeInTheDocument();
  });

  it('offers «Activate» (not «Deactivate») for an INACTIVE sala', () => {
    renderPage();
    const menu = openSalaMenu('Orchid');
    expect(within(menu).getByRole('menuitem', { name: /^activate$/i })).toBeInTheDocument();
    expect(within(menu).queryByRole('menuitem', { name: /^deactivate$/i })).not.toBeInTheDocument();
  });

  it('«Edit» opens the SalaModal in edit mode with the sala id and code', () => {
    renderPage();
    chooseMenuItem('Orchid', /^edit$/i);
    expect(screen.getByTestId('sala-modal')).toHaveTextContent('sala-modal:edit:11:02');
  });

  it('«Add room» opens the SalaModal in create mode', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /add room/i }));
    expect(screen.getByTestId('sala-modal')).toHaveTextContent('sala-modal:create:none:none');
  });
});

// ── Toggle ────────────────────────────────────────────────────────────────────

describe('CentrosPage — sala toggle (Deactivate / Activate)', () => {
  it('«Deactivate» sends activa:false and toasts «Room deactivated»', () => {
    renderPage();
    chooseMenuItem('Lotus', /^deactivate$/i);
    expect(mockUpdateMutate).toHaveBeenCalledWith({ id: 10, dto: { activa: false } });
    expect(mockToastSuccess).toHaveBeenCalledWith('Room deactivated');
  });

  it('«Activate» sends activa:true and toasts «Room activated»', () => {
    renderPage();
    chooseMenuItem('Orchid', /^activate$/i);
    expect(mockUpdateMutate).toHaveBeenCalledWith({ id: 11, dto: { activa: true } });
    expect(mockToastSuccess).toHaveBeenCalledWith('Room activated');
  });

  it('toasts the error message when the toggle fails', () => {
    updateFailure = new Error('toggle failed');
    renderPage();
    chooseMenuItem('Lotus', /^deactivate$/i);
    expect(mockToastError).toHaveBeenCalledWith('toggle failed');
  });

  it('toasts the generic error when the failure is not an Error', () => {
    updateFailure = 'nope';
    renderPage();
    chooseMenuItem('Lotus', /^deactivate$/i);
    expect(mockToastError).toHaveBeenCalledWith('Could not update the room');
  });
});

// ── Menu trigger isolation + keyboard ─────────────────────────────────────────

describe('CentrosPage — sala menu trigger & keyboard', () => {
  it('opening the menu does not open any modal', () => {
    renderPage();
    openSalaMenu('Lotus');
    expect(screen.queryByTestId('sala-modal')).not.toBeInTheDocument();
  });

  it('the ⋮ trigger is focusable', () => {
    renderPage();
    const trigger = menuTrigger('Lotus');
    trigger.focus();
    expect(trigger).toHaveFocus();
  });

  it('opens the menu with ArrowDown on the focused trigger', () => {
    renderPage();
    const trigger = menuTrigger('Lotus');
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('opens the menu with Enter on the focused trigger', () => {
    renderPage();
    const trigger = menuTrigger('Orchid');
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('closes the menu with Escape', () => {
    renderPage();
    const trigger = menuTrigger('Lotus');
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('exposes aria-haspopup="menu" and toggles aria-expanded', () => {
    renderPage();
    const trigger = menuTrigger('Lotus');
    const wrapper = trigger.closest('[aria-haspopup="menu"]');
    expect(wrapper).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(wrapper).toHaveAttribute('aria-expanded', 'true');
  });
});

// ── Delete via menu ───────────────────────────────────────────────────────────

const confirmDialog = () => screen.findByRole('dialog', { name: /^delete room$/i });

describe('CentrosPage — sala delete via menu', () => {
  it('runs the active-citas guard with the sala id', async () => {
    renderPage();
    chooseMenuItem('Lotus', /^delete$/i);
    await waitFor(() => {
      expect(mockCheckCitas).toHaveBeenCalledWith(10);
    });
  });

  it('without active citas, confirms with honest copy and deactivates on confirm', async () => {
    renderPage();
    chooseMenuItem('Lotus', /^delete$/i);
    const dialog = await confirmDialog();
    expect(dialog).toHaveTextContent('Are you sure you want to delete the room “Lotus”?');
    expect(dialog).toHaveTextContent(/you can reactivate it/i);
    fireEvent.click(within(dialog).getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith('Room deleted');
    });
    expect(mockDeleteMutateAsync).toHaveBeenCalledWith(10);
  });

  it('with active citas, shows «Cannot be deleted» with the count and does not delete', async () => {
    mockCheckCitas.mockResolvedValue(4);
    renderPage();
    chooseMenuItem('Lotus', /^delete$/i);
    const dialog = await screen.findByRole('dialog', { name: /cannot be deleted/i });
    expect(dialog).toHaveTextContent('Lotus has 4 active appointment(s) in the next 30 days.');
    expect(screen.queryByRole('dialog', { name: /^delete room$/i })).not.toBeInTheDocument();
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled();
  });

  it('«Got it» closes the guard dialog', async () => {
    mockCheckCitas.mockResolvedValue(4);
    renderPage();
    chooseMenuItem('Lotus', /^delete$/i);
    const dialog = await screen.findByRole('dialog', { name: /cannot be deleted/i });
    fireEvent.click(within(dialog).getByRole('button', { name: /got it/i }));
    expect(screen.queryByRole('dialog', { name: /cannot be deleted/i })).not.toBeInTheDocument();
  });

  it('toasts an error when the delete mutation rejects', async () => {
    mockDeleteMutateAsync.mockRejectedValue(new Error('delete boom'));
    renderPage();
    chooseMenuItem('Lotus', /^delete$/i);
    fireEvent.click(within(await confirmDialog()).getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith('Could not delete the room');
    });
  });
});
