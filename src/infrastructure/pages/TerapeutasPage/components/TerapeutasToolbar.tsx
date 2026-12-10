/**
 * TerapeutasToolbar — filter bar of the Terapeutas page (shared by both page
 * tabs): Centro / Especialidad / orden selects, estado tabs with counters and
 * the search field (`/` shortcut; matches name and especialidades).
 *
 * The estado tabs are toggle buttons in a labelled group (`aria-pressed`);
 * each counter is visual-only (`aria-hidden`) and repeated as hidden text.
 * Selects are native (keyboard / screen reader / mobile pickers for free)
 * wrapped in a pill. «Todos» counts only the active team; inactive therapists
 * live in their own tab.
 */

import { useEffect, useId, useRef } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { ICentro } from '@domain/models';
import type { TCentroId } from '@domain/types';
import type { TTerapeutasSort, TTerapeutasTab } from '@infra/hooks/useTerapeutasFilter';
import {
  IcoChevronDown,
  IcoPin,
  IcoSearch,
  IcoSort,
} from '@infra/components/ui/domain/TerapeutaCard/terapeuta.icons';
import {
  StyledKbd,
  StyledNativeSelect,
  StyledSearch,
  StyledSearchInput,
  StyledSelectIcon,
  StyledSelectPill,
  StyledSelects,
  StyledSelectValue,
  StyledTab,
  StyledTabCount,
  StyledTabs,
  StyledToolbar,
  StyledValueVariant,
} from './TerapeutasToolbar.styles';

const TERAPEUTAS_TABS: readonly TTerapeutasTab[] = [
  'todos',
  'en_sala',
  'disponibles',
  'descanso',
  'inactivos',
];

const TERAPEUTAS_SORTS: readonly TTerapeutasSort[] = [
  'nombre_asc',
  'nombre_desc',
  'sesiones_desc',
  'ingresos_desc',
];

const isSort = (value: string): value is TTerapeutasSort =>
  (TERAPEUTAS_SORTS as readonly string[]).includes(value);

/** True when the keystroke happens inside something that takes text input. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

interface ITerapeutasToolbarProps {
  readonly centros: readonly ICentro[];
  readonly centroId: TCentroId | null;
  readonly especialidades: readonly string[];
  readonly especialidad: string | null;
  readonly sort: TTerapeutasSort;
  readonly tab: TTerapeutasTab;
  readonly counts: Readonly<Record<TTerapeutasTab, number>>;
  readonly search: string;
  readonly isLoading: boolean;
  /** Disables the `/` shortcut while a modal owns the keyboard. */
  readonly shortcutEnabled: boolean;
  readonly onCentroChange: (id: TCentroId) => void;
  readonly onEspecialidadChange: (value: string | null) => void;
  readonly onSortChange: (value: TTerapeutasSort) => void;
  readonly onTabChange: (tab: TTerapeutasTab) => void;
  readonly onSearchChange: (value: string) => void;
}

export const TerapeutasToolbar = ({
  centros,
  centroId,
  especialidades,
  especialidad,
  sort,
  tab,
  counts,
  search,
  isLoading,
  shortcutEnabled,
  onCentroChange,
  onEspecialidadChange,
  onSortChange,
  onTabChange,
  onSearchChange,
}: ITerapeutasToolbarProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const searchRef = useRef<HTMLInputElement>(null);
  const centroSelectId = useId();
  const especialidadSelectId = useId();
  const sortSelectId = useId();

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

  const centroLabel = centros.find((c) => c.id === centroId)?.nombre ?? t('toolbar.centro');

  const handleCentro = (value: string): void => {
    const id = Number(value);
    if (Number.isFinite(id) && id > 0) onCentroChange(id);
  };

  return (
    <StyledToolbar aria-label={t('toolbar.label')}>
      <StyledSelects>
        <StyledSelectPill>
          <StyledSelectIcon $slot="lead" aria-hidden="true">
            <IcoPin />
          </StyledSelectIcon>
          <VisuallyHidden>
            <label htmlFor={centroSelectId}>{t('toolbar.centro_aria')}</label>
          </VisuallyHidden>
          <StyledSelectValue $withLead aria-hidden="true">
            {centroLabel}
          </StyledSelectValue>
          <StyledNativeSelect
            id={centroSelectId}
            value={centroId === null ? '' : String(centroId)}
            disabled={centros.length === 0}
            onChange={(e) => {
              handleCentro(e.target.value);
            }}
          >
            {centroId === null && <option value="">{t('toolbar.centro')}</option>}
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
            <label htmlFor={especialidadSelectId}>{t('toolbar.especialidad_aria')}</label>
          </VisuallyHidden>
          <StyledSelectValue aria-hidden="true">
            {especialidad ?? t('toolbar.especialidad')}
          </StyledSelectValue>
          <StyledNativeSelect
            id={especialidadSelectId}
            value={especialidad ?? ''}
            onChange={(e) => {
              onEspecialidadChange(e.target.value === '' ? null : e.target.value);
            }}
          >
            <option value="">{t('toolbar.especialidad')}</option>
            {especialidad !== null && !especialidades.includes(especialidad) && (
              <option value={especialidad}>{especialidad}</option>
            )}
            {especialidades.map((esp) => (
              <option key={esp} value={esp}>
                {esp}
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
            <label htmlFor={sortSelectId}>{t('toolbar.sort_aria')}</label>
          </VisuallyHidden>
          <StyledSelectValue $withLead aria-hidden="true">
            <StyledValueVariant $variant="full">{t(`toolbar.sort_${sort}`)}</StyledValueVariant>
            <StyledValueVariant $variant="short">
              {t(`toolbar.sort_short_${sort}`)}
            </StyledValueVariant>
          </StyledSelectValue>
          <StyledNativeSelect
            id={sortSelectId}
            value={sort}
            onChange={(e) => {
              if (isSort(e.target.value)) onSortChange(e.target.value);
            }}
          >
            {TERAPEUTAS_SORTS.map((key) => (
              <option key={key} value={key}>
                {t(`toolbar.sort_${key}`)}
              </option>
            ))}
          </StyledNativeSelect>
          <StyledSelectIcon $slot="chevron" aria-hidden="true">
            <IcoChevronDown />
          </StyledSelectIcon>
        </StyledSelectPill>
      </StyledSelects>

      <StyledTabs role="group" aria-label={t('toolbar.statusFilter')}>
        {TERAPEUTAS_TABS.map((key) => {
          const count = counts[key];
          const isActive = tab === key;
          const showCount = !isLoading && (count > 0 || isActive);
          return (
            <StyledTab
              key={key}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                onTabChange(key);
              }}
            >
              {t(`tabs.${key}`)}
              {showCount && (
                <>
                  <StyledTabCount aria-hidden="true">{count}</StyledTabCount>
                  <VisuallyHidden>{`, ${t('toolbar.count_aria', { count })}`}</VisuallyHidden>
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
          value={search}
          onChange={(e) => {
            onSearchChange(e.target.value);
          }}
          placeholder={t('toolbar.search_placeholder')}
          aria-label={t('toolbar.search_aria')}
          aria-keyshortcuts="/"
          autoComplete="off"
          spellCheck={false}
        />
        <StyledKbd aria-hidden="true">/</StyledKbd>
      </StyledSearch>
    </StyledToolbar>
  );
};
