/**
 * CenterList.styles.ts
 *
 *   ≥ xl   left column: stacked centre cards, «+ Añadir centro», network summary
 *   md–xl  full width above the detail: cards in 2 columns, no summary
 *   < md   stacked cards, no summary
 *
 * Selected card: gold border + gold tint, dark glyph tile.
 */

import styled, { css } from 'styled-components';
import {
  cardSurface,
  focusRing,
  hairline,
  reducedMotion,
  serifTitle,
  warmFill,
} from './centros.shared.styles';

export const StyledListCard = styled.section`
  ${cardSurface}
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
    padding: ${theme.spacing.md};
  `}
`;

export const StyledListHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
  `}
`;

export const StyledListTitle = styled.h2`
  ${serifTitle}
  font-size: ${({ theme }) => theme.typography.size.xl};
`;

export const StyledEmptyList = styled.p`
  ${({ theme }) => css`
    margin: 0;
    padding: ${theme.spacing.lg} ${theme.spacing.md};
    border-radius: ${theme.border.radius.lg};
    background: ${warmFill(theme)};
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    text-align: center;
  `}
`;

export const StyledCenterItems = styled.ul`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: minmax(0, 1fr);
    }
  `}
`;

export const StyledCenterGlyph = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    border-radius: ${theme.border.radius.md};
    background: ${warmFill(theme)};
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.jungle[700]};

    svg {
      width: 18px;
      height: 18px;
    }
  `}
`;

export const StyledCenterCard = styled.button<{ readonly $inactive: boolean }>`
  ${({ theme, $inactive }) => css`
    /* Anchors the visually-hidden occupancy text. */
    position: relative;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    width: 100%;
    height: 100%;
    padding: ${theme.spacing.md};
    border: ${theme.border.width.xs} solid ${hairline(theme)};
    border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    text-align: left;
    cursor: pointer;
    opacity: ${$inactive ? 0.75 : 1};
    transition:
      border-color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut},
      background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover:not([aria-pressed='true']) {
      border-color: ${theme.isDark ? theme.color.neutral[400] : theme.color.neutralWarm[300]};
    }

    &[aria-pressed='true'] {
      border-color: ${theme.color.brand.gold[400]};
      background: ${theme.isDark ? theme.color.background.elevated : theme.color.brand.gold.bg};
      box-shadow: inset 3px 0 0 ${theme.color.brand.gold[400]};
    }

    &[aria-pressed='true'] ${StyledCenterGlyph} {
      background: ${theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};
      color: ${theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.gold[300]};
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledCenterHead = styled.span`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-start;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledCenterText = styled.span`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledCenterName = styled.span`
  ${serifTitle}
  ${({ theme }) => css`
    font-size: ${theme.typography.size.lg};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledCenterMeta = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledCenterOcc = styled.span`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
`;

export const StyledCenterOccValue = styled.span`
  ${serifTitle}
  font-size: ${({ theme }) => theme.typography.size.lg};
  white-space: nowrap;
`;

export const StyledCenterOccLabel = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledCenterStats = styled.span`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.xs} ${theme.spacing.md};
    padding-top: ${theme.spacing.sm};
    border-top: ${theme.border.width.xs} solid ${hairline(theme)};

    > :last-child {
      margin-left: auto;
    }
  `}
`;

export const StyledCenterStat = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.primary};

    svg {
      width: 14px;
      height: 14px;
      color: ${theme.color.text.secondary};
    }
  `}
`;

// ── Network summary (desktop only) ───────────────────────────────────────────

export const StyledSummary = styled.section`
  ${({ theme }) => css`
    display: none;
    flex-direction: column;
    gap: ${theme.spacing.md};
    padding: ${theme.spacing.md};
    border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
    background: ${warmFill(theme)};

    dl {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      margin: 0;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      display: flex;
    }
  `}
`;

export const StyledSummaryTitle = styled.h3`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledSummaryCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column-reverse;
    justify-content: flex-end;
    gap: ${theme.spacing.xxs};
    padding: 0 ${theme.spacing.md};

    &:first-child {
      padding-left: 0;
    }

    & + & {
      border-left: ${theme.border.width.xs} solid
        ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    }
  `}
`;

export const StyledSummaryValue = styled.dd`
  ${serifTitle}
  font-size: ${({ theme }) => theme.typography.size['2xl']};
`;

export const StyledSummaryLabel = styled.dt`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;
