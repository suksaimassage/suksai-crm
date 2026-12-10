/**
 * DashboardOverviewPage.tsx — Dashboard of the redesign (Fase 1).
 *
 * Two boards over the single data source `useDashboardData`:
 *   - centre view  (superadmin / recepcionista, also masajista+recepcionista):
 *     selected centre's KPIs, «Agenda de hoy», density, «Equipo hoy»,
 *     «Por confirmar» and «Clientes relevantes».
 *   - masajista view (masajista only): own KPIs, «Agenda de hoy», density,
 *     «Tu semana» and «Próximos días».
 *
 * The page owns the minute ticker (`now`) so the «AHORA» marker, countdowns
 * and greeting move with the clock without refetching.
 */

import { useEffect, useId, useState } from 'react';
import type { ReactElement } from 'react';
import { useTheme } from 'styled-components';
import type { TDashboardPeriod } from '@domain/index';
import type { TCentroId } from '@domain/types';
import { FeaturePermissionService } from '@domain/services/FeaturePermissionService';
import { RoutePermissionService } from '@domain/services/RoutePermissionService';
import { useUserStore } from '@app/stores/useUserStore';
import { useDashboardData } from '@infra/hooks/useDashboardData';
import type { TDashboardScope } from '@infra/hooks/useDashboardData';
import { useUsuarioCentros } from '@infra/hooks/useUsuarioCentros';
import { PageLayout } from '@infra/components/ui/core/Layout';
import { DashboardGreeting } from './DashboardGreeting';
import type { IGreetingSummary } from './DashboardGreeting';
import { DashboardKpiRow } from './DashboardKpiRow';
import { DashboardPanel } from './DashboardPanel';
import { AgendaHoyPanel } from './AgendaHoyPanel';
import { DensityPanel } from './DensityPanel';
import { EquipoHoyPanel } from './EquipoHoyPanel';
import { PorConfirmarPanel } from './PorConfirmarPanel';
import { ClientesRelevantesPanel } from './ClientesRelevantesPanel';
import { TuSemanaPanel } from './TuSemanaPanel';
import { ProximosDiasPanel } from './ProximosDiasPanel';
import { firstNameOf, isSameLocalDay, minutesUntil } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import {
  StyledArea,
  StyledCentroBoard,
  StyledColumn,
  StyledOverview,
  StyledTerapeutaBoard,
} from './DashboardOverviewPage.styles';

const MINUTE_MS = 60_000;

/** Current time, refreshed on every minute boundary. */
const useMinuteTicker = (): Date => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    // Align the ticks to the wall-clock minute so «AHORA · hh:mm» flips on time.
    const timeout = setTimeout(
      () => {
        setNow(new Date());
        interval = setInterval(() => {
          setNow(new Date());
        }, MINUTE_MS);
      },
      MINUTE_MS - (Date.now() % MINUTE_MS),
    );
    return () => {
      clearTimeout(timeout);
      if (interval !== undefined) clearInterval(interval);
    };
  }, []);
  return now;
};

