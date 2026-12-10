import styled, { css } from 'styled-components';
import type { TAgendaTherapistColor } from '@domain/types';
import type { TTheme } from '@infra/styles/themes/light.theme';
import { AGENDA_GRID_SLOT_PX } from '../../agenda.constants';
import { cardInk, cardInkSoft, therapistAccent } from './agendaGrid.shared.styles';

/** Width of the narrow hour ruler column (structural, shared by head + body). */
const HOUR_COL = '56px';
/** Minimum day-column width before the grid scrolls horizontally. */
const MIN_DAY = '84px';

const hairline = css`
  ${({ theme }) => (theme.isDark ? theme.border.color.neutral.light : theme.color.neutralWarm[200])}
`;

/** Today column wash — soft gold (brand has no dark override → isDark gate). */
function todayWash(theme: TTheme): string {
  return theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold.bgNow;
}

// ── Shell ─────────────────────────────────────────────────────────────────────

export const StyledWeekCal = styled.section`
  background: ${({ theme }) => theme.color.background.card};
  border: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  overflow: hidden;
`;

/**
 * Shared horizontal-scroll ancestor for StyledWeekHead + StyledWeekBody only
 * (the legend is a sibling and stays full-width). Scrolling this single wrapper
 * keeps the day-header row and the appointment columns in lock-step.
 */
export const StyledWeekScrollArea = styled.div`
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
`;

// ── Header row (day columns) ──────────────────────────────────────────────────

export const StyledWeekHead = styled.div`
  display: grid;
  grid-template-columns: ${HOUR_COL} repeat(7, minmax(${MIN_DAY}, 1fr));
  min-width: calc(${HOUR_COL} + 7 * ${MIN_DAY});
  border-bottom: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background: ${({ theme }) => theme.color.background.card};
  /*
   * Same right gutter as the scrollable body so columns align. scrollbar-gutter
   * only takes effect on a scroll container (overflow ≠ visible) — without
   * overflow: hidden the head ignored it and its 1fr columns were wider than
   * the body's, drifting right by up to the scrollbar width on SÁB/DOM.
   */
  overflow: hidden;
  scrollbar-gutter: stable;
`;

export const StyledWeekCorner = styled.div`
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
`;

export const StyledWeekDayCol = styled.div<{ $isToday: boolean }>`
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'label label'
    'number count';
  align-items: center;
  row-gap: ${({ theme }) => theme.spacing.xs};
  column-gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.sm};
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background: ${({ $isToday, theme }) => ($isToday ? todayWash(theme) : 'transparent')};
  cursor: pointer;
  min-width: 0;

  &:last-child {
    border-right: none;
  }

  @media (hover: hover) {
    &:hover {
      background: ${({ $isToday, theme }) =>
        $isToday
          ? todayWash(theme)
          : theme.isDark
            ? theme.color.background.elevated
            : theme.color.neutralWarm[50]};
    }
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: -2px;
  }
`;

export const StyledWeekDayLabel = styled.span<{ $isToday?: boolean }>`
  grid-area: label;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.clay[600]
      : theme.isDark
        ? theme.color.text.muted
        : theme.color.brand.ink[500]};
`;

export const StyledWeekDayNumber = styled.span<{ $isToday: boolean }>`
  grid-area: number;
  display: inline-grid;
  place-items: center;
  min-width: 32px;
  height: 32px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['2xl']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1;
  background: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.gold[400]
        : theme.color.brand.ink[900]
      : 'transparent'};
  color: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.ink[900]
        : theme.color.brand.gold[400]
      : cardInk(theme)};
`;

export const StyledWeekDayCount = styled.span`
  grid-area: count;
  justify-self: end;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
  white-space: nowrap;
`;

// ── Body ──────────────────────────────────────────────────────────────────────

export const StyledWeekBody = styled.div`
  display: grid;
  grid-template-columns: ${HOUR_COL} repeat(7, minmax(${MIN_DAY}, 1fr));
  min-width: calc(${HOUR_COL} + 7 * ${MIN_DAY});
  /* Horizontal scroll lives on StyledWeekScrollArea — vertical axis only here. */
  overflow-y: auto;
  max-height: min(720px, 75vh);
  scrollbar-gutter: stable;
`;

