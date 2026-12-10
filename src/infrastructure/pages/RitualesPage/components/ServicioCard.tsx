/**
 * ServicioCard — grid card of a service.
 *
 *   header (category tint)   [glyph] MA · 03 / Masaje tailandés        [● Activo]
 *   body                     name (serif) · description
 *                            [⏱ 45 min] [Bono] [-10 %]
 *                            ⌖ Disponible en 1 centro
 *   footer                   40 €                          [✎ Editar] [⋯]
 *
 * An `<article>` labelled by the service name; actions are real buttons (the
 * card itself is not clickable, so there are no nested interactive roles).
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { IServicioCatalogo } from '@domain/models';
import { deriveServicioCode } from '@infra/utils/rituales.stats';
import { getServiceIcon } from './rituales.utils';
import type { TCategoriaTone } from './rituales.utils';
import { IcoClock, IcoPencil, IcoPin } from './rituales.icons';
import { StyledEditPill, StyledMetaChip } from './rituales.shared.styles';
import { ServicioActionsMenu } from './ServicioActionsMenu';
import { EstadoPill, PriceBlock } from './ServicioParts';
import { buildServicioActions } from './servicio.actions';
import type { IServicioHandlers } from './servicio.actions';
import {
  StyledCard,
  StyledCardActions,
  StyledCardBody,
  StyledCardCategoria,
  StyledCardCode,
  StyledCardDesc,
  StyledCardFooter,
  StyledCardGlyph,
  StyledCardHeader,
  StyledCardHeading,
  StyledCardLocation,
  StyledCardMeta,
  StyledCardName,
  StyledCardTags,
} from './ServicioCard.styles';

export interface IServicioItemProps {
  readonly servicio: IServicioCatalogo;
  readonly tipoNombre: string;
  readonly tone: TCategoriaTone;
  readonly locale: string;
  /** False hides Editar / «…» (read-only roles). */
  readonly canManage: boolean;
  readonly handlers: IServicioHandlers;
}

export const ServicioCard = ({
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
    <StyledCard aria-labelledby={nameId} $tone={tone}>
      <StyledCardHeader $tone={tone}>
        <StyledCardGlyph aria-hidden="true" $tone={tone}>
          {getServiceIcon(tipoNombre, 18)}
        </StyledCardGlyph>
        <StyledCardHeading>
          <StyledCardCode $tone={tone}>{code}</StyledCardCode>
          <StyledCardCategoria $tone={tone}>{tipoNombre}</StyledCardCategoria>
        </StyledCardHeading>
        <EstadoPill estado={servicio.estado} />
      </StyledCardHeader>

      <StyledCardBody>
        <StyledCardName id={nameId}>{servicio.nombre}</StyledCardName>
        {servicio.descripcion !== null && servicio.descripcion.trim() !== '' && (
          <StyledCardDesc>{servicio.descripcion}</StyledCardDesc>
        )}

        <StyledCardMeta>
          <StyledCardTags>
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
          </StyledCardTags>
          <StyledCardLocation>
            <IcoPin />
            {servicio.centroIds.length === 0
              ? t('card.sinCentros')
              : t('card.disponibleEn', { count: servicio.centroIds.length })}
          </StyledCardLocation>
        </StyledCardMeta>

        <StyledCardFooter>
          <PriceBlock servicio={servicio} locale={locale} />
          {canManage && (
            <StyledCardActions>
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
            </StyledCardActions>
          )}
        </StyledCardFooter>
      </StyledCardBody>
    </StyledCard>
  );
};
