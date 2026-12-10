import styled, { css } from 'styled-components';
import type { TAgendaEvtVariant } from '@domain/types';
import { below } from '@infra/styles/media';
import { AGENDA_GRID_SLOT_PX } from '../../agenda.constants';
import { cardInk, cardInkSoft, variantAccent, variantTint } from './agendaGrid.shared.styles';

/** Width of the narrow hour ruler column (structural, shared by head + body). */
const HOUR_COL = '56px';
/** Minimum therapist column width before the grid scrolls horizontally. */
const MIN_TRACK = '150px';

/** Card/track divider colour — mode-aware warm hairline. */
const hairline = css`
  ${({ theme }) => (theme.isDark ? theme.border.color.neutral.light : theme.color.neutralWarm[200])}
`;

// ── Calendar shell ─────────────────────────────────────────────────────────────

export const StyledCal = styled.section`
  background: ${({ theme }) => theme.color.background.card};
  border: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  overflow: hidden;

  /* md…lg: N therapist columns may not fit — StyledCal is the single shared
     ancestor of head + body, so it owns horizontal scroll for both at once
     (header and columns stay in lock-step without JS scroll sync). Below md the
     grid collapses to ONE column (compact layout) and never scrolls sideways. */
  @media (max-width: ${({ theme }) => theme.breakpoint.lg}) {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
`;

// ── Compact (phone) therapist chips ───────────────────────────────────────────

export const StyledMobileChips = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  overflow-x: auto;
  border-bottom: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  scrollbar-width: none;
`;

export const StyledMobileChip = styled.button<{
  $active: boolean;
  $tone: 'all' | 'unassigned' | 'therapist';
}>`
  flex-shrink: 0;
  min-width: 44px;
  min-height: 36px;
  padding: 0 ${({ theme }) => theme.spacing.md};
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  cursor: pointer;
  transition: opacity ${({ theme }) => theme.transition.duration.fast};
  background: ${({ $active, $tone, theme }) => {
    if ($active) return theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900];
    if ($tone === 'unassigned') return theme.color.brand.clay.tint;
    return theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100];
  }};
  color: ${({ $active, $tone, theme }) => {
    if ($active) return theme.isDark ? theme.color.brand.ink[900] : theme.color.text.inverse;
    if ($tone === 'unassigned')
      return theme.isDark ? theme.color.text.primary : theme.color.brand.clay[600];
    return theme.isDark ? theme.color.text.secondary : theme.color.brand.ink[700];
  }};

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: ${({ theme }) => theme.spacing.xxs};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// ── Column header row ──────────────────────────────────────────────────────────

export const StyledCalHead = styled.div<{ $trackCount: number }>`
  display: grid;
  grid-template-columns: ${HOUR_COL} repeat(
      ${({ $trackCount }) => $trackCount},
      minmax(${MIN_TRACK}, 1fr)
    );
  min-width: calc(${HOUR_COL} + ${({ $trackCount }) => $trackCount} * ${MIN_TRACK});
  border-bottom: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background: ${({ theme }) => theme.color.background.card};
  /*
   * Same right gutter as the scrollable body so the therapist columns line up
   * with the body's vertical lines. scrollbar-gutter only applies to a scroll
   * container (overflow ≠ visible) — without overflow: hidden the head ignored
   * it and its 1fr columns were wider than the body's (same fix as the week grid).
   */
  overflow: hidden;
  scrollbar-gutter: stable;

  ${below.md} {
    min-width: 0;
  }
`;

export const StyledCalCorner = styled.div`
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
`;

export const StyledTherapistColHeader = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas:
    'avatar meta pct'
    'bar bar bar';
  align-items: center;
  column-gap: ${({ theme }) => theme.spacing.sm};
  row-gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  min-width: 0;

  &:last-child {
    border-right: none;
  }
`;

export const StyledTherapistAvatar = styled.div<{ $inactive: boolean }>`
  grid-area: avatar;
  width: 32px;
  height: 32px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  display: grid;
  place-items: center;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  letter-spacing: 0.04em;
  background: ${({ $inactive, theme }) => {
    if ($inactive)
      return theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200];
    return theme.isDark ? theme.color.background.elevated : theme.color.brand.ink[900];
  }};
  color: ${({ $inactive, theme }) =>
    $inactive
      ? theme.isDark
        ? theme.color.text.muted
        : theme.color.brand.ink[500]
      : theme.color.brand.gold[400]};