export const StyledWeekHourCol = styled.div`
  position: sticky;
  left: 0;
  z-index: 6;
  display: flex;
  flex-direction: column;
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background: ${({ theme }) => theme.color.background.card};
`;

/**
 * One HOUR row label (two 30-min slots tall). `$hidden` keeps the row's height
 * but hides the text the «ahora» pill would otherwise cover.
 */
export const StyledWeekHourLbl = styled.div<{ readonly $hidden?: boolean }>`
  visibility: ${({ $hidden = false }) => ($hidden ? 'hidden' : 'visible')};
  height: ${AGENDA_GRID_SLOT_PX * 2}px;
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm} 0 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
  box-sizing: border-box;
  flex-shrink: 0;
`;

/** "Now" pill pinned in the hour ruler (only when today is in the range). */
export const StyledWeekNowPill = styled.span<{ $top: number }>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top}px;
  transform: translateY(-50%);
  padding: ${({ theme }) => theme.spacing.xxs} 0;
  border-radius: ${({ theme }) => theme.border.radius.full};
  text-align: center;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  font-variant-numeric: tabular-nums;
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  /* Same pairing as the dashboard 'Ahora' pill: text.inverse is dark petrol in
     the dark theme (≈2:1 on clay), shell.text stays light in both themes. */
  background: ${({ theme }) => theme.color.brand.clay[600]};
  color: ${({ theme }) => theme.color.brand.shell.text};
  pointer-events: none;
`;

// ── Day track ─────────────────────────────────────────────────────────────────

const gridLines = css`
  background-image:
    linear-gradient(
      to bottom,
      transparent ${AGENDA_GRID_SLOT_PX * 2 - 1}px,
      ${({ theme }) => theme.color.brand.agenda.gridLine} ${AGENDA_GRID_SLOT_PX * 2 - 1}px
    ),
    linear-gradient(
      to bottom,
      transparent ${AGENDA_GRID_SLOT_PX - 1}px,
      ${({ theme }) =>
          theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]}
        ${AGENDA_GRID_SLOT_PX - 1}px,
      ${({ theme }) =>
          theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]}
        ${AGENDA_GRID_SLOT_PX}px,
      transparent ${AGENDA_GRID_SLOT_PX}px
    );
  background-size: 100% ${AGENDA_GRID_SLOT_PX * 2}px;
