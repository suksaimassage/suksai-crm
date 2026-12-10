/**
 * AgendaHoyPanel.tsx
 *
 * «Agenda de hoy»: today's citas (always today, whatever the period) as a
 * timeline with a progress bar, the «AHORA» marker at the current time and
 * the next cita highlighted with a countdown.
 */

import { Fragment, useId } from 'react';
import type { ReactElement } from 'react';
import type { TEstadoCita } from '@domain/types';
import type { IDashboardCitaView } from '@infra/hooks/useDashboardData';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { DashboardPanel } from './DashboardPanel';
import { StyledBarFill, StyledBarTrack, StyledChip } from './DashboardPanel.styles';
import type { TChipTone } from './DashboardPanel.styles';
import { minutesBetween, minutesUntil } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import {
  StyledBody,
  StyledClient,
  StyledCountdown,
  StyledDot,
  StyledDuration,
  StyledItem,
  StyledMeta,
  StyledNow,
  StyledNowPill,
  StyledService,
  StyledSide,
  StyledTime,
  StyledTimeCol,
  StyledTimeline,
  StyledUnassigned,
} from './AgendaHoyPanel.styles';

const ESTADO_CHIP_TONE: Readonly<Record<TEstadoCita, TChipTone>> = {
  completada: 'neutral',
  confirmada: 'success',
  pendiente: 'warning',
  en_curso: 'info',
  no_presentado: 'error',
  cancelada: 'error',
  sin_asignar: 'clay',
};

interface IAgendaHoyPanelProps {
  readonly citas: readonly IDashboardCitaView[];
  readonly nextCita: IDashboardCitaView | null;
  readonly now: Date;
  /** Masajista view: the therapist is the user, so only the sala is shown. */
  readonly showTherapist: boolean;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export const AgendaHoyPanel = ({
  citas,
  nextCita,
  now,
  showTherapist,
  isLoading,
  isError,
}: IAgendaHoyPanelProps): ReactElement => {
  const { t, time, duration, inTime } = useOverviewFormat();
  const titleId = useId();
  const nowMs = now.getTime();

  const done = citas.filter((c) => c.estado === 'completada' || c.fin.getTime() <= nowMs).length;
  const progress = citas.length > 0 ? Math.round((done / citas.length) * 100) : 0;
  // The marker goes before the first cita that has not started yet.
  const markerIndex = (() => {
    const i = citas.findIndex((c) => c.inicio.getTime() > nowMs);
    return i === -1 ? citas.length : i;
  })();

  const renderMeta = (cita: IDashboardCitaView): ReactElement | null => {
    const sala = cita.salaNombre;
    if (!showTherapist)
      return sala !== null ? <StyledMeta data-agenda-dim>{sala}</StyledMeta> : null;
    const therapist =
      cita.usuarioId === null || cita.terapeutaNombre === null ? (
        <StyledUnassigned>{t('overview.agenda.sinAsignar')}</StyledUnassigned>
      ) : (
        cita.terapeutaNombre.split(' ')[0]
      );
    return (
      <StyledMeta data-agenda-dim>
        {therapist}
        {sala !== null && <> · {sala}</>}
      </StyledMeta>
    );
  };

  const renderContent = (): ReactElement => {
    if (isError) return <DashboardPanel.Message kind="error" />;
    if (isLoading) return <DashboardPanel.Skeleton rows={4} rowHeight={64} />;
    if (citas.length === 0) {
      return (
        <DashboardPanel.Message
          kind="empty"
          title={t('overview.agenda.emptyTitle')}
          description={t('overview.agenda.emptyDescription')}
        />
      );
    }

    const nowMarker = (
      <StyledNow>
        <StyledNowPill>{t('overview.agenda.now', { time: time(now) })}</StyledNowPill>
      </StyledNow>
    );

    return (
      <>
        <StyledBarTrack
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={citas.length}
          aria-valuenow={done}
          aria-valuetext={t('overview.agenda.progressLabel', { done, total: citas.length })}
          aria-label={t('overview.agenda.progressAria')}
        >
          <StyledBarFill $pct={progress} />
        </StyledBarTrack>

        <StyledTimeline aria-label={t('overview.agenda.listAria')}>
          {citas.map((cita, index) => {
            const isNext = nextCita !== null && cita.id === nextCita.id;
            const isPast = !isNext && cita.fin.getTime() <= nowMs;
            return (
              <Fragment key={cita.id}>
                {index === markerIndex && nowMarker}
                <StyledItem $past={isPast} $next={isNext}>
                  <StyledTimeCol>
                    <StyledTime data-agenda-dim>{time(cita.inicio)}</StyledTime>
                    <StyledDuration>
                      {duration(minutesBetween(cita.inicio, cita.fin))}
                    </StyledDuration>
                  </StyledTimeCol>
                  <StyledDot $estado={cita.estado} aria-hidden="true" />
                  <StyledBody>
                    <StyledClient data-agenda-dim>
                      {cita.clienteNombre ?? t('overview.unknownCliente')}
                      {/* The dimming is visual only; say it for screen readers too. */}
                      {isPast && (
                        <VisuallyHidden>{` (${t('overview.agenda.pastSr')})`}</VisuallyHidden>
                      )}
                    </StyledClient>
                    {cita.servicioNombre !== null && (
                      <StyledService data-agenda-dim>{cita.servicioNombre}</StyledService>
                    )}
                    {renderMeta(cita)}
                  </StyledBody>
                  <StyledSide>
                    <StyledChip $tone={ESTADO_CHIP_TONE[cita.estado]}>
                      {t(`overview.estado.${cita.estado}`)}
                    </StyledChip>
                    {isNext && (
                      <StyledCountdown>{inTime(minutesUntil(cita.inicio, now))}</StyledCountdown>
                    )}
                  </StyledSide>
                </StyledItem>
              </Fragment>
            );
          })}
          {markerIndex === citas.length && nowMarker}
        </StyledTimeline>
      </>
    );
  };

  return (
    <DashboardPanel labelledBy={titleId} aria-busy={isLoading}>
      <DashboardPanel.Header
        titleId={titleId}
        title={t('overview.agenda.title')}
        link={{ to: '/dashboard/agenda', label: t('overview.agenda.viewAll') }}
      />
      {renderContent()}
    </DashboardPanel>
  );
};
