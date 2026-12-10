/**
 * TherapistWeekGrid.tsx — «Tu semana» panel of «Mi semana».
 *
 * ≥ md: days as rows × hours as columns. Blocks are positioned in % of the
 * visible hour range (09:00–20:00, widened when a cita falls outside), carry a
 * colour bar by service family and open the quick-edit modal. Overlapping citas
 * of the same day are stacked in lanes (greedy interval colouring). Days
 * without a working window render a «Libranza» band; today is highlighted and
 * carries the «ahora» line.
 *
 * < md: a vertical list per day with «10:00 · Nuria D.» chips.
 */

import { memo, useId, useMemo } from 'react';
import type { ReactElement } from 'react';
import type { IAgendaTherapistWeekDay, IAgendaAppointment } from '@domain/models/agenda.models';
import type { TCitaId } from '@domain/types';
import {
  WEEK_TONES,
  dateFromKey,
  isActiveCita,
  isVisibleCita,
  minutesOfDay,
  minutesToTime,
  shortClientName,
  timeToMinutes,
  weekToneOf,
} from './therapistAgenda.utils';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledBlock,
  StyledBlockClient,
  StyledBlockTime,
  StyledChip,
  StyledHourHeader,
  StyledHourLabel,
  StyledHourLine,
  StyledHourRuler,
  StyledLegend,
  StyledLegendItem,
  StyledLegendSwatch,
  StyledLibranzaBand,
  StyledListChips,
  StyledListDay,
  StyledListDayLabel,
  StyledListNote,
  StyledNowLine,
  StyledRowDayName,
  StyledRowDayNumber,
  StyledRowLabel,
  StyledRowMeta,
  StyledTrack,
  StyledWeekGridDesktop,
  StyledWeekList,
  StyledWeekRow,
  StyledWeekRows,
} from './TherapistWeekGrid.styles';
import {
  StyledPanel,
  StyledPanelHeader,
  StyledPanelPill,
  StyledPanelState,
  StyledPanelTitle,
} from '../../views/TherapistAgendaView.styles';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ITherapistWeekGridProps {
  readonly weekDays: readonly IAgendaTherapistWeekDay[];
  /** `YYYY-MM-DD` keys of the days the therapist does not work. */
  readonly libranzaDates: ReadonlySet<string>;
  /** «30 nov – 6 dic». */
  readonly rangeLabel: string;
  readonly now: Date;
  readonly isLoading?: boolean;
  readonly isError?: boolean;
  readonly onAppointmentClick?: (id: TCitaId) => void;
}

interface ILanedAppointment {
  readonly appt: IAgendaAppointment;
  readonly lane: number;
  readonly start: number;
  readonly end: number;
}

interface IDayLayout {
  readonly day: IAgendaTherapistWeekDay;
  readonly isLibranza: boolean;
  /** Citas that count for «N citas» (no-shows excluded). */
  readonly citaCount: number;
  readonly laned: readonly ILanedAppointment[];
  readonly laneCount: number;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const DEFAULT_START_HOUR = 9;
const DEFAULT_END_HOUR = 20;

// ── Lane assignment (greedy interval colouring) ───────────────────────────────

/**
 * Sorts the day's citas by start and puts each one in the first lane whose last
 * cita already ended; opens a new lane otherwise.
 */
function computeLanes(appointments: readonly IAgendaAppointment[]): ILanedAppointment[] {
  const sorted = appointments
    .map((appt) => {
      const start = timeToMinutes(appt.startTime);
      return { appt, start, end: Math.max(start + 1, start + appt.durationMin) };
    })
    .sort((a, b) => a.start - b.start);

  const laneEnds: number[] = [];
  return sorted.map((item) => {
    let lane = laneEnds.findIndex((end) => end <= item.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.end);
    } else {
      laneEnds[lane] = item.end;
    }
    return { ...item, lane };
  });
}

/** Visible hour range: 09–20 by default, widened to fit every cita. */
function computeHourRange(days: readonly IDayLayout[]): {
  readonly from: number;
  readonly to: number;
} {
  let from = DEFAULT_START_HOUR;
  let to = DEFAULT_END_HOUR;
  for (const d of days) {
    for (const l of d.laned) {
      from = Math.min(from, Math.floor(l.start / 60));
      to = Math.max(to, Math.ceil(l.end / 60));
    }
  }
  return { from: Math.max(0, from), to: Math.min(24, Math.max(to, from + 1)) };
}

