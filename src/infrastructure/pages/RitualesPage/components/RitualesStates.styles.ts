/**
 * RitualesStates.styles.ts — skeleton cards and the centred state block.
 */

import styled, { css } from 'styled-components';
import { cardSurface, warmFill } from './rituales.shared.styles';

const Q = (min: string): string => `@container rituales-results (min-width: ${min})`;

export const StyledSkeletonGrid = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};

    ${Q('520px')} {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    ${Q('760px')} {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    ${Q('1000px')} {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  `}
`;

export const StyledSkeletonCard = styled.div`
  ${cardSurface}
  min-width: 0;
  overflow: hidden;
`;

export const StyledSkeletonHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md};
    background: ${warmFill(theme)};
  `}
`;

export const StyledSkeletonBody = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md};
  `}
`;

export const StyledStateBlock = styled.div`
  ${cardSurface}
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
