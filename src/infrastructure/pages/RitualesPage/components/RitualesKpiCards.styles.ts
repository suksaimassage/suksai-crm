/**
 * RitualesKpiCards.styles.ts
 *
 * The strip is a size container (`rituales-kpi`) so the cards adapt to the
 * width they really get:
 *
 *   container ≥ 1100px  [icon] LABEL
 *                       [icon] value ············· subtitle
 *                       ▬▬▬▬▬▬▬▬▬▬▬▬▬▬ bar ▬▬▬▬▬▬▬▬▬▬▬▬▬▬
 *   narrower            LABEL / value / bar — no icon, no subtitle
 *
 * Grid: 2 × 2 below md, 4 in a row from md.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TCategoriaTone } from './rituales.utils';
import { cardSurface, toneAccent, warmFill } from './rituales.shared.styles';

const WIDE = '@container rituales-kpi (min-width: 1100px)';

export const StyledKpiContainer = styled.section`
  container: rituales-kpi / inline-size;
  min-width: 0;
`;

export const StyledKpiList = styled.ul`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: ${theme.spacing.md};
    }
  `}
`;

export const StyledKpiCard = styled.li`
  ${cardSurface}
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'label'
      'main'
      'bar';
    align-content: start;
    row-gap: ${theme.spacing.xs};
    min-width: 0;
    padding: ${theme.spacing.md};

    ${WIDE} {
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-areas:
        'icon label'
        'icon main'
        'bar bar';
      column-gap: ${theme.spacing.md};
      row-gap: ${theme.spacing.xs};
      padding: ${theme.spacing.md} ${theme.spacing.lg};
    }
  `}
`;

export const StyledKpiIcon = styled.span`
  ${({ theme }) => css`
    grid-area: icon;
    display: none;
    place-items: center;
    align-self: center;
    width: 36px;
    height: 36px;
    border-radius: ${theme.border.radius.md};
    background: ${warmFill(theme)};
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.jungle[700]};

    svg {
      width: 18px;
      height: 18px;
    }

    ${WIDE} {
      display: inline-grid;
    }
  `}
`;

export const StyledKpiLabel = styled.span`
  ${({ theme }) => css`
    grid-area: label;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledKpiMain = styled.div`
  ${({ theme }) => css`
    grid-area: main;
    display: flex;
    flex-direction: column;
    min-width: 0;

    ${WIDE} {
      flex-direction: row;
      align-items: baseline;
      justify-content: space-between;
      gap: ${theme.spacing.sm};
    }
  `}
`;

export const StyledKpiValue = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};
    white-space: nowrap;
    font-variant-numeric: lining-nums;
  `}
`;

/** Subtitle — only on wide cards (the narrow design drops it). */
export const StyledKpiSub = styled.span`
  ${({ theme }) => css`
    display: none;
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    ${WIDE} {
      display: inline;
    }
  `}
`;

const trackColor = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200];

export type TKpiBarTone = 'jungle' | 'gold';

export const StyledKpiBar = styled.span<{ readonly $pct: number; readonly $tone: TKpiBarTone }>`
  ${({ theme, $pct, $tone }) => css`
    grid-area: bar;
    position: relative;
    display: block;
    height: 4px;
    margin-top: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${trackColor(theme)};
    overflow: hidden;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: ${$tone === 'jungle'
        ? theme.isDark
          ? theme.color.brand.therapistAccent.d
          : theme.color.brand.jungle[700]
        : theme.color.brand.gold[400]};
      transform-origin: left center;
      transform: scaleX(${String(Math.min(Math.max($pct, 0), 100) / 100)});
      transition: transform ${theme.transition.duration.slow} ${theme.transition.timing.easeOut};
    }

    @media (prefers-reduced-motion: reduce) {
      &::after {
        transition: none;
      }
    }
  `}
`;

/** Segmented bar of the Categorías card: one segment per active category. */
export const StyledKpiSegments = styled.span`
  ${({ theme }) => css`
    grid-area: bar;
    display: flex;
    gap: ${theme.spacing.xxs};
    height: 4px;
    margin-top: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${trackColor(theme)};
    overflow: hidden;
  `}
`;

export const StyledKpiSegment = styled.span<{
  readonly $tone: TCategoriaTone;
  readonly $weight: number;
}>`
  ${({ theme, $tone, $weight }) => css`
    flex: ${String($weight)} 1 0;
    min-width: 0;
    border-radius: ${theme.border.radius.full};
    background: ${toneAccent(theme, $tone)};
  `}
`;
