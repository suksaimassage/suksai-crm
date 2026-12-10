/**
 * TerapeutaRow — compact row of the Directorio «lista» view: the same key data
 * as TerapeutaCard (avatar, name, role, estado, especialidades, hours this
 * week, próxima cita, sessions and revenue) plus the same ⋮ menu.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { TerapeutaCard } from '@infra/components/ui/domain/TerapeutaCard/TerapeutaCard';
import { IcoDesk, IcoLotus } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.icons';
import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';
import {
  formatEurosEnteros,
  isRecepcionOnly,
  primaryRol,
  terapeutaInitials,
} from '@infra/utils/terapeutas.directory';
import type { TTerapeutaTone } from '@infra/utils/terapeutas.directory';
import {
  StyledRow,
  StyledRowAvatar,
  StyledRowCell,
  StyledRowCellLabel,
  StyledRowCellValue,
  StyledRowIdentity,
  StyledRowMeta,
  StyledRowName,
  StyledRowRole,
  StyledRowTop,
} from './TerapeutaRow.styles';

interface ITerapeutaRowProps {
  readonly aggregate: ITerapeutaAggregate;
  readonly tone: TTerapeutaTone;
  readonly isTopSemana: boolean;
  readonly onEdit: () => void;
  readonly onManageSchedule: () => void;
}

export const TerapeutaRow = ({
  aggregate,
  tone,
  isTopSemana,
  onEdit,
  onManageSchedule,
}: ITerapeutaRowProps): ReactElement => {
  const { t, i18n } = useTranslation('terapeutas');
  const nameId = useId();
  const fullName = `${aggregate.nombre} ${aggregate.apellidos}`.trim();
  const rol = primaryRol(aggregate.roles);
  const recepcionOnly = isRecepcionOnly(aggregate.roles);

  const proxima =
    aggregate.proximaCita !== null
      ? [
          aggregate.proximaCita.toLocaleTimeString(i18n.language, {
            hour: '2-digit',
            minute: '2-digit',
          }),
          aggregate.proximaCitaSala,
        ]
          .filter((part): part is string => part !== null && part !== '')
          .join(' · ')
      : t('card.sin_proxima');

  const especialidades =
    aggregate.especialidades.length > 0
      ? aggregate.especialidades.join(', ')
      : recepcionOnly
        ? t('card.sin_especialidades_recepcion')
        : t('card.sin_especialidades');

  return (
    <StyledRow aria-labelledby={nameId}>
      <StyledRowAvatar $tone={tone} aria-hidden="true">
        {terapeutaInitials(aggregate.nombre, aggregate.apellidos)}
      </StyledRowAvatar>

      <StyledRowIdentity>
        <StyledRowTop>
          <StyledRowName id={nameId}>{fullName}</StyledRowName>
          <TerapeutaCard.StatusPill estado={aggregate.estadoActual} />
        </StyledRowTop>
        <StyledRowRole>
          {rol !== null && (
            <>
              {rol === 'masajista' ? <IcoLotus /> : <IcoDesk />}
              {t(`roles.${rol}`)}
            </>
          )}
          {isTopSemana && ` · ${t('card.top_semana')}`}
        </StyledRowRole>
      </StyledRowIdentity>

      <StyledRowMeta>
        <StyledRowCell>
          <StyledRowCellLabel>{t('card.especialidades_label')}</StyledRowCellLabel>
          <StyledRowCellValue title={especialidades}>{especialidades}</StyledRowCellValue>
        </StyledRowCell>
        <StyledRowCell>
          <StyledRowCellLabel>{t('card.semana_label')}</StyledRowCellLabel>
          <StyledRowCellValue>
            {t('card.horas_semana', { hours: aggregate.totalHorasSemana })}
          </StyledRowCellValue>
        </StyledRowCell>
        <StyledRowCell>
          <StyledRowCellLabel>{t('card.proxima_label')}</StyledRowCellLabel>
          <StyledRowCellValue title={proxima}>{proxima}</StyledRowCellValue>
        </StyledRowCell>
        {recepcionOnly ? (
          <StyledRowCell>
            <StyledRowCellLabel>{t('roles.recepcionista')}</StyledRowCellLabel>
            <StyledRowCellValue>{t('card.recepcion_footer')}</StyledRowCellValue>
          </StyledRowCell>
        ) : (
          <>
            <StyledRowCell>
              <StyledRowCellLabel>{t('card.sesiones_label')}</StyledRowCellLabel>
              <StyledRowCellValue>{aggregate.sesionesEstaSemana}</StyledRowCellValue>
            </StyledRowCell>
            <StyledRowCell>
              <StyledRowCellLabel>{t('card.ingresos_label')}</StyledRowCellLabel>
              <StyledRowCellValue $money>
                {formatEurosEnteros(aggregate.ingresosSemana, i18n.language)}
              </StyledRowCellValue>
            </StyledRowCell>
          </>
        )}
      </StyledRowMeta>

      <TerapeutaCard.Actions
        nombre={fullName}
        onEdit={onEdit}
        onManageSchedule={onManageSchedule}
      />
    </StyledRow>
  );
};
