/**
 * TerapeutaCard — therapist card of the Terapeutas directory (redesign Fase 5).
 *
 * Header (stable-colour initials avatar, serif name, role with icon, «Top
 * semana» badge, estado pill, ⋮ menu Editar / Horario de trabajo), then
 * ESPECIALIDADES (max 2 chips + «+N»), SEMANA (hours + L–D pills: shift =
 * soft fill, none = muted, today = gold outline), the «Próxima» strip and a
 * footer with the week figures — or «Recepción · no realiza sesiones» for
 * reception-only staff.
 *
 * Presentational: every figure comes from `ITerapeutaAggregate`; the colour,
 * the «Top semana» flag and the team revenue maximum are derived by the page
 * (`@infra/utils/terapeutas.directory`) so they stay consistent across cards.
 */

import { useId } from 'react';
import type { ReactElement, SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { DropdownMenu } from '@infra/components/ui/common/DropdownMenu';
import type { DropdownEntry } from '@infra/components/ui/common/Dropdown/Dropdown.types';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';
import type { TTerapeutaEstado } from '@domain/types';
import {
  ISO_WEEKDAYS,
  formatEurosEnteros,
  isRecepcionOnly,
  isoWeekday,
  primaryRol,
  terapeutaInitials,
  toneForId,
  weekdaysWithShift,
} from '@infra/utils/terapeutas.directory';
import type { TTerapeutaTone } from '@infra/utils/terapeutas.directory';
import {
  IcoCalendar,
  IcoClock,
  IcoDesk,
  IcoDotsVertical,
  IcoLotus,
  IcoPencil,
} from './terapeuta.icons';
import * as S from './TerapeutaCard.styles';

const MAX_VISIBLE_ESPECIALIDADES = 2;

// ── Formatting helpers ──────────────────────────────────────────────────────

function formatHour(date: Date, locale: string): string {
  return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

// ── Props ───────────────────────────────────────────────────────────────────

interface ITerapeutaCardProps {
  readonly aggregate: ITerapeutaAggregate;
  readonly onEdit: () => void;
  readonly onManageSchedule: () => void;
  /** Stable colour of the therapist (defaults to a round-robin by id). */
  readonly tone?: TTerapeutaTone;
  /** True for the single therapist with the most sessions this week. */
  readonly isTopSemana?: boolean;
  /** Highest weekly revenue of the team — scale of the revenue bar. */
  readonly maxIngresosEquipo?: number;
  /** «Today» reference for the week pills (injectable for tests). */
  readonly today?: Date;
}

interface IActionsProps {
  readonly nombre: string;
  readonly onEdit: () => void;
  readonly onManageSchedule: () => void;
}

interface IStatusPillProps {
  readonly estado: TTerapeutaEstado;
}

interface IWeekBarProps {
  readonly aggregate: ITerapeutaAggregate;
  readonly today: Date;
}

interface IFootStatsProps {
  readonly sesiones: number;
  readonly ingresos: number;
  readonly maxIngresos: number;
  readonly servicioMasRealizado: string | null;
}

// ── StatusPill ──────────────────────────────────────────────────────────────

const TerapeutaCardStatusPill = ({ estado }: IStatusPillProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  return <S.StyledStatusPill $estado={estado}>{t(`status.${estado}`)}</S.StyledStatusPill>;
};

TerapeutaCardStatusPill.displayName = 'TerapeutaCard.StatusPill';

// ── Actions (⋮ menu) ────────────────────────────────────────────────────────

const TerapeutaCardActions = ({
  nombre,
  onEdit,
  onManageSchedule,
}: IActionsProps): ReactElement => {
  const { t } = useTranslation('terapeutas');

  const entries: DropdownEntry[] = [
    {
      type: 'item',
      id: 'editar',
      label: t('card.menu.editar'),
      icon: <IcoPencil />,
      onClick: onEdit,
    },
    {
      type: 'item',
      id: 'horario',
      label: t('card.menu.horario'),
      icon: <IcoCalendar />,
      onClick: onManageSchedule,
    },
  ];

  const stop = (e: SyntheticEvent): void => {
    e.stopPropagation();
  };

  return (
    <S.StyledMenuSlot onClick={stop} onKeyDown={stop}>
      <DropdownMenu
        align="right"
        entries={entries}
        trigger={
          <S.StyledMenuTrigger
            type="button"
            aria-label={t('card.menu.ariaLabel', { nombre })}
            aria-haspopup="menu"
          >
            <IcoDotsVertical />
          </S.StyledMenuTrigger>
        }
      />
    </S.StyledMenuSlot>
  );
};

TerapeutaCardActions.displayName = 'TerapeutaCard.Actions';

// ── WeekBar (L–D pills) ─────────────────────────────────────────────────────

const TerapeutaCardWeekBar = ({ aggregate, today }: IWeekBarProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const todayIso = isoWeekday(today);
  const shiftDays = weekdaysWithShift(aggregate.horariosSemanales, today);

  return (
    <S.StyledWeekList aria-label={t('card.semana_aria')}>
      {ISO_WEEKDAYS.map((day) => {
        const hasShift = shiftDays.has(day);
        const isToday = day === todayIso;
        const dayName = t(`weekdays_long.${String(day)}`);
        const dia = isToday ? t('card.dia_hoy', { dia: dayName }) : dayName;
        return (
          <S.StyledWeekDay key={day} $hasShift={hasShift} $isToday={isToday}>
            <span aria-hidden="true">{t(`days.${String(day)}`)}</span>
            <VisuallyHidden>
              {hasShift ? t('card.dia_con_horario', { dia }) : t('card.dia_sin_horario', { dia })}
            </VisuallyHidden>
          </S.StyledWeekDay>
        );
      })}
    </S.StyledWeekList>
  );
};

TerapeutaCardWeekBar.displayName = 'TerapeutaCard.WeekBar';

// ── FootStats ───────────────────────────────────────────────────────────────

const TerapeutaCardFootStats = ({
  sesiones,
  ingresos,
  maxIngresos,
  servicioMasRealizado,
}: IFootStatsProps): ReactElement => {
  const { t, i18n } = useTranslation('terapeutas');
  const pct = maxIngresos > 0 ? (ingresos / maxIngresos) * 100 : 0;

  return (
    <S.StyledFooter>
      <S.StyledFooterCell>
        <S.StyledFooterValue>{sesiones}</S.StyledFooterValue>
        <S.StyledFooterLabel>{t('card.sesiones_label')}</S.StyledFooterLabel>
      </S.StyledFooterCell>
      <S.StyledFooterCell>
        <S.StyledFooterValue $variant="text" title={servicioMasRealizado ?? undefined}>
          {servicioMasRealizado ?? t('kpi.no_data')}
        </S.StyledFooterValue>
        <S.StyledFooterLabel>{t('card.servicio_label')}</S.StyledFooterLabel>
      </S.StyledFooterCell>
      <S.StyledFooterCell>
        <S.StyledFooterValue $variant="money">
          {formatEurosEnteros(ingresos, i18n.language)}
        </S.StyledFooterValue>
        <S.StyledRevenueBar aria-hidden="true" $pct={pct} />
        <S.StyledFooterLabel>{t('card.ingresos_label')}</S.StyledFooterLabel>
      </S.StyledFooterCell>
    </S.StyledFooter>
  );
};

TerapeutaCardFootStats.displayName = 'TerapeutaCard.FootStats';

// ── Root card ───────────────────────────────────────────────────────────────

const TerapeutaCardRoot = ({
  aggregate,
  onEdit,
  onManageSchedule,
  tone,
  isTopSemana = false,
  maxIngresosEquipo,
  today = new Date(),
}: ITerapeutaCardProps): ReactElement => {
  const { t, i18n } = useTranslation('terapeutas');
  const nameId = useId();
  const fullName = `${aggregate.nombre} ${aggregate.apellidos}`.trim();
  const rol = primaryRol(aggregate.roles);
  const recepcionOnly = isRecepcionOnly(aggregate.roles);
  const resolvedTone = tone ?? toneForId(aggregate.usuarioId);

  const visibles = aggregate.especialidades.slice(0, MAX_VISIBLE_ESPECIALIDADES);
  const ocultas = aggregate.especialidades.slice(MAX_VISIBLE_ESPECIALIDADES);

  const proximaLabel =
    aggregate.proximaCita !== null
      ? [
          t('card.proxima', { time: formatHour(aggregate.proximaCita, i18n.language) }),
          aggregate.proximaCitaSala,
        ]
          .filter((part): part is string => part !== null && part !== '')
          .join(' · ')
      : t('card.sin_proxima');

  return (
    <S.StyledTerapeutaCard aria-labelledby={nameId}>
      <S.StyledCardBody>
        <S.StyledCardHeader>
          <S.StyledAvatar $tone={resolvedTone} aria-hidden="true">
            {terapeutaInitials(aggregate.nombre, aggregate.apellidos)}
          </S.StyledAvatar>
          <S.StyledHeaderText>
            <S.StyledTerapeutaName id={nameId}>{fullName}</S.StyledTerapeutaName>
            <S.StyledRoleRow>
              {rol !== null && (
                <S.StyledRoleLabel>
                  {rol === 'masajista' ? <IcoLotus /> : <IcoDesk />}
                  {t(`roles.${rol}`)}
                </S.StyledRoleLabel>
              )}
              {isTopSemana && <S.StyledTopBadge>{t('card.top_semana')}</S.StyledTopBadge>}
            </S.StyledRoleRow>
          </S.StyledHeaderText>
          <TerapeutaCardStatusPill estado={aggregate.estadoActual} />
          <TerapeutaCardActions
            nombre={fullName}
            onEdit={onEdit}
            onManageSchedule={onManageSchedule}
          />
        </S.StyledCardHeader>

        <S.StyledSectionLabel>{t('card.especialidades_label')}</S.StyledSectionLabel>
        {aggregate.especialidades.length > 0 ? (
          <S.StyledChipList>
            {visibles.map((esp) => (
              <S.StyledEspecialidadChip key={esp} title={esp}>
                {esp}
              </S.StyledEspecialidadChip>
            ))}
            {ocultas.length > 0 && (
              <S.StyledEspecialidadChip $more title={ocultas.join(', ')}>
                <span aria-hidden="true">
                  {t('card.mas_especialidades', { count: ocultas.length })}
                </span>
                <VisuallyHidden>
                  {t('card.mas_especialidades_aria', {
                    count: ocultas.length,
                    lista: ocultas.join(', '),
                  })}
                </VisuallyHidden>
              </S.StyledEspecialidadChip>
            )}
          </S.StyledChipList>
        ) : (
          <S.StyledMutedText>
            {recepcionOnly ? t('card.sin_especialidades_recepcion') : t('card.sin_especialidades')}
          </S.StyledMutedText>
        )}

        <S.StyledSectionRow>
          <S.StyledSectionLabel>{t('card.semana_label')}</S.StyledSectionLabel>
          <S.StyledHorasLabel>
            {t('card.horas_semana', { hours: aggregate.totalHorasSemana })}
          </S.StyledHorasLabel>
        </S.StyledSectionRow>
        <TerapeutaCardWeekBar aggregate={aggregate} today={today} />

        <S.StyledProxima $hasCita={aggregate.proximaCita !== null}>
          <IcoClock />
          <span>{proximaLabel}</span>
        </S.StyledProxima>
      </S.StyledCardBody>

      {recepcionOnly ? (
        <S.StyledFooterRecepcion>
          <IcoDesk />
          {t('card.recepcion_footer')}
        </S.StyledFooterRecepcion>
      ) : (
        <TerapeutaCardFootStats
          sesiones={aggregate.sesionesEstaSemana}
          ingresos={aggregate.ingresosSemana}
          maxIngresos={maxIngresosEquipo ?? aggregate.ingresosSemana}
          servicioMasRealizado={aggregate.servicioMasRealizado}
        />
      )}
    </S.StyledTerapeutaCard>
  );
};

TerapeutaCardRoot.displayName = 'TerapeutaCard';

// ── Compound component assembly ─────────────────────────────────────────────

export const TerapeutaCard = Object.assign(TerapeutaCardRoot, {
  StatusPill: TerapeutaCardStatusPill,
  Actions: TerapeutaCardActions,
  WeekBar: TerapeutaCardWeekBar,
  FootStats: TerapeutaCardFootStats,
});
