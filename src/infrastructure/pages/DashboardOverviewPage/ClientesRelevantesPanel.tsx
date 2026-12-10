/**
 * ClientesRelevantesPanel.tsx
 *
 * «Clientes relevantes» (superadmin + recepcionista): top clients of the
 * centre by lifetime value, with visits, next (or last) cita and a bar
 * proportional to the top client's value. Data: `useDashboardTopClientes`.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import type { TCentroId } from '@domain/types';
import { useDashboardTopClientes } from '@infra/hooks/useDashboardTopClientes';
import type { IDashboardClientRow } from '@infra/hooks/useDashboardTopClientes';
import { DashboardPanel } from './DashboardPanel';
import { StyledBarFill, StyledBarTrack, StyledInitials } from './DashboardPanel.styles';
import { initialsOf, shareOf } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import {
  StyledClientInfo,
  StyledClientList,
  StyledClientMeta,
  StyledClientName,
  StyledClientRow,
  StyledLtv,
  StyledLtvValue,
  StyledRank,
} from './ClientesRelevantesPanel.styles';

/** Six rows: five on mobile/desktop, the sixth completes the tablet 2-column grid. */
const MAX_ROWS = 6;

interface IClientesRelevantesPanelProps {
  readonly centroId: TCentroId;
}

export const ClientesRelevantesPanel = ({
  centroId,
}: IClientesRelevantesPanelProps): ReactElement => {
  const { t, euros, dayMonth } = useOverviewFormat();
  const titleId = useId();
  const { data: clients, isLoading, isError } = useDashboardTopClientes(centroId);

  const rows = clients.slice(0, MAX_ROWS);
  const topLtv = rows[0]?.ltv ?? 0;

  const metaOf = (client: IDashboardClientRow): string => {
    const visits = t('overview.clients.visits', { count: client.numeroVisitas });
    if (client.nextAppointment !== null) {
      return `${visits} · ${t('overview.clients.next', { date: dayMonth(new Date(client.nextAppointment)) })}`;
    }
    if (client.lastAppointment !== null) {
      return `${visits} · ${t('overview.clients.last', { date: dayMonth(new Date(client.lastAppointment)) })}`;
    }
    return visits;
  };

  const renderContent = (): ReactElement => {
    if (isError) return <DashboardPanel.Message kind="error" />;
    if (isLoading) return <DashboardPanel.Skeleton rows={5} rowHeight={36} />;
    if (rows.length === 0) {
      return (
        <DashboardPanel.Message
          kind="empty"
          title={t('overview.clients.emptyTitle')}
          description={t('overview.clients.emptyDescription')}
        />
      );
    }
    return (
      <StyledClientList>
        {rows.map((client, index) => {
          const name = `${client.nombre} ${client.apellidos}`.trim();
          const ltv = euros(client.ltv);
          return (
            <li key={client.id}>
              <StyledClientRow>
                <StyledRank aria-hidden="true">{index + 1}</StyledRank>
                <StyledInitials $tone="warm" aria-hidden="true">
                  {initialsOf(name)}
                </StyledInitials>
                <StyledClientInfo>
                  <StyledClientName>{name}</StyledClientName>
                  <StyledClientMeta>{metaOf(client)}</StyledClientMeta>
                </StyledClientInfo>
                <StyledLtv>
                  <StyledLtvValue>{ltv}</StyledLtvValue>
                  <StyledBarTrack $height="thin" aria-hidden="true">
                    <StyledBarFill $pct={shareOf(client.ltv, topLtv)} $tone="warm" />
                  </StyledBarTrack>
                </StyledLtv>
              </StyledClientRow>
            </li>
          );
        })}
      </StyledClientList>
    );
  };

  return (
    <DashboardPanel labelledBy={titleId} aria-busy={isLoading}>
      <DashboardPanel.Header
        titleId={titleId}
        title={t('overview.clients.title')}
        link={{ to: '/dashboard/clientes', label: t('overview.clients.viewAll') }}
      />
      {renderContent()}
    </DashboardPanel>
  );
};
