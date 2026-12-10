/**
 * dashboardOverview.utils.ts
 *
 * Pure presentation helpers of the Dashboard overview (redesign Fase 1).
 * No business rules live here — every metric comes already computed from
 * `dashboardMetrics` through `useDashboardData`; these helpers only shape it
 * for display (deltas, initials, density colour levels, clock maths).
 *
 * TZ: calendar comparisons use LOCAL date parts, never `toISOString()`.
 */

import type { IKpiValue } from '@domain/index';

// ── KPI deltas ───────────────────────────────────────────────────────────────

export type TTrendDirection = 'up' | 'down' | 'flat';

export interface IKpiDelta {
  /** Signed change rounded to one decimal (percent or percentage points). */
  readonly value: number;
  readonly direction: TTrendDirection;
}

/**
 * Change of a KPI against its baseline.
 *   percent → relative change in % ((value − previous) / previous).
 *   points  → absolute difference (used by occupancy, already a %).
 * Returns null when the baseline is 0: a relative change would be infinite or
 * misleading, so the card hides the chip.
 */
export function computeKpiDelta(kpi: IKpiValue, mode: 'percent' | 'points'): IKpiDelta | null {
  if (kpi.previous === 0) return null;
  const raw =
    mode === 'points'
      ? kpi.value - kpi.previous
      : ((kpi.value - kpi.previous) / kpi.previous) * 100;
  const value = Math.round(raw * 10) / 10;
  const direction: TTrendDirection = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  return { value, direction };
}

// ── People ───────────────────────────────────────────────────────────────────

/** Up to two uppercase initials of a display name («Óscar Ejemplo» → «ÓE»). */
export function initialsOf(name: string | null | undefined): string {
  if (name === null || name === undefined) return '·';
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (parts.length === 0) return '·';
  const first = parts[0]?.charAt(0) ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : '';
  return `${first}${last}`.toLocaleUpperCase();
}

/** First word of a name, used by the greeting («Daniel Demo» → «Daniel»). */
export function firstNameOf(name: string | null | undefined): string {
  if (name === null || name === undefined) return '';
  return name.trim().split(/\s+/)[0] ?? '';
}

// ── Clock / calendar ─────────────────────────────────────────────────────────

export type TDayPart = 'morning' | 'afternoon' | 'evening';

/** Buenos días (< 12h) · Buenas tardes (12–20h) · Buenas noches (≥ 20h). */
export function dayPartOf(now: Date): TDayPart {
  const hour = now.getHours();
  if (hour < 12) return 'morning';
  if (hour < 20) return 'afternoon';
  return 'evening';
}

/** Whole minutes from `now` until `target`, rounded up (never negative). */
export function minutesUntil(target: Date, now: Date): number {
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60_000));
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Whole minutes between two instants (never negative). */
export function minutesBetween(from: Date, to: Date): number {
  return Math.max(0, Math.round((to.getTime() - from.getTime()) / 60_000));
}

/** ISO weekday key used by the existing `dashboard:heatmap.days.*` labels. */
export const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type TWeekdayKey = (typeof WEEKDAY_KEYS)[number];

/** ISO weekday (1 = Monday … 7 = Sunday) → label key. */
export function weekdayKeyOf(isoWeekday: number): TWeekdayKey {
  return WEEKDAY_KEYS[Math.min(Math.max(isoWeekday, 1), 7) - 1] ?? 'mon';
}

// ── Density colour scale ─────────────────────────────────────────────────────

/** 4-step scale (0 = empty … 3 = busiest) relative to the grid's maximum. */
export type TDensityLevel = 0 | 1 | 2 | 3;

export function densityLevelOf(value: number, max: number): TDensityLevel {
  if (value <= 0 || max <= 0) return 0;
  const ratio = value / max;
  if (ratio > 2 / 3) return 3;
  if (ratio > 1 / 3) return 2;
  return 1;
}

// ── Lists ────────────────────────────────────────────────────────────────────

/** Proportion (0–100) of `value` against `max`, for the clients' LTV bars. */
export function shareOf(value: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / max) * 100)));
}
