/**
 * SalaScheduleView.styles.ts
 *
 * Desktop grid (explicit rows so the now-line overlay can span them):
 *   row 1        [ (empty) | 10:00  11:00 … 21:00 ]
 *   row 2…N+1    [ 01 Sala Loto 0/23 | ▮▮▮▮▮▮▮▮▮▮▮▮ ]
 *   overlay      column 2, rows 2…N+1 — vertical line at `$fraction`,
 *                «Ahora · HH:MM» label below the last row.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import { hairline, serifTitle } from './centros.shared.styles';

const LABEL_COLUMN = '180px';

const nowColor = (theme: DefaultTheme): string => theme.color.brand.clay[500];

const pct = (fraction: number): string => `${String(Math.min(Math.max(fraction, 0), 1) * 100)}%`;

export const StyledScheduleWrapper = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledSchedule = styled.div<{ readonly $withNowLabel: boolean }>`
  ${({ theme, $withNowLabel }) => css`
    position: relative;
    display: grid;
    grid-template-columns: ${LABEL_COLUMN} minmax(0, 1fr);
    column-gap: ${theme.spacing.md};
    row-gap: 0;
    padding-bottom: ${$withNowLabel ? theme.spacing.xl : '0'};
  `}
`;

export const StyledAxis = styled.div`
  ${({ theme }) => css`
    grid-column: 2;
    grid-row: 1;
    position: relative;
    height: ${theme.spacing.lg};
  `}
`;

/** Time label positioned on the axis; first/last stay inside the track. */
export const StyledAxisLabel = styled.span<{ readonly $fraction: number }>`
  ${({ theme, $fraction }) => css`
    position: absolute;
    top: 0;
    left: ${pct($fraction)};
    transform: translateX(${$fraction <= 0 ? '0' : $fraction >= 1 ? '-100%' : '-50%'});
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  `}
`;

export const StyledRowLabel = styled.div<{ readonly $row: number }>`
  ${({ theme, $row }) => css`
    grid-column: 1;
    grid-row: ${String($row)};
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    padding: ${theme.spacing.sm} 0;
    border-bottom: ${theme.border.width.xs} solid ${hairline(theme)};
  `}
`;

export const StyledRowText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledRowName = styled.span`
  ${serifTitle}
  ${({ theme }) => css`
    flex: 1 1 auto;
    min-width: 0;
    font-size: ${theme.typography.size.md};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledRowCount = styled.span`
  ${({ theme }) => css`
    flex-shrink: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  `}
`;

export const StyledTrackCell = styled.div<{ readonly $row: number }>`
  ${({ theme, $row }) => css`
    grid-column: 2;
    grid-row: ${String($row)};
    display: flex;
    align-items: center;
    min-width: 0;
    padding: ${theme.spacing.sm} 0;
    border-bottom: ${theme.border.width.xs} solid ${hairline(theme)};
  `}
`;

export const StyledNowOverlay = styled.div<{ readonly $rowEnd: number }>`
  grid-column: 2;
  grid-row: 2 / ${({ $rowEnd }) => String($rowEnd)};
  position: relative;
  pointer-events: none;
`;

export const StyledNowLine = styled.span<{ readonly $fraction: number }>`
  ${({ theme, $fraction }) => css`
    position: absolute;
    top: 0;
    bottom: 0;
    left: ${pct($fraction)};
    width: 2px;
    transform: translateX(-50%);
    background: ${nowColor(theme)};
    pointer-events: none;

    &::before {
      content: '';
      position: absolute;
      top: -${theme.spacing.xxs};
      left: 50%;
      width: 8px;
      height: 8px;
      border-radius: ${theme.border.radius.full};
      background: ${nowColor(theme)};
      transform: translate(-50%, -50%);
    }
  `}
`;

export const StyledNowLabel = styled.span<{ readonly $fraction: number }>`
  ${({ theme, $fraction }) => css`
    position: absolute;
    top: calc(100% + ${theme.spacing.xs});
    left: ${pct($fraction)};
    transform: translateX(-50%);
    color: ${theme.isDark ? theme.color.brand.clay[500] : theme.color.brand.clay[600]};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
  `}
`;

// ── Mobile blocks ────────────────────────────────────────────────────────────

export const StyledMobileBlock = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    border: ${theme.border.width.xs} solid ${hairline(theme)};
    border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
    background: ${theme.color.background.card};
  `}
`;

export const StyledMobileHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledMobileTrack = styled.div`
  position: relative;
  display: flex;
`;

export const StyledMobileAxis = styled.div`
  ${({ theme }) => css`
    position: relative;
    height: ${theme.spacing.md};
  `}
`;
