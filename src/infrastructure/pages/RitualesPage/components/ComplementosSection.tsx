/**
 * ComplementosSection — «Complementos & añadidos.»: tinted band with the
 * complement services (bono-type add-ons) under the same filters and view as
 * the main section, closed by the «Crear nuevo masaje» tile.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { IServicioCatalogo } from '@domain/models';
import type { TTipoNombreMap } from '@infra/utils/rituales.list';
import type { TRitualesView } from '../useRitualesListState';
import type { TToneMap } from './rituales.utils';
import { ServiciosCollection } from './ServiciosCollection';
import type { IServicioHandlers } from './servicio.actions';
import {
  StyledComplementos,
  StyledComplementosEmpty,
  StyledComplementosHeader,
  StyledComplementosSubtitle,
  StyledComplementosTitle,
} from './ComplementosSection.styles';

interface IComplementosSectionProps {
  readonly complementos: readonly IServicioCatalogo[];
  readonly view: TRitualesView;
  readonly tipoNombres: TTipoNombreMap;
  readonly toneMap: TToneMap;
  readonly locale: string;
  readonly canManage: boolean;
  readonly handlers: IServicioHandlers;
  readonly onCreate: () => void;
}

export const ComplementosSection = ({
  complementos,
  view,
  tipoNombres,
  toneMap,
  locale,
  canManage,
  handlers,
  onCreate,
}: IComplementosSectionProps): ReactElement | null => {
  const { t } = useTranslation('rituales');
  const titleId = useId();

  // Nothing to show for a read-only user without complements.
  if (complementos.length === 0 && !canManage) return null;

  return (
    <StyledComplementos aria-labelledby={titleId}>
      <StyledComplementosHeader>
        <StyledComplementosTitle id={titleId}>
          {t('page.complementos.title')}
        </StyledComplementosTitle>
        <StyledComplementosSubtitle>{t('page.complementos.subtitle')}</StyledComplementosSubtitle>
      </StyledComplementosHeader>

      {complementos.length === 0 && (
        <StyledComplementosEmpty>{t('page.complementos.empty')}</StyledComplementosEmpty>
      )}

      <ServiciosCollection
        servicios={complementos}
        view={view}
        label={t('page.complementos.title')}
        tipoNombres={tipoNombres}
        toneMap={toneMap}
        locale={locale}
        canManage={canManage}
        handlers={handlers}
        onCreate={canManage ? onCreate : undefined}
      />
    </StyledComplementos>
  );
};
