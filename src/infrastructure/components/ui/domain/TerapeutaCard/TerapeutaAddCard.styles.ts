/**
 * TerapeutaAddCard.styles.ts — «Sumar una nueva mano» band under the grid.
 *
 *   ≥ md   [(+)] Sumar una nueva mano                      [ Nuevo terapeuta ]
 *               Da de alta a un nuevo terapeuta y…
 *   < md   [(+)] Sumar una nueva mano / description         (whole band clickable)
 *
 * The whole band is ONE button (single tab stop); the round «+» and the pill
 * are visual affordances only.
 */

import styled, { css } from 'styled-components';
import {
  controlBorder,
  focusRing,
  reducedMotion,
  solidFill,
  solidText,
  softBorder,
  warmFill,
} from './terapeuta.theme';

export const StyledAddBand = styled.button`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: ${theme.spacing.md};
    width: 100%;
    padding: ${theme.spacing.md};
    border: ${theme.border.width.xs} solid ${softBorder(theme)};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
    background: ${warmFill(theme)};
    color: ${theme.color.text.primary};
    text-align: left;
    cursor: pointer;
    transition: border-color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover {
      border-color: ${controlBorder(theme)};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: auto minmax(0, 1fr) auto;
      padding: ${theme.spacing.md} ${theme.spacing.lg};
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledAddCircle = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    svg {
      width: 18px;
      height: 18px;
    }
  `}
`;

export const StyledAddText = styled.span`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
  `}
`;

export const StyledAddTitle = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.lg};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledAddDescription = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

/** Visual pill (not a separate control) — hidden below md. */
export const StyledAddPill = styled.span`
  ${({ theme }) => css`
    display: none;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    padding: 0 ${theme.spacing.xl};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
    transition:
      background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut},
      color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    button:hover > & {
      border-color: transparent;
      background: ${solidFill(theme)};
      color: ${solidText(theme)};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      display: inline-flex;
    }
  `}
  ${reducedMotion}
`;
