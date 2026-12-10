/**
 * agenda.constants.test.ts
 *
 * The AgendaCalendarOverlay kanban is partitioned by therapist ASSIGNMENT, not
 * by estado: exactly two columns, `sinAsignar` and `asignadas`, in that render
 * order. Pure test — no React.
 *
 * Also covers the admin Day/Week grid geometry (single px↔min source) and
 * `isHourLabelUnderNowPill`, which hides the «HH:00» ruler label the «ahora»
 * pill would cover: the pill (±10px around the now-line) overlaps the label
 * text (4–18px below the hour line) for now ∈ (hour − 5.625 min, hour + 26.25
 * min) at 32px per 30 min → whole minutes −5 … +26 hide the label.
 */

import { describe, it, expect } from 'vitest';
import {
  AGENDA_DAY_END_HOUR,
  AGENDA_DAY_START_HOUR,
  AGENDA_GRID_SLOT_PX,
  AGENDA_GRID_TRACK_PX,
  AGENDA_SLOT_MIN,
  AGENDA_TOTAL_SLOTS,
  KANBAN_COLUMN_IDS,
  isHourLabelUnderNowPill,
  type TKanbanColumnId,
} from '@infra/pages/AgendaPage/agenda.constants';

describe('KANBAN_COLUMN_IDS — column identity', () => {
  it('exposes exactly the two assignment column ids, in render order', () => {
    expect(KANBAN_COLUMN_IDS).toEqual(['sinAsignar', 'asignadas']);
  });

  it('has no duplicated column id', () => {
    expect(new Set(KANBAN_COLUMN_IDS).size).toBe(KANBAN_COLUMN_IDS.length);
  });

  it('narrows to the TKanbanColumnId union', () => {
    const ids: readonly TKanbanColumnId[] = KANBAN_COLUMN_IDS;
    expect(ids).toContain('sinAsignar');
    expect(ids).toContain('asignadas');
  });
});

describe('admin Day/Week grid geometry', () => {
  it('one 30-min slot is 32px (64px per hour row)', () => {
    expect(AGENDA_SLOT_MIN).toBe(30);
    expect(AGENDA_GRID_SLOT_PX).toBe(32);
  });

  it('the track height is total slots × slot px (10:00–21:00 → 22 × 32 = 704)', () => {
    expect(AGENDA_DAY_START_HOUR).toBe(10);
    expect(AGENDA_DAY_END_HOUR).toBe(21);
    expect(AGENDA_TOTAL_SLOTS).toBe(22);
    expect(AGENDA_GRID_TRACK_PX).toBe(AGENDA_TOTAL_SLOTS * AGENDA_GRID_SLOT_PX);
    expect(AGENDA_GRID_TRACK_PX).toBe(704);
  });
});

describe('isHourLabelUnderNowPill', () => {
  const at = (h: number, m: number): number => h * 60 + m;

  it('hides the label when now is exactly on the hour line', () => {
    expect(isHourLabelUnderNowPill(13, at(13, 0))).toBe(true);
  });

  it.each([
    [-5, true],
    [-6, false],
    [26, true],
    [27, false],
  ])('now = 13:00 %+d min → hidden=%s (boundaries ≈ −5 / +26 min)', (deltaMin, hidden) => {
    expect(isHourLabelUnderNowPill(13, at(13, 0) + deltaMin)).toBe(hidden);
  });

  it('only the hour whose label the pill covers is hidden (13:10 hides 13:00, not 12:00/14:00)', () => {
    const now = at(13, 10);
    expect(isHourLabelUnderNowPill(12, now)).toBe(false);
    expect(isHourLabelUnderNowPill(13, now)).toBe(true);
    expect(isHourLabelUnderNowPill(14, now)).toBe(false);
  });

  it('just before the next hour (13:56) the NEXT label is hidden, the current one is not', () => {
    const now = at(13, 56);
    expect(isHourLabelUnderNowPill(13, now)).toBe(false);
    expect(isHourLabelUnderNowPill(14, now)).toBe(true);
  });

  it('mid-hour (13:40) hides no label', () => {
    const now = at(13, 40);
    expect(isHourLabelUnderNowPill(13, now)).toBe(false);
    expect(isHourLabelUnderNowPill(14, now)).toBe(false);
  });
});
