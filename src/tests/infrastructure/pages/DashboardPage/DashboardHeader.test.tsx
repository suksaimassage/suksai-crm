/**
 * DashboardHeader.test.tsx
 *
 * Behaviour tests for the redesigned app-shell header (no sidebar):
 *   - main menu = flattened `groups` (role filtering happens upstream in
 *     useSidebarNavigation, so the header must render exactly what it receives)
 *   - aria-current="page" on the active link
 *   - breadcrumb row with the current page label
 *   - language menu (globe button → DropdownMenu → onChangeLang)
 *   - mobile hamburger panel (open/close, focus management, Escape, link click,
 *     pathname change)
 *
 * Mocking strategy (mirrors DashboardPage.test.tsx):
 *   - Interactions use fireEvent: @testing-library/user-event is not a
 *     dependency of this repo (fireEvent is the established convention here).
 *   - react-i18next: real i18next instance with the actual es/dashboard.json +
 *     es/common.json bundles.
 *   - styled-components ThemeProvider with lightTheme.
 *   - @tanstack/react-router: `Link` mocked to a plain anchor (`to` → `href`);
 *     the click default is prevented, as the real router Link does, so jsdom
 *     does not attempt a navigation.
 *   - UserMenu: stubbed to render only its trigger (its sign-out hook pulls in
 *     the Supabase adapter; its menu entries are covered by UserMenu.test.tsx).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import i18n from 'i18next';
import { initReactI18next, I18nextProvider } from 'react-i18next';
import type * as TanstackRouter from '@tanstack/react-router';
import type { ComponentProps, MouseEvent, ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import type { ISidebarGroup } from '@infra/components/ui/common/Sidebar';
import esDashboard from '@infra/i18n/locales/es/dashboard.json';
import esCommon from '@infra/i18n/locales/es/common.json';

// ── Module-level mocks ──────────────────────────────────────────────────────

vi.mock('@infra/components/ui/common/UserMenu', () => ({
  UserMenu: ({ trigger }: { trigger: ReactNode }) => (
    <div data-testid="user-menu-stub">{trigger}</div>
  ),
}));

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof TanstackRouter>();
  return {
    ...actual,
    Link: ({
      to,
      children,
      onClick,
      ...rest
    }: {
      to: string;
      children?: ReactNode;
      onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
      [key: string]: unknown;
    }) => (
      <a
        href={to}
        {...rest}
        onClick={(e) => {
          e.preventDefault();
          onClick?.(e);
        }}
      >
        {children}
      </a>
    ),
  };
});

import { DashboardHeader } from '@infra/pages/DashboardPage/DashboardHeader';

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

// ── Fixtures ────────────────────────────────────────────────────────────────

const TWO_ITEM_GROUPS: readonly ISidebarGroup[] = [
  {
    id: 'main',
    items: [
      { id: 'dashboard', label: 'Dashboard', href: '/dashboard/overview' },
      { id: 'agenda', label: 'Agenda', href: '/dashboard/agenda' },
    ],
  },
];

const FULL_GROUPS: readonly ISidebarGroup[] = [
  {
    id: 'main',
    items: [
      { id: 'dashboard', label: 'Dashboard', href: '/dashboard/overview' },
      { id: 'agenda', label: 'Agenda', href: '/dashboard/agenda' },
    ],
  },
  {
    id: 'gestion',
    items: [
      { id: 'clientes', label: 'Clientes', href: '/dashboard/clientes' },
      { id: 'terapeutas', label: 'Terapeutas', href: '/dashboard/terapeutas' },
    ],
  },
];

type THeaderProps = ComponentProps<typeof DashboardHeader>;

const baseProps = (overrides: Partial<THeaderProps> = {}): THeaderProps => ({
  groups: FULL_GROUPS,
  pathname: '/dashboard/agenda',
  currentLabel: 'Agenda',
  initials: 'NA',
  displayName: 'Naree Arun',
  roleLabel: 'Recepción',
  currentLang: 'es',
  onChangeLang: vi.fn(),
  ...overrides,
});

const { topbar, nav } = esDashboard;

/**
 * The inline (≥ md) main navigation — always the first one in DOM order.
 * Its styles are mobile-first (`display: none` + `@media (min-width: md)`), and
 * jsdom does not evaluate media queries, so it is outside the accessibility
 * tree here: query it (and its links) with `hidden: true`. The accessible-name
 * computation yields "" for hidden nodes, so the nav is matched by its
 * aria-label attribute and its links by their text.
 */
const getInlineNav = (): HTMLElement => {
  const inline = screen
    .getAllByRole('navigation', { hidden: true })
    .find((el) => el.getAttribute('aria-label') === topbar.navAriaLabel);
  if (!inline) throw new Error('inline main navigation not found');
  return inline;
};

