/**
 * TerapeutasStates — loading / empty / error states of the Directorio tab.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import {
  StyledSkeletonCard,
  StyledSkeletonHeader,
} from '@infra/components/ui/domain/TerapeutaCard/TerapeutaCard.styles';
import { IcoUser } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.icons';
import { StyledOutlinePill, StyledSolidPill } from './terapeutas.shared.styles';
import {
  StyledStateBox,
  StyledStateDescription,
  StyledStateIcon,
  StyledStateTitle,
} from './TerapeutasStates.styles';
import { StyledCardGrid } from '../TerapeutasPage.styles';

const SKELETON_CARDS = 4;

export const TerapeutasLoading = (): ReactElement => {
  const { t } = useTranslation('terapeutas');
  return (
    <StyledCardGrid as="div" role="status" aria-label={t('page.loading')}>
      {Array.from({ length: SKELETON_CARDS }, (_, i) => (
        <StyledSkeletonCard key={i} aria-hidden="true">
          <StyledSkeletonHeader>
            <Skeleton variant="circular" width="48px" height="48px" />
            <Skeleton variant="text" width="60%" height="20px" />
          </StyledSkeletonHeader>
          <Skeleton variant="text" width="40%" height="14px" />
          <Skeleton variant="text" width="80%" height="24px" />
          <Skeleton variant="text" width="100%" height="28px" />
          <Skeleton variant="text" width="100%" height="48px" />
        </StyledSkeletonCard>
      ))}
    </StyledCardGrid>
  );
};

interface ITerapeutasEmptyProps {
  readonly isFiltered: boolean;
  readonly onClearFilters: () => void;
  readonly onCreate: () => void;
}

export const TerapeutasEmpty = ({
  isFiltered,
  onClearFilters,
  onCreate,
}: ITerapeutasEmptyProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const ns = isFiltered ? 'empty_filtered' : 'empty';
  return (
    <StyledStateBox>
      <StyledStateIcon aria-hidden="true">
        <IcoUser />
      </StyledStateIcon>
      <StyledStateTitle>{t(`${ns}.title`)}</StyledStateTitle>
      <StyledStateDescription>{t(`${ns}.description`)}</StyledStateDescription>
      {isFiltered ? (
        <StyledOutlinePill type="button" onClick={onClearFilters}>
          {t(`${ns}.action`)}
        </StyledOutlinePill>
      ) : (
        <StyledSolidPill type="button" onClick={onCreate}>
          {t(`${ns}.action`)}
        </StyledSolidPill>
      )}
    </StyledStateBox>
  );
};

interface ITerapeutasErrorProps {
  readonly onRetry: () => void;
}

export const TerapeutasError = ({ onRetry }: ITerapeutasErrorProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  return (
    <StyledStateBox role="alert">
      <StyledStateIcon aria-hidden="true">
        <IcoUser />
      </StyledStateIcon>
      <StyledStateTitle>{t('error.title')}</StyledStateTitle>
      <StyledStateDescription>{t('error.description')}</StyledStateDescription>
      <StyledSolidPill type="button" onClick={onRetry}>
        {t('error.retry')}
      </StyledSolidPill>
    </StyledStateBox>
  );
};
