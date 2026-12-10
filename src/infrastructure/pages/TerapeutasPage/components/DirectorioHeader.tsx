/**
 * DirectorioHeader — title row of the Directorio tab: serif «Directorio»
 * (h2), role chips («3 masajistas», «1 recepcionista»), the result summary
 * «N terapeutas · orden: Nombre · A–Z» (live region) and the grid / list
 * toggle. Below md the summary and the toggle are hidden (design).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { IcoGrid, IcoList } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.icons';
import type { IRolCounts } from '@infra/utils/terapeutas.directory';
import {
  StyledChip,
  StyledChips,
  StyledResumen,
  StyledTitle,
  StyledTitleRow,
  StyledTrailing,
  StyledViewButton,
  StyledViewToggle,
} from './DirectorioHeader.styles';

export type TDirectorioView = 'grid' | 'list';

interface IDirectorioHeaderProps {
  readonly titleId: string;
  readonly rolCounts: IRolCounts;
  readonly total: number;
  readonly sortLabel: string;
  readonly isLoading: boolean;
  readonly view: TDirectorioView;
  readonly onViewChange: (view: TDirectorioView) => void;
}

export const DirectorioHeader = ({
  titleId,
  rolCounts,
  total,
  sortLabel,
  isLoading,
  view,
  onViewChange,
}: IDirectorioHeaderProps): ReactElement => {
  const { t } = useTranslation('terapeutas');

  return (
    <StyledTitleRow>
      <StyledTitle id={titleId}>{t('directorio.title')}</StyledTitle>
      {!isLoading && (
        <StyledChips>
          {rolCounts.masajistas > 0 && (
            <StyledChip $variant="jungle">
              {t('directorio.masajistas', { count: rolCounts.masajistas })}
            </StyledChip>
          )}
          {rolCounts.recepcionistas > 0 && (
            <StyledChip $variant="neutral">
              {t('directorio.recepcionistas', { count: rolCounts.recepcionistas })}
            </StyledChip>
          )}
        </StyledChips>
      )}
      <StyledTrailing>
        <StyledResumen role="status" aria-live="polite">
          {isLoading
            ? ''
            : t('directorio.resumen', {
                total: t('directorio.total', { count: total }),
                orden: sortLabel,
              })}
        </StyledResumen>
        <StyledViewToggle role="group" aria-label={t('directorio.view.label')}>
          <StyledViewButton
            type="button"
            aria-pressed={view === 'grid'}
            aria-label={t('directorio.view.grid')}
            title={t('directorio.view.grid')}
            onClick={() => {
              onViewChange('grid');
            }}
          >
            <IcoGrid />
          </StyledViewButton>
          <StyledViewButton
            type="button"
            aria-pressed={view === 'list'}
            aria-label={t('directorio.view.list')}
            title={t('directorio.view.list')}
            onClick={() => {
              onViewChange('list');
            }}
          >
            <IcoList />
          </StyledViewButton>
        </StyledViewToggle>
      </StyledTrailing>
    </StyledTitleRow>
  );
};