const inlineLinks = (): HTMLElement[] =>
  within(getInlineNav()).queryAllByRole('link', { hidden: true });

const inlineLink = (label: string): HTMLElement => {
  const link = inlineLinks().find((el) => el.textContent === label);
  if (!link) throw new Error(`inline link "${label}" not found`);
  return link;
};

/** The mobile panel navigation — the only accessible main nav, and only while open. */
const getPanelNav = (): HTMLElement =>
  screen.getByRole('navigation', { name: topbar.navAriaLabel });

const queryPanelNav = (): HTMLElement | null =>
  screen.queryByRole('navigation', { name: topbar.navAriaLabel });

const getBurger = (): HTMLElement =>
  screen.getByRole('button', {
    name: new RegExp(`^(${topbar.openMenuAriaLabel}|${topbar.closeMenuAriaLabel})$`),
  });

beforeEach(() => {
  vi.clearAllMocks();
});

// ── Main menu ───────────────────────────────────────────────────────────────

describe('DashboardHeader — main menu', () => {
  it('renders one link per item across all groups (flattened)', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    expect(inlineLinks()).toHaveLength(4);
  });

  it('labels each link with the dashboard:nav.<id> translation', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    expect(inlineLink(nav.clientes)).toHaveAttribute('href', '/dashboard/clientes');
    expect(inlineLink(nav.terapeutas)).toHaveAttribute('href', '/dashboard/terapeutas');
  });

  it('renders only the received items: a role without access does not see the module', () => {
    render(<DashboardHeader {...baseProps({ groups: TWO_ITEM_GROUPS })} />, { wrapper: Wrapper });
    const links = inlineLinks();
    expect(links).toHaveLength(2);
    expect(links.map((l) => l.textContent)).toEqual([nav.dashboard, nav.agenda]);
  });

  it('renders an empty menu when no groups are received', () => {
    render(<DashboardHeader {...baseProps({ groups: [] })} />, { wrapper: Wrapper });
    expect(inlineLinks()).toHaveLength(0);
  });

  it('marks the link matching the pathname with aria-current="page"', () => {
    render(<DashboardHeader {...baseProps({ pathname: '/dashboard/agenda' })} />, {
      wrapper: Wrapper,
    });
    expect(inlineLink(nav.agenda)).toHaveAttribute('aria-current', 'page');
  });

  it('treats nested routes as active (prefix match)', () => {
    render(<DashboardHeader {...baseProps({ pathname: '/dashboard/clientes/42' })} />, {
      wrapper: Wrapper,
    });
    expect(inlineLink(nav.clientes)).toHaveAttribute('aria-current', 'page');
  });

  it('leaves non-active links without aria-current', () => {
    render(<DashboardHeader {...baseProps({ pathname: '/dashboard/agenda' })} />, {
      wrapper: Wrapper,
    });
    expect(inlineLink(nav.dashboard)).not.toHaveAttribute('aria-current');
    expect(inlineLink(nav.clientes)).not.toHaveAttribute('aria-current');
  });

  it('logo links to the overview with the home accessible name', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    const homeLinks = screen.getAllByRole('link', { name: topbar.homeAriaLabel });
    expect(homeLinks[0]).toHaveAttribute('href', '/dashboard/overview');
  });
});

// ── Breadcrumb ──────────────────────────────────────────────────────────────

describe('DashboardHeader — breadcrumb', () => {
  it('renders a navigation landmark named "Ubicación actual"', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    expect(
      screen.getByRole('navigation', { name: topbar.breadcrumbAriaLabel }),
    ).toBeInTheDocument();
  });

  it('shows the current page label with aria-current="page"', () => {
    render(<DashboardHeader {...baseProps({ currentLabel: 'Terapeutas' })} />, {
      wrapper: Wrapper,
    });
    const crumbs = screen.getByRole('navigation', { name: topbar.breadcrumbAriaLabel });
    expect(within(crumbs).getByText('Terapeutas')).toHaveAttribute('aria-current', 'page');
  });

  it('links home and the "Estudio" crumb to the overview', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    const crumbs = screen.getByRole('navigation', { name: topbar.breadcrumbAriaLabel });
    expect(within(crumbs).getByRole('link', { name: topbar.homeAriaLabel })).toHaveAttribute(
      'href',
      '/dashboard/overview',
    );
    expect(within(crumbs).getByRole('link', { name: topbar.studioLabel })).toHaveAttribute(
      'href',
      '/dashboard/overview',
    );
  });
});

// ── Language menu ───────────────────────────────────────────────────────────

