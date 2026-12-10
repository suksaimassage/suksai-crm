/**
 * ClientesRelevantesPanel.styles.ts
 *
 *   rank [avatar] Name ……………………………… 1160 €
 *               15 visitas · Próx. 25 dic   ━━━━━━  (share of the top LTV)
 *
 * One column on mobile and desktop (narrow third column); two columns on
 * tablet (md–xl), where a sixth row completes the grid.
 */

import styled, { css } from 'styled-components';

export const StyledClientList = styled.ol`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    column-gap: ${theme.spacing.xl};
    margin: 0;
    padding: 0;
    list-style: none;

    > li {
      border-top: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    }

    > li:nth-child(n + 6) {
      display: none;
    }

    @media (min-width: ${theme.breakpoint.md}) and (max-width: calc(${theme.breakpoint.xl} - 1px)) {
      grid-template-columns: repeat(2, minmax(0, 1fr));

      > li:nth-child(6) {
        display: block;
      }
    }
  `}
`;

export const StyledClientRow = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: 16px auto minmax(0, 1fr) auto;
    align-items: center;
    column-gap: ${theme.spacing.sm};
    padding: ${theme.spacing.sm} 0;
  `}
`;

export const StyledRank = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.muted};
    text-align: center;
  `}
`;

export const StyledClientInfo = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledClientName = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledClientMeta = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledLtv = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: ${theme.spacing.xs};
    width: 80px;
  `}
`;

export const StyledLtvValue = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.lg};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.primary};
    white-space: nowrap;
  `}
`;
