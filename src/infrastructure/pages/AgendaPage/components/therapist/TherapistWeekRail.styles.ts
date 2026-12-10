/**
 * TherapistWeekRail.styles.ts — «Horas en sala» bar chart of «Mi semana».
 *
 * One vertical bar per weekday, height proportional to the busiest day; today
 * is drawn in the dark accent, the rest in a warm neutral; a day with no
 * minutes shows a hairline. Bars grow with `transform: scaleY` (only transform
 * is animated; disabled under prefers-reduced-motion).
 */

import styled, { css, keyframes } from 'styled-components';

const CHART_HEIGHT_PX = 100;

const grow = keyframes`
  from { transform: scaleY(0); }
  to   { transform: scaleY(1); }
`;

export const StyledBars = styled.ol`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;

export const StyledBarItem = styled.li`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledBarSlot = styled.span`
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  height: ${String(CHART_HEIGHT_PX)}px;
`;

export const StyledBar = styled.span<{ readonly $pct: number; readonly $today: boolean }>`
  ${({ theme, $pct, $today }) => css`
    display: block;
    width: min(100%, 24px);
    height: ${$pct > 0 ? `${String(Math.max(4, $pct))}%` : '2px'};
    border-radius: ${$pct > 0 ? theme.border.radius.sm : theme.border.radius.full};
    background: ${$today
      ? theme.isDark
        ? theme.color.brand.gold[400]
        : theme.color.brand.ink[900]
      : theme.isDark
        ? theme.border.color.neutral.medium // warm brown reads muddy on petrol
        : theme.color.neutralWarm[300]};
    transform-origin: bottom;
    animation: ${grow} ${theme.transition.duration.slow} ${theme.transition.timing.easeOut} both;

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  `}
`;

export const StyledBarDay = styled.span<{ readonly $today: boolean }>`
  ${({ theme, $today }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${$today ? theme.typography.weight.bold : theme.typography.weight.regular};
    color: ${$today ? theme.color.text.primary : theme.color.text.muted};
  `}
`;
