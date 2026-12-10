/**
 * TherapistTimeline.tsx — «Tu jornada» panel of «Mi día».
 *
 * Builds one ordered list out of today's citas, the scheduled «Descanso» gaps
 * (between working windows) and any «descanso» placeholder rows, then inserts
 * the «AHORA · hh:mm» marker after everything that has already started and
 * closes with «hh:mm · Fin de turno» when the shift is known.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { TCitaId } from '@domain/types';
import { TherapistTimelineItem } from './TherapistTimelineItem';
import {
  isActiveCita,
  isCitaRow,
  isTerminalEstado,
  minutesInRoom,
  minutesOfDay,
  minutesToTime,
  scheduleBreaks,
  shiftSpan,
  timeToMinutes,
} from './therapistAgenda.utils';
import type { ITimeSpan } from './therapistAgenda.utils';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledBreakCard,
  StyledBreakRow,
  StyledEndDot,
  StyledEndRow,
  StyledEndText,
  StyledNowLabel,
  StyledNowMarker,
  StyledPanel,
  StyledPanelHeader,
  StyledPanelPill,
  StyledPanelState,
  StyledPanelTitle,
  StyledTimeline,
} from '../../views/TherapistAgendaView.styles';

interface ITherapistTimelineProps {
  readonly appointments: readonly IAgendaAppointment[];
  /** Today's working windows (sorted spans); null when the schedule is unknown. */
  readonly workingSpans: readonly ITimeSpan[] | null;
  readonly now: Date;
  readonly isLoading?: boolean;
  readonly isError?: boolean;
  /** Opens the quick-edit modal for a real cita. */
  readonly onAppointmentClick?: (id: TCitaId) => void;
}

type TEntry =
  | {
      readonly kind: 'cita';
      readonly key: string;
      readonly start: number;
      readonly appt: IAgendaAppointment;
    }
  | { readonly kind: 'break'; readonly key: string; readonly start: number; readonly end: number };

function buildEntries(
  appointments: readonly IAgendaAppointment[],
  breaks: readonly ITimeSpan[],
): TEntry[] {
  const entries: TEntry[] = [];
  for (const appt of appointments) {
    const start = timeToMinutes(appt.startTime);
    if (isCitaRow(appt)) {
      entries.push({ kind: 'cita', key: `cita-${appt.id}`, start, appt });
    } else {
      entries.push({
        kind: 'break',
        key: `row-${appt.id}`,
        start,
        end: timeToMinutes(appt.endTime),
      });
    }
  }
  for (const gap of breaks) {
    // A «descanso» row already covering this gap wins over the derived one.
    if (entries.some((e) => e.kind === 'break' && e.start === gap.from)) continue;
    entries.push({ kind: 'break', key: `gap-${gap.from}`, start: gap.from, end: gap.to });
  }
  return entries.sort((a, b) => a.start - b.start);
}

export const TherapistTimeline = ({
  appointments,
  workingSpans,
  now,
  isLoading = false,
  isError = false,
  onAppointmentClick,
}: ITherapistTimelineProps): ReactElement => {
  const { t, duration } = useTherapistFormat();
  const titleId = useId();

  const nowMin = minutesOfDay(now);
  const shift = workingSpans === null ? null : shiftSpan(workingSpans);
  const entries = buildEntries(
    appointments,
    workingSpans === null ? [] : scheduleBreaks(workingSpans),
  );
  const citas = appointments.filter(isActiveCita);

  // Next cita = first actionable cita that has not started yet.
  const nextCita = entries.find(
    (e): e is Extract<TEntry, { kind: 'cita' }> =>
      e.kind === 'cita' &&
      e.start > nowMin &&
      !isTerminalEstado(e.appt.estado) &&
      e.appt.estado !== 'sin_asignar',
  );

  // «AHORA» is shown while the clock is inside the day's span (shift ∪ citas).
  const dayStart = Math.min(shift?.from ?? Infinity, entries[0]?.start ?? Infinity);
  const lastEnd = entries.reduce(
    (max, e) => Math.max(max, e.kind === 'cita' ? timeToMinutes(e.appt.endTime) : e.end),
    -Infinity,
  );
  const dayEnd = Math.max(shift?.to ?? -Infinity, lastEnd);
  const showNow = Number.isFinite(dayStart) && nowMin >= dayStart && nowMin <= dayEnd;
  const nowIndex = showNow ? entries.filter((e) => e.start <= nowMin).length : -1;

  const nowMarker = (
    <StyledNowMarker key="now">
      <StyledNowLabel>
        {t('therapist.day.nowMarker', { time: minutesToTime(nowMin) })}
      </StyledNowLabel>
    </StyledNowMarker>
  );

  const renderEntry = (entry: TEntry): ReactElement => {
    if (entry.kind === 'break') {
      return (
        <StyledBreakRow key={entry.key}>
          <StyledBreakCard>
            {t('therapist.day.breakRow', {
              from: minutesToTime(entry.start),
              to: minutesToTime(entry.end),
            })}
          </StyledBreakCard>
        </StyledBreakRow>
      );
    }
    const end = timeToMinutes(entry.appt.endTime);
    return (
      <TherapistTimelineItem
        key={entry.key}
        appointment={entry.appt}
        isPast={end <= nowMin}
        startsInMinutes={nextCita?.key === entry.key ? entry.start - nowMin : null}
        onAppointmentClick={onAppointmentClick}
      />
    );
  };

  const items: ReactElement[] = [];
  entries.forEach((entry, i) => {
    if (i === nowIndex) items.push(nowMarker);
    items.push(renderEntry(entry));
  });
  if (nowIndex === entries.length) items.push(nowMarker);

  return (
    <StyledPanel aria-labelledby={titleId}>
      <StyledPanelHeader>
        <StyledPanelTitle id={titleId}>{t('therapist.day.panelTitle')}</StyledPanelTitle>
        {!isLoading && !isError && (
          <StyledPanelPill>
            {t('therapist.day.pill', {
              count: citas.length,
              time: duration(minutesInRoom(appointments)),
            })}
          </StyledPanelPill>
        )}
      </StyledPanelHeader>

      {isLoading ? (
        <StyledPanelState role="status" aria-live="polite">
          {t('loading')}
        </StyledPanelState>
      ) : isError ? (
        <StyledPanelState role="alert" $tone="error">
          {t('therapist.day.error')}
        </StyledPanelState>
      ) : entries.length === 0 && shift === null ? (
        <StyledPanelState>{t('therapist.day.empty')}</StyledPanelState>
      ) : (
        <StyledTimeline aria-labelledby={titleId}>
          {items}
          {shift !== null && (
            <StyledEndRow>
              <StyledEndDot aria-hidden="true" />
              <StyledEndText>
                {t('therapist.day.endOfShift', { time: minutesToTime(shift.to) })}
              </StyledEndText>
            </StyledEndRow>
          )}
        </StyledTimeline>
      )}
    </StyledPanel>
  );
};
