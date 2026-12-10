import styled, { css } from 'styled-components';
import type { TTheme } from '@infra/styles/themes/light.theme';
import type { TEstadoCita } from '@domain/types';
import { estadoDotColor } from '../shared/agendaEstado';

// ── Shared helpers ────────────────────────────────────────────────────────────

const hairline = (theme: TTheme): string =>
  `${theme.border.width.xs} ${theme.border.style.solid} ${
    theme.isDark ? theme.border.color.neutral.light : theme.color.neutralWarm[200]
  }`;

/** Primary ink — `brand.ink` has no dark variant, so dark mode swaps to text tokens. */
const inkStrong = (theme: TTheme): string =>
  theme.isDark ? theme.color.text.primary[100] : theme.color.brand.ink[900];

const inkMuted = (theme: TTheme): string =>
  theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500];

const focusRing = css`
  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: ${({ theme }) => theme.spacing.xxs};
  }
`;

// ── Shell ─────────────────────────────────────────────────────────────────────

export const StyledMonth = styled.section`
  background: ${({ theme }) => theme.color.background.card};
  border: ${({ theme }) => hairline(theme)};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

// ── Weekday header row (LUN · MAR · … · DOM) ─────────────────────────────────

export const StyledMonthDowRow = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-bottom: ${({ theme }) => hairline(theme)};
`;

export const StyledMonthDowCell = styled.div<{ $isTodayColumn?: boolean }>`
  padding: ${({ theme }) => theme.spacing.sm} 0;
  text-align: center;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ $isTodayColumn, theme }) =>
    $isTodayColumn
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.clay[600]
      : inkMuted(theme)};
`;

// ── Month grid (desktop ≥ md) ─────────────────────────────────────────────────

export const StyledMonthGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  flex: 1;
`;

export const StyledMonthCell = styled.article<{
  $isCurrentMonth: boolean;
  $isToday: boolean;
  /** Pointer is over this cell during a chip drag → orientation wash. */
  $isDropTarget?: boolean;
}>`
  position: relative;
  min-width: 0;
  min-height: 108px;
  padding: ${({ theme }) => theme.spacing.sm};
  border-right: ${({ theme }) => hairline(theme)};
  border-bottom: ${({ theme }) => hairline(theme)};
  background: ${({ $isCurrentMonth, $isToday, theme }) => {
    if ($isToday) return theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold[50];
    if (!$isCurrentMonth)
      return theme.isDark ? theme.color.background.light : theme.color.neutralWarm[100];
    return theme.color.background.card;
  }};
  cursor: pointer;
  transition: box-shadow 150ms ease;

  /* Today: gold frame drawn inside the cell so it never shifts the grid lines. */
  ${({ $isToday, theme }) =>
    $isToday
      ? `box-shadow: inset 0 0 0 ${theme.border.width.sm} ${theme.color.brand.gold[400]};`
      : ''}

  /* Drop-target orientation wash (mirrors StyledTrack in the day grid): a subtle,
     mode-aware tint + focus-ring inset signalling "this day will receive the cita".
     Layered via box-shadow inset so it composes over the cell background. */
  ${({ $isDropTarget, theme }) =>
    $isDropTarget
      ? `box-shadow: inset 0 0 0 9999px ${theme.color.overlay.primary}, inset 0 0 0 ${theme.border.width.sm} ${theme.color.intent.focusRing};`
      : ''}

  &:nth-child(7n) {
    border-right: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const StyledMonthCellDateRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.xs};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

export const StyledMonthCellDate = styled.span<{ $isToday: boolean; $isCurrentMonth?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 ${({ theme }) => theme.spacing.xxs};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  cursor: pointer;
  ${({ $isToday, $isCurrentMonth = true, theme }) => {
    if ($isToday) {
      return `background:${theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};color:${theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.gold[100]};`;
    }
    return `color:${$isCurrentMonth ? inkStrong(theme) : inkMuted(theme)};`;
  }}

  ${focusRing}
`;

/** Per-day cita count pill (top-right). Decorative: the cell label states it. */
export const StyledMonthCitaCountBadge = styled.span<{
  $level: 0 | 1 | 2 | 3 | 4 | 5;
  $isToday: boolean;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 ${({ theme }) => theme.spacing.xs};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  line-height: 1;
  ${({ $level, $isToday, theme }) => {
    if ($isToday) {
      return `background:${theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};color:${theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.gold[100]};`;
    }
    if ($level >= 3) {
      return `background:${theme.color.brand.gold[400]};color:${theme.color.brand.ink[900]};`;
    }
    return `background:${theme.isDark ? theme.color.background.elevated : theme.color.brand.gold.bg};color:${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};`;
  }}
`;

// ── Chip list ─────────────────────────────────────────────────────────────────

export const StyledMonthChipList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledMonthChip = styled.div<{
  /** Role permits + non-terminal estado → chip can be picked up and moved. */
  $draggable?: boolean;
  /** This chip is the source of the in-flight gesture. */
  $dragging?: boolean;
  $isToday?: boolean;
}>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
  min-height: 24px; /* WCAG 2.5.8 target size */
  padding: 0 ${({ theme }) => theme.spacing.xs};
  border-radius: ${({ theme }) => theme.border.radius.xs};
  background: ${({ $isToday, theme }) => {
    if (theme.isDark) return theme.color.background.elevated;
    return $isToday ? theme.color.background.card : theme.color.neutralWarm[100];
  }};
  overflow: hidden;
  /* Grab affordance only when draggable; otherwise a plain click target. */
  cursor: ${({ $draggable }) => ($draggable ? 'grab' : 'pointer')};
  /* Prevent native touch-scroll from hijacking a drag on touch devices. */
  touch-action: ${({ $draggable }) => ($draggable ? 'none' : 'auto')};
  transition: opacity 150ms ease;
  opacity: ${({ $dragging }) => ($dragging ? 0.4 : 1)};

  &:hover {
    background: ${({ theme }) =>
      theme.isDark ? theme.color.background.light : theme.color.neutralWarm[200]};
  }

  ${focusRing}

  /* Dragging source: dashed focus-ring + reduced opacity (non-color cue pairs with
     the dim so the state never relies on opacity alone — WCAG 1.4.1). */
  ${({ $dragging, theme }) =>
    $dragging
      ? `outline: ${theme.border.width.xs} dashed ${theme.color.intent.focusRing}; cursor: grabbing;`
      : ''}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Estado-coloured dot before the chip text (decorative; estado lives in Day view). */
export const StyledMonthChipDot = styled.span<{ $estado: TEstadoCita }>`
  flex-shrink: 0;
  width: 5px;
  height: 5px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $estado, theme }) => estadoDotColor($estado, theme)};
`;

export const StyledMonthChipTime = styled.span`
  flex-shrink: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => inkStrong(theme)};

  &::after {
    content: ' ·';
  }
`;

export const StyledMonthChipClient = styled.span`
  min-width: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => inkStrong(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledMonthOverflow = styled.span<{ $isToday?: boolean }>`
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.xs};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.clay[600]
      : inkMuted(theme)};
