/**
 * CategoryRail.styles.ts
 *
 *   ≥ lg   side card: CATEGORÍAS DE LA CARTA / rows (dot · name · count, bar) / RESUMEN
 *   < lg   [Todos 4] [Masaje tailandés 2] [Aromaterapia 0] … horizontal chip scroller;
 *          title visually hidden, bars / dots / resumen hidden.
 */

import styled, { css } from 'styled-components';
import type { TCategoriaTone } from './rituales.utils';
import {
  cardSurface,
  controlBorder,
  focusRing,
  reducedMotion,
  softBorder,
  solidFill,
  solidText,
  toneAccent,
  warmFill,
  warmFillHover,
} from './rituales.shared.styles';

const RAIL = (min: string): string => `@media (min-width: ${min})`;

export const StyledRail = styled.aside`
  ${({ theme }) => css`
    min-width: 0;

    ${RAIL(theme.breakpoint.lg)} {
      ${cardSurface}
      position: sticky;
      top: ${theme.spacing.md};
      display: flex;
      flex-direction: column;
      gap: ${theme.spacing.lg};
      padding: ${theme.spacing.lg} ${theme.spacing.md};
    }
  `}
`;

const visuallyHidden = css`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

const sectionLabel = css`
  ${({ theme }) => css`
    margin: 0;
    padding: 0 ${theme.spacing.sm};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledRailTitle = styled.h2`
  ${visuallyHidden}

  ${({ theme }) => css`
    ${RAIL(theme.breakpoint.lg)} {
      position: static;
      width: auto;
      height: auto;
      margin: 0;
      overflow: visible;
      clip: auto;
      white-space: normal;
      ${sectionLabel}
    }
  `}
`;

export const StyledRailList = styled.div`
  ${({ theme }) => css`
    display: flex;
    gap: ${theme.spacing.sm};
    min-width: 0;
    overflow-x: auto;
    scroll-behavior: smooth;
    scrollbar-width: none;
    /* room for the focus ring of the first / last chip */
    padding: ${theme.spacing.xxs};

    &::-webkit-scrollbar {
      display: none;
    }

    @media (prefers-reduced-motion: reduce) {
      scroll-behavior: auto;
    }

    ${RAIL(theme.breakpoint.lg)} {
      flex-direction: column;
      gap: ${theme.spacing.xs};
      overflow: visible;
      padding: 0;
    }
  `}
`;

export const StyledRailItem = styled.button<{ readonly $empty: boolean }>`
  ${({ theme, $empty }) => css`
    /* Containing block for the visually-hidden count: without it the absolute
       sr-only span escapes the chip row's overflow clip and widens the page. */
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    flex-shrink: 0;
    min-height: 40px;
    padding: 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${$empty ? theme.color.text.secondary : theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    text-align: left;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover:not([aria-pressed='true']) {
      background: ${warmFillHover(theme)};
    }

    &[aria-pressed='true'] {
      border-color: transparent;
      background: ${solidFill(theme)};
      color: ${solidText(theme)};
      font-weight: ${theme.typography.weight.semibold};
    }

    ${RAIL(theme.breakpoint.lg)} {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas:
        'dot label count'
        'bar bar bar';
      row-gap: ${theme.spacing.sm};
      column-gap: ${theme.spacing.sm};
      width: 100%;
      min-height: 0;
      padding: ${theme.spacing.sm} ${theme.spacing.sm} ${theme.spacing.sm};
      border: none;
      border-radius: ${theme.border.radius.lg};
      background: transparent;
      white-space: normal;

      &:hover:not([aria-pressed='true']) {
        background: ${warmFill(theme)};
      }

      &[aria-pressed='true'] {
        background: ${warmFill(theme)};
        color: ${theme.color.text.primary};
      }
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledRailDot = styled.span<{
  readonly $tone: TCategoriaTone;
  readonly $empty: boolean;
}>`
  ${({ theme, $tone, $empty }) => css`
    display: none;
    grid-area: dot;
    width: 7px;
    height: 7px;
    border-radius: ${theme.border.radius.full};
    background: ${$empty ? theme.color.neutralWarm[400] : toneAccent(theme, $tone)};

    ${RAIL(theme.breakpoint.lg)} {
      display: block;
    }
  `}
`;

export const StyledRailLabel = styled.span`
  grid-area: label;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledRailCount = styled.span`
  ${({ theme }) => css`
    grid-area: count;
    font-size: ${theme.typography.size.xs};
    font-variant-numeric: tabular-nums;
    color: inherit;
    opacity: 0.8;
  `}
`;

export const StyledRailBar = styled.span<{ readonly $tone: TCategoriaTone; readonly $pct: number }>`
  ${({ theme, $tone, $pct }) => css`
    display: none;
    grid-area: bar;
    position: relative;
    height: 3px;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
    overflow: hidden;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: ${toneAccent(theme, $tone)};
      transform-origin: left center;
      transform: scaleX(${String(Math.min(Math.max($pct, 0), 100) / 100)});
      transition: transform ${theme.transition.duration.slow} ${theme.transition.timing.easeOut};
    }

    @media (prefers-reduced-motion: reduce) {
      &::after {
        transition: none;
      }
    }

    ${RAIL(theme.breakpoint.lg)} {
      display: block;
    }
  `}
`;

// ── Resumen ─────────────────────────────────────────────────────────────────

export const StyledSummary = styled.section`
  ${({ theme }) => css`
    display: none;

    ${RAIL(theme.breakpoint.lg)} {
      display: flex;
      flex-direction: column;
      gap: ${theme.spacing.sm};
      padding-top: ${theme.spacing.md};
      border-top: ${theme.border.width.xs} solid ${softBorder(theme)};
    }
  `}
`;

export const StyledSummaryTitle = styled.h3`
  ${sectionLabel}
`;

export const StyledSummaryList = styled.dl`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: 0 ${theme.spacing.sm};
  `}
`;

export const StyledSummaryRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: ${theme.spacing.sm};

    dt {
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      color: ${theme.color.text.secondary};
    }

    dd {
      margin: 0;
      font-family: ${theme.typography.font.display};
      font-size: ${theme.typography.size.lg ?? theme.typography.size.md};
      font-weight: ${theme.typography.weight.medium};
      color: ${theme.color.text.primary};
      white-space: nowrap;
    }
  `}
`;
