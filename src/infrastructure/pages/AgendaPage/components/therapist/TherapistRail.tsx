/**
 * TherapistRail.tsx — side panels of «Mi día»: «Tu turno», «Tu horario» and
 * «Próximos días» (with «VER AGENDA» → Mi semana).
 *
 * Values that cannot be derived from what the view already loaded render «—»
 * (e.g. the shift when the schedule could not be read).
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { TherapistUpcomingList } from './TherapistUpcomingList';
import type { IUpcomingCita } from './TherapistUpcomingList';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledPanel,
  StyledPanelHeader,
  StyledPanelLinkButton,
  StyledPanelTitle,
  StyledScheduleList,
  StyledSideRail,
  StyledStat,
  StyledStatGrid,
  StyledStatLabel,
  StyledStatValue,
} from '../../views/TherapistAgendaView.styles';

export interface ITherapistScheduleSummary {
  /** «10:00 – 19:00»; null = unknown; '' = no shift today (libra). */
  readonly turno: string | null;
  /** «14:00 – 15:00»; null = unknown; '' = no break. */
  readonly descanso: string | null;
  readonly salaHabitual: string | null;
  readonly centro: string | null;
}

interface ITherapistRailProps {
  readonly citasHechas: number;
  readonly citasHoy: number;
  readonly minutesToday: number;
  readonly weekMasajesCount: number;
  readonly masajeMasRealizado: string | null;
  readonly schedule: ITherapistScheduleSummary;
  readonly upcoming: readonly IUpcomingCita[];
  readonly onSeeAgenda: () => void;
}

const DASH = '—';

export const TherapistRail = ({
  citasHechas,
  citasHoy,
  minutesToday,
  weekMasajesCount,
  masajeMasRealizado,
  schedule,
  upcoming,
  onSeeAgenda,
}: ITherapistRailProps): ReactElement => {
  const { t, duration } = useTherapistFormat();
  const shiftId = useId();
  const scheduleId = useId();
  const upcomingId = useId();

  const turno =
    schedule.turno === null
      ? DASH
      : schedule.turno === ''
        ? t('therapist.side.libre')
        : schedule.turno;
  const descanso =
    schedule.descanso === null
      ? DASH
      : schedule.descanso === ''
        ? t('therapist.side.sinDescanso')
        : schedule.descanso;

  return (
    <StyledSideRail>
      <StyledPanel aria-labelledby={shiftId}>
        <StyledPanelTitle id={shiftId}>{t('therapist.side.shiftTitle')}</StyledPanelTitle>
        <StyledStatGrid>
          <StyledStat>
            <StyledStatLabel>{t('therapist.side.citasHechas')}</StyledStatLabel>
            <StyledStatValue>{`${String(citasHechas)}/${String(citasHoy)}`}</StyledStatValue>
          </StyledStat>
          <StyledStat>
            <StyledStatLabel>{t('therapist.side.enSalaHoy')}</StyledStatLabel>
            <StyledStatValue>{duration(minutesToday)}</StyledStatValue>
          </StyledStat>
          <StyledStat>
            <StyledStatLabel>{t('therapist.side.masajesSemana')}</StyledStatLabel>
            <StyledStatValue>{weekMasajesCount}</StyledStatValue>
          </StyledStat>
          <StyledStat>
            <StyledStatLabel>{t('therapist.side.masRealizado')}</StyledStatLabel>
            <StyledStatValue
              $text={masajeMasRealizado !== null}
              title={masajeMasRealizado ?? undefined}
            >
              {masajeMasRealizado ?? DASH}
            </StyledStatValue>
          </StyledStat>
        </StyledStatGrid>
      </StyledPanel>

      <StyledPanel aria-labelledby={scheduleId}>
        <StyledPanelTitle id={scheduleId}>{t('therapist.side.scheduleTitle')}</StyledPanelTitle>
        <StyledScheduleList>
          <div>
            <dt>{t('therapist.side.turno')}</dt>
            <dd>{turno}</dd>
          </div>
          <div>
            <dt>{t('therapist.side.descanso')}</dt>
            <dd>{descanso}</dd>
          </div>
          <div>
            <dt>{t('therapist.side.salaHabitual')}</dt>
            <dd>{schedule.salaHabitual ?? DASH}</dd>
          </div>
          <div>
            <dt>{t('therapist.side.centro')}</dt>
            <dd>{schedule.centro ?? DASH}</dd>
          </div>
        </StyledScheduleList>
      </StyledPanel>

      <StyledPanel aria-labelledby={upcomingId}>
        <StyledPanelHeader>
          <StyledPanelTitle id={upcomingId}>{t('therapist.side.upcomingTitle')}</StyledPanelTitle>
          <StyledPanelLinkButton
            type="button"
            aria-label={t('therapist.side.seeAgendaAriaLabel')}
            onClick={onSeeAgenda}
          >
            {t('therapist.side.seeAgenda')}
          </StyledPanelLinkButton>
        </StyledPanelHeader>
        <TherapistUpcomingList
          items={upcoming}
          emptyLabel={t('therapist.side.upcomingEmpty')}
          rowOnTablet
        />
      </StyledPanel>
    </StyledSideRail>
  );
};
