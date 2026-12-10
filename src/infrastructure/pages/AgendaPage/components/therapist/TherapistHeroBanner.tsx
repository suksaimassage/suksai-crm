/**
 * TherapistHeroBanner.tsx — «Mi día» header card.
 *
 *   TU JORNADA · DOMINGO 6 DE DICIEMBRE
 *   Buenos días, Malee.
 *   Hoy te acompañan 3 clientes. Tu próxima cita es a las 11:30.   [Mi día|Mi semana]
 *
 * The greeting follows the time of day and is gender-neutral (same rule as the
 * Dashboard greeting, `dayPartOf`). The segmented control is passed in as
 * `controls` so both headers share the exact same instance markup.
 */

import type { ReactElement, ReactNode } from 'react';
import { dayPartOf } from '@infra/pages/DashboardOverviewPage/dashboardOverview.utils';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledHeaderCard,
  StyledHeaderEyebrow,
  StyledHeaderSummary,
  StyledHeaderText,
  StyledHeaderTitle,
} from '../../views/TherapistAgendaView.styles';

interface ITherapistHeroBannerProps {
  readonly titleId: string;
  readonly firstName: string;
  readonly now: Date;
  /** Today's bookings (cancelled excluded). */
  readonly clientCount: number;
  /** «HH:MM» of today's next cita, or null when none is left. */
  readonly nextStart: string | null;
  readonly controls: ReactNode;
}

export const TherapistHeroBanner = ({
  titleId,
  firstName,
  now,
  clientCount,
  nextStart,
  controls,
}: ITherapistHeroBannerProps): ReactElement => {
  const { t, dayLong } = useTherapistFormat();

  const summary = [
    clientCount === 0
      ? t('therapist.header.daySummaryEmpty')
      : t('therapist.header.daySummary', { count: clientCount }),
    nextStart !== null ? t('therapist.header.dayNext', { time: nextStart }) : null,
  ]
    .filter((part): part is string => part !== null)
    .join(' ');

  return (
    <StyledHeaderCard aria-labelledby={titleId}>
      <StyledHeaderText>
        <StyledHeaderEyebrow>
          {t('therapist.header.dayEyebrow', { date: dayLong(now) })}
        </StyledHeaderEyebrow>
        <StyledHeaderTitle id={titleId}>
          {t(`therapist.header.greeting.${dayPartOf(now)}`, { name: firstName })}
        </StyledHeaderTitle>
        <StyledHeaderSummary>{summary}</StyledHeaderSummary>
      </StyledHeaderText>
      {controls}
    </StyledHeaderCard>
  );
};