`;

export const StyledWeekTrack = styled.div<{ $isToday: boolean; $dropTarget?: boolean }>`
  position: relative;
  min-width: 0;
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background-color: ${({ $isToday, theme }) => ($isToday ? todayWash(theme) : 'transparent')};
  ${gridLines}
  transition: box-shadow ${({ theme }) => theme.transition.duration.fast} ease;

  /* Drop-target orientation wash (inset box-shadow composes over the lines). */
  ${({ $dropTarget, theme }) =>
    $dropTarget ? `box-shadow: inset 0 0 0 9999px ${theme.color.overlay.primary};` : ''}

  &:last-child {
    border-right: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const StyledWeekTrackInner = styled.div<{ $height: number }>`
  position: relative;
  height: ${({ $height }) => $height}px;
`;

// ── Now line (inside today's track column) ────────────────────────────────────

export const StyledWeekNowLine = styled.div<{ $top: number }>`
  position: absolute;
  left: 0;
  right: 0;
  top: ${({ $top }) => $top}px;
  height: 2px;
  background: ${({ theme }) => theme.color.brand.clay[500]};
  z-index: 10;
  pointer-events: none;
`;

// ── Week appointment block ────────────────────────────────────────────────────

/**
 * Card surface for a therapist colour slot. Always opaque, so the hour and
 * half-hour hairlines of the column never show through (and strike) the text.
 * Light: the translucent identity tint layered over the card surface.
 * Dark: a translucent warm tint over petrol mixes to brown/olive, so the card
 * is the neutral elevated surface plus one neutral lift (so it still stands
 * out on today's washed column); identity stays on the accent bar.
 */
function accentCard(color: TAgendaTherapistColor, theme: TTheme): string {
  if (theme.isDark) {
    const lift = theme.color.brand.gold.bg;
    return `background:linear-gradient(${lift}, ${lift}), ${theme.color.background.elevated};`;
  }
  const tint = therapistAccent(color, theme).bg;
  return `background:linear-gradient(${tint}, ${tint}), ${theme.color.background.card};`;
}

const accentBar = css<{ $color: TAgendaTherapistColor }>`
  &::before {
    content: '';
    position: absolute;
    left: ${({ theme }) => theme.spacing.xs};
    top: ${({ theme }) => theme.spacing.xs};
    bottom: ${({ theme }) => theme.spacing.xs};
    width: 3px;
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ $color, theme }) => therapistAccent($color, theme).fg};
  }
`;

export const StyledWeekEvt = styled.div<{
  $color: TAgendaTherapistColor;
  $top: number;
  $height: number;
  $selected: boolean;
  $optimistic: boolean;
  /** Role permits + non-terminal estado → block can be picked up. */
  $draggable?: boolean;
  /** Pointer is down past the 5px threshold on THIS block. */
  $lifted?: boolean;
  /** This block is the source of the in-flight gesture (ghost is out). */
  $dragging?: boolean;
  /** A reschedule is pending/in-flight → no new drag may start. */
  $dragDisabled?: boolean;
  /** Pending-type estado → gold hairline border (por confirmar / sin asignar). */
  $pending?: boolean;
}>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top + 2}px;
  height: ${({ $height }) => Math.max($height - 4, 20)}px;
  box-sizing: border-box;
  border-radius: ${({ theme }) => theme.border.radius.md};
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.xs}
    ${({ theme }) => theme.spacing.xxs} calc(${({ theme }) => theme.spacing.sm} + 3px);
  border: ${({ theme }) => theme.border.width.xs} solid
    ${({ $pending, theme }) => ($pending ? theme.color.brand.gold.pendingBorder : 'transparent')};
  overflow: hidden;
  color: ${({ theme }) => cardInk(theme)};
  /* Grab affordance only when draggable (fine pointer). Disabled-busy wins. */
  cursor: ${({ $draggable, $dragDisabled }) =>
    $dragDisabled ? 'not-allowed' : $draggable ? 'grab' : 'pointer'};
  /* Prevent the browser's native touch-scroll from hijacking a vertical drag. */
  touch-action: ${({ $draggable }) => ($draggable ? 'none' : 'auto')};
  display: flex;
  flex-direction: column;
  justify-content: ${({ $height }) => ($height < 40 ? 'center' : 'flex-start')};
  gap: 0;
  transition:
    opacity 150ms,
    box-shadow 150ms,
    transform 120ms ${({ theme }) => theme.transition.timing.easeOut};
  z-index: ${({ $selected, $lifted }) => ($lifted ? 4 : $selected ? 3 : 1)};
  opacity: ${({ $optimistic, $dragging }) => ($dragging ? 0.4 : $optimistic ? 0.6 : 1)};

  ${({ $color, theme }) => accentCard($color, theme)}
  ${accentBar}

  /* Persistent selection ring — mode-aware intent.focusRing (WCAG 1.4.11);
     therapist identity stays on the accent bar. */
  ${({ $selected, theme }) =>
    $selected ? `box-shadow: 0 0 0 2px ${theme.color.intent.focusRing};` : ''}

  /* Dragging source: dashed ring + reduced opacity (non-color cue). */
  ${({ $dragging, theme }) =>
    $dragging
      ? `box-shadow: 0 0 0 1px ${theme.color.intent.focusRing} inset, 0 0 0 1px ${theme.color.intent.focusRing}; border-style: dashed;`
      : ''}

  /* Lift on grab (past threshold). transform is dropped under reduced-motion. */
  ${({ $lifted, theme }) =>
    $lifted
      ? `box-shadow: ${theme.effect.shadow.outer.md}; transform: scale(1.02); cursor: grabbing;`
      : ''}

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      ${({ $draggable, $lifted, $dragDisabled, theme }) =>
        $draggable && !$lifted && !$dragDisabled
          ? `transform: translateY(-1px); box-shadow: ${theme.effect.shadow.outer.sm};`
          : `box-shadow: ${theme.effect.shadow.outer.sm};`}
    }
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: ${({ theme }) => theme.spacing.xxs};
  }

  /* Coarse-pointer 44px press/drag target without inflating the resting visual. */
  @media (pointer: coarse) {
    &::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      transform: translateY(-50%);
      min-height: 44px;
      height: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition:
      opacity 150ms,
      box-shadow 150ms;
    transform: none;

    ${({ $lifted, theme }) =>
      $lifted ? `box-shadow: ${theme.effect.shadow.outer.md}; transform: none;` : ''}

    &:hover {
      transform: none;
    }
  }
