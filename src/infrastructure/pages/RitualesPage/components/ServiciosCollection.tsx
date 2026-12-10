/**
 * ServiciosCollection — the services of one section in grid (cards) or list
 * (rows) view, optionally closed by the «Crear nuevo masaje» tile.
 *
 * The wrapper is a size container: the grid goes 1 / 2 / 3 / 4 columns with
 * the width the section really has (rail docked or not), and the rows switch
 * between their stacked and single-line layouts the same way.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { IServicioCatalogo } from '@domain/models';
import type { TTipoNombreMap } from '@infra/utils/rituales.list';
import type { TRitualesView } from '../useRitualesListState';
import { toneOf } from './rituales.utils';
import type { TToneMap } from './rituales.utils';
import { IcoPlus } from './rituales.icons';
import { ServicioCard } from './ServicioCard';
import type { IServicioItemProps } from './ServicioCard';
import { ServicioRow } from './ServicioRow';
import type { IServicioHandlers } from './servicio.actions';
import {
  StyledCollection,
  StyledCreateIcon,
  StyledCreateText,
  StyledCreateTile,
  StyledCreateTitle,
  StyledGrid,
  StyledGridItem,
  StyledList,
} from './ServiciosCollection.styles';

interface IServiciosCollectionProps {
  readonly servicios: readonly IServicioCatalogo[];
  readonly view: TRitualesView;
  readonly label: string;
  readonly tipoNombres: TTipoNombreMap;
  readonly toneMap: TToneMap;
  readonly locale: string;
  readonly canManage: boolean;
  readonly handlers: IServicioHandlers;
  /** When set, a «Crear nuevo masaje» tile closes the collection. */
  readonly onCreate?: () => void;
}

export const ServiciosCollection = ({
  servicios,
  view,
  label,
  tipoNombres,
  toneMap,
  locale,
  canManage,
  handlers,
  onCreate,
}: IServiciosCollectionProps): ReactElement => {
  const { t } = useTranslation('rituales');

  const itemProps = (servicio: IServicioCatalogo): IServicioItemProps => ({
    servicio,
    tipoNombre: tipoNombres.get(servicio.tipoServicioId) ?? t('card.sinCategoria'),
    tone: toneOf(toneMap, servicio.tipoServicioId),
    locale,
    canManage,
    handlers,
  });

  const createTile =
    onCreate !== undefined ? (
      <StyledCreateTile type="button" $view={view} onClick={onCreate}>
        <StyledCreateIcon aria-hidden="true">
          <IcoPlus />
        </StyledCreateIcon>
        <span>
          <StyledCreateTitle>{t('page.createTile.title')}</StyledCreateTitle>
          <StyledCreateText>{t('page.createTile.description')}</StyledCreateText>
        </span>
      </StyledCreateTile>
    ) : null;

  return (
    <StyledCollection>
      {view === 'cuadricula' ? (
        <StyledGrid aria-label={label}>
          {servicios.map((s) => (
            <StyledGridItem key={s.id}>
              <ServicioCard {...itemProps(s)} />
            </StyledGridItem>
          ))}
          {createTile !== null && <StyledGridItem $wideOnNarrow>{createTile}</StyledGridItem>}
        </StyledGrid>
      ) : (
        <>
          {servicios.length > 0 && (
            <StyledList aria-label={label}>
              {servicios.map((s) => (
                <ServicioRow key={s.id} {...itemProps(s)} />
              ))}
            </StyledList>
          )}
          {createTile}
        </>
      )}
    </StyledCollection>
  );
};
