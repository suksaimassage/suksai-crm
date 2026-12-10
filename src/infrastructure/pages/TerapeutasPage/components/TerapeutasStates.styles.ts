/**
 * TerapeutasStates.styles.ts — centred empty / error box of the Directorio.
 */

import styled, { css } from 'styled-components';
import {
  cardSurface,
  eyebrowText,
  warmFill,
} from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

export const StyledStateBox = styled.div`
  ${cardSurface}
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.xl} ${theme.spacing.md};
    text-align: center;
  `}
`;

export const StyledStateIcon = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};
    color: ${eyebrowText(theme)};

    svg {
      width: 24px;
      height: 24px;
    }
  `}
`;

export const StyledStateTitle = styled.h3`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledStateDescription = styled.p`
  ${({ theme }) => css`
    margin: 0 0 ${theme.spacing.xs};
    max-width: 42ch;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;