`;

// ── Footer ────────────────────────────────────────────────────────────────────

export const StyledMonthFooter = styled.footer`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  border-top: ${({ theme }) => hairline(theme)};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => inkMuted(theme)};
`;

export const StyledMonthFooterKpi = styled.p`
  margin: 0;
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.xs};
`;

export const StyledMonthFooterTotal = styled(StyledMonthFooterKpi)`
  color: ${({ theme }) => inkStrong(theme)};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
`;

export const StyledMonthFooterValue = styled.strong`
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => inkStrong(theme)};
`;

export const StyledMonthFooterSep = styled.span`
  &::before {
    content: '·';
  }
`;

// ── Mobile (< md): number grid with dots + selected-day list ─────────────────

export const StyledMonthMobileGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  row-gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm}
    ${({ theme }) => theme.spacing.md};
`;

export const StyledMonthMobileDay = styled.button<{
  $isCurrentMonth: boolean;
  $isToday: boolean;
  $isSelected: boolean;
}>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-height: 48px;
  padding: ${({ theme }) => theme.spacing.xs} 0;
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ $isSelected, $isToday, theme }) =>
    $isSelected && !$isToday
      ? theme.isDark
        ? theme.color.background.elevated
        : theme.color.brand.gold.bg
      : 'transparent'};
  color: ${({ $isCurrentMonth, theme }) => ($isCurrentMonth ? inkStrong(theme) : inkMuted(theme))};
  opacity: ${({ $isCurrentMonth }) => ($isCurrentMonth ? 1 : 0.6)};
  font-family: ${({ theme }) => theme.typography.font.body};
  cursor: pointer;

  ${focusRing}
`;

export const StyledMonthMobileNumber = styled.span<{ $isToday: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1;
  ${({ $isToday, theme }) =>
    $isToday
      ? `background:${theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};color:${theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.gold[300]};`
      : ''}
`;

export const StyledMonthMobileDots = styled.span`
  display: inline-flex;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-height: 4px;
`;

export const StyledMonthMobileDot = styled.span<{ $isToday: boolean }>`
  width: 4px;
  height: 4px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $isToday, theme }) =>
    $isToday && !theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.gold[400]};
`;

export const StyledMonthDayPanel = styled.section`
  border-top: ${({ theme }) => hairline(theme)};
  padding: ${({ theme }) => theme.spacing.md};
`;

export const StyledMonthDayHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  padding-bottom: ${({ theme }) => theme.spacing.sm};
  border-bottom: ${({ theme }) => hairline(theme)};
`;

export const StyledMonthDayTitle = styled.h3`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['2xl']};
  font-weight: ${({ theme }) => theme.typography.weight.regular};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => inkStrong(theme)};
`;

export const StyledMonthDayCount = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => inkStrong(theme)};
`;

export const StyledMonthDayList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const StyledMonthDayItem = styled.li`
  border-bottom: ${({ theme }) => hairline(theme)};
`;

export const StyledMonthDayRow = styled.button`
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) minmax(0, auto);
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  width: 100%;
  min-height: 44px;
  padding: ${({ theme }) => theme.spacing.sm} 0;
  border: none;
  background: transparent;
  text-align: left;
  font-family: ${({ theme }) => theme.typography.font.body};
  cursor: pointer;

  ${focusRing}
`;

export const StyledMonthDayTime = styled.span`
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => inkStrong(theme)};
`;

export const StyledMonthDayBar = styled.span<{ $estado: TEstadoCita }>`
  width: ${({ theme }) => theme.border.width.md};
  height: 20px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $estado, theme }) => estadoDotColor($estado, theme)};
`;

export const StyledMonthDayClient = styled.span`
  min-width: 0;
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => inkStrong(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledMonthDayService = styled.span`
  min-width: 0;
  max-width: 45vw;
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => inkMuted(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledMonthDayEmpty = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.spacing.md} 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => inkMuted(theme)};
`;

export const StyledMonthDayMore = styled.button`
  margin-top: ${({ theme }) => theme.spacing.sm};
  min-height: 32px;
  padding: 0;
  border: none;
  background: transparent;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  cursor: pointer;

  ${focusRing}
`;
