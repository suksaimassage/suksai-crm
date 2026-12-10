/**
 * ClientesKpiCards.styles.ts
 *
 * The strip is a size container (`clientes-kpi`) so the cards adapt to the
 * width they really get — the docked detail panel narrows the column at xl:
 *
 *   container ≥ 1100px  [icon] LABEL
 *                       [icon] value ··········· subtitle
 *                       ▬▬▬▬▬▬▬▬▬▬▬▬▬▬ bar ▬▬▬▬▬▬▬▬▬▬▬▬▬▬
 *   narrower           LABEL / value / (short subtitle) / bar — no icon
 *
 * Grid: 2 × 2 below md, 4 in a row from md.
 */

import styled, { css } from 'styled-components';
import { cardSurface, warmFill } from './clientes.shared.styles';

const WIDE = '@container clientes-kpi (min-width: 1100px)';

export const StyledKpiContainer = styled.section`
  container: clientes-kpi / inline-size;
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
      row-gap: ${theme.spacing.sm};
      padding: ${theme.spacing.md} ${theme.spacing.lg};
    }
  `}
`;

export const StyledKpiIcon = styled.span`
  ${({ theme }) => css`
    grid-area: icon;
    display: none;
    place-items: center;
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
  `}
`;

const subText = css`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

/** Long subtitle — only on wide cards. */
export const StyledKpiSub = styled.span`
  ${subText}
  display: none;

  ${WIDE} {
    display: inline;
  }
`;

/** Short subtitle (gasto «por cliente») — only on narrow cards. */
export const StyledKpiSubShort = styled.span`
  ${subText}

  ${WIDE} {
    display: none;
  }
`;

export type TKpiBarTone = 'lotus' | 'gold';

export const StyledKpiBar = styled.span<{ readonly $pct: number; readonly $tone: TKpiBarTone }>`
  ${({ theme, $pct, $tone }) => css`
    grid-area: bar;
    position: relative;
    display: block;
    height: 4px;
    margin-top: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
    overflow: hidden;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: ${$tone === 'lotus'
        ? theme.color.brand.therapistAccent.b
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
