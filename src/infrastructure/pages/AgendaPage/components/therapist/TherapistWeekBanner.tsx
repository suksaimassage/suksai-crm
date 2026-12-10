/**
 * TherapistWeekBanner.tsx — «Mi semana» header card.
 *
 *   TU SEMANA · 30 NOV – 6 DIC
 *   Tu semana, Malee.
 *   11 citas y 9h 48m en sala. Libras el miércoles.            [Mi día|Mi semana]
 *
 * «Libras el …» is only rendered when the therapist's schedule is known and at
 * least one day of the week has no working window.
 */

import type { ReactElement, ReactNode } from 'react';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledHeaderCard,
  StyledHeaderEyebrow,
  StyledHeaderSummary,
  StyledHeaderText,
  StyledHeaderTitle,
} from '../../views/TherapistAgendaView.styles';

interface ITherapistWeekBannerProps {
  readonly titleId: string;
  readonly firstName: string;
  readonly weekStart: Date;
  readonly weekEnd: Date;
  readonly citas: number;
  readonly minutesInRoom: number;
  /** Days of the week without a working window (empty → sentence omitted). */
  readonly daysOff: readonly Date[];
  readonly controls: ReactNode;
}

export const TherapistWeekBanner = ({
  titleId,
  firstName,
  weekStart,
  weekEnd,
  citas,
  minutesInRoom,
  daysOff,
  controls,
}: ITherapistWeekBannerProps): ReactElement => {
  const { t, range, duration, weekdayLong, list } = useTherapistFormat();

  const summary = [
    t('therapist.header.weekSummary', { count: citas, time: duration(minutesInRoom) }),
    daysOff.length > 0
      ? t('therapist.header.weekDaysOff', { days: list(daysOff.map(weekdayLong)) })
      : null,
  ]
    .filter((part): part is string => part !== null)
    .join(' ');

  return (
    <StyledHeaderCard aria-labelledby={titleId}>
      <StyledHeaderText>
        <StyledHeaderEyebrow>
          {t('therapist.header.weekEyebrow', { range: range(weekStart, weekEnd) })}
        </StyledHeaderEyebrow>
        <StyledHeaderTitle id={titleId}>
          {t('therapist.header.weekTitle', { name: firstName })}
        </StyledHeaderTitle>
        <StyledHeaderSummary>{summary}</StyledHeaderSummary>
      </StyledHeaderText>
      {controls}
    </StyledHeaderCard>
  );
};