export const DashboardOverviewPage = (): ReactElement => {
  const theme = useTheme();
  const { t } = useOverviewFormat();
  const titleId = useId();
  const now = useMinuteTicker();

  const user = useUserStore((s) => s.user);
  const roles = user?.roles ?? [];
  const isCentroView = FeaturePermissionService.canSeeAllTherapists(roles);
  const showRevenue = FeaturePermissionService.canSeeRevenue(roles);
  const canOpenTerapeutas = RoutePermissionService.canAccess(roles, 'terapeutas');

  const [period, setPeriod] = useState<TDashboardPeriod>('hoy');
  const [pickedCentroId, setPickedCentroId] = useState<TCentroId | null>(null);

  const { centros, isLoading: centrosLoading } = useUsuarioCentros(
    isCentroView ? (user?.id ?? null) : null,
  );
  // Default = first option (principal centre first); a pick that is no longer
  // listed falls back to the default.
  const centroId: TCentroId | null =
    pickedCentroId !== null && centros.some((c) => c.id === pickedCentroId)
      ? pickedCentroId
      : (centros.at(0)?.id ?? null);

  const scope: TDashboardScope | null = isCentroView
    ? centroId !== null
      ? { kind: 'centro', centroId }
      : null
    : user !== null
      ? { kind: 'terapeuta', usuarioId: user.id }
      : null;

  const data = useDashboardData(scope, period, now);
  const isLoading = data.isLoading || (isCentroView && centrosLoading);

  const summary: IGreetingSummary | null = isLoading
    ? null
    : {
        citasHoy: data.agendaHoy.length,
        second: isCentroView
          ? { kind: 'porConfirmar', count: data.pendientes.length }
          : {
              kind: 'completadas',
              count: data.agendaHoy.filter((c) => c.estado === 'completada').length,
            },
        nextInMinutes:
          data.nextCita !== null && isSameLocalDay(data.nextCita.inicio, now)
            ? minutesUntil(data.nextCita.inicio, now)
            : null,
      };

  const noCentro = isCentroView && !centrosLoading && centros.length === 0;

  const renderCentroBoard = (id: TCentroId): ReactElement => (
    <StyledCentroBoard>
      <StyledColumn>
        <StyledArea $area="agenda">
          <AgendaHoyPanel
            citas={data.agendaHoy}
            nextCita={data.nextCita}
            now={now}
            showTherapist
            isLoading={isLoading}
            isError={data.isError}
          />
        </StyledArea>
      </StyledColumn>
      <StyledColumn>
        <StyledArea $area="density">
          <DensityPanel
            density={data.density}
            now={now}
            isLoading={isLoading}
            isError={data.isError}
          />
        </StyledArea>
        <StyledArea $area="team">
          <EquipoHoyPanel
            team={data.team}
            agendaHoy={data.agendaHoy}
            showLink={canOpenTerapeutas}
            isLoading={isLoading}
            isError={data.isError}
          />
        </StyledArea>
      </StyledColumn>
      <StyledColumn>
        <StyledArea $area="pending">
          <PorConfirmarPanel
            pendientes={data.pendientes}
            now={now}
            centroId={id}
            isLoading={isLoading}
            isError={data.isError}
          />
        </StyledArea>
        <StyledArea $area="clients">
          <ClientesRelevantesPanel centroId={id} />
        </StyledArea>
      </StyledColumn>
    </StyledCentroBoard>
  );

  const renderTerapeutaBoard = (): ReactElement => (
    <StyledTerapeutaBoard>
      <AgendaHoyPanel
        citas={data.agendaHoy}
        nextCita={data.nextCita}
        now={now}
        showTherapist={false}
        isLoading={isLoading}
        isError={data.isError}
      />
      <DensityPanel density={data.density} now={now} isLoading={isLoading} isError={data.isError} />
      <TuSemanaPanel summary={data.weekSummary} isLoading={isLoading} isError={data.isError} />
      <ProximosDiasPanel days={data.upcomingDays} isLoading={isLoading} isError={data.isError} />
    </StyledTerapeutaBoard>
  );

  const renderBoard = (): ReactElement | null => {
    if (!isCentroView) return renderTerapeutaBoard();
    if (centroId !== null) return renderCentroBoard(centroId);
    if (noCentro) {
      return (
        <DashboardPanel.Message
          kind="empty"
          title={t('overview.noCentroTitle')}
          description={t('overview.noCentroDescription')}
        />
      );
    }
    return null;
  };

  return (
    <PageLayout
      aria-labelledby={titleId}
      background={theme.isDark ? theme.color.background.light : theme.color.background.neutral}
    >
      <StyledOverview>
        <DashboardGreeting
          titleId={titleId}
          firstName={firstNameOf(user?.nombre)}
          now={now}
          summary={summary}
          period={period}
          onPeriodChange={setPeriod}
          centros={
            isCentroView
              ? {
                  options: centros,
                  selectedId: centroId,
                  onChange: setPickedCentroId,
                }
              : undefined
          }
          showActions={isCentroView}
        />
        {!noCentro && (
          <DashboardKpiRow
            kpis={data.kpis}
            period={period}
            variant={isCentroView ? 'centro' : 'terapeuta'}
            showRevenue={showRevenue}
            isLoading={isLoading}
          />
        )}
        {renderBoard()}
      </StyledOverview>
    </PageLayout>
  );
};
