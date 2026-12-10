/**
 * ComplementosSection.styles.ts — tinted band holding the complement cards.
 * Light: warm neutral band, white cards. Dark: the band sits one step above
 * the page (elevated) while the cards keep the card surface.
 */

import styled, { css } from 'styled-components';

export const StyledComplementos = styled.section`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
    padding: ${theme.spacing.md};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};

    @media (min-width: ${theme.breakpoint.md}) {
      padding: ${theme.spacing.lg} ${theme.spacing.md};
    }
  `}
`;

export const StyledComplementosHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
  `}
`;

export const StyledComplementosTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl'] ?? theme.typography.size.lg};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledComplementosSubtitle = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledComplementosEmpty = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;
