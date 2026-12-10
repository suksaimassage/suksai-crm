/**
 * RitualesHeader — page heading of the Masajes catalogue: eyebrow, the single
 * page h1 «Masajes & servicios.», subtitle and «Nuevo masaje» (dark pill;
 * full width below md).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { IcoPlus } from './rituales.icons';
import { StyledSolidPill } from './rituales.shared.styles';
import {
  StyledActions,
  StyledDescription,
  StyledEyebrow,
  StyledHeader,
  StyledTitle,
  StyledTitleBlock,
} from './RitualesHeader.styles';

interface IRitualesHeaderProps {
  /** False hides «Nuevo masaje» (read-only roles). */
  readonly canCreate: boolean;
  readonly onCreate: () => void;
}

export const RitualesHeader = ({ canCreate, onCreate }: IRitualesHeaderProps): ReactElement => {
  const { t } = useTranslation('rituales');

  return (
    <StyledHeader>
      <StyledTitleBlock>
        <StyledEyebrow>{t('page.eyebrow')}</StyledEyebrow>
        <StyledTitle>{t('page.title')}</StyledTitle>
        <StyledDescription>{t('page.description')}</StyledDescription>
      </StyledTitleBlock>

      {canCreate && (
        <StyledActions>
          <StyledSolidPill type="button" onClick={onCreate}>
            <IcoPlus />
            {t('page.newBtn')}
          </StyledSolidPill>
        </StyledActions>
      )}
    </StyledHeader>
  );
};
