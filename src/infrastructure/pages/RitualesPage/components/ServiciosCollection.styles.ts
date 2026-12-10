/**
 * ServiciosCollection.styles.ts
 *
 * Size container `rituales-collection`. Grid columns by the container width:
 *   < 520px → 1 · 520–759 → 2 · 760–999 → 3 · ≥ 1000 → 4
 * (1440 with the rail docked ≈ 1100px → 4; 768 tablet ≈ 720px → 2; 375 → 1).
 *
 * «Crear nuevo masaje» tile: a tall dashed card in its own cell when the grid
 * has 4 columns; below that it spans the full row as a horizontal strip.
 */

import styled, { css } from 'styled-components';
import type { TRitualesView } from '../useRitualesListState';
import {
  cardSurface,
  controlBorder,
  focusRing,
  reducedMotion,
  warmFill,
  warmFillHover,
} from './rituales.shared.styles';

const Q = (min: string): string => `@container rituales-collection (min-width: ${min})`;

export const StyledCollection = styled.div`
  ${({ theme }) => css`
    container: rituales-collection / inline-size;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledGrid = styled.ul`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};
    margin: 0;
    padding: 0;
    list-style: none;

    ${Q('520px')} {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    ${Q('760px')} {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    ${Q('1000px')} {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  `}
`;

export const StyledGridItem = styled.li<{ readonly $wideOnNarrow?: boolean }>`
  display: flex;
  min-width: 0;

  > * {
    flex: 1 1 auto;
  }

  ${({ $wideOnNarrow = false }) =>
    $wideOnNarrow &&
    css`
      grid-column: 1 / -1;

      ${Q('1000px')} {
        grid-column: auto;
      }
    `}
`;

export const StyledList = styled.ul`
  ${cardSurface}
  margin: 0;
  padding: 0;
  list-style: none;
  min-width: 0;
`;

export const StyledCreateTile = styled.button<{ readonly $view: TRitualesView }>`
  ${({ theme, $view }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.md};
    width: 100%;
    min-height: 96px;
    padding: ${theme.spacing.md} ${theme.spacing.lg};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
    border: ${theme.border.width.sm} dashed ${controlBorder(theme)};
    /* dark: the complementos band is already the elevated surface */
    background: ${theme.isDark ? theme.color.background.card : warmFill(theme)};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    text-align: left;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover {
      background: ${warmFillHover(theme)};
    }

    ${$view === 'cuadricula' &&
    css`
      ${Q('1000px')} {
        flex-direction: column;
        justify-content: center;
        min-height: 100%;
        text-align: center;
      }
    `}
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledCreateIcon = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};

    svg {
      width: 18px;
      height: 18px;
    }
  `}
`;

export const StyledCreateTitle = styled.span`
  ${({ theme }) => css`
    display: block;
    font-size: ${theme.typography.size.md};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledCreateText = styled.span`
  ${({ theme }) => css`
    display: block;
    margin-top: ${theme.spacing.xxs};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;
