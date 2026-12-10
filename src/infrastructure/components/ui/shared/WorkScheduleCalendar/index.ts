/**
 * WorkScheduleCalendar/index.ts
 * Public barrel export. Import everything from here.
 */

export { WorkScheduleCalendar } from './WorkScheduleCalendar';
export type {
  Employee,
  EmployeeTone,
  TShiftWriteOutcome,
  Shift,
  ShiftColor,
  ShiftDraft,
  ScheduleView,
  ScheduleDensity,
  VisibleHourRange,
  WorkScheduleCalendarProps,
} from './WorkScheduleCalendar.types';
export { DENSITY_CONFIG, toneForIndex } from './WorkScheduleCalendar.utils';
