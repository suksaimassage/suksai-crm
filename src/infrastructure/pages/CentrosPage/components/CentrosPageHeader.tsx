/**
 * CentrosPageHeader — eyebrow «Red Suksai · N estudios · M salas», the page h1
 * «Centros & salas.», description and the action: «+ Nuevo centro» when the
 * user can manage centres, otherwise a «Solo lectura» chip.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { IcoEye, IcoPlus } from './centros.icons';
import { StyledSolidPill } from './centros.shared.styles';
import {
  StyledEyebrow,
  StyledH1,
  StyledPageActions,
  StyledPageDescription,
  StyledPageHeader,
  StyledPageMeta,
  StyledReadOnlyChip,
} from './CentrosPageHeader.styles';

interface ICentrosPageHeaderProps {
  readonly centrosTotales: number;
  readonly salasTotales: number;
  readonly isLoading: boolean;
  readonly canAdd: boolean;
  readonly onAddCentro: () => void;
}

export const CentrosPageHeader = ({
  centrosTotales,
  salasTotales,
  isLoading,
  canAdd,
  onAddCentro,
}: ICentrosPageHeaderProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);

  const eyebrow = isLoading
    ? t('dashboard:centros.header.eyebrow')
    : [
        t('dashboard:centros.header.eyebrow'),
        t('dashboard:centros.header.estudios', { count: centrosTotales }),
        t('dashboard:centros.header.salas', { count: salasTotales }),
      ].join(' · ');

  return (
    <StyledPageHeader>
      <StyledPageMeta>
        <StyledEyebrow>{eyebrow}</StyledEyebrow>
        <StyledH1>
          {t('dashboard:centros.pageTitleBase')} {t('dashboard:centros.pageTitleAccent')}
        </StyledH1>
        <StyledPageDescription>{t('dashboard:centros.pageDescription')}</StyledPageDescription>
      </StyledPageMeta>
      <StyledPageActions>
        {canAdd ? (
          <StyledSolidPill type="button" onClick={onAddCentro}>
            <IcoPlus />
            {t('dashboard:centros.actions.nuevo')}
          </StyledSolidPill>
        ) : (
          <StyledReadOnlyChip title={t('dashboard:centros.header.readOnlyHint')}>
            <IcoEye />
            {t('dashboard:centros.header.readOnly')}
          </StyledReadOnlyChip>
        )}
      </StyledPageActions>
    </StyledPageHeader>
  );
};
