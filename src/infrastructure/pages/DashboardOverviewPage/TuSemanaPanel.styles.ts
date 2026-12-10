/**
 * TuSemanaPanel.styles.ts — four serif figures (2 × 2 on mobile, one row from md).
 */

import styled, { css } from 'styled-components';

export const StyledStats = styled.dl`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.lg} ${theme.spacing.md};
    margin: 0;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  `}
`;

export const StyledStat = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column-reverse;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledStatLabel = styled.dt`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

export const StyledStatValue = styled.dd`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['3xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;
