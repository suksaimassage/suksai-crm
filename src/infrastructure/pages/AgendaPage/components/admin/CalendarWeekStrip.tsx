/**
 * CalendarWeekStrip — the "week" band of the AgendaCalendarOverlay (redesign
 * Fase 2, `overlay-nueva-cita-1440.png`).
 *
 * Seven day cards rendered as a single roving-tabindex group (only the selected
 * day is a tab stop; ←/→ move focus, Home/End jump to Monday/Sunday, Enter/Space
 * select). Each card shows weekday + "N citas" on top, the day number large, and
 * an occupancy bar: one segment per cita, coloured by its therapist's identity
 * (gold when unassigned). The bar is decorative — the count is in the text and in
 * the button's accessible name (WCAG 1.4.1).
 *
 * Pure presentation. `colorMap` is optional (without it every segment uses the
 * neutral accent). `memo` — a hot control re-rendered whenever the day changes;
 * the parent passes a stable `onSelectDay` (`useCallback`).
 */

import { memo, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { IAgendaWeekDay, TTherapistColorMap } from '@domain/models/agenda.models';
import * as S from './CalendarWeekStrip.styles';

export interface ICalendarWeekStripProps {
  readonly weekDays: readonly IAgendaWeekDay[];
  readonly selectedDate: string;
  readonly onSelectDay: (dateStr: string) => void;
  /** Therapist → accent slot, used to colour the occupancy segments. */
  readonly colorMap?: TTherapistColorMap;
}

/** Segments beyond this collapse — the count text carries the exact number. */
const MAX_SEGMENTS = 8;

const CalendarWeekStripComponent = ({
  weekDays,
  selectedDate,
  onSelectDay,
  colorMap,
}: ICalendarWeekStripProps) => {
  const { t } = useTranslation('agenda');
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const focusDay = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, weekDays.length - 1));
      buttonsRef.current[clamped]?.focus();
    },
    [weekDays.length],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent, index: number) => {
      switch (event.key) {
        case 'ArrowRight':
          event.preventDefault();
          focusDay(index + 1);
          break;
        case 'ArrowLeft':
          event.preventDefault();
          focusDay(index - 1);
          break;
        case 'Home':
          event.preventDefault();
          focusDay(0);
          break;
        case 'End':
          event.preventDefault();
          focusDay(weekDays.length - 1);
          break;
        default:
          break;
      }
    },
    [focusDay, weekDays.length],
  );

  // Fallback tab stop: if the selected date is not in this week (shouldn't happen,
  // the week is derived from it), keep the first cell reachable by keyboard.
  const hasSelected = weekDays.some((day) => day.dateStr === selectedDate);

  return (
    <S.StyledWeekStrip role="group" aria-label={t('calendarOverlay.weekSectionLabel')}>
      {weekDays.map((day, index) => {
        const isSelected = day.dateStr === selectedDate;
        const isEmpty = day.citaCount === 0;
        const countPhrase = t('calendarOverlay.dayCount', { count: day.citaCount });
        const todaySuffix = day.isToday ? `, ${t('calendarOverlay.weekNav.today')}` : '';
        const segments = day.appointments.slice(0, MAX_SEGMENTS);
        return (
          <S.StyledWeekDayButton
            key={day.dateStr}
            ref={(el) => {
              buttonsRef.current[index] = el;
            }}
            type="button"
            $isSelected={isSelected}
            $isToday={day.isToday}
            $isDayOff={day.isDayOff}
            $empty={isEmpty}
            aria-pressed={isSelected}
            aria-current={day.isToday ? 'date' : undefined}
            aria-label={`${day.label} ${day.dateNumber}, ${countPhrase}${todaySuffix}`}
            tabIndex={isSelected || (!hasSelected && index === 0) ? 0 : -1}
            onClick={() => {
              onSelectDay(day.dateStr);
            }}
            onKeyDown={(event) => {
              handleKeyDown(event, index);
            }}
          >
            <S.StyledWeekDayTop>
              <S.StyledWeekDayLabel $isSelected={isSelected}>{day.label}</S.StyledWeekDayLabel>
              <S.StyledWeekDayCount $isSelected={isSelected} aria-hidden="true">
                {day.isDayOff && isEmpty ? '—' : countPhrase}
              </S.StyledWeekDayCount>
            </S.StyledWeekDayTop>
            <S.StyledWeekDayNumber $isSelected={isSelected} $isToday={day.isToday}>
              {day.dateNumber}
            </S.StyledWeekDayNumber>
            <S.StyledWeekDayBar aria-hidden="true">
              {segments.map((appt) => (
                <S.StyledWeekDaySegment
                  key={appt.id}
                  $accent={
                    appt.therapistId === null ? null : (colorMap?.[appt.therapistId] ?? null)
                  }
                />
              ))}
            </S.StyledWeekDayBar>
          </S.StyledWeekDayButton>
        );
      })}
    </S.StyledWeekStrip>
  );
};

export const CalendarWeekStrip = memo(CalendarWeekStripComponent);
