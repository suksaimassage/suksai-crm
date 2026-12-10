/**
 * DashboardPanel.styles.ts
 *
 * Shared visual primitives of the Dashboard overview panels (redesign Fase 1):
 * the white card, its header (serif title + uppercase link), status chips,
 * initials avatars, pill buttons and the thin progress bars.
 *
 * The brand palette has no dark override, so every brand colour that would
 * lose contrast on a dark surface is gated by `theme.isDark`.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';

// ─── Card ───────────────────────────────────────────────────────────────────

export const StyledPanel = styled.section`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
    height: 100%;
    padding: calc(${theme.spacing.md} + ${theme.spacing.xs});
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    border-radius: ${theme.border.radius.xl};
    box-shadow: ${theme.effect.shadow.outer.xs};
  `}
`;

export const StyledPanelHeader = styled.header`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    min-width: 0;
    flex-wrap: wrap;
  `}
`;

export const StyledPanelHeading = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    flex-wrap: wrap;
  `}
`;

export const StyledPanelTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
  `}
`;

const linkColor = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.primary[300] : theme.color.primary[700];

/** «VER AGENDA»-style uppercase link in the panel header (rendered `as={Link}`). */
export const StyledPanelLink = styled.a`
  ${({ theme }) => css`
    flex-shrink: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.bold};
    letter-spacing: 0.1em;
    text-transform: uppercase;
    text-decoration: none;
    color: ${linkColor(theme)};
    border-radius: ${theme.border.radius.xs};

    &:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 3px;
    }
  `}
`;

// ─── Status chips ───────────────────────────────────────────────────────────

export type TChipTone = 'success' | 'warning' | 'neutral' | 'info' | 'error' | 'clay' | 'gold';

const chipColors = (
  theme: DefaultTheme,
  tone: TChipTone,
): { readonly bg: string; readonly fg: string } => {
  const { color, isDark } = theme;
  // Dark: a translucent intent tint over petrol mixes to olive/brown, so the
  // chip uses the neutral lift and keeps the intent hue in the text only.
  const zone = (lightZone: string): string => (isDark ? color.brand.gold.bg : lightZone);
  switch (tone) {
    case 'success':
      return { bg: zone(color.intent.successZone), fg: color.text.success };
    case 'warning':
      return { bg: zone(color.intent.warningZone), fg: color.text.warning };
    case 'info':
      return { bg: zone(color.intent.infoZone), fg: color.text.info };
    case 'error':
      return { bg: zone(color.intent.errorZone), fg: color.text.error };
    case 'clay':
      return {
        bg: color.brand.clay.bg,
        fg: isDark ? color.brand.clay[500] : color.brand.clay[600],
      };
    case 'gold':
      return {
        bg: color.brand.gold.bg,
        fg: isDark ? color.brand.gold[300] : color.brand.gold[700],
      };
    case 'neutral':
      return {
        bg: isDark ? color.background.elevated : color.background.neutral,
        fg: color.text.secondary,
      };
  }
};

export const StyledChip = styled.span<{ readonly $tone: TChipTone }>`
  ${({ theme, $tone }) => {
    const { bg, fg } = chipColors(theme, $tone);
    return css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      min-height: 22px;
      padding: ${theme.spacing.xxs} ${theme.spacing.sm};
      border-radius: ${theme.border.radius.full};
      background: ${bg};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.xs};
      font-weight: ${theme.typography.weight.semibold};
      line-height: 1.3;
      white-space: nowrap;
    `;
  }}
