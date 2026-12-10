/**
 * SalaViewToggle.styles.ts — warm pill track with three equal segments; the
 * pressed one takes the solid (jungle / gold) fill.
 */

import styled, { css } from 'styled-components';
import {
  focusRing,
  reducedMotion,
  solidFill,
  solidText,
  warmFill,
  warmFillHover,
} from './centros.shared.styles';

export const StyledViewToggle = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: ${theme.spacing.xxs};
    flex-shrink: 0;
    width: 100%;
    padding: ${theme.spacing.xxs};
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};

    @media (min-width: ${theme.breakpoint.md}) {
      width: auto;
      min-width: 260px;
    }
  `}
`;

export const StyledViewToggleButton = styled.button`
  ${({ theme }) => css`
    min-height: 36px;
    padding: 0 ${theme.spacing.md};
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover:not([aria-pressed='true']) {
      background: ${warmFillHover(theme)};
    }

    &[aria-pressed='true'] {
      background: ${solidFill(theme)};
      color: ${solidText(theme)};
      font-weight: ${theme.typography.weight.semibold};
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;
