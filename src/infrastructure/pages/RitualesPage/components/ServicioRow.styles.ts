/**
 * ServicioRow.styles.ts — list-view row, driven by the list container
 * (`rituales-collection`, declared in ServiciosCollection.styles):
 *
 *   ≥ 820px  [glyph] name / code · cat   [⏱ 45 min][Bono] ⌖ 1 centro   [● Activo]   40 €   [Editar][⋯]
 *   narrower [glyph] name / code · cat                                  [● Activo]
 *                    [⏱ 45 min][Bono] ⌖ 1 centro
 *                    40 €                                              [Editar][⋯]
 */

import styled, { css } from 'styled-components';
import type { TCategoriaTone } from './rituales.utils';
import { softBorder, toneText, toneTint, warmFill } from './rituales.shared.styles';

const WIDE = '@container rituales-collection (min-width: 820px)';

export const StyledRow = styled.li`
  ${({ theme }) => css`
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'glyph main estado'
      'glyph meta meta'
      '. price actions';
    align-items: center;
    column-gap: ${theme.spacing.md};
    row-gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md};

    & + & {
      border-top: ${theme.border.width.xs} solid ${softBorder(theme)};
    }

    &:hover {
      background: ${warmFill(theme)};
    }

    &:has([aria-expanded='true']) {
      z-index: ${theme.zIndex.dropdown};
    }

    ${WIDE} {
      grid-template-columns:
        auto minmax(0, 1.4fr) minmax(0, 1.6fr)
        auto minmax(80px, auto) auto;
      grid-template-areas: 'glyph main meta estado price actions';
      padding: ${theme.spacing.sm} ${theme.spacing.md};
    }
  `}
`;

export const StyledRowGlyph = styled.span<{ readonly $tone: TCategoriaTone }>`
  ${({ theme, $tone }) => css`
    grid-area: glyph;
    align-self: start;
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: ${theme.border.radius.full};
    background: ${toneTint(theme, $tone)};
    color: ${toneText(theme, $tone)};

    ${WIDE} {
      align-self: center;
    }
  `}
`;

export const StyledRowMain = styled.div`
  ${({ theme }) => css`
    grid-area: main;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
  `}
`;

export const StyledRowName = styled.h3`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.lg ?? theme.typography.size.md};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
    overflow-wrap: anywhere;
  `}
`;

export const StyledRowCode = styled.span<{ readonly $tone: TCategoriaTone }>`
  ${({ theme, $tone }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    color: ${toneText(theme, $tone)};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledRowMeta = styled.div`
  ${({ theme }) => css`
    grid-area: meta;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.xs} ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledRowLocation = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;

    svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
    }
  `}
`;

export const StyledRowEstado = styled.div`
  grid-area: estado;
  justify-self: end;

  ${WIDE} {
    justify-self: start;
  }
`;

export const StyledRowPrice = styled.div`
  grid-area: price;
  min-width: 0;

  ${WIDE} {
    justify-self: end;
  }
`;

export const StyledRowActions = styled.div`
  ${({ theme }) => css`
    grid-area: actions;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: ${theme.spacing.sm};
  `}
`;
