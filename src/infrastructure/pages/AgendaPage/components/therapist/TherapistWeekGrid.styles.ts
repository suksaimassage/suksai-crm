/**
 * TherapistWeekGrid.styles.ts — «Tu semana» panel of «Mi semana».
 *
 *   ≥ md   horizontal grid: days as rows, hours as columns; blocks positioned in
 *          % of the visible hour range so the grid always fits the panel width
 *   < md   vertical list per day with «10:00 · Nuria D.» chips
 *
 * Geometry literals (row/lane heights, label column) are an accepted exception
 * for the time grid — colours, radii, spacing and typography stay tokenised.
 * The brand palette has no dark override → brand colours are gated by isDark.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TWeekTone } from './therapistAgenda.utils';

export const LANE_HEIGHT_PX = 56;
const LABEL_COL = { md: 64, lg: 112 } as const;

// ─── Tone colours ───────────────────────────────────────────────────────────

export const toneBar = (theme: DefaultTheme, tone: TWeekTone): string => {
  const { color, isDark } = theme;
  switch (tone) {
    case 'tradicional':
      return isDark ? color.brand.gold[300] : color.brand.gold[400];
    case 'piesEspalda':
      return isDark ? color.intent.success : color.brand.jungle[700];
    case 'ritual':
      return isDark ? color.tertiary[300] : color.brand.lotus.text;
    case 'noShow':
      return isDark ? color.text.muted : color.brand.ink[500];
    case 'libranza':
      // Dark: the page tone would vanish as a legend swatch on the card.
      return isDark ? theme.border.color.neutral.medium : color.neutralWarm[200];
  }
};

const toneSurface = (theme: DefaultTheme, tone: TWeekTone): string => {
  const { color, isDark } = theme;
  switch (tone) {
    case 'tradicional':
      return color.brand.gold.bg;
    case 'piesEspalda':
      // Dark: the sage zone tint mixes to olive on petrol — neutral lift, the
      // green identity stays in the accent bar.
      return isDark ? color.brand.gold.bg : color.brand.jungle.bg;
    case 'ritual':
      return color.brand.lotus.bg;
    case 'noShow':
      return color.background.card;
    case 'libranza':
      return isDark ? color.background.elevated : color.neutralWarm[100];
  }
};

const todayBand = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold[50];

const clayLine = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.clay[500] : theme.color.brand.clay[600];

// ─── Desktop / tablet grid ──────────────────────────────────────────────────

export const StyledWeekGridDesktop = styled.div`
  ${({ theme }) => css`
    display: none;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
      flex-direction: column;
    }
  `}
`;

const rowColumns = css`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: ${LABEL_COL.md}px minmax(0, 1fr);

    @media (min-width: ${theme.breakpoint.lg}) {
      grid-template-columns: ${LABEL_COL.lg}px minmax(0, 1fr);
    }
  `}
`;

export const StyledHourHeader = styled.div`
  ${rowColumns}
  ${({ theme }) => css`
    padding-bottom: ${theme.spacing.sm};
    border-bottom: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
  `}
`;

export const StyledHourRuler = styled.div`
  ${({ theme }) => css`
    grid-column: 2;
    position: relative;
    height: ${theme.spacing.md};
  `}
`;

/** Hour label; `$minor` labels are hidden below lg (board shows every 2h). */
export const StyledHourLabel = styled.span<{ readonly $pct: number; readonly $minor: boolean }>`
  ${({ theme, $pct, $minor }) => css`
    position: absolute;
    top: 0;
    left: ${$pct}%;
    transform: translateX(-50%);
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs']};
    color: ${theme.color.text.muted};
    white-space: nowrap;

    ${$minor &&
    css`
      display: none;

      @media (min-width: ${theme.breakpoint.lg}) {
        display: inline;
      }
    `}
  `}
`;

export const StyledWeekRows = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const StyledWeekRow = styled.li<{ readonly $today: boolean }>`
  ${rowColumns}
  ${({ theme, $today }) => css`
    position: relative;
    border-bottom: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};

    ${$today &&
    css`
      background: ${todayBand(theme)};
      border-radius: ${theme.border.radius.lg};
      border-bottom-color: transparent;
    `}
  `}
`;

export const StyledRowLabel = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    padding: ${theme.spacing.sm} ${theme.spacing.sm} ${theme.spacing.sm} ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.lg}) {
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-rows: auto auto;
      column-gap: ${theme.spacing.md};
      align-items: end;
    }
  `}
`;

export const StyledRowDayName = styled.span<{ readonly $today: boolean }>`
  ${({ theme, $today }) => css`
    grid-column: 1;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs']};
    font-weight: ${theme.typography.weight.bold};
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${$today ? clayLine(theme) : theme.color.text.secondary};
  `}
`;

export const StyledRowDayNumber = styled.span`
  ${({ theme }) => css`
    grid-column: 1;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl};
    line-height: 1.1;
    color: ${theme.color.text.primary};
  `}
`;

/** «2 citas» / «Libre» — only from lg, beside the day number. */
export const StyledRowMeta = styled.span`
  ${({ theme }) => css`
    display: none;

    @media (min-width: ${theme.breakpoint.lg}) {
      display: block;
      grid-column: 2;
      grid-row: 2;
      padding-bottom: ${theme.spacing.xxs};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.xs};
      color: ${theme.color.text.muted};
      white-space: nowrap;
    }
  `}
`;

export const StyledTrack = styled.div<{ readonly $lanes: number }>`
  ${({ theme, $lanes }) => css`
    position: relative;
    min-height: ${String(Math.max(1, $lanes) * LANE_HEIGHT_PX + 16)}px;
    padding: ${theme.spacing.sm} 0;
  `}
`;