describe('DashboardHeader — language menu', () => {
  it('renders a single "Idioma" button', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    expect(screen.getAllByRole('button', { name: topbar.langGroupAriaLabel })).toHaveLength(1);
  });

  it('opens a menu with "Español" and "English"', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.langGroupAriaLabel }));

    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: topbar.lang.es })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: topbar.lang.en })).toBeInTheDocument();
  });

  it('calls onChangeLang("en") when "English" is chosen', () => {
    const onChangeLang = vi.fn();
    render(<DashboardHeader {...baseProps({ onChangeLang })} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.langGroupAriaLabel }));
    fireEvent.click(screen.getByRole('menuitem', { name: topbar.lang.en }));

    expect(onChangeLang).toHaveBeenCalledTimes(1);
    expect(onChangeLang).toHaveBeenCalledWith('en');
  });

  it('calls onChangeLang("es") when "Español" is chosen', () => {
    const onChangeLang = vi.fn();
    render(<DashboardHeader {...baseProps({ currentLang: 'en', onChangeLang })} />, {
      wrapper: Wrapper,
    });

    fireEvent.click(screen.getByRole('button', { name: topbar.langGroupAriaLabel }));
    fireEvent.click(screen.getByRole('menuitem', { name: topbar.lang.es }));

    expect(onChangeLang).toHaveBeenCalledWith('es');
  });

  it('closes the language menu after choosing an option', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.langGroupAriaLabel }));
    fireEvent.click(screen.getByRole('menuitem', { name: topbar.lang.en }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

// ── User pill ───────────────────────────────────────────────────────────────

describe('DashboardHeader — account button', () => {
  it('renders a "Mi cuenta" button with initials, name and role', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    const account = screen.getByRole('button', { name: topbar.accountAriaLabel });
    expect(within(account).getByText('NA')).toBeInTheDocument();
    expect(within(account).getByText('Naree Arun')).toBeInTheDocument();
    expect(within(account).getByText('Recepción')).toBeInTheDocument();
  });
});

// ── Mobile hamburger panel ──────────────────────────────────────────────────

describe('DashboardHeader — mobile panel', () => {
  it('starts closed: burger says "Abrir…", aria-expanded=false, no panel nav', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });
    const burger = screen.getByRole('button', { name: topbar.openMenuAriaLabel });
    expect(burger).toHaveAttribute('aria-expanded', 'false');
    expect(queryPanelNav()).not.toBeInTheDocument();
  });

  it('opens the panel on click and flips aria-expanded + label', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));

    const burger = screen.getByRole('button', { name: topbar.closeMenuAriaLabel });
    expect(burger).toHaveAttribute('aria-expanded', 'true');
    expect(within(getPanelNav()).getAllByRole('link')).toHaveLength(4);
  });

  it('aria-controls points to the open panel', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));

    const controlsId = getBurger().getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    expect(getPanelNav().parentElement).toHaveAttribute('id', controlsId);
  });

  it('moves focus to the first panel link on open', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));

    expect(within(getPanelNav()).getAllByRole('link')[0]).toHaveFocus();
  });

  it('Escape closes the panel', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(queryPanelNav()).not.toBeInTheDocument();
    expect(getBurger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('Escape returns focus to the burger button', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.getByRole('button', { name: topbar.openMenuAriaLabel })).toHaveFocus();
  });

  it('clicking a panel link closes the panel', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));
    fireEvent.click(within(getPanelNav()).getByRole('link', { name: nav.clientes }));

    expect(queryPanelNav()).not.toBeInTheDocument();
    expect(getBurger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('clicking the link of the page already open also closes the panel', () => {
    render(<DashboardHeader {...baseProps({ pathname: '/dashboard/agenda' })} />, {
      wrapper: Wrapper,
    });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));
    fireEvent.click(within(getPanelNav()).getByRole('link', { name: nav.agenda }));

    expect(getBurger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('clicking the burger again closes the panel', () => {
    render(<DashboardHeader {...baseProps()} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));
    fireEvent.click(screen.getByRole('button', { name: topbar.closeMenuAriaLabel }));

    expect(queryPanelNav()).not.toBeInTheDocument();
  });

  it('a pathname change closes the panel (derived state)', () => {
    const props = baseProps({ pathname: '/dashboard/agenda' });
    const { rerender } = render(<DashboardHeader {...props} />, { wrapper: Wrapper });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));
    expect(getBurger()).toHaveAttribute('aria-expanded', 'true');

    rerender(<DashboardHeader {...props} pathname="/dashboard/clientes" />);

    expect(getBurger()).toHaveAttribute('aria-expanded', 'false');
    expect(queryPanelNav()).not.toBeInTheDocument();
  });

  it('marks the active link with aria-current inside the panel too', () => {
    render(<DashboardHeader {...baseProps({ pathname: '/dashboard/agenda' })} />, {
      wrapper: Wrapper,
    });

    fireEvent.click(screen.getByRole('button', { name: topbar.openMenuAriaLabel }));

    expect(within(getPanelNav()).getByRole('link', { name: nav.agenda })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
