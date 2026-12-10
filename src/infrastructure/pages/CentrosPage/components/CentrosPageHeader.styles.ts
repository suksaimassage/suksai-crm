/**
 * CentrosPageHeader.styles.ts
 *
 *   ≥ md   [eyebrow / «Centros & salas.» / description]      [+ Nuevo centro]
 *   < md   eyebrow / title / description / [ + Nuevo centro (full width) ]
 */

import styled, { css } from 'styled-components';
import { eyebrowText, serifTitle, warmFill } from './centros.shared.styles';

export const StyledPageHeader = styled.header`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.md}) {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: ${theme.spacing.lg};
    }
  `}
`;

export const StyledPageMeta = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledEyebrow = styled.p`
  ${eyebrowText}
  color: ${({ theme }) =>
    theme.isDark ? theme.color.text.secondary : theme.color.brand.jungle[700]};
`;

export const StyledH1 = styled.h1`
  ${serifTitle}
  ${({ theme }) => css`
    font-size: ${theme.typography.size['3xl']};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['4xl']};
    }
  `}
`;

export const StyledPageDescription = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledPageActions = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-shrink: 0;

    > * {
      flex: 1 1 auto;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      > * {
        flex: 0 0 auto;
      }
    }
  `}
`;

export const StyledReadOnlyChip = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.xs};
    min-height: 36px;
    padding: 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    background: ${theme.isDark ? warmFill(theme) : theme.color.background.card};
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;

    svg {
      width: 14px;
      height: 14px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      align-self: flex-start;
    }
  `}
`;
