/**
 * RitualesStates — non-data states of the services section: loading skeleton
 * cards, load error with retry, empty-with-filters («Limpiar filtros») and
 * absolute empty (no services at all → «Nuevo masaje»).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import { IcoPlus } from './rituales.icons';
import { StyledOutlinePill, StyledSolidPill } from './rituales.shared.styles';
import {
  StyledSkeletonBody,
  StyledSkeletonCard,
  StyledSkeletonGrid,
  StyledSkeletonHeader,
  StyledStateBlock,
  StyledStateText,
  StyledStateTitle,
} from './RitualesStates.styles';

const SKELETON_CARDS = [0, 1, 2, 3] as const;

export const RitualesLoading = (): ReactElement => {
  const { t } = useTranslation('rituales');
  return (
    <StyledSkeletonGrid role="status" aria-label={t('page.loading')}>
      {SKELETON_CARDS.map((i) => (
        <StyledSkeletonCard key={i} aria-hidden="true">
          <StyledSkeletonHeader>
            <Skeleton variant="circular" width={40} height={40} />
            <Skeleton variant="text" width="45%" height="14px" />
          </StyledSkeletonHeader>
          <StyledSkeletonBody>
            <Skeleton variant="text" width="70%" height="20px" />
            <Skeleton variant="text" width="55%" height="14px" />
            <Skeleton variant="text" width="35%" height="14px" />
            <Skeleton variant="text" width="25%" height="24px" />
          </StyledSkeletonBody>
        </StyledSkeletonCard>
      ))}
    </StyledSkeletonGrid>
  );
};

export const RitualesError = ({ onRetry }: { readonly onRetry: () => void }): ReactElement => {
  const { t } = useTranslation('rituales');
  return (
    <StyledStateBlock role="alert">
      <StyledStateTitle>{t('page.error.title')}</StyledStateTitle>
      <StyledStateText>{t('page.error.description')}</StyledStateText>
      <StyledOutlinePill type="button" onClick={onRetry}>
        {t('page.error.retry')}
      </StyledOutlinePill>
    </StyledStateBlock>
  );
};

export const RitualesEmptyFiltered = ({
  onClear,
}: {
  readonly onClear: () => void;
}): ReactElement => {
  const { t } = useTranslation('rituales');
  return (
    <StyledStateBlock>
      <StyledStateTitle>{t('page.empty.filteredTitle')}</StyledStateTitle>
      <StyledStateText>{t('page.empty.filteredDescription')}</StyledStateText>
      <StyledOutlinePill type="button" onClick={onClear}>
        {t('page.activeFilters.clear')}
      </StyledOutlinePill>
    </StyledStateBlock>
  );
};

export const RitualesEmptyAbsolute = ({
  onCreate,
}: {
  /** Undefined for read-only roles (no create button). */
  readonly onCreate?: () => void;
}): ReactElement => {
  const { t } = useTranslation('rituales');
  return (
    <StyledStateBlock>
      <StyledStateTitle>{t('page.empty.absoluteTitle')}</StyledStateTitle>
      <StyledStateText>{t('page.empty.absoluteDescription')}</StyledStateText>
      {onCreate !== undefined && (
        <StyledSolidPill type="button" onClick={onCreate}>
          <IcoPlus />
          {t('page.newBtn')}
        </StyledSolidPill>
      )}
    </StyledStateBlock>
  );
};
