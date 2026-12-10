/**
 * DirectorioHeader.styles.ts
 *
 *   ≥ md   Directorio (3 masajistas) (1 recepcionista) ····· 4 terapeutas · orden: … [▦|≡]
 *   < md   Directorio (3 masajistas) (1 recepcionista)
 */

import styled, { css } from 'styled-components';
import { focusRing, warmFill } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

export const StyledTitleRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.sm} ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledChips = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.spacing.xs};
  `}
`;

export const StyledChip = styled.span<{ readonly $variant: 'jungle' | 'neutral' }>`
  ${({ theme, $variant }) => css`
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    padding: 0 ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${$variant === 'jungle' ? theme.color.brand.therapistAccent.dBg : warmFill(theme)};
    color: ${$variant === 'jungle'
      ? `color-mix(in oklch, ${theme.color.brand.therapistAccent.d} 55%, ${theme.color.text.primary})`
      : theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
  `}
`;

export const StyledTrailing = styled.div`
  ${({ theme }) => css`
    display: none;
    align-items: center;
    gap: ${theme.spacing.md};
    margin-left: auto;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
    }
  `}
`;

export const StyledResumen = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;

export const StyledViewToggle = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    flex-shrink: 0;
    gap: ${theme.spacing.xxs};
    padding: ${theme.spacing.xxs};
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};
  `}
`;

export const StyledViewButton = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.secondary};
    cursor: pointer;

    svg {
      width: 16px;
      height: 16px;
    }

    &[aria-pressed='true'] {
      background: ${theme.isDark ? theme.color.neutral[500] : theme.color.background.card};
      color: ${theme.color.text.primary};
      box-shadow: ${theme.effect.shadow.outer.xs};
    }

    &:hover:not([aria-pressed='true']) {
      color: ${theme.color.text.primary};
    }
  `}
  ${focusRing}
`;
