/**
 * useOverviewFormat.ts
 *
 * Locale-aware formatters shared by every Dashboard overview panel, bound to
 * the active i18next language so a language switch re-formats everything.
 */

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { WEEKDAY_KEYS } from './dashboardOverview.utils';
import { isoWeekday } from '@domain/index';

export interface IOverviewFormat {
  readonly t: TFunction<'dashboard'>;
  readonly locale: string;
  /** «11:30» (24h). */
  readonly time: (d: Date) => string;
  /** Length of time: «45 min», «3h», «9h 48m». */
  readonly duration: (minutes: number) => string;
  /** Relative future time: «en 30 min», «en 1 h 5 min». */
  readonly inTime: (minutes: number) => string;
  /** Integer with locale grouping. */
  readonly integer: (n: number) => string;
  /** Whole euros: «1160 €». */
  readonly euros: (n: number) => string;
  /** «25 dic». */
  readonly dayMonth: (d: Date) => string;
  /** Short weekday label from the shared heatmap keys: «Lun». */
  readonly weekdayShort: (d: Date) => string;
}

export const useOverviewFormat = (): IOverviewFormat => {
  const { t, i18n } = useTranslation('dashboard');
  const locale = i18n.language;

  const timeFmt = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const intFmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const dayMonthFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });

  const splitMinutes = (total: number): { readonly hours: number; readonly minutes: number } => {
    const safe = Math.max(0, Math.round(total));
    return { hours: Math.floor(safe / 60), minutes: safe % 60 };
  };

  return {
    t,
    locale,
    time: (d) => timeFmt.format(d),
    duration: (total) => {
      const { hours, minutes } = splitMinutes(total);
      if (hours === 0) return t('overview.duration.minutes', { count: minutes });
      if (minutes === 0) return t('overview.duration.hours', { hours });
      return t('overview.duration.hoursMinutes', { hours, minutes });
    },
    inTime: (total) => {
      const { hours, minutes } = splitMinutes(total);
      const span =
        hours === 0
          ? t('overview.relative.minutes', { count: minutes })
          : minutes === 0
            ? t('overview.relative.hours', { hours })
            : t('overview.relative.hoursMinutes', { hours, minutes });
      return t('overview.relative.in', { time: span });
    },
    integer: (n) => intFmt.format(n),
    euros: (n) => t('overview.kpi.euros', { value: intFmt.format(Math.round(n)) }),
    dayMonth: (d) => dayMonthFmt.format(d).replace('.', ''),
    weekdayShort: (d) => t(`heatmap.days.${WEEKDAY_KEYS[isoWeekday(d) - 1] ?? 'mon'}`),
  };
};
