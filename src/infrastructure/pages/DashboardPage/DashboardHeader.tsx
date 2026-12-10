/**
 * DashboardHeader.tsx
 *
 * App shell header of the redesign (Penpot "Renew - Screens" → page Layout).
 * Replaces the former sidebar: the main menu lives in the header, filtered by
 * role through `useSidebarNavigation` (a role never sees a module it cannot open).
 *
 * Responsive behaviour lives in DashboardHeader.styles.ts; this component renders
 * the navigation list twice at most — inline/row (≥ md) and the mobile panel
 * (< md, only while open).
 */

import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';

import { DropdownMenu } from '@infra/components/ui/common/DropdownMenu';
import type { DropdownEntry } from '@infra/components/ui/common/Dropdown/Dropdown.types';
import { UserMenu } from '@infra/components/ui/common/UserMenu';
import type { ISidebarGroup } from '@infra/components/ui/common/Sidebar';
import type { SupportedLanguage } from '@infra/i18n';
import { SuksaiBrandMark } from './Dashboard.brand';
import { IcoCaretDown, IcoHouse } from './Dashboard.icons';
import * as S from './DashboardHeader.styles';

// ─── Icons local to the header ──────────────────────────────────────────────

const IcoBurger = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M3 5h14M3 10h14M3 15h14"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const IcoClose = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
    <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const IcoGlobe = () => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
    <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M2.75 10h14.5M10 2.75c2 2.1 3 4.5 3 7.25s-1 5.15-3 7.25c-2-2.1-3-4.5-3-7.25s1-5.15 3-7.25z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

const IcoCheck = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M3 8.5l3 3 7-7"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ─── Props ──────────────────────────────────────────────────────────────────

interface IDashboardHeaderProps {
  /** Role-filtered menu groups (from useSidebarNavigation). */
  readonly groups: readonly ISidebarGroup[];
  readonly pathname: string;
  /** Label of the current page for the breadcrumb. */
  readonly currentLabel: string;
  readonly initials: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly currentLang: SupportedLanguage;
  readonly onChangeLang: (lang: SupportedLanguage) => void;
}

// ─── Component ──────────────────────────────────────────────────────────────

export const DashboardHeader = ({
  groups,
  pathname,
  currentLabel,
  initials,
  displayName,
  roleLabel,
  currentLang,
  onChangeLang,
}: IDashboardHeaderProps) => {
  const { t } = useTranslation('dashboard');
  // The mobile panel remembers the route it was opened on: navigating anywhere
  // else closes it without an effect (derived state, no cascading render).
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const menuOpen = openedOn === pathname;
  const setMenuOpen = (open: boolean): void => {
    setOpenedOn(open ? pathname : null);
  };
  const panelId = useId();
  const burgerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const items = groups.flatMap((g) => g.items);
  const isActive = (href: string | undefined): boolean =>
    href !== undefined && pathname.startsWith(href);

  // While open: move focus into the panel and close on Escape (focus back to burger).
  useEffect(() => {
    if (!menuOpen) return;
    panelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenedOn(null);
        burgerRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const renderItems = () =>
    items.map((item) => {
      const active = isActive(item.href);
      return (
        <li key={item.id}>
          <S.StyledNavLink
            as={Link}
            to={item.href}
            $active={active}
            aria-current={active ? 'page' : undefined}
          >
            {item.icon}
            {t(`nav.${item.id}`)}
          </S.StyledNavLink>
        </li>
      );
    });

  const langEntries: DropdownEntry[] = (['es', 'en'] as const).map((lang) => ({
    type: 'item',
    id: lang,
    label: t(`topbar.lang.${lang}`),
    icon: currentLang === lang ? <IcoCheck /> : undefined,
    onClick: () => {
      onChangeLang(lang);
    },
  }));

  return (
    <S.StyledHeaderRoot>
      <S.StyledHeaderBar>
        <S.StyledBurgerBtn
          ref={burgerRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls={panelId}
          aria-label={menuOpen ? t('topbar.closeMenuAriaLabel') : t('topbar.openMenuAriaLabel')}
          onClick={() => {
            setMenuOpen(!menuOpen);
          }}
        >
          {menuOpen ? <IcoClose /> : <IcoBurger />}
        </S.StyledBurgerBtn>

        <S.StyledLogoLink as={Link} to="/dashboard/overview" aria-label={t('topbar.homeAriaLabel')}>
          <SuksaiBrandMark color="currentColor" />
          <S.StyledLogoText aria-hidden="true">
            <S.StyledLogoWordmark>SUKSAI</S.StyledLogoWordmark>
            <S.StyledLogoSubtitle>{t('topbar.logoSubtitle')}</S.StyledLogoSubtitle>
          </S.StyledLogoText>
        </S.StyledLogoLink>

        <S.StyledNav aria-label={t('topbar.navAriaLabel')}>
          <S.StyledNavList>{renderItems()}</S.StyledNavList>
        </S.StyledNav>

        <S.StyledActions>
          <DropdownMenu
            align="right"
            minWidth="160px"
            entries={langEntries}
            trigger={
              <S.StyledRoundBtn
                type="button"
                aria-haspopup="menu"
                aria-label={t('topbar.langGroupAriaLabel')}
                title={t('topbar.langGroupAriaLabel')}
              >
                <IcoGlobe />
              </S.StyledRoundBtn>
            }
          />
          <UserMenu
            trigger={
              <S.StyledUserPill
                type="button"
                aria-haspopup="menu"
                aria-label={t('topbar.accountAriaLabel')}
              >
                <S.StyledUserAvatar aria-hidden="true">{initials}</S.StyledUserAvatar>
                <S.StyledUserMeta>
                  <strong>{displayName}</strong>
                  <span>{roleLabel}</span>
                </S.StyledUserMeta>
                <S.StyledUserCaret aria-hidden="true">
                  <IcoCaretDown />
                </S.StyledUserCaret>
              </S.StyledUserPill>
            }
          />
        </S.StyledActions>
      </S.StyledHeaderBar>

      <S.StyledCrumbRow aria-label={t('topbar.breadcrumbAriaLabel')}>
        <S.StyledCrumbLink
          as={Link}
          to="/dashboard/overview"
          aria-label={t('topbar.homeAriaLabel')}
        >
          <IcoHouse size={16} />
        </S.StyledCrumbLink>
        <S.StyledCrumbSep aria-hidden="true">/</S.StyledCrumbSep>
        <S.StyledCrumbLink as={Link} to="/dashboard/overview">
          {t('topbar.studioLabel')}
        </S.StyledCrumbLink>
        <S.StyledCrumbSep aria-hidden="true">/</S.StyledCrumbSep>
        <S.StyledCrumbCurrent aria-current="page">{currentLabel}</S.StyledCrumbCurrent>
      </S.StyledCrumbRow>

      {menuOpen && (
        <>
          <S.StyledMobileScrim
            aria-hidden="true"
            onClick={() => {
              setMenuOpen(false);
            }}
          />
          <S.StyledMobilePanel ref={panelRef} id={panelId}>
            <nav
              aria-label={t('topbar.navAriaLabel')}
              onClick={(e) => {
                // Also close when the tapped link is the page already open.
                if ((e.target as HTMLElement).closest('a')) setMenuOpen(false);
              }}
            >
              <ul>{renderItems()}</ul>
            </nav>
          </S.StyledMobilePanel>
        </>
      )}
    </S.StyledHeaderRoot>
  );
};
