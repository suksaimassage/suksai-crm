/**
 * ClientesStates.styles.ts — skeleton rows and centred state blocks of the list card.
 */

import styled, { css } from 'styled-components';

export const StyledSkeletonList = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    padding: ${theme.spacing.sm} ${theme.spacing.lg};
  `}
`;

export const StyledSkeletonRow = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(0, 0.5fr);
    align-items: center;
    gap: ${theme.spacing.md};
    padding: ${theme.spacing.md} 0;

    & + & {
      border-top: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    }
  `}
`;

export const StyledSkeletonText = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
  `}
`;

export const StyledStateBlock = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing['2xl']} ${theme.spacing.lg};
    text-align: center;
  `}
`;

export const StyledStateTitle = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledStateText = styled.p`
  ${({ theme }) => css`
    max-width: 420px;
    margin: 0 0 ${theme.spacing.sm};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;
