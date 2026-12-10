/**
 * ClientesToolbar — segment chips (counted over ALL rows), search with the `/`
 * shortcut, sort selector and list / grid toggle.
 *
 * Chips are toggle buttons in a labelled group (`aria-pressed`); each counter
 * is visual-only (`aria-hidden`) and repeated as hidden text so the button is
 * announced as «Nuevo, 4 clientes». On mobile the chips scroll horizontally,
 * hide empty segments (except «Todos» and the active one) and show a «›»
 * scroll affordance; the sort selector collapses into an icon button.
 */

import { useEffect, useId, useRef } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { TClienteSortKey } from '@infra/utils/clientes.list';
import type { TClienteSegmentFilter } from '../Clientes.types';
import { SORT_KEYS } from '../useClientesListState';
import type { TClientesView } from '../useClientesListState';
import {
  IcoChevronDown,
  IcoChevronRight,
  IcoGrid,
  IcoList,
  IcoSearch,
  IcoSort,
} from './clientes.icons';
import {
  StyledChip,
  StyledChipCount,
  StyledChipDot,
  StyledChipGroup,
  StyledChipScrollButton,
  StyledChipsRow,
  StyledControls,
  StyledKbd,
  StyledNativeSelect,
  StyledSearch,
  StyledSearchInput,
  StyledSelectIcon,
  StyledSelectPill,
  StyledSortIconButton,
  StyledToolbar,
  StyledViewButton,
  StyledViewToggle,
} from './ClientesToolbar.styles';

const SEGMENTS: readonly TClienteSegmentFilter[] = [
  'todos',
  'vip',
  'activo',
  'nuevo',
  'en_riesgo',
  'inactivo',
];

const isSortKey = (value: string): value is TClienteSortKey =>
  (SORT_KEYS as readonly string[]).includes(value);

/** True when the keystroke happens inside something that takes text input. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

interface IClientesToolbarProps {
  readonly segment: TClienteSegmentFilter;
  readonly counts: Readonly<Record<TClienteSegmentFilter, number>>;
  readonly search: string;
  readonly sortKey: TClienteSortKey;
  readonly view: TClientesView;
  readonly isMobile: boolean;
  /** Long search placeholder (tablet / small laptop rows have the room). */
  readonly longPlaceholder: boolean;
  readonly isLoading: boolean;
  /** Disables the `/` shortcut while a modal / sheet owns the keyboard. */
  readonly shortcutEnabled: boolean;
  readonly onSegmentChange: (segment: TClienteSegmentFilter) => void;
  readonly onSearchChange: (value: string) => void;
  readonly onSortChange: (key: TClienteSortKey) => void;
  readonly onViewChange: (view: TClientesView) => void;
}

