/**
 * RitualesToolbar — filter bar of the Masajes catalogue: Centro / Duración /
 * orden selects, estado tabs with counters and the search field (`/`).
 *
 * The estado tabs are toggle buttons in a labelled group (`aria-pressed`);
 * each counter is visual-only (`aria-hidden`) and repeated as hidden text so a
 * tab is announced «Activos, 4 masajes». Selects are native (keyboard / screen
 * reader / mobile pickers for free) wrapped in a pill; their «no filter»
 * option shows the field name, as in the design.
 */

import { useEffect, useId, useRef } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { ICentro } from '@domain/models';
import type { TCentroId } from '@domain/types';
import { DURACION_RANGOS, RITUALES_TABS } from '@infra/utils/rituales.list';
import type {
  IRitualesFiltros,
  TDuracionFiltro,
  TRitualesSortKey,
  TRitualesTab,
  TTabCounts,
} from '@infra/utils/rituales.list';
import { RITUALES_SORT_KEYS } from '../useRitualesListState';
import { IcoChevronDown, IcoSearch, IcoSort } from './rituales.icons';
import {
  StyledKbd,
  StyledNativeSelect,
  StyledSearch,
  StyledSearchInput,
  StyledSelectIcon,
  StyledSelectPill,
  StyledSelects,
  StyledTab,
  StyledTabCount,
  StyledTabs,
  StyledToolbar,
} from './RitualesToolbar.styles';

const DURACION_KEYS = Object.keys(DURACION_RANGOS) as readonly Exclude<TDuracionFiltro, 'todas'>[];

const isDuracion = (value: string): value is TDuracionFiltro =>
  value === 'todas' || (DURACION_KEYS as readonly string[]).includes(value);

const isSortKey = (value: string): value is TRitualesSortKey =>
  (RITUALES_SORT_KEYS as readonly string[]).includes(value);

/** True when the keystroke happens inside something that takes text input. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

interface IRitualesToolbarProps {
  readonly filtros: IRitualesFiltros;
  readonly sortKey: TRitualesSortKey;
  readonly centros: readonly ICentro[];
  readonly tabCounts: TTabCounts;
  readonly isLoading: boolean;
  /** Disables the `/` shortcut while a modal owns the keyboard. */
  readonly shortcutEnabled: boolean;
  readonly onTabChange: (tab: TRitualesTab) => void;
  readonly onCentroChange: (id: TCentroId | null) => void;
  readonly onDuracionChange: (duracion: TDuracionFiltro) => void;
  readonly onSortChange: (key: TRitualesSortKey) => void;
  readonly onSearchChange: (value: string) => void;
}

export const RitualesToolbar = ({
  filtros,
  sortKey,
  centros,
  tabCounts,
  isLoading,
  shortcutEnabled,
  onTabChange,
  onCentroChange,
  onDuracionChange,
  onSortChange,
  onSearchChange,
}: IRitualesToolbarProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const searchRef = useRef<HTMLInputElement>(null);
  const centroId = useId();
  const duracionId = useId();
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

  const handleCentro = (value: string): void => {
    if (value === '') {
      onCentroChange(null);
      return;
    }
    const id = Number(value);
    if (Number.isFinite(id)) onCentroChange(id);
  };

  // A filtered centro that is no longer active still needs an <option>.
  const selectedCentroMissing =
    filtros.centroId !== null && !centros.some((c) => c.id === filtros.centroId);

  return (
    <StyledToolbar aria-label={t('filters.label')}>
      <StyledSelects>
        <StyledSelectPill>
          <VisuallyHidden>
            <label htmlFor={centroId}>{t('filters.centroAria')}</label>
          </VisuallyHidden>
          <StyledNativeSelect
            id={centroId}
            value={filtros.centroId === null ? '' : String(filtros.centroId)}
            onChange={(e) => {
              handleCentro(e.target.value);
            }}
          >
            <option value="">{t('filters.centro')}</option>
            {selectedCentroMissing && (
              <option value={String(filtros.centroId)}>{t('filters.centroDesconocido')}</option>
            )}
            {centros.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.nombre}
              </option>
            ))}
          </StyledNativeSelect>
          <StyledSelectIcon $slot="chevron" aria-hidden="true">
            <IcoChevronDown />
          </StyledSelectIcon>
        </StyledSelectPill>

        <StyledSelectPill>
          <VisuallyHidden>
            <label htmlFor={duracionId}>{t('filters.duracionAria')}</label>
          </VisuallyHidden>
          <StyledNativeSelect
            id={duracionId}
            value={filtros.duracion}
            onChange={(e) => {
              if (isDuracion(e.target.value)) onDuracionChange(e.target.value);
            }}
          >
            <option value="todas">{t('filters.duracion')}</option>
            {DURACION_KEYS.map((key) => (
              <option key={key} value={key}>
                {t(`filters.duracionOpciones.${key}`)}
              </option>
            ))}
          </StyledNativeSelect>
          <StyledSelectIcon $slot="chevron" aria-hidden="true">
            <IcoChevronDown />
          </StyledSelectIcon>
        </StyledSelectPill>

        <StyledSelectPill>
          <StyledSelectIcon $slot="lead" aria-hidden="true">
            <IcoSort />
          </StyledSelectIcon>
          <VisuallyHidden>
            <label htmlFor={sortId}>{t('filters.ordenAria')}</label>
          </VisuallyHidden>
          <StyledNativeSelect
            id={sortId}
            $withLead
            value={sortKey}
            onChange={(e) => {
              if (isSortKey(e.target.value)) onSortChange(e.target.value);
            }}
          >
            {RITUALES_SORT_KEYS.map((key) => (
              <option key={key} value={key}>
                {t(`filters.orden.${key}`)}
              </option>
            ))}
          </StyledNativeSelect>
          <StyledSelectIcon $slot="chevron" aria-hidden="true">
            <IcoChevronDown />
          </StyledSelectIcon>
        </StyledSelectPill>
      </StyledSelects>

      <StyledTabs role="group" aria-label={t('filters.tabsAria')}>
        {RITUALES_TABS.map((tab) => {
          const count = tabCounts[tab];
          const isActive = filtros.tab === tab;
          const showCount = !isLoading && (count > 0 || isActive);
          return (
            <StyledTab
              key={tab}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                onTabChange(tab);
              }}
            >
              {t(`filters.tabs.${tab}`)}
              {showCount && (
                <>
                  <StyledTabCount aria-hidden="true">{count}</StyledTabCount>
                  <VisuallyHidden>{`, ${t('filters.countAria', { count })}`}</VisuallyHidden>
                </>
              )}
            </StyledTab>
          );
        })}
      </StyledTabs>

      <StyledSearch>
        <IcoSearch />
        <StyledSearchInput
          ref={searchRef}
          type="search"
          value={filtros.busqueda}
          onChange={(e) => {
            onSearchChange(e.target.value);
          }}
          placeholder={t('filters.searchPlaceholder')}
          aria-label={t('filters.searchAria')}
          aria-keyshortcuts="/"
          autoComplete="off"
          spellCheck={false}
        />
        <StyledKbd aria-hidden="true">/</StyledKbd>
      </StyledSearch>
    </StyledToolbar>
  );
};