export const StyledHourLine = styled.span<{ readonly $pct: number }>`
  ${({ theme, $pct }) => css`
    position: absolute;
    top: 0;
    bottom: 0;
    left: ${$pct}%;
    width: 1px;
    background: ${theme.isDark
      ? theme.border.color.neutral.light
      : theme.color.brand.agenda.gridLine};
    pointer-events: none;
  `}
`;

export const StyledLibranzaBand = styled.span`
  ${({ theme }) => css`
    position: absolute;
    inset: ${theme.spacing.sm} 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: ${theme.border.radius.md};
    background: ${toneSurface(theme, 'libranza')};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    letter-spacing: 0.08em;
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledNowLine = styled.span<{ readonly $pct: number }>`
  ${({ theme, $pct }) => css`
    position: absolute;
    top: 0;
    bottom: 0;
    left: ${$pct}%;
    z-index: 2;
    width: 2px;
    background: ${clayLine(theme)};
    pointer-events: none;
  `}
`;

export const StyledBlock = styled.button<{
  readonly $tone: TWeekTone;
  readonly $left: number;
  readonly $width: number;
  readonly $lane: number;
}>`
  ${({ theme, $tone, $left, $width, $lane }) => css`
    position: absolute;
    top: calc(${theme.spacing.sm} + ${String($lane * LANE_HEIGHT_PX)}px);
    left: calc(${$left}% + ${theme.spacing.xxs});
    width: calc(${$width}% - ${theme.spacing.xs});
    height: ${String(LANE_HEIGHT_PX - 4)}px;
    z-index: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: ${theme.spacing.xxs};
    min-width: 0;
    padding: 0 ${theme.spacing.xs} 0 calc(${theme.spacing.sm} + ${theme.spacing.xs});
    overflow: hidden;
    text-align: left;
    font: inherit;
    border-radius: ${theme.border.radius.md};
    border: ${theme.border.width.xs} solid
      ${$tone === 'noShow' ? theme.border.color.neutral.medium : 'transparent'};
    background: ${toneSurface(theme, $tone)};
    color: ${theme.color.text.primary};
    cursor: pointer;
    transition: transform ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &::before {
      content: '';
      position: absolute;
      top: ${theme.spacing.xs};
      bottom: ${theme.spacing.xs};
      left: ${theme.spacing.xs};
      width: 3px;
      border-radius: ${theme.border.radius.full};
      background: ${toneBar(theme, $tone)};
    }

    @media (hover: hover) and (pointer: fine) {
      &:hover {
        transform: translateY(-1px);
      }
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
      z-index: 3;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;

      &:hover {
        transform: none;
      }
    }
  `}
`;

export const StyledBlockTime = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
  `}
`;

/** Client name in the block — only from lg (tablet blocks show the time). */
export const StyledBlockClient = styled.span`
  ${({ theme }) => css`
    display: none;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    @media (min-width: ${theme.breakpoint.lg}) {
      display: block;
    }
  `}
`;

// ─── Mobile list ────────────────────────────────────────────────────────────

export const StyledWeekList = styled.ol`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: ${theme.breakpoint.md}) {
      display: none;
    }
  `}
`;

export const StyledListDay = styled.li<{ readonly $today: boolean }>`
  ${({ theme, $today }) => css`
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr);
    column-gap: ${theme.spacing.sm};
    padding: ${theme.spacing.sm};
    border-bottom: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};

    ${$today &&
    css`
      background: ${todayBand(theme)};
      border-radius: ${theme.border.radius.lg};
      border-bottom-color: transparent;
    `}
  `}
`;

export const StyledListDayLabel = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

export const StyledListChips = styled.ul`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;

export const StyledChip = styled.button<{ readonly $tone: TWeekTone }>`
  ${({ theme, $tone }) => css`
    position: relative;
    display: block;
    width: 100%;
    min-height: 28px;
    padding: ${theme.spacing.xs} ${theme.spacing.sm} ${theme.spacing.xs}
      calc(${theme.spacing.sm} + ${theme.spacing.sm});
    text-align: left;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${$tone === 'noShow' ? theme.color.text.secondary : theme.color.text.primary};
    border-radius: ${theme.border.radius.md};
    border: ${theme.border.width.xs} solid
      ${$tone === 'noShow' ? theme.border.color.neutral.medium : 'transparent'};
    background: ${toneSurface(theme, $tone)};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;

    &::before {
      content: '';
      position: absolute;
      top: ${theme.spacing.xs};
      bottom: ${theme.spacing.xs};
      left: ${theme.spacing.xs};
      width: 3px;
      border-radius: ${theme.border.radius.full};
      background: ${toneBar(theme, $tone)};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  `}
`;

export const StyledListNote = styled.span<{ readonly $libranza?: boolean }>`
  ${({ theme, $libranza = false }) => css`
    display: block;
    padding: ${theme.spacing.xs} ${theme.spacing.sm};
    border-radius: ${theme.border.radius.md};
    background: ${$libranza ? toneSurface(theme, 'libranza') : 'transparent'};
    text-align: ${$libranza ? 'center' : 'left'};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

// ─── Legend ─────────────────────────────────────────────────────────────────

export const StyledLegend = styled.ul`
  ${({ theme }) => css`
    display: none;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm} ${theme.spacing.xl};
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
    }
  `}
`;

export const StyledLegendItem = styled.li`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledLegendSwatch = styled.span<{ readonly $tone: TWeekTone }>`
  ${({ theme, $tone }) => css`
    width: 10px;
    height: 10px;
    border-radius: ${theme.border.radius.xs};
    background: ${toneBar(theme, $tone)};
  `}
`;