`;

// ─── Initials avatar ────────────────────────────────────────────────────────

export const StyledInitials = styled.span<{ readonly $tone: 'warm' | 'dark' }>`
  ${({ theme, $tone }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: ${theme.border.radius.full};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.bold};
    letter-spacing: 0.02em;
    background: ${$tone === 'dark' ? theme.color.brand.ink[900] : theme.color.primary[600]};
    color: ${$tone === 'dark' ? theme.color.brand.gold[300] : theme.color.brand.shell.text};
  `}
`;

// ─── Buttons ────────────────────────────────────────────────────────────────

export type TPillVariant = 'dark' | 'outline';
export type TPillSize = 'sm' | 'md';

/**
 * Pill button of the redesign: «Nueva cita» / «Confirmar» (dark) and
 * «Nuevo cliente» / «Reasignar» (outline). Rendered as a `<button>` or
 * `as={Link}` for navigation.
 */
export const StyledPillButton = styled.button<{
  readonly $variant: TPillVariant;
  readonly $size?: TPillSize;
  readonly $fullWidth?: boolean;
}>`
  ${({ theme, $variant, $size = 'md', $fullWidth = false }) => {
    const { color, isDark } = theme;
    const dark = $variant === 'dark';
    const bg = dark
      ? isDark
        ? color.brand.gold[400]
        : color.brand.ink[900]
      : color.background.card;
    const fg = dark ? (isDark ? color.brand.ink[900] : color.brand.shell.text) : color.text.primary;
    const hoverBg = dark
      ? isDark
        ? color.brand.gold[300]
        : color.brand.jungle[700]
      : isDark
        ? color.background.elevated
        : color.background.neutral;
    return css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: ${theme.spacing.sm};
      flex-shrink: 0;
      width: ${$fullWidth ? '100%' : 'auto'};
      height: ${$size === 'sm' ? '32px' : '40px'};
      padding: 0 ${$size === 'sm' ? theme.spacing.md : theme.spacing.lg};
      border-radius: ${theme.border.radius.full};
      border: ${theme.border.width.xs} solid
        ${dark ? 'transparent' : theme.border.color.neutral.medium};
      background: ${bg};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      font-weight: ${theme.typography.weight.semibold};
      line-height: 1;
      white-space: nowrap;
      text-decoration: none;
      cursor: pointer;
      transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

      svg {
        flex-shrink: 0;
      }

      &:hover:not(:disabled) {
        background: ${hoverBg};
      }

      &:focus-visible {
        outline: 2px solid ${theme.color.intent.focusRing};
        outline-offset: 2px;
      }

      &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      @media (prefers-reduced-motion: reduce) {
        transition: none;
      }
    `;
  }}
`;

// ─── Progress bars ──────────────────────────────────────────────────────────

export const progressFill = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.neutralDark[300] : theme.color.neutralDark[600];

export const progressTrack = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.background.neutral;

export const StyledBarTrack = styled.span<{ readonly $height?: 'thin' | 'regular' }>`
  ${({ theme, $height = 'regular' }) => css`
    display: block;
    position: relative;
    width: 100%;
    height: ${$height === 'thin' ? '4px' : '6px'};
    border-radius: ${theme.border.radius.full};
    background: ${progressTrack(theme)};
    overflow: hidden;
  `}
`;

export const StyledBarFill = styled.span<{
  readonly $pct: number;
  readonly $tone?: 'teal' | 'warm';
}>`
  ${({ theme, $pct, $tone = 'teal' }) => css`
    position: absolute;
    inset: 0 auto 0 0;
    width: ${Math.min(100, Math.max(0, $pct))}%;
    border-radius: inherit;
    background: ${$tone === 'warm'
      ? theme.isDark
        ? theme.color.primary[400]
        : theme.color.primary[500]
      : progressFill(theme)};
  `}
`;

// ─── Lists ──────────────────────────────────────────────────────────────────

/** Plain list reset: rows separated by hairlines (first row included). */
export const StyledRowList = styled.ul`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;

    > li {
      border-top: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    }
  `}
`;

// ─── Loading / error ────────────────────────────────────────────────────────

export const StyledSkeletonStack = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
  `}
`;

export const StyledPanelState = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    padding: ${theme.spacing.md} 0;
  `}
`;
