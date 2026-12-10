/**
 * CentroBanner — dark hero of the selected centre: eyebrow («Sede fundacional ·
 * desde 2026» for the oldest centre), «Estudio …» title, address · city,
 * opening hours (generated from `CENTRO_OPENING_HOURS`), phone, the «Abierto
 * ahora» / «Cerrado» pill and the actions «Ver agenda» (everyone) and «Editar
 * centro» (managers only).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { ICentro } from '@domain/models';
import { centroDisplayName, formatOpeningHours } from '../centros.view';
import { IcoCalendar, IcoClock, IcoPencil, IcoPhone, IcoPin } from './centros.icons';
import {
  StyledBanner,
  StyledBannerActions,
  StyledBannerEyebrow,
  StyledBannerGhostButton,
  StyledBannerInfo,
  StyledBannerInfoItem,
  StyledBannerLightButton,
  StyledBannerPill,
  StyledBannerTitle,
} from './DetailPanel.styles';

interface ICentroBannerProps {
  readonly centro: ICentro;
  readonly isFounding: boolean;
  readonly isOpenNow: boolean;
  readonly canEdit: boolean;
  readonly onVerAgenda: () => void;
  readonly onEditCentro: () => void;
}

export const CentroBanner = ({
  centro,
  isFounding,
  isOpenNow,
  canEdit,
  onVerAgenda,
  onEditCentro,
}: ICentroBannerProps): ReactElement => {
  const { t, i18n } = useTranslation(['dashboard']);
  const year = centro.createdAt.getFullYear();
  const name = centroDisplayName(centro.nombre, t('dashboard:centros.detail.namePrefix'));
  const address = [centro.direccion, centro.ciudad].filter((v) => v.trim() !== '').join(' · ');
  const telefono = centro.telefono?.trim() ?? '';

  return (
    <StyledBanner aria-labelledby="centro-banner-title">
      <StyledBannerEyebrow>
        {isFounding
          ? t('dashboard:centros.detail.eyebrowFounding', { year })
          : t('dashboard:centros.detail.eyebrow', { year })}
      </StyledBannerEyebrow>
      <StyledBannerTitle id="centro-banner-title">{name}</StyledBannerTitle>

      <StyledBannerPill $open={isOpenNow}>
        {isOpenNow ? t('dashboard:centros.detail.openNow') : t('dashboard:centros.detail.closed')}
      </StyledBannerPill>

      <StyledBannerInfo>
        {address !== '' && (
          <StyledBannerInfoItem>
            <IcoPin />
            {address}
          </StyledBannerInfoItem>
        )}
        <StyledBannerInfoItem>
          <IcoClock />
          {formatOpeningHours(i18n.language)}
        </StyledBannerInfoItem>
        {telefono !== '' && (
          <StyledBannerInfoItem>
            <IcoPhone />
            {telefono}
          </StyledBannerInfoItem>
        )}
      </StyledBannerInfo>

      <StyledBannerActions>
        <StyledBannerGhostButton
          type="button"
          onClick={onVerAgenda}
          aria-label={t('dashboard:centros.detail.verAgendaAriaLabel', { nombre: centro.nombre })}
        >
          <IcoCalendar />
          {t('dashboard:centros.detail.verAgenda')}
        </StyledBannerGhostButton>
        {canEdit && (
          <StyledBannerLightButton
            type="button"
            onClick={onEditCentro}
            aria-label={t('dashboard:centros.detail.editButtonAriaLabel', {
              nombre: centro.nombre,
            })}
          >
            <IcoPencil />
            {t('dashboard:centros.actions.editar')}
          </StyledBannerLightButton>
        )}
      </StyledBannerActions>
    </StyledBanner>
  );
};
