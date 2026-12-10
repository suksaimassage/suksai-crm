/**
 * RitualesResultsHeader — heading of the main services section:
 *
 *   «Masajes activos» (4) ─────────────────────────────  [▦|≡]
 *   [Estado: Activos ✕] [Centro: Suksai Centro ✕]  Limpiar filtros   4 masajes encontrados
 *
 * The h2 follows the estado tab. Each active-filter chip is a button whose
 * accessible name says what it removes. The result count is a polite live
 * region so filtering is announced.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { TRitualesTab } from '@infra/utils/rituales.list';
import type { TRitualesView } from '../useRitualesListState';
import { IcoClose, IcoGrid, IcoList } from './rituales.icons';
import {
  StyledActiveChip,
  StyledClearButton,
  StyledFiltersRow,
  StyledResultCount,
  StyledSectionCount,
  StyledSectionLine,
  StyledSectionTitle,
  StyledTitleRow,
  StyledViewButton,
  StyledViewToggle,
} from './RitualesResultsHeader.styles';

export interface IActiveFilterChip {
  readonly id: string;
  /** Visible text, e.g. «Estado: Activos». */
  readonly label: string;
  readonly onRemove: () => void;
}

interface IRitualesResultsHeaderProps {
  readonly titleId: string;
  readonly tab: TRitualesTab;
  /** Services shown in the main section (principales). */
  readonly sectionCount: number;
  /** Every service matching the filters (principales + complementos). */
  readonly totalCount: number;
  readonly chips: readonly IActiveFilterChip[];
  readonly canClear: boolean;
  readonly isLoading: boolean;
  readonly view: TRitualesView;
  readonly onViewChange: (view: TRitualesView) => void;
  readonly onClear: () => void;
}

export const RitualesResultsHeader = ({
  titleId,
  tab,
  sectionCount,
  totalCount,
  chips,
  canClear,
  isLoading,
  view,
  onViewChange,
  onClear,
}: IRitualesResultsHeaderProps): ReactElement => {
  const { t } = useTranslation('rituales');

  return (
    <>
      <StyledTitleRow>
        <StyledSectionTitle id={titleId}>
          {t(`page.sectionTitle.${tab}`)}
          {!isLoading && (
            <>
              <StyledSectionCount aria-hidden="true">{sectionCount}</StyledSectionCount>
              <VisuallyHidden>{`, ${t('filters.countAria', { count: sectionCount })}`}</VisuallyHidden>
            </>
          )}
        </StyledSectionTitle>
        <StyledSectionLine aria-hidden="true" />
        <StyledViewToggle role="group" aria-label={t('page.view.label')}>
          <StyledViewButton
            type="button"
            aria-pressed={view === 'cuadricula'}
            aria-label={t('page.view.cuadricula')}
            title={t('page.view.cuadricula')}
            onClick={() => {
              onViewChange('cuadricula');
            }}
          >
            <IcoGrid />
          </StyledViewButton>
          <StyledViewButton
            type="button"
            aria-pressed={view === 'lista'}
            aria-label={t('page.view.lista')}
            title={t('page.view.lista')}
            onClick={() => {
              onViewChange('lista');
            }}
          >
            <IcoList />
          </StyledViewButton>
        </StyledViewToggle>
      </StyledTitleRow>

      <StyledFiltersRow>
        {chips.map((chip) => (
          <StyledActiveChip
            key={chip.id}
            type="button"
            aria-label={t('page.activeFilters.removeAria', { filtro: chip.label })}
            onClick={chip.onRemove}
          >
            {chip.label}
            <IcoClose />
          </StyledActiveChip>
        ))}
        {canClear && (
          <StyledClearButton type="button" onClick={onClear}>
            {t('page.activeFilters.clear')}
          </StyledClearButton>
        )}
        <StyledResultCount role="status" aria-live="polite">
          {isLoading ? '' : t('page.resultCount', { count: totalCount })}
        </StyledResultCount>
      </StyledFiltersRow>
    </>
  );
};
