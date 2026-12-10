/**
 * DashboardKpiRow.styles.ts
 *
 * KPI cards of the Dashboard overview.
 *
 *   full layout     [icon] LABEL ……… [delta]      (≥ md, or a `$wide` card)
 *                   VALUE ………… sparkline
 *                   comparison caption
 *
 *   compact layout  LABEL                          (< md, half-width cards)
 *                   VALUE  sparkline
 *                   [delta] short caption
 *
 * Grid: 4 cards → 2 × 2 until lg, one row from lg. 3 cards → the first card
 * spans the row until lg (as in the masajista board), one row from lg.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TTrendDirection } from './dashboardOverview.utils';

export const StyledKpiGrid = styled.ul<{ readonly $count: number }>`
  ${({ theme, $count }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.md};
    margin: 0;
    padding: 0;
    list-style: none;

    ${$count === 3 &&
    css`
      > li:first-child {
        grid-column: 1 / -1;
      }
    `}

    @media (min-width: ${theme.breakpoint.lg}) {
      grid-template-columns: repeat(${$count}, minmax(0, 1fr));

      > li:first-child {
        grid-column: auto;
      }
    }
  `}
`;

const fullLayout = (theme: DefaultTheme) => css`
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'head chip'
    'value spark'
    'foot foot';
  padding: ${theme.spacing.md};

  [data-kpi-icon] {
    display: inline-grid;
  }

  [data-kpi-chip='top'] {
    display: inline-flex;
  }

  [data-kpi-chip='bottom'],
  [data-kpi-caption='short'] {
    display: none;
  }

  [data-kpi-caption='long'] {
    display: inline;
  }
`;

export const StyledKpiCard = styled.article<{
  readonly $highlight: boolean;
  readonly $wide: boolean;
}>`
  ${({ theme, $highlight, $wide }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'head head'
      'value spark'
      'foot foot';
    align-items: center;
    column-gap: ${theme.spacing.sm};
    row-gap: ${theme.spacing.xs};
    height: 100%;
    min-width: 0;
    padding: ${theme.spacing.md};
    border-radius: ${theme.border.radius.xl};
    border: ${theme.border.width.xs} solid
      ${$highlight ? theme.color.brand.ink[900] : theme.border.color.neutral.light};
    background: ${$highlight ? theme.color.brand.ink[900] : theme.color.background.card};
    color: ${$highlight ? theme.color.brand.shell.text : theme.color.text.primary};
    box-shadow: ${theme.effect.shadow.outer.xs};

    [data-kpi-icon],
    [data-kpi-chip='top'],
    [data-kpi-caption='long'] {
      display: none;
    }

    ${$wide && fullLayout(theme)}

    @media (min-width: ${theme.breakpoint.md}) {
      ${fullLayout(theme)}
    }
  `}
`;

export const StyledKpiHead = styled.div`
  ${({ theme }) => css`
    grid-area: head;
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledKpiIcon = styled.span<{ readonly $highlight: boolean }>`
  ${({ theme, $highlight }) => css`
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    border-radius: ${theme.border.radius.md};
    background: ${$highlight
      ? theme.color.brand.shell.chipBg
      : theme.isDark
        ? theme.color.background.elevated
        : theme.color.background.neutral};
    border: ${theme.border.width.xs} solid
      ${$highlight ? theme.color.brand.shell.chipBorder : theme.border.color.neutral.light};
    color: ${$highlight
      ? theme.color.brand.gold[400]
      : theme.isDark
        ? theme.color.primary[300]
        : theme.color.primary[600]};
  `}
`;

export const StyledKpiLabel = styled.h3<{ readonly $highlight: boolean }>`
  ${({ theme, $highlight }) => css`
    margin: 0;
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    /* «Completadas · semana» does not fit one line beside the delta chip at
       1440 px: wrap to a second line instead of hiding the period. */
    line-height: ${theme.typography.type.body.lineHeight.xs};
    overflow-wrap: anywhere;
    color: ${$highlight ? theme.color.brand.shell.text : theme.color.text.secondary};
  `}
`;

export const StyledKpiValue = styled.p`
  ${({ theme }) => css`
    grid-area: value;
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['3xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    white-space: nowrap;
    color: inherit;

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['4xl']};
    }
  `}
`;

export const StyledKpiSpark = styled.div`
  ${({ theme }) => css`
    grid-area: spark;
    justify-self: end;
    width: 56px;

    svg {
      display: block;
      width: 100%;
      height: auto;
    }

    @media (min-width: ${theme.breakpoint.sm}) {
      width: 80px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      width: 124px;
    }
  `}
`;

export const StyledKpiFoot = styled.div`
  ${({ theme }) => css`
    grid-area: foot;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledKpiCaption = styled.span<{ readonly $highlight: boolean }>`
  ${({ theme, $highlight }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${$highlight ? theme.color.brand.shell.textMuted : theme.color.text.muted};
  `}
`;

export const StyledKpiChipTop = styled.span`
  grid-area: chip;
  justify-self: end;
`;

const deltaColors = (
  theme: DefaultTheme,
  direction: TTrendDirection,
  highlight: boolean,
): { readonly bg: string; readonly fg: string } => {
  // On the always-dark highlighted card the chip is a light pill.
  if (highlight) return { bg: theme.color.brand.shell.text, fg: theme.color.brand.ink[900] };
  // Dark: neutral lift instead of the olive/brown intent tint; hue stays in the text.
  const zone = (lightZone: string): string =>
    theme.isDark ? theme.color.brand.gold.bg : lightZone;
  if (direction === 'up')
    return { bg: zone(theme.color.intent.successZone), fg: theme.color.text.success };
  if (direction === 'down')
    return { bg: zone(theme.color.intent.errorZone), fg: theme.color.text.error };
  return {
    bg: theme.isDark ? theme.color.background.elevated : theme.color.background.neutral,
    fg: theme.color.text.secondary,
  };
};

export const StyledDelta = styled.span<{
  readonly $direction: TTrendDirection;
  readonly $highlight: boolean;
}>`
  ${({ theme, $direction, $highlight }) => {
    const { bg, fg } = deltaColors(theme, $direction, $highlight);
    // `display` is owned by StyledKpiCard (top vs bottom chip per layout).
    return css`
      padding: ${theme.spacing.xxs} ${theme.spacing.sm};
      border-radius: ${theme.border.radius.full};
      background: ${bg};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.xs};
      font-weight: ${theme.typography.weight.semibold};
      line-height: 1.4;
      white-space: nowrap;
    `;
  }}
`;

export const StyledKpiSkeleton = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    height: 100%;
    min-height: 112px;
    padding: ${theme.spacing.md};
    border-radius: ${theme.border.radius.xl};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    background: ${theme.color.background.card};
  `}
`;
