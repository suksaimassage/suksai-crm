/**
 * ProximosDiasPanel.tsx — masajista «Próximos días»: the next three citas
 * after today, flattened from `upcomingDays`.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import type { IUpcomingDay } from '@domain/index';
import type { IDashboardCitaView } from '@infra/hooks/useDashboardData';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { DashboardPanel } from './DashboardPanel';
import { useOverviewFormat } from './useOverviewFormat';
import {
  StyledDayBadge,
  StyledUpcomingInfo,
  StyledUpcomingItem,
  StyledUpcomingList,
  StyledUpcomingMeta,
  StyledUpcomingTitle,
} from './ProximosDiasPanel.styles';

const MAX_ITEMS = 3;

interface IProximosDiasPanelProps {
  readonly days: readonly IUpcomingDay<IDashboardCitaView>[];
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export const ProximosDiasPanel = ({
  days,
  isLoading,
  isError,
}: IProximosDiasPanelProps): ReactElement => {
  const { t, locale, time, weekdayShort } = useOverviewFormat();
  const titleId = useId();
  const citas = days.flatMap((d) => d.citas).slice(0, MAX_ITEMS);
  const fullDate = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const renderContent = (): ReactElement => {
    if (isError) return <DashboardPanel.Message kind="error" />;
    if (isLoading) return <DashboardPanel.Skeleton rows={1} rowHeight={48} />;
    if (citas.length === 0) {
      return (
        <DashboardPanel.Message
          kind="empty"
          title={t('overview.upcoming.emptyTitle')}
          description={t('overview.upcoming.emptyDescription')}
        />
      );
    }
    return (
      <StyledUpcomingList>
        {citas.map((cita) => (
          <li key={cita.id}>
            <StyledUpcomingItem>
              <StyledDayBadge aria-hidden="true">
                <span>{weekdayShort(cita.inicio)}</span>
                <span>{cita.inicio.getDate()}</span>
              </StyledDayBadge>
              <StyledUpcomingInfo>
                <VisuallyHidden>{fullDate.format(cita.inicio)}</VisuallyHidden>
                <StyledUpcomingTitle>
                  {t('overview.upcoming.range', {
                    from: time(cita.inicio),
                    to: time(cita.fin),
                    cliente: cita.clienteNombre ?? t('overview.unknownCliente'),
                  })}
                </StyledUpcomingTitle>
                {(cita.servicioNombre !== null || cita.salaNombre !== null) && (
                  <StyledUpcomingMeta>
                    {cita.servicioNombre}
                    {cita.salaNombre !== null && (
                      <span data-upcoming-sala>
                        {cita.servicioNombre !== null ? ' · ' : ''}
                        {cita.salaNombre}
                      </span>
                    )}
                  </StyledUpcomingMeta>
                )}
              </StyledUpcomingInfo>
            </StyledUpcomingItem>
          </li>
        ))}
      </StyledUpcomingList>
    );
  };

  return (
    <DashboardPanel labelledBy={titleId} aria-busy={isLoading}>
      <DashboardPanel.Header
        titleId={titleId}
        title={t('overview.upcoming.title')}
        link={{ to: '/dashboard/agenda', label: t('overview.upcoming.viewAll') }}
      />
      {renderContent()}
    </DashboardPanel>
  );
};