// ── Component ─────────────────────────────────────────────────────────────────

const TherapistWeekGridInner = ({
  weekDays,
  libranzaDates,
  rangeLabel,
  now,
  isLoading = false,
  isError = false,
  onAppointmentClick,
}: ITherapistWeekGridProps): ReactElement => {
  const { t, weekdayShort, weekdayLong } = useTherapistFormat();
  const titleId = useId();

  // Deliberate memo (React Compiler is off): lane assignment is O(n log n) per
  // day and this grid is memo()'d — re-run only when the week data changes,
  // not on the view's minute tick or modal state.
  const layout = useMemo(() => {
    const days: IDayLayout[] = weekDays.map((day) => {
      // No-shows stay drawn on the grid but do not count in «N citas».
      const drawn = day.appointments.filter(isVisibleCita);
      const citaCount = drawn.filter(isActiveCita).length;
      const isLibranza = drawn.length === 0 && (libranzaDates.has(day.dateStr) || day.isLibranza);
      const laned = computeLanes(drawn);
      const laneCount = laned.reduce((max, l) => Math.max(max, l.lane + 1), 1);
      return { day, isLibranza, citaCount, laned, laneCount };
    });
    return { days, range: computeHourRange(days) };
  }, [weekDays, libranzaDates]);

  const { days, range } = layout;
  const totalMin = (range.to - range.from) * 60;
  const pctOf = (minutes: number): number =>
    Math.min(100, Math.max(0, ((minutes - range.from * 60) / totalMin) * 100));
  const hours = Array.from({ length: range.to - range.from + 1 }, (_, i) => range.from + i);
  const nowMin = minutesOfDay(now);
  const nowInRange = nowMin >= range.from * 60 && nowMin <= range.to * 60;

  const blockLabel = (appt: IAgendaAppointment): string =>
    t('therapist.weekly.blockAriaLabel', {
      client: appt.clientName ?? '—',
      from: appt.startTime,
      to: appt.endTime,
      service: appt.serviceName,
      estado: t(`estado.${appt.estado}`),
    });

  return (
    <StyledPanel aria-labelledby={titleId}>
      <StyledPanelHeader>
        <StyledPanelTitle id={titleId}>{t('therapist.weekly.panelTitle')}</StyledPanelTitle>
        {rangeLabel !== '' && <StyledPanelPill>{rangeLabel}</StyledPanelPill>}
      </StyledPanelHeader>

      {isLoading ? (
        <StyledPanelState role="status" aria-live="polite">
          {t('loading')}
        </StyledPanelState>
      ) : isError ? (
        <StyledPanelState role="alert" $tone="error">
          {t('therapist.weekly.error')}
        </StyledPanelState>
      ) : (
        <>
          {/* ── ≥ md: horizontal grid ─────────────────────────────────────── */}
          <StyledWeekGridDesktop>
            <StyledHourHeader aria-hidden="true">
              <StyledHourRuler>
                {hours.map((h, i) => (
                  <StyledHourLabel key={h} $pct={pctOf(h * 60)} $minor={i % 2 === 1}>
                    {minutesToTime(h * 60)}
                  </StyledHourLabel>
                ))}
              </StyledHourRuler>
            </StyledHourHeader>

            <StyledWeekRows aria-label={t('therapist.weekly.gridAriaLabel')}>
              {days.map(({ day, isLibranza, citaCount, laned, laneCount }) => {
                const date = dateFromKey(day.dateStr);
                return (
                  <StyledWeekRow key={day.dateStr} $today={day.isToday}>
                    <StyledRowLabel>
                      <StyledRowDayName $today={day.isToday} aria-hidden="true">
                        {weekdayShort(date)}
                      </StyledRowDayName>
                      <StyledRowDayNumber aria-hidden="true">{day.dateNumber}</StyledRowDayNumber>
                      <StyledRowMeta>
                        {isLibranza
                          ? t('therapist.weekly.dayFree')
                          : t('therapist.weekly.dayMeta', { count: citaCount })}
                      </StyledRowMeta>
                      <span className="sr-only">
                        {`${weekdayLong(date)} ${String(day.dateNumber)}${
                          day.isToday ? ` · ${t('therapist.weekly.today')}` : ''
                        }`}
                      </span>
                    </StyledRowLabel>

                    <StyledTrack $lanes={isLibranza ? 1 : laneCount}>
                      {hours.map((h) => (
                        <StyledHourLine key={h} $pct={pctOf(h * 60)} aria-hidden="true" />
                      ))}

                      {isLibranza && (
                        <StyledLibranzaBand>{t('therapist.weekly.libranza')}</StyledLibranzaBand>
                      )}

                      {laned.map(({ appt, lane, start, end }) => {
                        const tone = weekToneOf(appt);
                        const left = pctOf(start);
                        return (
                          <StyledBlock
                            key={appt.id}
                            type="button"
                            $tone={tone}
                            $left={left}
                            $width={Math.max(pctOf(end) - left, 0.5)}
                            $lane={lane}
                            aria-label={blockLabel(appt)}
                            onClick={() => onAppointmentClick?.(appt.id)}
                          >
                            <StyledBlockTime>{appt.startTime}</StyledBlockTime>
                            <StyledBlockClient aria-hidden="true">
                              {tone === 'noShow'
                                ? t('therapist.weekly.tone.noShow')
                                : shortClientName(appt.clientName)}
                            </StyledBlockClient>
                          </StyledBlock>
                        );
                      })}

                      {day.isToday && nowInRange && (
                        <StyledNowLine
                          $pct={pctOf(nowMin)}
                          role="img"
                          aria-label={t('therapist.weekly.nowLine', {
                            time: minutesToTime(nowMin),
                          })}
                        />
                      )}
                    </StyledTrack>
                  </StyledWeekRow>
                );
              })}
            </StyledWeekRows>
          </StyledWeekGridDesktop>

          {/* ── < md: vertical list ──────────────────────────────────────── */}
          <StyledWeekList aria-label={t('therapist.weekly.gridAriaLabel')}>
            {days.map(({ day, isLibranza, laned }) => {
              const date = dateFromKey(day.dateStr);
              return (
                <StyledListDay key={day.dateStr} $today={day.isToday}>
                  <StyledListDayLabel>
                    <StyledRowDayName $today={day.isToday} aria-hidden="true">
                      {weekdayShort(date)}
                    </StyledRowDayName>
                    <StyledRowDayNumber aria-hidden="true">{day.dateNumber}</StyledRowDayNumber>
                    <span className="sr-only">
                      {`${weekdayLong(date)} ${String(day.dateNumber)}${
                        day.isToday ? ` · ${t('therapist.weekly.today')}` : ''
                      }`}
                    </span>
                  </StyledListDayLabel>

                  {isLibranza ? (
                    <StyledListNote $libranza>{t('therapist.weekly.libranza')}</StyledListNote>
                  ) : laned.length === 0 ? (
                    <StyledListNote>{t('therapist.weekly.noCitas')}</StyledListNote>
                  ) : (
                    <StyledListChips>
                      {laned.map(({ appt }) => {
                        const tone = weekToneOf(appt);
                        const text = `${appt.startTime} · ${shortClientName(appt.clientName)}${
                          tone === 'noShow' ? ` · ${t('therapist.weekly.noShowSuffix')}` : ''
                        }`;
                        return (
                          <li key={appt.id}>
                            <StyledChip
                              type="button"
                              $tone={tone}
                              aria-label={blockLabel(appt)}
                              onClick={() => onAppointmentClick?.(appt.id)}
                            >
                              {text}
                            </StyledChip>
                          </li>
                        );
                      })}
                    </StyledListChips>
                  )}
                </StyledListDay>
              );
            })}
          </StyledWeekList>

          <StyledLegend aria-label={t('therapist.weekly.legendAriaLabel')}>
            {WEEK_TONES.map((tone) => (
              <StyledLegendItem key={tone}>
                <StyledLegendSwatch $tone={tone} aria-hidden="true" />
                {t(`therapist.weekly.tone.${tone}`)}
              </StyledLegendItem>
            ))}
          </StyledLegend>
        </>
      )}
    </StyledPanel>
  );
};

/**
 * memo(): the view re-renders on modal / mode state; the grid's props are stable
 * across those renders (weekDays from React Query, libranzaDates memoised in the
 * view, `now` only changes on the minute tick), so memo() skips them. On the
 * minute tick only the «ahora» line moves — the lane layout stays memoised.
 * Compiler is NOT enabled — see CLAUDE.md.
 */
export const TherapistWeekGrid = memo(TherapistWeekGridInner);
