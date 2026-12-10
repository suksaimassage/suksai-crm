/**
 * CentrosKPIStrip.styles.ts
 *
 * The strip is a size container (`centros-kpi`) so the cards adapt to the
 * width they really get:
 *
 *   container ≥ 1000px  [icon] LABEL
 *                       [icon] value ··········· subtitle
 *                       ▬▬▬▬▬▬▬▬▬▬▬▬▬ bar ▬▬▬▬▬▬▬▬▬▬▬▬▬
 *   narrower           LABEL / value / bar — no icon, no subtitle
 *
 * Grid: 2 × 2 below md, 4 in a row from md.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import { cardSurface, warmFill } from './centros.shared.styles';

const WIDE = '@container centros-kpi (min-width: 1000px)';

export const StyledKpiContainer = styled.section`
  container: centros-kpi / inline-size;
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
      padding: ${theme.spacing.md} ${theme.spacing.md} ${theme.spacing.sm};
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
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
    /* Phones: two-up cards are too narrow for one line — wrap, never clip. */
    overflow-wrap: anywhere;

    @media (min-width: ${theme.breakpoint.md}) {
      letter-spacing: 0.12em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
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

export const StyledKpiBarSlot = styled.span`
  ${({ theme }) => css`
    grid-area: bar;
    display: block;
    margin-top: ${theme.spacing.xs};
  `}
`;

export const StyledSegments = styled.span`
  display: flex;
  gap: ${({ theme }) => theme.spacing.xxs};
`;

/** Round-robin identity colour of each centre in the «Salas totales» bar. */
const segmentColor = (theme: DefaultTheme, index: number): string => {
  const accent = theme.color.brand.therapistAccent;
  const palette = [accent.e, accent.f, accent.a, accent.b, accent.c, accent.d];
  if (index < 0)
    return theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200];
  return palette[index % palette.length] ?? accent.e;
};

export const StyledSegment = styled.span<{ readonly $weight: number; readonly $index: number }>`
  ${({ theme, $weight, $index }) => css`
    flex: ${String($weight)} 1 0;
    height: 4px;
    border-radius: ${theme.border.radius.full};
    background: ${segmentColor(theme, $index)};
  `}
`;
