/**
 * EquipoHoyPanel.tsx
 *
 * «Equipo hoy» (centre scope): today's citas, booked time, occupancy and next
 * free gap per therapist.
 *
 * Free-gap wording: the domain returns the first gap ≥ 30 min after now. When
 * the gap ends where one of the therapist's citas starts it reads «Libre de
 * 11:30 a 16:00»; otherwise it runs to the end of the working window and reads
 * «Libre desde las 12:30».
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import type { IDashboardCitaView, ITeamMemberView } from '@infra/hooks/useDashboardData';
import { DashboardPanel } from './DashboardPanel';
import { StyledBarFill, StyledBarTrack, StyledInitials } from './DashboardPanel.styles';
import { initialsOf } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import {
  StyledAvatarSlot,
  StyledBarSlot,
  StyledFree,
  StyledMember,
  StyledMemberMeta,
  StyledName,
  StyledPct,
  StyledTeamList,
  StyledWho,
} from './EquipoHoyPanel.styles';

interface IEquipoHoyPanelProps {
  readonly team: readonly ITeamMemberView[];
  /** Today's citas — used to tell whether a free gap ends at a cita. */
  readonly agendaHoy: readonly IDashboardCitaView[];
  readonly showLink: boolean;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export const EquipoHoyPanel = ({
  team,
  agendaHoy,
  showLink,
  isLoading,
  isError,
}: IEquipoHoyPanelProps): ReactElement => {
  const { t, time, duration } = useOverviewFormat();
  const titleId = useId();

  const freeText = (member: ITeamMemberView): string | null => {
    const gap = member.nextFree;
    if (gap === null) return null;
    const endsAtCita = agendaHoy.some(
      (c) => c.usuarioId === member.usuarioId && c.inicio.getTime() === gap.to.getTime(),
    );
    return endsAtCita
      ? t('overview.team.freeRange', { from: time(gap.from), to: time(gap.to) })
      : t('overview.team.freeFrom', { from: time(gap.from) });
  };

  const renderContent = (): ReactElement => {
    if (isError) return <DashboardPanel.Message kind="error" />;
    if (isLoading) return <DashboardPanel.Skeleton rows={3} rowHeight={40} />;
    if (team.length === 0) {
      return (
        <DashboardPanel.Message
          kind="empty"
          title={t('overview.team.emptyTitle')}
          description={t('overview.team.emptyDescription')}
        />
      );
    }
    return (
      <StyledTeamList>
        {team.map((member) => {
          const free = freeText(member);
          const pct = t('overview.kpi.percent', { value: member.ocupacion });
          return (
            <li key={member.usuarioId}>
              <StyledMember>
                <StyledAvatarSlot aria-hidden="true">
                  <StyledInitials $tone="dark">{initialsOf(member.nombre)}</StyledInitials>
                </StyledAvatarSlot>
                <StyledWho>
                  <StyledName>{member.nombre}</StyledName>
                  <StyledMemberMeta>
                    {t('overview.team.citas', { count: member.citas })}
                    {member.bookedMinutes > 0 && ` · ${duration(member.bookedMinutes)}`}
                  </StyledMemberMeta>
                </StyledWho>
                <StyledBarSlot>
                  <StyledBarTrack
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={member.ocupacion}
                    aria-label={t('overview.team.occupancyAria', { name: member.nombre })}
                  >
                    <StyledBarFill $pct={member.ocupacion} />
                  </StyledBarTrack>
                </StyledBarSlot>
                <StyledPct aria-hidden="true">{pct}</StyledPct>
                {free !== null && <StyledFree>{free}</StyledFree>}
              </StyledMember>
            </li>
          );
        })}
      </StyledTeamList>
    );
  };

  return (
    <DashboardPanel labelledBy={titleId} aria-busy={isLoading}>
      <DashboardPanel.Header
        titleId={titleId}
        title={t('overview.team.title')}
        link={
          showLink ? { to: '/dashboard/terapeutas', label: t('overview.team.viewAll') } : undefined
        }
      />
      {renderContent()}
    </DashboardPanel>
  );
};
