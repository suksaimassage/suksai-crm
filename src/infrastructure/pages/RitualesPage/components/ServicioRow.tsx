/**
 * ServicioRow — compact list-view row of a service, same data and actions as
 * the grid card. Rendered as an `<li>` inside the list (`ServiciosCollection`);
 * the layout adapts to the list's container width (see the styles).
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { deriveServicioCode } from '@infra/utils/rituales.stats';
import { getServiceIcon } from './rituales.utils';
import { IcoClock, IcoPencil, IcoPin } from './rituales.icons';
import { StyledEditPill, StyledMetaChip } from './rituales.shared.styles';
import { ServicioActionsMenu } from './ServicioActionsMenu';
import { EstadoPill, PriceBlock } from './ServicioParts';
import { buildServicioActions } from './servicio.actions';
import type { IServicioItemProps } from './ServicioCard';
import {
  StyledRow,
  StyledRowActions,
  StyledRowCode,
  StyledRowEstado,
  StyledRowGlyph,
  StyledRowLocation,
  StyledRowMain,
  StyledRowMeta,
  StyledRowName,
  StyledRowPrice,
} from './ServicioRow.styles';

export const ServicioRow = ({
  servicio,
  tipoNombre,
  tone,
  locale,
  canManage,
  handlers,
}: IServicioItemProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const nameId = useId();
  const code = deriveServicioCode(tipoNombre, servicio.id);
  const hasDiscount = servicio.tieneDescuento && servicio.porcentajeDescuento > 0;

  return (
    <StyledRow aria-labelledby={nameId}>
      <StyledRowGlyph aria-hidden="true" $tone={tone}>
        {getServiceIcon(tipoNombre, 16)}
      </StyledRowGlyph>

      <StyledRowMain>
        <StyledRowName id={nameId}>{servicio.nombre}</StyledRowName>
        <StyledRowCode $tone={tone}>{`${code} · ${tipoNombre}`}</StyledRowCode>
      </StyledRowMain>

      <StyledRowMeta>
        <StyledMetaChip>
          <IcoClock />
          {t('card.minutos', { min: servicio.duracionMinutos })}
        </StyledMetaChip>
        {servicio.esBono && <StyledMetaChip $variant="gold">{t('card.bono')}</StyledMetaChip>}
        {hasDiscount && (
          <StyledMetaChip $variant="lotus">
            {t('card.descuento', { pct: servicio.porcentajeDescuento })}
          </StyledMetaChip>
        )}
        <StyledRowLocation>
          <IcoPin />
          {servicio.centroIds.length === 0
            ? t('card.sinCentros')
            : t('card.disponibleEn', { count: servicio.centroIds.length })}
        </StyledRowLocation>
      </StyledRowMeta>

      <StyledRowEstado>
        <EstadoPill estado={servicio.estado} />
      </StyledRowEstado>

      <StyledRowPrice>
        <PriceBlock servicio={servicio} locale={locale} size="md" />
      </StyledRowPrice>

      {canManage && (
        <StyledRowActions>
          <StyledEditPill
            type="button"
            aria-label={t('card.editAria', { nombre: servicio.nombre })}
            onClick={() => {
              handlers.onEdit(servicio);
            }}
          >
            <IcoPencil />
            {t('card.editar')}
          </StyledEditPill>
          <ServicioActionsMenu
            label={t('card.menu.aria', { nombre: servicio.nombre })}
            actions={buildServicioActions(servicio, handlers, t)}
          />
        </StyledRowActions>
      )}
    </StyledRow>
  );
};
