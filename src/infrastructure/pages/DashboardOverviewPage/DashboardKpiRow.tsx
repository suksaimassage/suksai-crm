/**
 * DashboardKpiRow.tsx
 *
 * KPI cards of the Dashboard overview for the selected period:
 *   centre view → Reservas (highlighted), Ingresos (superadmin only),
 *                 Ocupación, Completadas
 *   masajista   → Mis citas (highlighted), Ocupación, Completadas
 *
 * The existing `KPICard` of the design system was evaluated and not reused: it
 * has no icon slot, no dark highlighted variant and a different value/chip
 * arrangement than the redesign boards. Its `chart.utils` path builder is
 * reused for the sparkline.
 */

import type { ReactElement, ReactNode } from 'react';
import { useTheme } from 'styled-components';
import type { IDashboardKpis, IKpiValue, TDashboardPeriod } from '@domain/index';
import { smoothPath } from '@infra/components/ui/common/Charts/chart.utils';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import { IcoBars, IcoCalendar, IcoCheckCircle, IcoCoin } from './DashboardOverview.icons';
import { computeKpiDelta } from './dashboardOverview.utils';
import type { IKpiDelta } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import {
  StyledDelta,
  StyledKpiCaption,
  StyledKpiCard,
  StyledKpiChipTop,
  StyledKpiFoot,
  StyledKpiGrid,
  StyledKpiHead,
  StyledKpiIcon,
  StyledKpiLabel,
  StyledKpiSkeleton,
  StyledKpiSpark,
  StyledKpiValue,
} from './DashboardKpiRow.styles';

type TKpiKey = 'reservas' | 'misCitas' | 'ingresos' | 'ocupacion' | 'completadas';

interface IKpiDefinition {
  readonly key: TKpiKey;
  readonly icon: ReactNode;
  readonly kpi: IKpiValue;
  readonly deltaMode: 'percent' | 'points';
  readonly format: (value: number) => string;
}

// ── Sparkline ────────────────────────────────────────────────────────────────

const SPARK_W = 124;
const SPARK_H = 32;
const SPARK_PAD = 4;

interface IKpiSparklineProps {
  readonly values: readonly number[];
  readonly color: string;
}

/** Decorative trend line with an end dot (the value + delta carry the meaning). */
const KpiSparkline = ({ values, color }: IKpiSparklineProps): ReactElement | null => {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const innerW = SPARK_W - SPARK_PAD * 2;
  const innerH = SPARK_H - SPARK_PAD * 2;
  const points = values.map((v, i) => ({
    x: SPARK_PAD + (i / (values.length - 1)) * innerW,
    // Flat series sit in the middle instead of on the baseline.
    y: max === min ? SPARK_H / 2 : SPARK_PAD + innerH - ((v - min) / range) * innerH,
  }));
  const last = points.at(-1);
  return (
    <svg
      viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={smoothPath(points)}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last !== undefined && <circle cx={last.x} cy={last.y} r="3" fill={color} />}
    </svg>
  );
};

// ── Card ─────────────────────────────────────────────────────────────────────

interface IKpiCardProps {
  readonly label: string;
  readonly icon: ReactNode;
  readonly value: string;
  readonly delta: IKpiDelta | null;
  readonly deltaText: string | null;
  readonly caption: string;
  readonly captionShort: string;
  readonly series: readonly number[];
  readonly highlight: boolean;
  readonly wide: boolean;
}

const KpiCard = ({
  label,
  icon,
  value,
  delta,
  deltaText,
  caption,
  captionShort,
  series,
  highlight,
  wide,
}: IKpiCardProps): ReactElement => {
  const theme = useTheme();
  const sparkColor = highlight
    ? theme.color.brand.gold[400]
    : delta?.direction === 'down'
      ? theme.color.brand.clay[500]
      : delta?.direction === 'up'
        ? theme.color.success[500]
        : theme.color.text.disabled;

  const chip =
    delta !== null && deltaText !== null ? (
      <StyledDelta $direction={delta.direction} $highlight={highlight}>
        {deltaText}
      </StyledDelta>
    ) : null;

  return (
    <StyledKpiCard $highlight={highlight} $wide={wide}>
      <StyledKpiHead>
        <StyledKpiIcon data-kpi-icon $highlight={highlight}>
          {icon}
        </StyledKpiIcon>
        <StyledKpiLabel $highlight={highlight}>{label}</StyledKpiLabel>
      </StyledKpiHead>
      {chip !== null && <StyledKpiChipTop data-kpi-chip="top">{chip}</StyledKpiChipTop>}
      <StyledKpiValue>{value}</StyledKpiValue>
      <StyledKpiSpark>
        <KpiSparkline values={series} color={sparkColor} />
      </StyledKpiSpark>
      <StyledKpiFoot>
        {delta !== null && deltaText !== null && (
          <StyledDelta data-kpi-chip="bottom" $direction={delta.direction} $highlight={highlight}>
            {deltaText}
          </StyledDelta>
        )}
        <StyledKpiCaption data-kpi-caption="long" $highlight={highlight}>
          {caption}
        </StyledKpiCaption>
        <StyledKpiCaption data-kpi-caption="short" $highlight={highlight}>
          {captionShort}
        </StyledKpiCaption>
      </StyledKpiFoot>
    </StyledKpiCard>
  );
};