`;

export const StyledTherapistColMeta = styled.div`
  grid-area: meta;
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledTherapistColName = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => cardInk(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledTherapistColSub = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledOccupancyPct = styled.span`
  grid-area: pct;
  align-self: start;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size.md};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => cardInk(theme)};
  white-space: nowrap;
`;

/** Thin occupancy bar. The fill scales on the X axis (transform-only motion). */
export const StyledOccupancyBar = styled.div<{ $pct: number }>`
  grid-area: bar;
  position: relative;
  height: 4px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  overflow: hidden;
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: ${({ theme }) =>
      theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.jungle[700]};
    transform-origin: left center;
    transform: scaleX(${({ $pct }) => Math.min(100, Math.max(0, $pct)) / 100});
    transition: transform ${({ theme }) => theme.transition.duration.slow}
      ${({ theme }) => theme.transition.timing.easeOut};
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }
`;

// ── "Sin asignar" column header ──────────────────────────────────────────────

export const StyledUnassignedColHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background: ${({ theme }) => theme.color.brand.clay.bg};
  min-width: 0;
`;

export const StyledUnassignedColBadge = styled.div`
  width: 32px;
  height: 32px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  flex-shrink: 0;
  display: grid;
  place-items: center;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  font-size: ${({ theme }) => theme.typography.size.sm};
  line-height: 1;
  background: ${({ theme }) => theme.color.brand.clay[500]};
  color: ${({ theme }) => theme.color.text.inverse};
`;

export const StyledUnassignedColMeta = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledUnassignedColTitle = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.primary : theme.color.brand.clay[600])};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledUnassignedColCount = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
  white-space: nowrap;
`;

// ── Empty state ────────────────────────────────────────────────────────────────

export const StyledCalEmptyState = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 240px;
  padding: ${({ theme }) => theme.spacing['2xl']} ${({ theme }) => theme.spacing.lg};
`;

// ── Calendar body grid ─────────────────────────────────────────────────────────

export const StyledCalBody = styled.div<{ $trackCount: number }>`
  display: grid;
  grid-template-columns: ${HOUR_COL} repeat(
      ${({ $trackCount }) => $trackCount},
      minmax(${MIN_TRACK}, 1fr)
    );
  min-width: calc(${HOUR_COL} + ${({ $trackCount }) => $trackCount} * ${MIN_TRACK});
  position: relative;
  /* Horizontal scroll lives on StyledCal (shared with StyledCalHead). */
  overflow-y: auto;
  max-height: min(720px, 75vh);
  scrollbar-gutter: stable;
  -webkit-overflow-scrolling: touch;

  ${below.md} {
    min-width: 0;
    max-height: none;
  }
`;

// ── Hour ruler column (sticky left) ───────────────────────────────────────────

export const StyledHourColWrapper = styled.div`
  position: sticky;
  left: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background: ${({ theme }) => theme.color.background.card};
`;

/**
 * One HOUR row label (two 30-min slots tall). `$hidden` keeps the row's height
 * but hides the text the «ahora» pill would otherwise cover.
 */
export const StyledHourLbl = styled.div<{ readonly $hidden?: boolean }>`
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

/** "Now" time pill pinned in the hour ruler (today only). */
export const StyledNowPill = styled.span<{ $top: number }>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top}px;
  transform: translateY(-50%);
  z-index: 4;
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

// ── Track (one column) ─────────────────────────────────────────────────────────

/** Hour line (solid) + half-hour line (faint) — one period = one hour row. */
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

export const StyledTrack = styled.div<{
  $dropTarget?: boolean;
  /** The leading "Sin asignar" column — a soft clay wash. */
  $unassigned?: boolean;
}>`
  position: relative;
  min-width: 0;
  /* Cards switch to their narrow layout (status glyph instead of pill) via a
     container query on the column width. */
  container-type: inline-size;
  border-right: ${({ theme }) => theme.border.width.xs} solid ${hairline};
  background-color: ${({ $unassigned, theme }) =>
    $unassigned ? theme.color.brand.clay.bg : 'transparent'};
  ${gridLines}
  transition: box-shadow ${({ theme }) => theme.transition.duration.fast} ease;

  /* Drop-target orientation wash — an inset box-shadow composes over the grid
     lines without clobbering them. */
  ${({ $dropTarget, theme }) =>
    $dropTarget ? `box-shadow: inset 0 0 0 9999px ${theme.color.overlay.primary};` : ''}

  &:last-child {
    border-right: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const StyledTrackInner = styled.div<{ $height: number }>`
  position: relative;
  height: ${({ $height }) => $height}px;
