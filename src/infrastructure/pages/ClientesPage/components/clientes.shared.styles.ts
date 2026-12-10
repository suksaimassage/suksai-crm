/**
 * clientes.shared.styles.ts — primitives shared by the ClientesPage sections:
 * focus ring, card surface, pill buttons (outline / solid) and round icon
 * buttons. Mode-aware via `theme.isDark` (brand tokens have no dark override).
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';

export const focusRing = css`
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

/** Card surface used by the KPI cards, the toolbar and the list container. */
export const cardSurface = css`
  ${({ theme }) => css`
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
  `}
`;

/**
 * Muted warm fill (chips, search field, inactive controls). In dark mode
 * `background.neutral` equals `background.card`, so the fill would vanish on
 * the cards — use the elevated surface (one step lighter) instead.
 */
export const warmFill = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100];

export const warmFillHover = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.neutral[500] : theme.color.neutralWarm[200];

/** Dark «primary» fill of the redesign (jungle in light, gold in dark). */
export const solidFill = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900];

export const solidFillHover = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.jungle[700];

export const solidText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.shell.text;

const reducedMotion = css`
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const pillBase = css`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.sm};
    min-height: 44px;
    padding: 0 ${theme.spacing.lg};
    border-radius: ${theme.border.radius.full};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
    cursor: pointer;
    transition:
      background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut},
      border-color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledSolidPill = styled.button`
  ${pillBase}
  ${({ theme }) => css`
    border: none;
    background: ${solidFill(theme)};
    color: ${solidText(theme)};

    &:hover:not(:disabled) {
      background: ${solidFillHover(theme)};
    }
  `}
`;

export const StyledOutlinePill = styled.button`
  ${pillBase}
  ${({ theme }) => css`
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    &:hover:not(:disabled) {
      background: ${warmFill(theme)};
    }
  `}
`;

/** Round icon button (pager arrows, mobile export / sort, row actions). */
export const StyledRoundIconButton = styled.button<{ readonly $size?: 'sm' | 'md' | 'lg' }>`
  ${({ theme, $size = 'md' }) => {
    const box = $size === 'sm' ? '28px' : $size === 'lg' ? '44px' : '36px';
    return css`
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
      width: ${box};
      height: ${box};
      padding: 0;
      border-radius: ${theme.border.radius.full};
      border: ${theme.border.width.xs} solid
        ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
      background: ${theme.color.background.card};
      color: ${theme.color.text.primary};
      cursor: pointer;
      text-decoration: none;
      transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

      svg {
        width: ${$size === 'sm' ? '14px' : '16px'};
        height: ${$size === 'sm' ? '14px' : '16px'};
      }

      &:hover:not(:disabled) {
        background: ${warmFill(theme)};
      }

      &:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `;
  }}
  ${focusRing}
  ${reducedMotion}
`;

/** Initials avatar (decorative — the name is always rendered next to it). */
export const StyledInitials = styled.span<{ readonly $size?: 'md' | 'lg' }>`
  ${({ theme, $size = 'md' }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: ${$size === 'lg' ? '44px' : '32px'};
    height: ${$size === 'lg' ? '44px' : '32px'};
    border-radius: ${theme.border.radius.full};
    background: ${theme.color.brand.shell.avatarBg};
    color: ${theme.color.brand.shell.avatarText};
    font-family: ${theme.typography.font.body};
    font-size: ${$size === 'lg' ? theme.typography.size.sm : theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.02em;
  `}
`;