`;

/** Lock badge on a terminal-estado (non-draggable) block. Decorative. */
export const StyledWeekEvtLock = styled.span`
  position: absolute;
  top: ${({ theme }) => theme.spacing.xxs};
  right: ${({ theme }) => theme.spacing.xs};
  font-size: ${({ theme }) => theme.typography.size['3xs']};
  line-height: 1;
  opacity: 0.7;
  pointer-events: none;
`;

export const StyledWeekEvtTime = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => cardInkSoft(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
`;

export const StyledWeekEvtClient = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => cardInk(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
`;

export const StyledWeekEvtService = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => cardInkSoft(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ── Week cluster ("folder") ─────────────────────────────────────────────────────
// One control standing in for N overlapping citas. Reuses StyledWeekEvt's
// geometry and — for the homogeneous variant — the same therapist accent, so the
// folder reads as a native sibling of the single block.

type TWeekClusterVariant = 'homogeneous' | 'heterogeneous';

function clusterSurface(
  variant: TWeekClusterVariant,
  color: TAgendaTherapistColor,
  theme: TTheme,
): string {
  if (variant === 'homogeneous') {
    const acc = therapistAccent(color, theme);
    return `background:${acc.bg};border-color:${acc.fg};color:${cardInk(theme)};`;
  }
  const surface = theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100];
  const border = theme.isDark ? theme.border.color.neutral.light : theme.color.neutralWarm[300];
  return `background:${surface};border-color:${border};color:${cardInkSoft(theme)};`;
}

/**
 * Layered back-card rims peeking behind the front card — the non-color "stack"
 * cue. Decorative only (aria-hidden, pointer-events:none). Rendered as
 * TRACK-level siblings of the folder card so their coords resolve against
 * StyledWeekTrackInner (Bug 1 fix). z-index stays non-negative below the card.
 */
export const StyledWeekClusterStackEdge = styled.div<{
  $top: number;
  $height: number;
  $variant: TWeekClusterVariant;
  $color: TAgendaTherapistColor;
  $depth: 1 | 2;
}>`
  position: absolute;
  left: ${({ $depth }) => 4 + $depth * 2}px;
  right: ${({ $depth }) => 4 - $depth * 2}px;
  top: ${({ $top, $depth }) => $top + 2 + $depth * 2}px;
  height: ${({ $height }) => Math.max($height - 4, 20)}px;
  border-radius: ${({ theme }) => theme.border.radius.md};
  border: ${({ theme }) => theme.border.width.xs} solid;
  pointer-events: none;
  z-index: ${({ $depth }) => 2 - $depth};
  opacity: ${({ $depth }) => ($depth === 1 ? 0.7 : 0.45)};

  ${({ $variant, $color, theme }) => clusterSurface($variant, $color, theme)}
`;

export const StyledWeekCluster = styled.div<{
  $variant: TWeekClusterVariant;
  $color: TAgendaTherapistColor;
  $top: number;
  $height: number;
  $open: boolean;
  $optimistic: boolean;
}>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top + 2}px;
  height: ${({ $height }) => Math.max($height - 4, 20)}px;
  box-sizing: border-box;
  border-radius: ${({ theme }) => theme.border.radius.md};
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border: ${({ theme }) => theme.border.width.xs} solid;
  overflow: visible;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  transition:
    opacity 150ms,
    box-shadow 150ms,
    transform 120ms ${({ theme }) => theme.transition.timing.easeOut};
  z-index: ${({ $open }) => ($open ? 3 : 2)};
  opacity: ${({ $optimistic }) => ($optimistic ? 0.6 : 1)};

  ${({ $variant, $color, theme }) => clusterSurface($variant, $color, theme)}

  /* Persistent open ring — same idiom as StyledWeekEvt $selected. */
  ${({ $open, theme }) => ($open ? `box-shadow: 0 0 0 2px ${theme.color.intent.focusRing};` : '')}

  @media (hover: hover) {
    &:hover {
      box-shadow: ${({ $open, theme }) =>
        $open
          ? `0 0 0 2px ${theme.color.intent.focusRing}, ${theme.effect.shadow.outer.md}`
          : theme.effect.shadow.outer.md};
    }
  }

  &:active {
    transform: scale(0.98);
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: ${({ theme }) => theme.spacing.xxs};
  }

  /* Coarse-pointer 44px hit area without inflating the resting visual. */
  @media (pointer: coarse) {
    &::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      transform: translateY(-50%);
      min-height: 44px;
      height: 100%;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition:
      opacity 150ms,
      box-shadow 150ms;

    &:active {
      transform: none;
    }
  }
`;

/** Stacked-folder mark (aria-hidden). */
export const StyledWeekClusterGlyph = styled.span<{ $variant: TWeekClusterVariant }>`
  flex-shrink: 0;
  font-size: ${({ theme }) => theme.typography.size.xs};
  line-height: 1;
  color: ${({ $variant, theme }) =>
    $variant === 'heterogeneous'
      ? theme.isDark
        ? theme.color.text.tertiary
        : theme.color.brand.ink[500]
      : 'inherit'};
`;

/** Count pill — the folder's loudest element. */
export const StyledWeekClusterCount = styled.span<{ $variant: TWeekClusterVariant }>`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 1px ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  line-height: 1.4;
  color: ${({ theme }) => cardInk(theme)};
  background: ${({ theme }) => theme.color.background.card};
`;

/** Earliest-start micro-label — shown only when the folder is tall enough. */
export const StyledWeekClusterLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ── Legend strip ──────────────────────────────────────────────────────────────

export const StyledWeekLegend = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-top: ${({ theme }) => theme.border.width.xs} solid ${hairline};
`;

export const StyledWeekLegendItem = styled.div<{ $color: TAgendaTherapistColor }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.secondary : theme.color.brand.ink[500])};

  &::before {
    content: '';
    width: 3px;
    height: 12px;
    border-radius: ${({ theme }) => theme.border.radius.full};
    flex-shrink: 0;
    background: ${({ $color, theme }) => therapistAccent($color, theme).fg};
  }
`;

// ── Drag preview ghost (singleton) ──────────────────────────────────────────────
// Pessimistic-commit signal: the real block never moves; this snapped silhouette
// shows WHERE + WHEN the cita will land. Ring = intent.focusRing. No pulse.

export const StyledWeekGhost = styled.div<{
  $top: number;
  $height: number;
  /** Advisory client-detected visual overlap → amber fill instead of sage. */
  $overlap?: boolean;
}>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top + 2}px;
  height: ${({ $height }) => Math.max($height - 4, 20)}px;
  border-radius: ${({ theme }) => theme.border.radius.md};
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  outline: ${({ theme }) => theme.border.width.sm} solid
    ${({ theme }) => theme.color.intent.focusRing};
  outline-offset: -1px;
  background: ${({ $overlap, theme }) =>
    $overlap ? theme.color.intent.warningZone : theme.color.intent.successZone};
  pointer-events: none;
  z-index: 5;
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.xs};
  overflow: hidden;
