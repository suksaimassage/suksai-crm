/**
 * UserMenu.test.tsx
 *
 * Behaviour tests for the account menu of the redesigned header:
 *   - theme entry (first item): label depends on useIsDark; clicking it calls
 *     toggleTheme from useThemeActions
 *   - separator between the theme entry and "Cerrar sesión"
 *   - "Cerrar sesión" calls the sign-out mutation and navigates to /login on success
 *
 * Mocks:
 *   - @app/stores/useThemeStore: useIsDark / useThemeActions controllable per test.
 *   - @infra/hooks/useAuth: useSignOut stubbed (avoids the Supabase adapter).
 *   - @tanstack/react-router: useNavigate stubbed.
 *   - Interactions use fireEvent: @testing-library/user-event is not a
 *     dependency of this repo.
 *   - react-i18next: real instance with es/dashboard.json + es/common.json.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import i18n from 'i18next';
import { initReactI18next, I18nextProvider } from 'react-i18next';
import type * as TanstackRouter from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esDashboard from '@infra/i18n/locales/es/dashboard.json';
import esCommon from '@infra/i18n/locales/es/common.json';

// ── Module-level mocks ──────────────────────────────────────────────────────

const mockToggleTheme = vi.fn();
const mockIsDark = vi.fn(() => false);
const mockSignOutMutate = vi.fn();
const mockNavigate = vi.fn();

vi.mock('@app/stores/useThemeStore', () => ({
  useIsDark: () => mockIsDark(),
  useThemeActions: () => ({ toggleTheme: mockToggleTheme }),
}));

vi.mock('@infra/hooks/useAuth', () => ({
  useSignOut: () => ({ mutate: mockSignOutMutate, isPending: false }),
}));

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof TanstackRouter>();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

import { UserMenu } from '@infra/components/ui/common/UserMenu';

// ── i18next test instance ───────────────────────────────────────────────────

const testI18n = i18n.createInstance();

void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['dashboard', 'common'],
  defaultNS: 'dashboard',
  resources: {
    es: { dashboard: esDashboard, common: esCommon },
  },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

const renderMenu = () =>
  render(<UserMenu trigger={<button type="button">Mi cuenta</button>} />, { wrapper: Wrapper });

const openMenu = (): HTMLElement => {
  fireEvent.click(screen.getByRole('button', { name: 'Mi cuenta' }));
  return screen.getByRole('menu');
};

beforeEach(() => {
  vi.clearAllMocks();
  mockIsDark.mockReturnValue(false);
});

// ── Theme entry ─────────────────────────────────────────────────────────────

describe('UserMenu — theme entry', () => {
  it('shows "Cambiar a modo oscuro" when the light theme is active', () => {
    renderMenu();
    const menu = openMenu();
    expect(
      within(menu).getByRole('menuitem', { name: esCommon.themeToggle.toDark }),
    ).toBeInTheDocument();
    expect(
      within(menu).queryByRole('menuitem', { name: esCommon.themeToggle.toLight }),
    ).not.toBeInTheDocument();
  });

  it('shows "Cambiar a modo claro" when the dark theme is active', () => {
    mockIsDark.mockReturnValue(true);
    renderMenu();
    const menu = openMenu();
    expect(
      within(menu).getByRole('menuitem', { name: esCommon.themeToggle.toLight }),
    ).toBeInTheDocument();
    expect(
      within(menu).queryByRole('menuitem', { name: esCommon.themeToggle.toDark }),
    ).not.toBeInTheDocument();
  });

  it('is the first entry of the menu', () => {
    renderMenu();
    const menu = openMenu();
    const items = within(menu).getAllByRole('menuitem');
    expect(items[0]).toHaveAccessibleName(esCommon.themeToggle.toDark);
    expect(items[items.length - 1]).toHaveAccessibleName(esDashboard.topbar.signOut);
  });

  it('separates the theme entry from "Cerrar sesión"', () => {
    renderMenu();
    const menu = openMenu();
    expect(within(menu).getByRole('separator')).toBeInTheDocument();
  });

  it('calls toggleTheme once when clicked', () => {
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: esCommon.themeToggle.toDark }));

    expect(mockToggleTheme).toHaveBeenCalledTimes(1);
  });

  it('does not sign out when the theme entry is clicked', () => {
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: esCommon.themeToggle.toDark }));

    expect(mockSignOutMutate).not.toHaveBeenCalled();
  });
});

// ── Sign-out entry ──────────────────────────────────────────────────────────

describe('UserMenu — sign-out entry', () => {
  it('calls the sign-out mutation when "Cerrar sesión" is clicked', () => {
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: esDashboard.topbar.signOut }));

    expect(mockSignOutMutate).toHaveBeenCalledTimes(1);
    expect(mockToggleTheme).not.toHaveBeenCalled();
  });

  it('navigates to /login (replace) after a successful sign-out', () => {
    mockSignOutMutate.mockImplementation((_vars: unknown, opts: { onSuccess: () => void }) => {
      opts.onSuccess();
    });
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: esDashboard.topbar.signOut }));

    expect(mockNavigate).toHaveBeenCalledWith({ to: '/login', replace: true });
  });
});