`;

// ── Now indicator line ─────────────────────────────────────────────────────────

export const StyledNowLine = styled.div<{ $top: number }>`
  position: absolute;
  left: 0;
  right: 0;
  top: ${({ $top }) => $top}px;
  height: 2px;
  background: ${({ theme }) => theme.color.brand.clay[500]};
  z-index: 2;
  pointer-events: none;
`;

// ── Appointment event block ────────────────────────────────────────────────────

export const StyledEvt = styled.div<{
  $variant: TAgendaEvtVariant;
  $top: number;
  $height: number;
  /** Lane placement when citas share one track (compact "Todos"). */
  $lane?: number;
  $lanes?: number;
  $selected: boolean;
  $optimistic: boolean;
  /** Role permits + non-terminal estado → block can be picked up (Surface A). */
  $draggable?: boolean;
  /** Pointer is down past the 5px threshold on THIS block. */
  $lifted?: boolean;
  /** This block is the source of the in-flight gesture (ghost is out). */
  $dragging?: boolean;
  /** A reschedule is pending/in-flight → no new drag may start. */
  $dragDisabled?: boolean;
}>`
  position: absolute;
  top: ${({ $top }) => $top + 2}px;
  height: ${({ $height }) => Math.max($height - 4, 22)}px;
  left: calc(
    ${({ theme }) => theme.spacing.xs} + (100% - ${({ theme }) => theme.spacing.sm}) *
      ${({ $lane = 0, $lanes = 1 }) => $lane / $lanes}
  );
  width: calc(
    (100% - ${({ theme }) => theme.spacing.sm}) / ${({ $lanes = 1 }) => $lanes} -
      ${({ $lanes = 1, theme }) => ($lanes > 1 ? theme.spacing.xxs : '0px')}
  );
  box-sizing: border-box;
  border-radius: ${({ theme }) => theme.border.radius.md};
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm}
    ${({ theme }) => theme.spacing.xs} calc(${({ theme }) => theme.spacing.sm} + 3px);
  border: ${({ theme }) => theme.border.width.xs} solid transparent;
  overflow: hidden;
  background: ${({ $variant, theme }) => variantTint($variant, theme)};
  color: ${({ theme }) => cardInk(theme)};
  ${({ $variant, theme }) =>
    $variant === 'pending' || $variant === 'unassigned'
      ? `border-color: ${theme.color.brand.gold.pendingBorder};`
      : ''}
  /* Grab affordance only when draggable (fine pointer). Disabled-busy wins. */
  cursor: ${({ $draggable, $dragDisabled }) =>
    $dragDisabled ? 'not-allowed' : $draggable ? 'grab' : 'pointer'};
  /* Prevent the browser's native touch-scroll from hijacking a vertical drag. */
  touch-action: ${({ $draggable }) => ($draggable ? 'none' : 'auto')};
  display: flex;
  flex-direction: column;
  justify-content: ${({ $height }) => ($height < 40 ? 'center' : 'flex-start')};
  gap: ${({ theme }) => theme.spacing.xxs};
  transition:
    box-shadow 150ms ${({ theme }) => theme.transition.timing.easeOut},
    opacity 150ms ${({ theme }) => theme.transition.timing.easeOut},
    transform 120ms ${({ theme }) => theme.transition.timing.easeOut};
  z-index: ${({ $selected, $lifted }) => ($lifted ? 4 : $selected ? 3 : 1)};
  opacity: ${({ $optimistic, $dragging }) => ($dragging ? 0.4 : $optimistic ? 0.6 : 1)};

  /* Left accent bar — the card's colour identity. */
  &::before {
    content: '';
    position: absolute;
    left: ${({ theme }) => theme.spacing.xs};
    top: ${({ theme }) => theme.spacing.xs};
    bottom: ${({ theme }) => theme.spacing.xs};
    width: 3px;
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ $variant, theme }) => variantAccent($variant, theme)};
  }

  /* Persistent selection ring — mode-aware focusRing (≥3:1, WCAG 1.4.11). */
  ${({ $selected, theme }) =>
    $selected ? `box-shadow: 0 0 0 2px ${theme.color.intent.focusRing};` : ''}

  /* Dragging source: dashed ring + reduced opacity (non-color cue, WCAG 1.4.1). */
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
      box-shadow: ${({ theme }) => theme.effect.shadow.outer.sm};
    }
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: ${({ theme }) => theme.spacing.xxs};
  }

  @media (prefers-reduced-motion: reduce) {
    transition:
      box-shadow 150ms,
      opacity 150ms;
    transform: none;

    ${({ $lifted, theme }) =>
      $lifted ? `box-shadow: ${theme.effect.shadow.outer.md}; transform: none;` : ''}
  }