export const ClientesToolbar = ({
  segment,
  counts,
  search,
  sortKey,
  view,
  isMobile,
  longPlaceholder,
  isLoading,
  shortcutEnabled,
  onSegmentChange,
  onSearchChange,
  onSortChange,
  onViewChange,
}: IClientesToolbarProps): ReactElement => {
  const { t } = useTranslation('clientes');
  const searchRef = useRef<HTMLInputElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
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

  const visibleSegments = isMobile
    ? SEGMENTS.filter((seg) => seg === 'todos' || seg === segment || counts[seg] > 0)
    : SEGMENTS;

  const handleScrollChips = (): void => {
    const el = chipsRef.current;
    if (el === null) return;
    el.scrollBy({ left: el.clientWidth * 0.6 });
  };

  const handleSortSelect = (value: string): void => {
    if (isSortKey(value)) onSortChange(value);
  };

  const placeholder = longPlaceholder ? t('toolbar.buscarPlaceholder') : t('toolbar.buscarCorto');

  const sortOptions = SORT_KEYS.map((key) => (
    <option key={key} value={key}>
      {t(`sort.${key}`)}
    </option>
  ));

  const searchField = (
    <StyledSearch>
      <IcoSearch />
      <StyledSearchInput
        ref={searchRef}
        type="search"
        value={search}
        onChange={(e) => {
          onSearchChange(e.target.value);
        }}
        placeholder={placeholder}
        aria-label={t('toolbar.buscar')}
        aria-keyshortcuts="/"
        autoComplete="off"
        spellCheck={false}
      />
      {!isMobile && <StyledKbd aria-hidden="true">/</StyledKbd>}
    </StyledSearch>
  );

  const chips = (
    <StyledChipsRow>
      <StyledChipGroup
        ref={chipsRef}
        role="group"
        aria-label={t('filter.segmento')}
        $scroll={isMobile}
      >
        {visibleSegments.map((seg) => {
          const count = counts[seg];
          const showCount = !isLoading && (seg === 'todos' || count > 0);
          return (
            <StyledChip
              key={seg}
              type="button"
              aria-pressed={segment === seg}
              $hasCount={count > 0}
              onClick={() => {
                onSegmentChange(seg);
              }}
            >
              {seg !== 'todos' && <StyledChipDot aria-hidden="true" $segment={seg} />}
              {t(`segmento.${seg}`)}
              {showCount && (
                <>
                  <StyledChipCount aria-hidden="true">{count}</StyledChipCount>
                  <VisuallyHidden>{`, ${t('toolbar.countAria', { count })}`}</VisuallyHidden>
                </>
              )}
            </StyledChip>
          );
        })}
      </StyledChipGroup>
      {isMobile && (
        // Pointer affordance only — keyboard users reach every chip with Tab.
        <StyledChipScrollButton
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={handleScrollChips}
        >
          <IcoChevronRight />
        </StyledChipScrollButton>
      )}
    </StyledChipsRow>
  );

  if (isMobile) {
    return (
      <StyledToolbar aria-label={t('toolbar.label')}>
        <StyledControls>
          {searchField}
          <StyledSortIconButton title={t('toolbar.orden')}>
            <IcoSort />
            <select
              value={sortKey}
              aria-label={t('toolbar.orden')}
              onChange={(e) => {
                handleSortSelect(e.target.value);
              }}
            >
              {sortOptions}
            </select>
          </StyledSortIconButton>
        </StyledControls>
        {chips}
      </StyledToolbar>
    );
  }

  return (
    <StyledToolbar aria-label={t('toolbar.label')}>
      {chips}
      <StyledControls>
        {searchField}
        <StyledSelectPill>
          <StyledSelectIcon $slot="lead" aria-hidden="true">
            <IcoSort />
          </StyledSelectIcon>
          <VisuallyHidden>
            <label htmlFor={sortId}>{t('toolbar.orden')}</label>
          </VisuallyHidden>
          <StyledNativeSelect
            id={sortId}
            $withLead
            value={sortKey}
            onChange={(e) => {
              handleSortSelect(e.target.value);
            }}
          >
            {sortOptions}
          </StyledNativeSelect>
          <StyledSelectIcon $slot="chevron" aria-hidden="true">
            <IcoChevronDown />
          </StyledSelectIcon>
        </StyledSelectPill>
        <StyledViewToggle role="group" aria-label={t('view.label')}>
          <StyledViewButton
            type="button"
            aria-pressed={view === 'lista'}
            aria-label={t('view.lista')}
            title={t('view.lista')}
            onClick={() => {
              onViewChange('lista');
            }}
          >
            <IcoList />
          </StyledViewButton>
          <StyledViewButton
            type="button"
            aria-pressed={view === 'cuadricula'}
            aria-label={t('view.cuadricula')}
            title={t('view.cuadricula')}
            onClick={() => {
              onViewChange('cuadricula');
            }}
          >
            <IcoGrid />
          </StyledViewButton>
        </StyledViewToggle>
      </StyledControls>
    </StyledToolbar>
  );
};
