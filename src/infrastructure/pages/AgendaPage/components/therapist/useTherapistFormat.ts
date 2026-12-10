/**
 * useTherapistFormat.ts
 *
 * Locale-aware formatters of the masajista agenda, bound to the active i18next
 * language so a language switch re-formats every label (dates, weekdays,
 * durations, relative times).
 */

import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

export interface ITherapistFormat {
  readonly t: TFunction<'agenda'>;
  readonly locale: string;
  /** Length of time: «2h 45m», «3h», «45m». */
  readonly duration: (minutes: number) => string;
  /** Appointment length: «60 min». */
  readonly durationMin: (minutes: number) => string;
  /** Relative future time: «en 30 min», «en 1 h 5 min». */
  readonly inTime: (minutes: number) => string;
  /** «domingo 6 de diciembre». */
  readonly dayLong: (d: Date) => string;
  /** «30 nov – 6 dic». */
  readonly range: (from: Date, to: Date) => string;
  /** «lun» (uppercased by CSS where the board shows «LUN»). */
  readonly weekdayShort: (d: Date) => string;
  /** «L», «M», «X»… */
  readonly weekdayNarrow: (d: Date) => string;
  /** «miércoles». */
  readonly weekdayLong: (d: Date) => string;
  /** «miércoles y domingo». */
  readonly list: (items: readonly string[]) => string;
}

const splitMinutes = (total: number): { readonly hours: number; readonly minutes: number } => {
  const safe = Math.max(0, Math.round(total));
  return { hours: Math.floor(safe / 60), minutes: safe % 60 };
};

export const useTherapistFormat = (): ITherapistFormat => {
  const { t, i18n } = useTranslation('agenda');
  const locale = i18n.language;

  const dayLongFmt = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const dayMonthFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const weekdayShortFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const weekdayNarrowFmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  const weekdayLongFmt = new Intl.DateTimeFormat(locale, { weekday: 'long' });
  const listFmt = new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' });

  const stripDot = (s: string): string => s.replace(/\./g, '');

  return {
    t,
    locale,
    duration: (total) => {
      const { hours, minutes } = splitMinutes(total);
      if (hours === 0) return t('therapist.format.minutes', { minutes });
      if (minutes === 0) return t('therapist.format.hours', { hours });
      return t('therapist.format.hoursMinutes', { hours, minutes });
    },
    durationMin: (total) => t('therapist.format.durationMin', { count: Math.round(total) }),
    inTime: (total) => {
      const { hours, minutes } = splitMinutes(total);
      if (hours === 0) return t('therapist.format.inMinutes', { count: minutes });
      if (minutes === 0) return t('therapist.format.inHours', { hours });
      return t('therapist.format.inHoursMinutes', { hours, minutes });
    },
    dayLong: (d) => dayLongFmt.format(d),
    range: (from, to) =>
      `${stripDot(dayMonthFmt.format(from))} – ${stripDot(dayMonthFmt.format(to))}`,
    weekdayShort: (d) => stripDot(weekdayShortFmt.format(d)),
    weekdayNarrow: (d) => weekdayNarrowFmt.format(d),
    weekdayLong: (d) => weekdayLongFmt.format(d),
    list: (items) => listFmt.format(items),
  };
};
