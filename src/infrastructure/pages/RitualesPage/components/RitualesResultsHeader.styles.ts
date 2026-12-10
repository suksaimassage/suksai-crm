/**
 * RitualesResultsHeader.styles.ts — section title row (title · count · hairline
 * · view toggle) and the active-filters row (chips · clear · result count).
 */

import styled, { css } from 'styled-components';
import {
  controlBorder,
  focusRing,
  reducedMotion,
  softBorder,
  warmFill,
  warmFillHover,
} from './rituales.shared.styles';

export const StyledTitleRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledSectionTitle = styled.h2`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.md};
    min-width: 0;
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl'] ?? theme.typography.size.lg};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledSectionCount = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    padding: 0 ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    font-variant-numeric: tabular-nums;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledSectionLine = styled.span`
  ${({ theme }) => css`
    flex: 1 1 auto;
    min-width: ${theme.spacing.md};
    height: ${theme.border.width.xs};
    background: ${softBorder(theme)};
  `}
`;

export const StyledViewToggle = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    flex-shrink: 0;
    gap: ${theme.spacing.xxs};
    padding: ${theme.spacing.xxs};
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};
  `}
`;

export const StyledViewButton = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.secondary};
    cursor: pointer;

    svg {
      width: 16px;
      height: 16px;
    }

    &[aria-pressed='true'] {
      background: ${theme.isDark ? theme.color.neutral[500] : theme.color.background.card};
      color: ${theme.color.text.primary};
      box-shadow: ${theme.effect.shadow.outer.xs};
    }

    &:hover:not([aria-pressed='true']) {
      color: ${theme.color.text.primary};
    }
  `}
  ${focusRing}
`;

export const StyledFiltersRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledActiveChip = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    max-width: 100%;
    min-height: 32px;
    padding: 0 ${theme.spacing.sm} 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    svg {
      width: 12px;
      height: 12px;
      flex-shrink: 0;
    }

    &:hover {
      background: ${warmFillHover(theme)};
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledClearButton = styled.button`
  ${({ theme }) => css`
    min-height: 32px;
    padding: 0 ${theme.spacing.xs};
    border: none;
    border-radius: ${theme.border.radius.sm};
    background: transparent;
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  `}
  ${focusRing}
`;

export const StyledResultCount = styled.p`
  ${({ theme }) => css`
    margin: 0 0 0 auto;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;
