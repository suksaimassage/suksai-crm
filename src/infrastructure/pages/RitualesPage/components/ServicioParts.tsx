/**
 * ServicioParts — small pieces shared by the grid card and the list row:
 * estado pill (dot + label) and the price block (final price, with the base
 * price struck through when a discount applies).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { IServicio } from '@domain/models';
import type { TEstadoServicio } from '@domain/types';
import { precioFinalServicio } from '@infra/utils/rituales.stats';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { formatEuros } from './rituales.utils';
import {
  StyledEstadoDot,
  StyledEstadoPill,
  StyledPrice,
  StyledPriceBase,
  StyledPriceFinal,
} from './ServicioParts.styles';

export const EstadoPill = ({ estado }: { readonly estado: TEstadoServicio }): ReactElement => {
  const { t } = useTranslation('rituales');
  return (
    <StyledEstadoPill>
      <StyledEstadoDot aria-hidden="true" $estado={estado} />
      {t(`card.estado.${estado}`)}
    </StyledEstadoPill>
  );
};

interface IPriceBlockProps {
  readonly servicio: IServicio;
  readonly locale: string;
  readonly size?: 'md' | 'lg';
}

export const PriceBlock = ({ servicio, locale, size = 'lg' }: IPriceBlockProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const final = precioFinalServicio(servicio);
  const hasDiscount = final < servicio.precioBase;

  return (
    <StyledPrice>
      {hasDiscount && (
        <StyledPriceBase>
          <VisuallyHidden>{t('card.precioAntes')}</VisuallyHidden>
          {formatEuros(servicio.precioBase, locale)}
        </StyledPriceBase>
      )}
      <StyledPriceFinal $size={size}>
        {hasDiscount && <VisuallyHidden>{t('card.precioAhora')}</VisuallyHidden>}
        {formatEuros(final, locale)}
      </StyledPriceFinal>
    </StyledPrice>
  );
};
