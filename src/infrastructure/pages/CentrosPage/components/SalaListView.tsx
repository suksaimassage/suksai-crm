/**
 * SalaListView — «Lista» view of the salas.
 *
 *   ≥ md  semantic table: SALA / CAPACIDAD / ESTADO / HOY (bar + x/N) / ⋮
 *   < md  one compact card per sala (name, subtitle, status, bar, x/N)
 *
 * «+ Añadir sala» (managers only) closes the list as a full-width outline pill.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { ISala } from '@domain/models';
import type { TSalaId } from '@domain/types';
import type { ISalaDaySlots } from '@domain/services/centroOccupancy';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { salaCode } from '../centros.view';
import { deriveSalaStatus } from './centros.types';
import { IcoPerson, IcoPlus } from './centros.icons';
import { StyledOutlinePill, StyledStatusPill, salaStatusTone } from './centros.shared.styles';
import { SalaMenu, SalaSlotBar } from './SalaCard';
import type { ISalaActions } from './SalaCard';
import { StyledSalaCodeTile } from './SalaCard.styles';
import { useSalaLabels } from './useSalaLabels';
import {
  StyledCapacity,
  StyledListWrapper,
  StyledMobileCard,
  StyledMobileHead,
  StyledMobileList,
  StyledMobileToday,
  StyledNameCell,
  StyledNameText,
  StyledRowName,
  StyledRowSub,
  StyledTable,
  StyledTodayCell,
  StyledTodayCount,
} from './SalaListView.styles';

interface ISalaListViewProps extends ISalaActions {
  readonly salas: readonly ISala[];
  readonly salaSlots: ReadonlyMap<TSalaId, ISalaDaySlots>;
  readonly centroNombre: string;
  readonly canManage: boolean;
  readonly isMobile: boolean;
  readonly onAddSala: (() => void) | null;
}

export const SalaListView = ({
  salas,
  salaSlots,
  centroNombre,
  canManage,
  isMobile,
  onAddSala,
  ...actions
}: ISalaListViewProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);
  const labels = useSalaLabels();

  const addButton =
    onAddSala !== null ? (
      <StyledOutlinePill type="button" onClick={onAddSala}>
        <IcoPlus />
        {t('dashboard:centros.sala.addLabel')}
      </StyledOutlinePill>
    ) : null;

  if (isMobile) {
    return (
      <StyledListWrapper>
        <StyledMobileList
          aria-label={t('dashboard:centros.sala.list.caption', { nombre: centroNombre })}
        >
          {salas.map((sala, idx) => {
            const slots = salaSlots.get(sala.id);
            const status = deriveSalaStatus(sala.activa, slots);
            return (
              <StyledMobileCard key={sala.id}>
                <StyledMobileHead>
                  <StyledSalaCodeTile aria-hidden="true">{salaCode(idx)}</StyledSalaCodeTile>
                  <StyledNameText>
                    <StyledRowName>{sala.nombre}</StyledRowName>
                    <StyledRowSub>{labels.subtitle(sala)}</StyledRowSub>
                  </StyledNameText>
                  <StyledStatusPill $tone={salaStatusTone[status]}>
                    {labels.status(status)}
                  </StyledStatusPill>
                  {canManage && <SalaMenu sala={sala} {...actions} />}
                </StyledMobileHead>
                <StyledMobileToday>
                  <SalaSlotBar slots={slots} label={labels.barLabel(slots)} />
                  <StyledTodayCount aria-hidden="true">
                    {labels.fractionShort(slots)}
                  </StyledTodayCount>
                </StyledMobileToday>
              </StyledMobileCard>
            );
          })}
        </StyledMobileList>
        {addButton}
      </StyledListWrapper>
    );
  }

  return (
    <StyledListWrapper>
      <StyledTable>
        <caption>
          <VisuallyHidden>
            {t('dashboard:centros.sala.list.caption', { nombre: centroNombre })}
          </VisuallyHidden>
        </caption>
        <thead>
          <tr>
            <th scope="col">{t('dashboard:centros.sala.list.colNombre')}</th>
            <th scope="col">{t('dashboard:centros.sala.list.colCapacidad')}</th>
            <th scope="col">{t('dashboard:centros.sala.list.colEstado')}</th>
            <th scope="col">{t('dashboard:centros.sala.list.colHoy')}</th>
            {canManage && (
              <th scope="col">
                <VisuallyHidden>{t('dashboard:centros.sala.list.colAcciones')}</VisuallyHidden>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {salas.map((sala, idx) => {
            const slots = salaSlots.get(sala.id);
            const status = deriveSalaStatus(sala.activa, slots);
            const code = salaCode(idx);
            return (
              <tr key={sala.id}>
                <th scope="row">
                  <StyledNameCell>
                    <StyledSalaCodeTile aria-hidden="true">{code}</StyledSalaCodeTile>
                    <StyledNameText>
                      <StyledRowName>{sala.nombre}</StyledRowName>
                      <StyledRowSub>{`${labels.kind(sala)} · ${labels.code(code)}`}</StyledRowSub>
                    </StyledNameText>
                  </StyledNameCell>
                </th>
                <td>
                  <StyledCapacity>
                    <IcoPerson />
                    {labels.plazas(sala)}
                  </StyledCapacity>
                </td>
                <td>
                  <StyledStatusPill $tone={salaStatusTone[status]}>
                    {labels.status(status)}
                  </StyledStatusPill>
                </td>
                <td>
                  <StyledTodayCell>
                    <SalaSlotBar slots={slots} label={labels.barLabel(slots)} />
                    <StyledTodayCount aria-hidden="true">
                      {labels.fractionShort(slots)}
                    </StyledTodayCount>
                  </StyledTodayCell>
                </td>
                {canManage && (
                  <td>
                    <SalaMenu sala={sala} {...actions} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </StyledTable>
      {addButton}
    </StyledListWrapper>
  );
};
