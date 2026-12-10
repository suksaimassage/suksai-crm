/**
 * RitualesHeader.styles.ts
 *
 *   ≥ md   [eyebrow / «Masajes & servicios.» / subtitle]        [+ Nuevo masaje]
 *   < md   eyebrow / title / subtitle / [ + Nuevo masaje (full width) ]
 */

import styled, { css } from 'styled-components';

export const StyledHeader = styled.header`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.md}) {
      flex-direction: row;
      align-items: flex-end;
      justify-content: space-between;
      gap: ${theme.spacing.lg};
    }
  `}
`;

export const StyledTitleBlock = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledEyebrow = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${theme.isDark ? theme.color.text.secondary : theme.color.brand.jungle[700]};
  `}
`;

export const StyledTitle = styled.h1`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['3xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['4xl']};
    }
  `}
`;

export const StyledDescription = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledActions = styled.div`
  ${({ theme }) => css`
    display: flex;

    > * {
      flex: 1 1 auto;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      flex-shrink: 0;

      > * {
        flex: 0 0 auto;
      }
    }
  `}
`;