`;

/** Insert/move glyph — the non-color cue that this is a landing slot. */
export const StyledWeekGhostGlyph = styled.span`
  flex-shrink: 0;
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  line-height: 1.4;
  color: ${({ theme }) => theme.color.intent.focusRing};
`;

/** Snapped HH:MM–HH:MM chip. */
export const StyledWeekGhostChip = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${({ theme }) => (theme.isDark ? theme.color.text.primary : theme.color.text.secondary)};
`;

// ── Compact (phone) layout: day strip + grouped list ────────────────────────────

export const StyledWeekStrip = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.md};
  border-bottom: ${({ theme }) => theme.border.width.xs} solid ${hairline};
`;

export const StyledWeekStripDay = styled.button<{ $isToday: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-height: 52px;
  padding: ${({ theme }) => theme.spacing.xs} 0;
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.lg};
  cursor: pointer;
  background: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.gold[400]
        : theme.color.brand.ink[900]
      : theme.isDark
        ? theme.color.background.elevated
        : theme.color.neutralWarm[100]};
  color: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.ink[900]
        : theme.color.text.inverse
      : cardInk(theme)};

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: ${({ theme }) => theme.spacing.xxs};
  }
`;

export const StyledWeekStripLetter = styled.span<{ $isToday: boolean }>`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  text-transform: uppercase;
  color: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.ink[900]
        : theme.color.brand.gold[400]
      : theme.isDark
        ? theme.color.text.muted
        : theme.color.brand.ink[500]};
`;

