/**
 * CentrosToolbar — city filter (cities taken from the data), sort selector,
 * tabs with real counters (Todos / Abiertos hoy / Con suite pareja / Con
 * incidencias) and the search field («/» focuses it).
 *
 * Tabs are toggle buttons in a labelled group (`aria-pressed`); each counter is
 * visual-only and repeated as hidden text («Abiertos hoy, 2 centros»).
 * Layout is CSS-only (grid areas); only the sort labels shorten on mobile.
 */

import { useEffect, useId, useRef } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { CENTRO_SORT_KEYS, TABS, TAB_I18N_KEY, isCentroSortKey } from './centros.types';
import type { TCentroSortKey, TTab } from './centros.types';
import { IcoChevronDown, IcoPin, IcoSearch, IcoSort } from './centros.icons';
import {
  StyledKbd,
  StyledNativeSelect,
  StyledSearch,
  StyledSearchInput,
  StyledSelectIcon,
  StyledSelectPill,
  StyledTab,
  StyledTabCount,
  StyledTabs,
  StyledToolbar,
} from './CentrosToolbar.styles';

/** True when the keystroke happens inside something that takes text input. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

interface ICentrosToolbarProps {
  readonly ciudades: readonly string[];
  readonly ciudad: string;
  readonly sortKey: TCentroSortKey;
  readonly activeTab: TTab;
  readonly tabCounts: Readonly<Record<TTab, number>>;
  readonly searchQuery: string;
  readonly isMobile: boolean;
  readonly isLoading: boolean;
  /** Disables the `/` shortcut while a modal owns the keyboard. */
  readonly shortcutEnabled: boolean;
  readonly onCiudadChange: (ciudad: string) => void;
  readonly onSortChange: (key: TCentroSortKey) => void;
  readonly onTabChange: (tab: TTab) => void;
  readonly onSearchChange: (query: string) => void;
}

export const CentrosToolbar = ({
  ciudades,
  ciudad,
  sortKey,
  activeTab,
  tabCounts,
  searchQuery,
  isMobile,
  isLoading,
  shortcutEnabled,
  onCiudadChange,
  onSortChange,
  onTabChange,
  onSearchChange,
}: ICentrosToolbarProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);
  const searchRef = useRef<HTMLInputElement>(null);
  const ciudadId = useId();
  const sortId = useId();

  // `/` focuses the search unless the user is already typing somewhere.
  useEffect(() => {
    if (!shortcutEnabled) return undefined;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcutEnabled]);

  const sortLabelKey = isMobile ? 'sortShort' : 'sort';

  return (
    <StyledToolbar aria-label={t('dashboard:centros.toolbar.label')}>
      <StyledSelectPill $area="ciudad">
        <StyledSelectIcon $slot="lead" aria-hidden="true">
          <IcoPin />
        </StyledSelectIcon>
        <VisuallyHidden>
          <label htmlFor={ciudadId}>{t('dashboard:centros.toolbar.ciudadAria')}</label>
        </VisuallyHidden>
        <StyledNativeSelect
          id={ciudadId}
          value={ciudad}
          onChange={(e) => {
            onCiudadChange(e.target.value);
          }}
        >
          <option value="">{t('dashboard:centros.toolbar.ciudad')}</option>
          {ciudades.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </StyledNativeSelect>
        <StyledSelectIcon $slot="chevron" aria-hidden="true">
          <IcoChevronDown />
        </StyledSelectIcon>
      </StyledSelectPill>

      <StyledSelectPill $area="sort">
        <StyledSelectIcon $slot="lead" aria-hidden="true">
          <IcoSort />
        </StyledSelectIcon>
        <VisuallyHidden>
          <label htmlFor={sortId}>{t('dashboard:centros.toolbar.orden')}</label>
        </VisuallyHidden>
        <StyledNativeSelect
          id={sortId}
          value={sortKey}
          onChange={(e) => {
            if (isCentroSortKey(e.target.value)) onSortChange(e.target.value);
          }}
        >
          {CENTRO_SORT_KEYS.map((key) => (
            <option key={key} value={key}>
              {t(`dashboard:centros.toolbar.${sortLabelKey}.${key}`)}
            </option>
          ))}
        </StyledNativeSelect>
        <StyledSelectIcon $slot="chevron" aria-hidden="true">
          <IcoChevronDown />
        </StyledSelectIcon>
      </StyledSelectPill>

      <StyledTabs role="group" aria-label={t('dashboard:centros.tabs.ariaLabel')}>
        {TABS.map((tab) => (
          <StyledTab
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            onClick={() => {
              onTabChange(tab);
            }}
          >
            {t(`dashboard:centros.tabs.${TAB_I18N_KEY[tab]}`)}
            {!isLoading && (
              <>
                <StyledTabCount aria-hidden="true">{tabCounts[tab]}</StyledTabCount>
                <VisuallyHidden>
                  {`, ${t('dashboard:centros.tabs.countAria', { count: tabCounts[tab] })}`}
                </VisuallyHidden>
              </>
            )}
          </StyledTab>
        ))}
      </StyledTabs>

      <StyledSearch>
        <IcoSearch />
        <StyledSearchInput
          ref={searchRef}
          type="search"
          value={searchQuery}
          onChange={(e) => {
            onSearchChange(e.target.value);
          }}
          placeholder={t('dashboard:centros.toolbar.buscarPlaceholder')}
          aria-label={t('dashboard:centros.toolbar.buscar')}
          aria-keyshortcuts="/"
          autoComplete="off"
          spellCheck={false}
        />
        {!isMobile && <StyledKbd aria-hidden="true">/</StyledKbd>}
      </StyledSearch>
    </StyledToolbar>
  );
};
