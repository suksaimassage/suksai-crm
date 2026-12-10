/**
 * SalaCard.styles.ts — grid of sala cards + «Añadir sala» tile.
 *
 * Columns follow the width of the salas section (size container
 * `centros-salas`, declared in DetailPanel.styles): 1 → 2 (≥ 520px) → 3
 * (≥ 760px) → 4 (≥ 940px, e.g. 3 cards + add tile at 1440px).
 */

import styled, { css } from 'styled-components';
import {
  focusRing,
  hairline,
  reducedMotion,
  serifTitle,
  warmFill,
  warmFillHover,
} from './centros.shared.styles';

export const StyledSalaGrid = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.sm};

    @container centros-salas (min-width: 520px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @container centros-salas (min-width: 760px) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    @container centros-salas (min-width: 940px) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  `}
`;

export const StyledSalaCard = styled.article<{ readonly $inactive: boolean }>`
  ${({ theme, $inactive }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    min-width: 0;
    padding: ${theme.spacing.md};
    border: ${theme.border.width.xs} solid ${hairline(theme)};
    border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
    background: ${$inactive ? warmFill(theme) : theme.color.background.card};
  `}
`;

export const StyledSalaHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-start;
    gap: ${theme.spacing.sm};
    padding-bottom: ${theme.spacing.sm};
    border-bottom: ${theme.border.width.xs} solid ${hairline(theme)};
  `}
`;

/** Two-digit code tile («01»). */
export const StyledSalaCodeTile = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: ${theme.border.radius.md};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[200]};
    background: ${warmFill(theme)};
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.sm};
  `}
`;

export const StyledSalaText = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledSalaName = styled.h4`
  ${serifTitle}
  ${({ theme }) => css`
    font-size: ${theme.typography.size.lg};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledSalaSubtitle = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    /* Up to two lines: the 4-up grid would otherwise clip «· N plazas». */
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
  `}
`;

export const StyledMenuButton = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    margin: -${theme.spacing.xxs} -${theme.spacing.xs} 0 0;
    padding: 0;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.primary};
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover {
      background: ${warmFill(theme)};
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledSalaToday = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
  `}
`;

export const StyledSalaTodayLabel = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledSalaTodayValue = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    font-variant-numeric: tabular-nums;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledSalaFooter = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    margin-top: ${theme.spacing.xxs};
  `}
`;

export const StyledSalaCode = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    letter-spacing: 0.12em;
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;

// ── Add sala tile ────────────────────────────────────────────────────────────

export const StyledAddSalaCard = styled.button`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.xs};
    min-height: 140px;
    padding: ${theme.spacing.md};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.brand.gold.border};
    border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.brand.gold.bg};
    color: ${theme.color.text.primary};
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover {
      background: ${theme.isDark ? warmFillHover(theme) : theme.color.brand.gold.bgHero};
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledAddSalaIcon = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 40px;
    height: 40px;
    margin-bottom: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    background: ${theme.color.background.card};

    svg {
      width: 16px;
      height: 16px;
    }
  `}
`;

export const StyledAddSalaLabel = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
  `}
`;

export const StyledAddSalaHint = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;
