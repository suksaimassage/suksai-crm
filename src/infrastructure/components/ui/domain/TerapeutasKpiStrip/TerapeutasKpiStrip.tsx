/**
 * TerapeutasKpiStrip — four KPI cards of the Terapeutas page (redesign Fase 5):
 *
 *   Equipo activo   «4 / 4» · initials avatars · «todos activos» / «N inactivos»
 *                   · progress bar activos / equipo
 *   En sala · ahora «0» · «nadie en sesión» / «N en sesión» · bar en sala / activos
 *   Horas · semana  «210 h» · «suma del equipo» · bar segmented per therapist
 *                   (stable colour per therapist, same as the card avatar)
 *   Horas · mes avg «227 h» · «media mensual» · plain track
 *
 * Bars and avatars are decorative (the figures are text). Below the wide
 * container breakpoint the icon, avatars and subtitles are dropped (design).
 */

import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { TTerapeutaTone } from '@infra/utils/terapeutas.directory';
import { IcoCalendar, IcoClock, IcoDoor, IcoUser } from '../TerapeutaCard/terapeuta.icons';
import * as S from './TerapeutasKpiStrip.styles';

const MAX_AVATARS = 4;

export interface ITerapeutasKpiMiembro {
  readonly id: number;
  readonly nombre: string;
  readonly initials: string;
  readonly tone: TTerapeutaTone;
  readonly horasSemana: number;
}

interface ITerapeutasKpiStripProps {
  readonly totalActivos: number;
  readonly totalEquipo: number;
  readonly enSalaAhora: number;
  readonly horasSemana: number;
  readonly avgHorasAlMes: number;
  readonly isLoading: boolean;
  /** Active team members (avatars + «Horas · semana» segments). */
  readonly miembros?: readonly ITerapeutasKpiMiembro[];
}

interface IKpiCardProps {
  readonly icon: ReactNode;
  readonly label: string;
  readonly value: ReactNode;
  readonly sub: string;
  readonly isLoading: boolean;
  readonly bar: ReactNode;
  readonly aside?: ReactNode;
}

const KpiCard = ({
  icon,
  label,
  value,
  sub,
  isLoading,
  bar,
  aside,
}: IKpiCardProps): ReactElement => (
  <S.StyledKpiCard>
    <S.StyledKpiIcon aria-hidden="true">{icon}</S.StyledKpiIcon>
    <S.StyledKpiLabel>{label}</S.StyledKpiLabel>
    {aside}
    {isLoading ? (
      <S.StyledKpiSkeletonSlot>
        <Skeleton variant="text" width="50%" height="28px" />
      </S.StyledKpiSkeletonSlot>
    ) : (
      <>
        {value}
        {sub !== '' && <S.StyledKpiSub>{sub}</S.StyledKpiSub>}
      </>
    )}
    {bar}
  </S.StyledKpiCard>
);

export const TerapeutasKpiStrip = ({
  totalActivos,
  totalEquipo,
  enSalaAhora,
  horasSemana,
  avgHorasAlMes,
  isLoading,
  miembros = [],
}: ITerapeutasKpiStripProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const inactivos = Math.max(totalEquipo - totalActivos, 0);
  const activosPct = totalEquipo > 0 ? (totalActivos / totalEquipo) * 100 : 0;
  const enSalaPct = totalActivos > 0 ? (enSalaAhora / totalActivos) * 100 : 0;
  const visibles = miembros.slice(0, MAX_AVATARS);
  const ocultos = miembros.length - visibles.length;
  const segments = miembros.filter((m) => m.horasSemana > 0);
  const horas = (value: number): string => t('kpi.horas_value', { horas: value.toFixed(0) });

  return (
    <S.StyledKpiContainer aria-label={t('kpi.groupLabel')} aria-busy={isLoading || undefined}>
      <S.StyledKpiList>
        <KpiCard
          icon={<IcoUser />}
          label={t('kpi.equipo_activo')}
          value={
            <S.StyledKpiValue>
              <span aria-hidden="true">{`${String(totalActivos)} / ${String(totalEquipo)}`}</span>
              <VisuallyHidden>
                {t('kpi.equipo_activo_aria', { activos: totalActivos, total: totalEquipo })}
              </VisuallyHidden>
            </S.StyledKpiValue>
          }
          sub={inactivos === 0 ? t('kpi.todos_activos') : t('kpi.inactivos', { count: inactivos })}
          isLoading={isLoading}
          aside={
            !isLoading && visibles.length > 0 ? (
              <S.StyledAvatarStack
                aria-hidden="true"
                title={t('kpi.miembros_aria', {
                  nombres: miembros.map((m) => m.nombre).join(', '),
                })}
              >
                {visibles.map((m) => (
                  <S.StyledMiniAvatar key={m.id} $tone={m.tone}>
                    {m.initials}
                  </S.StyledMiniAvatar>
                ))}
                {ocultos > 0 && (
                  <S.StyledMiniAvatar $tone={null}>
                    {t('kpi.mas_miembros', { count: ocultos })}
                  </S.StyledMiniAvatar>
                )}
              </S.StyledAvatarStack>
            ) : undefined
          }
          bar={<S.StyledKpiBar aria-hidden="true" $pct={isLoading ? 0 : activosPct} />}
        />
        <KpiCard
          icon={<IcoDoor />}
          label={t('kpi.en_sala')}
          value={<S.StyledKpiValue>{enSalaAhora}</S.StyledKpiValue>}
          sub={
            enSalaAhora === 0
              ? t('kpi.nadie_en_sesion')
              : t('kpi.en_sesion', { count: enSalaAhora })
          }
          isLoading={isLoading}
          bar={<S.StyledKpiBar aria-hidden="true" $pct={isLoading ? 0 : enSalaPct} />}
        />
        <KpiCard
          icon={<IcoClock />}
          label={t('kpi.horas_semana')}
          value={<S.StyledKpiValue>{horas(horasSemana)}</S.StyledKpiValue>}
          sub={t('kpi.suma_equipo')}
          isLoading={isLoading}
          bar={
            <S.StyledKpiSegments aria-hidden="true">
              {!isLoading &&
                segments.map((m) => (
                  <S.StyledKpiSegment key={m.id} $tone={m.tone} $weight={m.horasSemana} />
                ))}
            </S.StyledKpiSegments>
          }
        />
        <KpiCard
          icon={<IcoCalendar />}
          label={t('kpi.horas_mes')}
          value={
            <S.StyledKpiValue>
              <span aria-hidden="true">{horas(avgHorasAlMes)}</span>
              <VisuallyHidden>
                {t('kpi.horas_mes_aria', {
                  label: t('kpi.horas_mes'),
                  horas: avgHorasAlMes.toFixed(0),
                })}
              </VisuallyHidden>
            </S.StyledKpiValue>
          }
          sub={t('kpi.media_mensual')}
          isLoading={isLoading}
          bar={<S.StyledKpiBar aria-hidden="true" $pct={0} />}
        />
      </S.StyledKpiList>
    </S.StyledKpiContainer>
  );
};

TerapeutasKpiStrip.displayName = 'TerapeutasKpiStrip';
