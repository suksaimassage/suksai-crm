/**
 * AgendaMiniCalendar — month card of the studio agenda rail.
 *
 * Monday-first month grid with the adjacent months' days dimmed, a dot under
 * every day that has citas, the active week as a band (Día / Semana) and the
 * active day in a dark circle. Clicking a day opens it in the Día view.
 *
 * The month shown has its own navigation (local state). When the agenda's
 * active date moves to another month, the card follows it.
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TAgendaDateMode, TCentroId } from '@domain/types';
import { useAdminMonthData } from '@infra/hooks/useAdminMonthData';
import { getTodayKey, toLocalDateKey } from '@infra/utils/agenda.utils';
import {
  StyledCalCell,
  StyledCalDay,
  StyledCalDot,
  StyledCalHead,
  StyledCalNav,
  StyledCalNavButton,
  StyledCalRow,
  StyledCalTable,
  StyledCalTitle,
  StyledCalWeekday,
} from './AgendaMiniCalendar.styles';

interface IAgendaMiniCalendarProps {
  readonly centroId: TCentroId;
  /** Agenda active date (YYYY-MM-DD). */
  readonly activeDate: string;
  readonly dateMode: TAgendaDateMode;
  readonly titleId: string;
  readonly onDayNavigate: (dateStr: string) => void;
}

interface IShownMonth {
  readonly year: number;
  /** 1–12 */
  readonly month: number;
}

/** Monday-first weeks (YYYY-MM-DD) covering the whole month. */
function buildMonthWeeks({ year, month }: IShownMonth): readonly (readonly string[])[] {
  const first = new Date(year, month - 1, 1);
  const leading = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const total = Math.ceil((leading + daysInMonth) / 7) * 7;
  const weeks: string[][] = [];
  for (let i = 0; i < total; i++) {
    if (i % 7 === 0) weeks.push([]);
    const d = new Date(year, month - 1, 1 - leading + i);
    weeks[weeks.length - 1]?.push(toLocalDateKey(d));
  }
  return weeks;
}

function monthOf(dateStr: string): IShownMonth {
  const d = new Date(dateStr + 'T00:00:00');
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

/** 2024-01-01 is a Monday — reference week for the weekday header. */
const MONDAY_REFERENCE = new Date(2024, 0, 1);

const ChevronIcon = ({ dir }: { readonly dir: 'left' | 'right' }): React.ReactElement => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path
      d={dir === 'left' ? 'M9 11L5 7l4-4' : 'M5 11l4-4-4-4'}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const AgendaMiniCalendar = ({
  centroId,
  activeDate,
  dateMode,
  titleId,
  onDayNavigate,
}: IAgendaMiniCalendarProps): React.ReactElement => {
  const { t, i18n } = useTranslation('agenda');

  const activeMonth = monthOf(activeDate);
  const activeMonthKey = `${String(activeMonth.year)}-${String(activeMonth.month)}`;
  const [shown, setShown] = useState<IShownMonth>(activeMonth);
  const [syncedKey, setSyncedKey] = useState(activeMonthKey);
  // Follow the agenda when its active date moves to another month (state
  // adjusted during render — no effect, no extra paint).
  if (syncedKey !== activeMonthKey) {
    setSyncedKey(activeMonthKey);
    setShown(activeMonth);
  }

  const { cells } = useAdminMonthData(centroId, shown.year, shown.month, true);
  const countByDate = new Map(cells.map((c) => [c.dateStr, c.citaCount]));

  const weeks = buildMonthWeeks(shown);
  const today = getTodayKey();
  const highlightWeek = dateMode === 'day' || dateMode === 'week';

  const monthName = new Intl.DateTimeFormat(i18n.language, { month: 'long' }).format(
    new Date(shown.year, shown.month - 1, 1),
  );
  const title = t('studio.calendar.monthTitle', {
    month: monthName.charAt(0).toLocaleUpperCase(i18n.language) + monthName.slice(1),
    year: shown.year,
  });

  const narrowFmt = new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' });
  const longFmt = new Intl.DateTimeFormat(i18n.language, { weekday: 'long' });
  const weekdays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(
      MONDAY_REFERENCE.getFullYear(),
      MONDAY_REFERENCE.getMonth(),
      MONDAY_REFERENCE.getDate() + i,
    );
    return { narrow: narrowFmt.format(d), long: longFmt.format(d) };
  });
  const dayLabelFmt = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const stepMonth = (delta: number): void => {
    setShown((prev) => {
      const d = new Date(prev.year, prev.month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });
  };

  return (
    <>
      <StyledCalHead>
        <StyledCalTitle id={titleId} aria-live="polite">
          {title}
        </StyledCalTitle>
        <StyledCalNav>
          <StyledCalNavButton
            type="button"
            aria-label={t('studio.calendar.prevMonth')}
            onClick={() => {
              stepMonth(-1);
            }}
          >
            <ChevronIcon dir="left" />
          </StyledCalNavButton>
          <StyledCalNavButton
            type="button"
            aria-label={t('studio.calendar.nextMonth')}
            onClick={() => {
              stepMonth(1);
            }}
          >
            <ChevronIcon dir="right" />
          </StyledCalNavButton>
        </StyledCalNav>
      </StyledCalHead>

      <StyledCalTable aria-labelledby={titleId}>
        <thead>
          <tr>
            {weekdays.map((wd) => (
              <StyledCalWeekday key={wd.long} scope="col" abbr={wd.long}>
                <span aria-hidden="true">{wd.narrow}</span>
              </StyledCalWeekday>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <StyledCalRow key={week[0]} $highlight={highlightWeek && week.includes(activeDate)}>
              {week.map((dateStr) => {
                const d = new Date(dateStr + 'T00:00:00');
                const outside = d.getMonth() + 1 !== shown.month;
                const count = countByDate.get(dateStr) ?? 0;
                const isActive = dateStr === activeDate;
                const isToday = dateStr === today;
                const dateLabel = dayLabelFmt.format(d);
                return (
                  <StyledCalCell key={dateStr}>
                    <StyledCalDay
                      type="button"
                      $outside={outside}
                      $active={isActive}
                      $today={isToday}
                      aria-pressed={isActive}
                      aria-current={isToday ? 'date' : undefined}
                      aria-label={
                        count > 0
                          ? t('studio.calendar.dayAriaCitas', { date: dateLabel, count })
                          : t('studio.calendar.dayAria', { date: dateLabel })
                      }
                      onClick={() => {
                        onDayNavigate(dateStr);
                      }}
                    >
                      {d.getDate()}
                      {count > 0 && <StyledCalDot $outside={outside} aria-hidden="true" />}
                    </StyledCalDay>
                  </StyledCalCell>
                );
              })}
            </StyledCalRow>
          ))}
        </tbody>
      </StyledCalTable>
    </>
  );
};