export const StyledWeekStripNumber = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.md};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  font-variant-numeric: tabular-nums;
`;

export const StyledWeekList = styled.div`
  display: flex;
  flex-direction: column;
`;

export const StyledWeekListGroup = styled.section`
  display: flex;
  flex-direction: column;
  scroll-margin-top: ${({ theme }) => theme.spacing.md};
`;

export const StyledWeekListHeading = styled.h3<{ $isToday: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  margin: 0;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  background: ${({ $isToday, theme }) =>
    $isToday
      ? todayWash(theme)
      : theme.isDark
        ? theme.color.background.elevated
        : theme.color.neutralWarm[50]};
  color: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.clay[600]
      : theme.isDark
        ? theme.color.text.muted
        : theme.color.brand.ink[500]};
`;

export const StyledWeekListCount = styled.span`
  font-weight: ${({ theme }) => theme.typography.weight.regular};
  letter-spacing: 0;
  text-transform: none;
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
`;

export const StyledWeekListEmpty = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
`;

export const StyledWeekListRow = styled.div<{
  $color: TAgendaTherapistColor;
  $selected: boolean;
  $optimistic: boolean;
}>`
  display: grid;
  grid-template-columns: auto 3px minmax(0, 1fr) minmax(0, auto);
  align-items: center;
  column-gap: ${({ theme }) => theme.spacing.sm};
  min-height: 44px;
  padding: 0 ${({ theme }) => theme.spacing.md};
  border-top: ${({ theme }) => theme.border.width.xs} solid
    ${({ theme }) =>
      theme.isDark ? theme.border.color.neutral.subtle : theme.color.neutralWarm[100]};
  cursor: pointer;
  opacity: ${({ $optimistic }) => ($optimistic ? 0.6 : 1)};
  background: ${({ $selected, theme }) =>
    $selected
      ? theme.isDark
        ? theme.color.background.elevated
        : theme.color.neutralWarm[50]
      : 'transparent'};

  &::after {
    content: '';
    grid-column: 2;
    grid-row: 1;
    align-self: stretch;
    margin: ${({ theme }) => theme.spacing.sm} 0;
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ $color, theme }) => therapistAccent($color, theme).fg};
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: -2px;
  }
`;

export const StyledWeekListTime = styled.span`
  grid-column: 1;
  grid-row: 1;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => cardInk(theme)};
`;

export const StyledWeekListClient = styled.span`
  grid-column: 3;
  grid-row: 1;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => cardInk(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledWeekListService = styled.span`
  grid-column: 4;
  grid-row: 1;
  max-width: 45vw;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
