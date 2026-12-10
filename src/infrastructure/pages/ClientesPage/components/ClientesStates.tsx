/**
 * ClientesStates — non-data states of the list card: loading skeleton, load
 * error with retry, empty-with-filters («Limpiar filtros») and absolute empty
 * (no clients at all → «Nuevo cliente»).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import { IcoPlus } from './clientes.icons';
import { StyledOutlinePill, StyledSolidPill } from './clientes.shared.styles';
import {
  StyledSkeletonList,
  StyledSkeletonRow,
  StyledSkeletonText,
  StyledStateBlock,
  StyledStateText,
  StyledStateTitle,
} from './ClientesStates.styles';

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5] as const;

export const ClientesLoading = (): ReactElement => {
  const { t } = useTranslation('clientes');
  return (
    <StyledSkeletonList role="status" aria-label={t('page.loading')}>
      {SKELETON_ROWS.map((i) => (
        <StyledSkeletonRow key={i} aria-hidden="true">
          <Skeleton variant="circular" width={32} height={32} />
          <StyledSkeletonText>
            <Skeleton variant="text" width="55%" height="14px" />
            <Skeleton variant="text" width="35%" height="12px" />
          </StyledSkeletonText>
          <Skeleton variant="text" width="70%" height="14px" />
        </StyledSkeletonRow>
      ))}
    </StyledSkeletonList>
  );
};

export const ClientesError = ({ onRetry }: { readonly onRetry: () => void }): ReactElement => {
  const { t } = useTranslation('clientes');
  return (
    <StyledStateBlock role="alert">
      <StyledStateTitle>{t('error.title')}</StyledStateTitle>
      <StyledStateText>{t('error.description')}</StyledStateText>
      <StyledOutlinePill type="button" onClick={onRetry}>
        {t('error.retry')}
      </StyledOutlinePill>
    </StyledStateBlock>
  );
};

export const ClientesEmptyFiltered = ({
  onClear,
}: {
  readonly onClear: () => void;
}): ReactElement => {
  const { t } = useTranslation('clientes');
  return (
    <StyledStateBlock role="status">
      <StyledStateTitle>{t('empty.filteredTitle')}</StyledStateTitle>
      <StyledStateText>{t('empty.description')}</StyledStateText>
      <StyledOutlinePill type="button" onClick={onClear}>
        {t('empty.action')}
      </StyledOutlinePill>
    </StyledStateBlock>
  );
};

export const ClientesEmptyAbsolute = ({
  onCreate,
}: {
  readonly onCreate: () => void;
}): ReactElement => {
  const { t } = useTranslation('clientes');
  return (
    <StyledStateBlock role="status">
      <StyledStateTitle>{t('empty.absoluteTitle')}</StyledStateTitle>
      <StyledStateText>{t('empty.absoluteDescription')}</StyledStateText>
      <StyledSolidPill type="button" onClick={onCreate}>
        <IcoPlus />
        {t('actions.add')}
      </StyledSolidPill>
    </StyledStateBlock>
  );
};
