/**
 * TuSemanaPanel.tsx — masajista «Tu semana» (current Mon..Sun): citas,
 * completadas, time in session and most frequent service.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import type { IWeekSummary } from '@domain/index';
import { DashboardPanel } from './DashboardPanel';
import { useOverviewFormat } from './useOverviewFormat';
import { StyledStat, StyledStatLabel, StyledStatValue, StyledStats } from './TuSemanaPanel.styles';

interface ITuSemanaPanelProps {
  readonly summary: IWeekSummary | null;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export const TuSemanaPanel = ({
  summary,
  isLoading,
  isError,
}: ITuSemanaPanelProps): ReactElement => {
  const { t, integer, duration } = useOverviewFormat();
  const titleId = useId();

  const renderContent = (): ReactElement => {
    if (isError) return <DashboardPanel.Message kind="error" />;
    if (isLoading || summary === null) return <DashboardPanel.Skeleton rows={1} rowHeight={56} />;
    const stats: readonly {
      readonly key: string;
      readonly label: string;
      readonly value: string;
    }[] = [
      { key: 'citas', label: t('overview.week.citas'), value: integer(summary.citas) },
      {
        key: 'completadas',
        label: t('overview.week.completadas'),
        value: integer(summary.completadas),
      },
      { key: 'enSala', label: t('overview.week.enSala'), value: duration(summary.minutosEnSala) },
      {
        key: 'servicio',
        label: t('overview.week.masRealizado'),
        value: summary.servicioTop ?? t('overview.week.none'),
      },
    ];
    return (
      <StyledStats>
        {stats.map((s) => (
          <StyledStat key={s.key}>
            <StyledStatLabel>{s.label}</StyledStatLabel>
            <StyledStatValue title={s.value}>{s.value}</StyledStatValue>
          </StyledStat>
        ))}
      </StyledStats>
    );
  };

  return (
    <DashboardPanel labelledBy={titleId} aria-busy={isLoading}>
      <DashboardPanel.Header
        titleId={titleId}
        title={t('overview.week.title')}
        link={{ to: '/dashboard/agenda', label: t('overview.week.viewAll') }}
      />
      {renderContent()}
    </DashboardPanel>
  );
};