`;

/** One line of a card: text on the left, status (pill / glyph) on the right. */
export const StyledEvtRow = styled.span`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

export const StyledEvtTime = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => cardInkSoft(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
`;

export const StyledEvtClient = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => cardInk(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
`;

export const StyledEvtMeta = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => cardInkSoft(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
`;

/** Status slot: the pill on wide columns, the estado glyph on narrow ones. */
export const StyledEvtStatus = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxs};
  flex-shrink: 0;

  & > [data-evt-glyph] {
    display: none;
  }

  @container (max-width: 200px) {
    & > [data-evt-pill] {
      display: none;
    }
    & > [data-evt-glyph] {
      display: inline;
    }
  }
`;

/** Estado glyph (aria-hidden — meaning lives in the aria-label + pill text). */
export const StyledEvtGlyph = styled.span`
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  line-height: 1;
  color: ${({ theme }) => cardInkSoft(theme)};
`;

/** Lock badge on a terminal-estado (non-draggable) block. Decorative. */
export const StyledEvtLock = styled.span`
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  line-height: 1;
  opacity: 0.7;
  pointer-events: none;
`;

export const StyledEvtCentro = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxs};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => cardInkSoft(theme)};
  opacity: 0.8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ── Non-bookable block / derived break ("Descanso · 14:00 – 15:00") ─────────────

/**
 * Non-interactive blocked region: a non-bookable cita ('break' variant) or a gap
 * between two working windows. No role=button, no tabIndex, no click.
 */
export const StyledBlock = styled.div<{ $top: number; $height: number }>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top + 2}px;
  height: ${({ $height }) => Math.max($height - 4, 22)}px;
  border-radius: ${({ theme }) => theme.border.radius.md};
  padding: 0 ${({ theme }) => theme.spacing.sm};
  overflow: hidden;
  cursor: default;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.xs};
  z-index: 1;
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
`;

export const StyledBlockLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ── "+ Añadir cita · 13:00" affordance ─────────────────────────────────────────

/**
 * Pointer-tracking layer UNDER the cards (z-index 0): hovering an empty part of
 * the column moves the add button to the hovered free slot. Cards sit above, so
 * hovering a card naturally hides the affordance.
 */
export const StyledAddLayer = styled.div`
  position: absolute;
  inset: 0;
  z-index: 0;
`;

export const StyledAddSlotButton = styled.button<{ $top: number; $visible: boolean }>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top + 2}px;
  height: ${AGENDA_GRID_SLOT_PX - 4}px;
  border-radius: ${({ theme }) => theme.border.radius.md};
  border: ${({ theme }) => theme.border.width.xs} solid
    ${({ theme }) =>
      theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
  background: ${({ theme }) => theme.color.background.card};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  pointer-events: ${({ $visible }) => ($visible ? 'auto' : 'none')};
  transition: opacity ${({ theme }) => theme.transition.duration.fast} ease;

  &:focus-visible {
    opacity: 1;
    pointer-events: auto;
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: ${({ theme }) => theme.spacing.xxs};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// ── Drag preview ghost (Surface A) ───────────────────────────────────────────────
// Pessimistic-commit signal: the real block never moves, this snapped silhouette
// shows WHERE (column) + WHEN the cita will land. Ring = intent.focusRing.

export const StyledDayGhost = styled.div<{
  $top: number;
  $height: number;
  /** Advisory client-detected visual overlap → amber fill instead of sage. */
  $overlap?: boolean;
}>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xs};
  right: ${({ theme }) => theme.spacing.xs};
  top: ${({ $top }) => $top + 2}px;
  height: ${({ $height }) => Math.max($height - 4, 22)}px;
  border-radius: ${({ theme }) => theme.border.radius.md};
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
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
export const StyledDayGhostGlyph = styled.span`
  flex-shrink: 0;
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  line-height: 1.4;
  color: ${({ theme }) => theme.color.intent.focusRing};
`;

/** Snapped HH:MM–HH:MM chip. */
export const StyledDayGhostChip = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${({ theme }) => (theme.isDark ? theme.color.text.primary : theme.color.text.secondary)};
`;
