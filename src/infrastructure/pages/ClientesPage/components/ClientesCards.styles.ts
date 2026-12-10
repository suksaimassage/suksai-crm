/**
 * ClientesCards.styles.ts — client cards.
 *
 *   variant `rows` (mobile list)  one column, rows divided by hairlines inside the list card
 *   variant `grid` (grid view)    auto-fill columns of standalone cards (min 260px)
 *
 *   [avatar]  Name                         [Badge]
 *             Frecuencia · Servicio    📅 Hoy 17:30 | hace 2 días
 */

import styled, { css } from 'styled-components';
import { focusRing } from './clientes.shared.styles';

export type TCardsVariant = 'rows' | 'grid';

export const StyledCardList = styled.ul<{ readonly $variant: TCardsVariant }>`
  ${({ theme, $variant }) => css`
    margin: 0;
    padding: 0;
    list-style: none;

    ${$variant === 'grid'
      ? css`
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
          gap: ${theme.spacing.md};
          padding: ${theme.spacing.md};
        `
      : css`
          display: flex;
          flex-direction: column;
          padding: 0 ${theme.spacing.md};

          > li + li {
            border-top: ${theme.border.width.xs} solid
              ${theme.isDark ? theme.border.color.neutral.light : theme.border.color.neutral.light};
          }
        `}
  `}
`;

export const StyledCardItem = styled.li`
  min-width: 0;
`;

export const StyledCardButton = styled.button<{ readonly $variant: TCardsVariant }>`
  ${({ theme, $variant }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'avatar name badge'
      'avatar meta when';
    align-items: center;
    column-gap: ${theme.spacing.md};
    row-gap: ${theme.spacing.xxs};
    width: 100%;
    min-height: 72px;
    padding: ${theme.spacing.md} ${theme.spacing.xs};
    border: none;
    background: transparent;
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    text-align: left;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    ${$variant === 'grid' &&
    css`
      height: 100%;
      padding: ${theme.spacing.md};
      border: ${theme.border.width.xs} solid
        ${theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light};
      border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
      background: ${theme.color.background.card};
    `}

    &:hover {
      background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[50]};
    }

    &[data-selected='true'] {
      background: ${theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold.bgNow};
      box-shadow: inset ${theme.border.width.md} 0 0 ${theme.color.brand.gold[400]};
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
  ${focusRing}
`;

export const StyledCardAvatar = styled.span`
  grid-area: avatar;
  display: inline-flex;
`;

export const StyledCardName = styled.span`
  ${({ theme }) => css`
    grid-area: name;
    min-width: 0;
    font-size: ${theme.typography.size.md};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledCardMeta = styled.span`
  ${({ theme }) => css`
    grid-area: meta;
    min-width: 0;
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledCardBadge = styled.span`
  grid-area: badge;
  justify-self: end;
`;

export const StyledCardWhen = styled.span`
  ${({ theme }) => css`
    grid-area: when;
    justify-self: end;
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;
