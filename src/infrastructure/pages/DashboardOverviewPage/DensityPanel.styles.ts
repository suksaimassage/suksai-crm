/**
 * DensityPanel.styles.ts
 *
 * «Densidad de citas»: weekday × hour table with a 4-step warm colour scale,
 * the peak cell outlined in gold and a «Menos → Más» legend (header on md+,
 * under the grid on mobile).
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TDensityLevel } from './dashboardOverview.utils';

/** Fill + text colour of each density step (readable on both themes). */
export const densityColors = (
  theme: DefaultTheme,
  level: TDensityLevel,
): { readonly bg: string; readonly fg: string } => {
  const { color, isDark } = theme;
  switch (level) {
    case 0:
      return {
        bg: isDark ? color.background.elevated : color.neutralWarm[100],
        fg: color.text.secondary,
      };
    // Dark mode runs the scale upwards in lightness so the busiest hours glow
    // on the petrol surface instead of reading as holes (primary-900 ≈ page).
    case 1:
      return isDark
        ? { bg: color.primary[700], fg: color.brand.shell.text }
        : { bg: color.primary[200], fg: color.brand.ink[900] };
    case 2:
      return { bg: color.primary[500], fg: color.brand.ink[900] };
    case 3:
      return isDark
        ? { bg: color.primary[300], fg: color.brand.ink[900] }
        : { bg: color.primary[900], fg: color.brand.shell.text };
  }
};

export const StyledScroll = styled.div`
  min-width: 0;
  overflow-x: auto;
`;

export const StyledTable = styled.table`
  ${({ theme }) => css`
    width: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 3px;
    font-family: ${theme.typography.font.body};
    font-variant-numeric: tabular-nums;

    caption {
      text-align: left;
    }
  `}
`;

export const StyledHourCol = styled.col`
  width: 40px;

  @media (min-width: ${({ theme }) => theme.breakpoint.md}) {
    width: 48px;
  }
`;

export const StyledDayHeader = styled.th<{ readonly $today: boolean }>`
  ${({ theme, $today }) => css`
    padding: 0 0 ${theme.spacing.xs};
    font-size: ${theme.typography.size['2xs']};
    font-weight: ${$today ? theme.typography.weight.bold : theme.typography.weight.medium};
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-align: center;
    color: ${$today ? theme.color.text.primary : theme.color.text.muted};

    [data-density-label='initial'] {
      display: inline;
    }

    [data-density-label='short'] {
      display: none;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size.xs};

      [data-density-label='initial'] {
        display: none;
      }

      [data-density-label='short'] {
        display: inline;
      }
    }
  `}
`;

export const StyledHourHeader = styled.th`
  ${({ theme }) => css`
    padding: 0 ${theme.spacing.xs} 0 0;
    font-size: ${theme.typography.size['2xs']};
    font-weight: ${theme.typography.weight.regular};
    text-align: left;
    color: ${theme.color.text.muted};
    white-space: nowrap;

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size.xs};
    }
  `}
`;

export const StyledCell = styled.td<{ readonly $level: TDensityLevel; readonly $peak: boolean }>`
  ${({ theme, $level, $peak }) => {
    const { bg, fg } = densityColors(theme, $level);
    return css`
      height: 20px;
      padding: 0;
      border-radius: ${theme.border.radius.xs};
      background: ${bg};
      color: ${fg};
      font-size: ${theme.typography.size['2xs']};
      font-weight: ${theme.typography.weight.semibold};
      text-align: center;
      line-height: 1;
      ${$peak &&
      css`
        outline: 2px solid ${theme.color.brand.gold[400]};
        outline-offset: -2px;
      `}

      @media (min-width: ${theme.breakpoint.md}) {
        font-size: ${theme.typography.size.xs};
      }
    `;
  }}
`;

export const StyledLegend = styled.div<{ readonly $placement: 'header' | 'footer' }>`
  ${({ theme, $placement }) => css`
    display: ${$placement === 'header' ? 'none' : 'flex'};
    align-items: center;
    justify-content: flex-end;
    gap: ${theme.spacing.sm};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};

    @media (min-width: ${theme.breakpoint.md}) {
      display: ${$placement === 'header' ? 'flex' : 'none'};
      margin-left: auto;
    }
  `}
`;

export const StyledSwatches = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    gap: ${theme.spacing.xxs};
  `}
`;

export const StyledSwatch = styled.span<{ readonly $level: TDensityLevel }>`
  ${({ theme, $level }) => css`
    width: 16px;
    height: 12px;
    border-radius: ${theme.border.radius.xs};
    background: ${densityColors(theme, $level).bg};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
  `}
`;
