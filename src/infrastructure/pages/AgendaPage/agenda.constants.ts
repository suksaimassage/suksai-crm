import { CENTRO_OPEN_HOUR, CENTRO_SLOT_MINUTES } from '@domain/services/centroOccupancy';

/**
 * Legacy 60px slot unit. Since the Fase 2 redesign it is only consumed by
 * `TherapistWeekGrid` (as its horizontal slot WIDTH) — the admin Day/Week grids
 * use `AGENDA_GRID_SLOT_PX` below.
 */
export const AGENDA_SLOT_HEIGHT_PX = 60;
/**
 * Minutes per grid slot (the DnD / double-click snap granularity). Same slot
 * length as the centres' bookable franjas (`CENTRO_SLOT_MINUTES`).
 */
export const AGENDA_SLOT_MIN = CENTRO_SLOT_MINUTES;
/**
 * Admin Day + Week grids: pixel height of ONE 30-min slot (64px per hour row).
 * SINGLE source for the px↔minutes conversion of both grids AND their DnD hooks
 * (`useDayCitaDnD`, `useWeekCitaDnD`) — change it here and every block, ghost,
 * now-line, double-click and drop snap follows (the 30-min snap is unaffected:
 * `topOffsetToTime` snaps in minutes, not pixels).
 */
export const AGENDA_GRID_SLOT_PX = 32;
// Admin Day + Week grids visible time range: 10:00–21:00. The start is the
// centres' opening hour (`CENTRO_OPENING_HOURS`, Mon–Sat 10:00–21:30); the grid
// ends on the last whole hour.
export const AGENDA_DAY_START_HOUR = CENTRO_OPEN_HOUR;
export const AGENDA_DAY_END_HOUR = 21;
export const AGENDA_TOTAL_SLOTS = (AGENDA_DAY_END_HOUR - AGENDA_DAY_START_HOUR) * 2;
/** Full track height of the admin Day/Week grids (px). */
export const AGENDA_GRID_TRACK_PX = AGENDA_TOTAL_SLOTS * AGENDA_GRID_SLOT_PX;

/*
 * Hour-ruler geometry of the admin Day/Week grids, used to hide the «HH:00»
 * label that the «ahora» pill would cover. The label text sits `spacing.xs`
 * (4px) below the hour line and is ≈14px tall (2xs text); the pill is centred on
 * the now-line and is ≈20px tall (2xs text + 2×xxs padding).
 */
const HOUR_LABEL_TEXT_TOP_PX = 4;
const HOUR_LABEL_TEXT_BOTTOM_PX = 18;
const NOW_PILL_HALF_HEIGHT_PX = 10;

/**
 * True when the «ahora» pill (centred at `nowMin`) overlaps the label of `hour`
 * in the hour ruler — that label is then hidden (geometry is unchanged).
 */
export function isHourLabelUnderNowPill(hour: number, nowMin: number): boolean {
  const offsetPx = ((nowMin - hour * 60) / AGENDA_SLOT_MIN) * AGENDA_GRID_SLOT_PX; // now-line − hour line
  return (
    offsetPx + NOW_PILL_HALF_HEIGHT_PX > HOUR_LABEL_TEXT_TOP_PX &&
    offsetPx - NOW_PILL_HALF_HEIGHT_PX < HOUR_LABEL_TEXT_BOTTOM_PX
  );
}

export const THERAPIST_WEEK_START_HOUR = 9;
export const THERAPIST_WEEK_END_HOUR = 21;
export const THERAPIST_WEEK_TOTAL_SLOTS = (THERAPIST_WEEK_END_HOUR - THERAPIST_WEEK_START_HOUR) * 2;

/**
 * Kanban columns for the AgendaCalendarOverlay — partitioned by therapist
 * ASSIGNMENT, not by estado. Exactly two columns:
 *   - sinAsignar: citas with `therapistId === null` (no masajista yet)
 *   - asignadas:  citas with `therapistId !== null` (a masajista is assigned)
 *
 * `as const` tuple (enum is forbidden by `erasableSyntaxOnly`). The order here is
 * the render order in `CalendarDayKanban` and the partition order in
 * `partitionCitasByKanbanColumn`.
 */
export const KANBAN_COLUMN_IDS = ['sinAsignar', 'asignadas'] as const;

export type TKanbanColumnId = (typeof KANBAN_COLUMN_IDS)[number];
