/**
 * CentrosKPIStrip — four network KPI cards: Centros activos, Salas totales
 * («3 + 2 por estudio» + one bar segment per centre), Ocupación hoy («0 de N
 * franjas») and En mantenimiento (inactive salas). Bars are decorative: the
 * value and subtitle carry the information.
 */

import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import type { INetworkKPIs } from '@infra/hooks/useCentrosPage';
import { IcoClock, IcoDoor, IcoPin, IcoWarning } from './centros.icons';
import { StyledProgress } from './centros.shared.styles';
import {
  StyledKpiBarSlot,
  StyledKpiCard,
  StyledKpiContainer,
  StyledKpiIcon,
  StyledKpiLabel,
  StyledKpiList,
  StyledKpiMain,
  StyledKpiSub,
  StyledKpiValue,
  StyledSegment,
  StyledSegments,
} from './CentrosKPIStrip.styles';

interface IKpiCardProps {
  readonly icon: ReactNode;
  readonly label: string;
  readonly value: string;
  readonly sub: string;
  readonly bar: ReactNode;
  readonly isLoading: boolean;
}

const KpiCard = ({ icon, label, value, sub, bar, isLoading }: IKpiCardProps): ReactElement => (
  <StyledKpiCard>
    <StyledKpiIcon aria-hidden="true">{icon}</StyledKpiIcon>
    <StyledKpiLabel>{label}</StyledKpiLabel>
    <StyledKpiMain>
      {isLoading ? (
        <Skeleton variant="text" width="60%" height="28px" />
      ) : (
        <>
          <StyledKpiValue>{value}</StyledKpiValue>
          <StyledKpiSub>{sub}</StyledKpiSub>
        </>
      )}
    </StyledKpiMain>
    <StyledKpiBarSlot aria-hidden="true">{bar}</StyledKpiBarSlot>
  </StyledKpiCard>
);

const pctOf = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 100) : 0;

interface ICentrosKPIStripProps {
  readonly kpis: INetworkKPIs;
  readonly isLoading: boolean;
}

export const CentrosKPIStrip = ({ kpis, isLoading }: ICentrosKPIStripProps): ReactElement => {
  const { t, i18n } = useTranslation(['dashboard']);
  const integer = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  const desglose = kpis.salasPorCentro.map((s) => integer.format(s.count)).join(' + ');

  return (
    <StyledKpiContainer aria-label={t('dashboard:centros.kpi.ariaLabel')}>
      <StyledKpiList>
        <KpiCard
          icon={<IcoPin />}
          label={t('dashboard:centros.kpi.centrosActivos')}
          value={integer.format(kpis.centrosActivos)}
          sub={t('dashboard:centros.kpi.centrosActivosSub', {
            activos: kpis.centrosActivos,
            total: kpis.centrosTotales,
          })}
          bar={
            <StyledProgress
              $pct={isLoading ? 0 : pctOf(kpis.centrosActivos, kpis.centrosTotales)}
            />
          }
          isLoading={isLoading}
        />
        <KpiCard
          icon={<IcoDoor />}
          label={t('dashboard:centros.kpi.salasTotales')}
          value={integer.format(kpis.salasTotales)}
          sub={
            desglose === ''
              ? t('dashboard:centros.kpi.salasTotalesEmpty')
              : t('dashboard:centros.kpi.salasTotalesSub', { desglose })
          }
          bar={
            <StyledSegments>
              {isLoading || kpis.salasPorCentro.length === 0 ? (
                <StyledSegment $weight={1} $index={-1} />
              ) : (
                kpis.salasPorCentro.map((s, i) => (
                  <StyledSegment key={s.centroId} $weight={s.count} $index={i} />
                ))
              )}
            </StyledSegments>
          }
          isLoading={isLoading}
        />
        <KpiCard
          icon={<IcoClock />}
          label={t('dashboard:centros.kpi.ocupacionHoy')}
          value={percent.format(kpis.ocupacion.pct / 100)}
          sub={t('dashboard:centros.kpi.ocupacionHoySub', {
            ocupadas: integer.format(kpis.ocupacion.ocupadas),
            total: integer.format(kpis.ocupacion.disponibles),
          })}
          bar={<StyledProgress $pct={isLoading ? 0 : kpis.ocupacion.pct} />}
          isLoading={isLoading}
        />
        <KpiCard
          icon={<IcoWarning />}
          label={t('dashboard:centros.kpi.enMantenimiento')}
          value={integer.format(kpis.enMantenimiento)}
          sub={t('dashboard:centros.kpi.enMantenimientoSub')}
          bar={
            <StyledProgress $pct={isLoading ? 0 : pctOf(kpis.enMantenimiento, kpis.salasTotales)} />
          }
          isLoading={isLoading}
        />
      </StyledKpiList>
    </StyledKpiContainer>
  );
};
