/**
 * TherapistWeekRail.tsx — side panels of «Mi semana»: «Tu balance»,
 * «Por venir» and «Horas en sala» (bars per day, today highlighted).
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { TherapistUpcomingList } from './TherapistUpcomingList';
import type { IUpcomingCita } from './TherapistUpcomingList';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledBar,
  StyledBarDay,
  StyledBarItem,
  StyledBars,
  StyledBarSlot,
} from './TherapistWeekRail.styles';
import {
  StyledPanel,
  StyledPanelHeader,
  StyledPanelPill,
  StyledPanelTitle,
  StyledSideRail,
  StyledStat,
  StyledStatGrid,
  StyledStatLabel,
  StyledStatValue,
} from '../../views/TherapistAgendaView.styles';

export interface IWeekDayMinutes {
  readonly dateStr: string;
  readonly date: Date;
  readonly minutes: number;
  readonly isToday: boolean;
}

export interface IWeekBalanceSummary {
  readonly citas: number;
  readonly completadas: number;
  readonly minutesInRoom: number;
  readonly masajeMasRealizado: string | null;
}

interface ITherapistWeekRailProps {
  readonly balance: IWeekBalanceSummary;
  readonly upcoming: readonly IUpcomingCita[];
  readonly dayMinutes: readonly IWeekDayMinutes[];
}

export const TherapistWeekRail = ({
  balance,
  upcoming,
  dayMinutes,
}: ITherapistWeekRailProps): ReactElement => {
  const { t, duration, weekdayNarrow, weekdayLong } = useTherapistFormat();
  const balanceId = useId();
  const upcomingId = useId();
  const hoursId = useId();

  const maxMinutes = dayMinutes.reduce((max, d) => Math.max(max, d.minutes), 0);

  return (
    <StyledSideRail>
      <StyledPanel aria-labelledby={balanceId}>
        <StyledPanelTitle id={balanceId}>{t('therapist.weekly.balanceTitle')}</StyledPanelTitle>
        <StyledStatGrid>
          <StyledStat>
            <StyledStatLabel>{t('therapist.weekly.citas')}</StyledStatLabel>
            <StyledStatValue>{balance.citas}</StyledStatValue>
          </StyledStat>
          <StyledStat>
            <StyledStatLabel>{t('therapist.weekly.completadas')}</StyledStatLabel>
            <StyledStatValue>{balance.completadas}</StyledStatValue>
          </StyledStat>
          <StyledStat>
            <StyledStatLabel>{t('therapist.weekly.enSala')}</StyledStatLabel>
            <StyledStatValue>{duration(balance.minutesInRoom)}</StyledStatValue>
          </StyledStat>
          <StyledStat>
            <StyledStatLabel>{t('therapist.weekly.masRealizado')}</StyledStatLabel>
            <StyledStatValue
              $text={balance.masajeMasRealizado !== null}
              title={balance.masajeMasRealizado ?? undefined}
            >
              {balance.masajeMasRealizado ?? '—'}
            </StyledStatValue>
          </StyledStat>
        </StyledStatGrid>
      </StyledPanel>

      <StyledPanel aria-labelledby={upcomingId}>
        <StyledPanelTitle id={upcomingId}>{t('therapist.weekly.upcomingTitle')}</StyledPanelTitle>
        <TherapistUpcomingList items={upcoming} emptyLabel={t('therapist.weekly.upcomingEmpty')} />
      </StyledPanel>

      <StyledPanel aria-labelledby={hoursId}>
        <StyledPanelHeader>
          <StyledPanelTitle id={hoursId}>{t('therapist.weekly.hoursTitle')}</StyledPanelTitle>
          <StyledPanelPill>{duration(balance.minutesInRoom)}</StyledPanelPill>
        </StyledPanelHeader>
        <StyledBars aria-labelledby={hoursId}>
          {dayMinutes.map((d) => (
            <StyledBarItem key={d.dateStr}>
              <span className="sr-only">
                {t('therapist.weekly.hoursBarLabel', {
                  day: weekdayLong(d.date),
                  time: duration(d.minutes),
                })}
              </span>
              <StyledBarSlot aria-hidden="true">
                <StyledBar
                  $pct={maxMinutes > 0 ? (d.minutes / maxMinutes) * 100 : 0}
                  $today={d.isToday}
                />
              </StyledBarSlot>
              <StyledBarDay $today={d.isToday} aria-hidden="true">
                {weekdayNarrow(d.date)}
              </StyledBarDay>
            </StyledBarItem>
          ))}
        </StyledBars>
      </StyledPanel>
    </StyledSideRail>
  );
};
