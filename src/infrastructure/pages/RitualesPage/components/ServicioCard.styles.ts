/**
 * ServicioCard.styles.ts — grid card of a service: tinted category header,
 * serif name, meta chips, location line and price / actions footer.
 * No `overflow: hidden` on the card: the «…» menu floats over neighbours.
 */

import styled, { css } from 'styled-components';
import type { TCategoriaTone } from './rituales.utils';
import { cardSurface, softBorder, toneAccent, toneText, toneTint } from './rituales.shared.styles';

export const StyledCard = styled.article<{ readonly $tone: TCategoriaTone }>`
  ${cardSurface}
  ${({ theme, $tone }) => css`
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    transition: border-color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover,
    &:focus-within {
      border-color: ${toneAccent(theme, $tone)};
    }

    /* Raise the card whose menu is open above its neighbours. */
    &:has([aria-expanded='true']) {
      z-index: ${theme.zIndex.dropdown};
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

export const StyledCardHeader = styled.div<{ readonly $tone: TCategoriaTone }>`
  ${({ theme, $tone }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: start;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg}
      ${theme.border.radius['2xl'] ?? theme.border.radius.lg} 0 0;
    background: ${toneTint(theme, $tone)};
  `}
`;

export const StyledCardGlyph = styled.span<{ readonly $tone: TCategoriaTone }>`
  ${({ theme, $tone }) => css`
    display: inline-grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.card};
    color: ${toneText(theme, $tone)};
  `}
`;

export const StyledCardHeading = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
    padding-top: ${theme.spacing.xxs};
  `}
`;

export const StyledCardCode = styled.span<{ readonly $tone: TCategoriaTone }>`
  ${({ theme, $tone }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.bold};
    letter-spacing: 0.14em;
    color: ${toneText(theme, $tone)};
    white-space: nowrap;
  `}
`;

export const StyledCardCategoria = styled.span<{ readonly $tone: TCategoriaTone }>`
  ${({ theme, $tone }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    color: ${toneText(theme, $tone)};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledCardBody = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    min-width: 0;
    padding: ${theme.spacing.md};
  `}
`;

export const StyledCardName = styled.h3`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl ?? theme.typography.size.lg};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
    overflow-wrap: anywhere;
  `}
`;

export const StyledCardDesc = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  `}
`;

export const StyledCardMeta = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: flex-start;
    gap: ${theme.spacing.sm};
    padding-top: ${theme.spacing.xs};
  `}
`;

export const StyledCardTags = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.spacing.xs};
  `}
`;

export const StyledCardLocation = styled.p`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};

    svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
    }
  `}
`;

export const StyledCardFooter = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm};
    margin-top: ${theme.spacing.xs};
    padding-top: ${theme.spacing.sm};
    border-top: ${theme.border.width.xs} solid ${softBorder(theme)};
  `}
`;

export const StyledCardActions = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    margin-left: auto;
  `}
`;