// ── Row ──────────────────────────────────────────────────────────────────────

interface IDashboardKpiRowProps {
  readonly kpis: IDashboardKpis | null;
  readonly period: TDashboardPeriod;
  readonly variant: 'centro' | 'terapeuta';
  readonly showRevenue: boolean;
  readonly isLoading: boolean;
}

export const DashboardKpiRow = ({
  kpis,
  period,
  variant,
  showRevenue,
  isLoading,
}: IDashboardKpiRowProps): ReactElement => {
  const { t, locale, integer } = useOverviewFormat();

  const oneDecimal = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const signed = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  });

  const formatEuros = (v: number): string =>
    v >= 1000
      ? t('overview.kpi.eurosThousands', { value: oneDecimal.format(v / 1000) })
      : t('overview.kpi.euros', { value: integer(v) });
  const formatPercent = (v: number): string => t('overview.kpi.percent', { value: integer(v) });

  const cardCount = variant === 'terapeuta' ? 3 : showRevenue ? 4 : 3;

  if (kpis === null) {
    return (
      <StyledKpiGrid
        $count={cardCount}
        aria-label={t('overview.kpi.rowAriaLabel')}
        aria-busy={isLoading}
      >
        {Array.from({ length: cardCount }, (_, i) => (
          <li key={i}>
            <StyledKpiSkeleton aria-hidden="true">
              <Skeleton variant="text" width="55%" height={14} />
              <Skeleton variant="rectangular" width="40%" height={36} />
              <Skeleton variant="text" width="70%" height={12} />
            </StyledKpiSkeleton>
          </li>
        ))}
      </StyledKpiGrid>
    );
  }

  const definitions: readonly IKpiDefinition[] = [
    {
      key: variant === 'terapeuta' ? 'misCitas' : 'reservas',
      icon: <IcoCalendar size={16} />,
      kpi: kpis.reservas,
      deltaMode: 'percent',
      format: integer,
    },
    ...(variant === 'centro' && showRevenue
      ? [
          {
            key: 'ingresos' as const,
            icon: <IcoCoin size={16} />,
            kpi: kpis.ingresos,
            deltaMode: 'percent' as const,
            format: formatEuros,
          },
        ]
      : []),
    {
      key: 'ocupacion',
      icon: <IcoBars size={16} />,
      kpi: kpis.ocupacion,
      deltaMode: 'points',
      format: formatPercent,
    },
    {
      key: 'completadas',
      icon: <IcoCheckCircle size={16} />,
      kpi: kpis.completadas,
      deltaMode: 'percent',
      format: integer,
    },
  ];

  return (
    <StyledKpiGrid $count={definitions.length} aria-label={t('overview.kpi.rowAriaLabel')}>
      {definitions.map((def, index) => {
        const delta = computeKpiDelta(def.kpi, def.deltaMode);
        const deltaText =
          delta === null
            ? null
            : t(
                def.deltaMode === 'points'
                  ? 'overview.kpi.deltaPoints'
                  : 'overview.kpi.deltaPercent',
                {
                  value: signed.format(delta.value),
                },
              );
        return (
          <li key={def.key}>
            <KpiCard
              label={t(`overview.kpi.period.${period}`, {
                label: t(`overview.kpi.label.${def.key}`),
              })}
              icon={def.icon}
              value={def.format(def.kpi.value)}
              delta={delta}
              deltaText={deltaText}
              caption={t(`overview.kpi.compare.${period}`)}
              captionShort={t(`overview.kpi.compareShort.${period}`)}
              series={def.kpi.series.map((p) => p.value)}
              highlight={index === 0}
              wide={index === 0 && definitions.length === 3}
            />
          </li>
        );
      })}
    </StyledKpiGrid>
  );
};
