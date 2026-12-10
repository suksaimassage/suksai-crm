/**
 * rituales.shared.styles.ts — primitives shared by the RitualesPage sections:
 * focus ring, card surface, warm / solid fills, pill buttons, round icon
 * buttons and the category tone palette. Mode-aware via `theme.isDark`
 * (brand tokens have no dark override). Same visual language as the
 * ClientesPage redesign, kept local so both pages evolve independently.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TCategoriaTone } from './rituales.utils';

export const focusRing = css`
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

export const reducedMotion = css`
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Card surface used by the KPI cards, the toolbar, the rail and the service cards. */
export const cardSurface = css`
  ${({ theme }) => css`
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${softBorder(theme)};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
  `}
`;

export const softBorder = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light;

export const controlBorder = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300];

/**
 * Muted warm fill (chips, search field, inactive controls). In dark mode
 * `background.neutral` equals `background.card`, so the fill would vanish on
 * the cards — use the elevated surface instead.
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

// ── Category tones ──────────────────────────────────────────────────────────

/** Strong hue of a category (dots, bars, glyph stroke). */
export const toneAccent = (theme: DefaultTheme, tone: TCategoriaTone): string => {
  const { gold, therapistAccent } = theme.color.brand;
  switch (tone) {
    case 'gold':
      return gold[400];
    case 'teal':
      return therapistAccent.a;
    case 'lotus':
      return therapistAccent.b;
    case 'clay':
      return therapistAccent.c;
    case 'jungle':
      return therapistAccent.d;
    case 'violet':
      return therapistAccent.f;
  }
};

/** Translucent tint of a category (card header). Reads on light and dark cards. */
export const toneTint = (theme: DefaultTheme, tone: TCategoriaTone): string => {
  const { gold, therapistAccent } = theme.color.brand;
  switch (tone) {
    case 'gold':
      // Any translucent gold over the petrol dark surface mixes to olive, so in
      // dark mode the header uses the elevated surface and the category keeps
      // its identity through the gold text and glyph (toneText / toneAccent).
      return theme.isDark ? theme.color.background.elevated : gold.bg;
    case 'teal':
      return therapistAccent.aBg;
    case 'lotus':
      return therapistAccent.bBg;
    case 'clay':
      return therapistAccent.cBg;
    case 'jungle':
      return therapistAccent.dBg;
    case 'violet':
      return therapistAccent.fBg;
  }
};

/**
 * Text colour of a category over its tint: the accent pulled towards the
 * mode's primary text (darker in light, lighter in dark) so it keeps contrast.
 */
export const toneText = (theme: DefaultTheme, tone: TCategoriaTone): string => {
  if (tone === 'gold') {
    return theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700];
  }
  return `color-mix(in oklch, ${toneAccent(theme, tone)} 62%, ${theme.color.text.primary})`;
};

// ── Buttons ─────────────────────────────────────────────────────────────────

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
      border-color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut},
      color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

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
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    &:hover:not(:disabled) {
      background: ${warmFill(theme)};
    }
  `}
`;

/** Compact «Editar» pill of the cards / rows: outline at rest, solid on hover. */
export const StyledEditPill = styled.button`
  ${pillBase}
  ${({ theme }) => css`
    min-height: 36px;
    padding: 0 ${theme.spacing.md};
    gap: ${theme.spacing.xs};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    font-weight: ${theme.typography.weight.medium};

    svg {
      width: 14px;
      height: 14px;
    }

    &:hover:not(:disabled) {
      border-color: transparent;
      background: ${solidFill(theme)};
      color: ${solidText(theme)};
    }
  `}
`;

/** Round icon button (row / card actions). */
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
      border: ${theme.border.width.xs} solid ${controlBorder(theme)};
      background: ${theme.color.background.card};
      color: ${theme.color.text.primary};
      cursor: pointer;
      transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

      svg {
        width: ${$size === 'sm' ? '14px' : '16px'};
        height: ${$size === 'sm' ? '14px' : '16px'};
      }

      &:hover:not(:disabled),
      &[aria-expanded='true'] {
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

/** Small rounded chip (duración, Bono, descuento). */
export const StyledMetaChip = styled.span<{ readonly $variant?: 'neutral' | 'gold' | 'lotus' }>`
  ${({ theme, $variant = 'neutral' }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    min-height: 26px;
    padding: 0 ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    background: ${$variant === 'gold'
      ? toneTint(theme, 'gold')
      : $variant === 'lotus'
        ? toneTint(theme, 'lotus')
        : warmFill(theme)};
    color: ${$variant === 'gold'
      ? toneText(theme, 'gold')
      : $variant === 'lotus'
        ? toneText(theme, 'lotus')
        : theme.color.text.primary};

    svg {
      width: 13px;
      height: 13px;
      flex-shrink: 0;
    }
  `}
`;
