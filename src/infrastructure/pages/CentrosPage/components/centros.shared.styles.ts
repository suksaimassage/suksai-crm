/**
 * centros.shared.styles.ts — primitives shared by the CentrosPage sections:
 * focus ring, card surface, warm / solid fills, pill buttons, status pills,
 * the 30-min slot bar and the progress bar. Mode-aware via `theme.isDark`
 * (brand tokens have no dark override): rellenos `background.elevated`, bordes
 * `border.color.neutral.medium`, foco `intent.focusRing`.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TSlotState } from '@domain/services/centroOccupancy';
import type { TCentroOpenStatus, TSalaStatus } from './centros.types';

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

export const hairline = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light;

/** Card surface (KPI cards, toolbar, list card, salas section). */
export const cardSurface = css`
  ${({ theme }) => css`
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${hairline(theme)};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
  `}
`;

/** Muted warm fill (chips, search, tracks). In dark the card colour would hide it. */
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

/**
 * Colour of a booked slot / occupancy fill. In dark mode the teal is pulled
 * towards the primary text so it stands out from the petrol surface, which
 * shares its hue family.
 */
export const bookedColor = (theme: DefaultTheme): string =>
  theme.isDark
    ? `color-mix(in oklch, ${theme.color.brand.therapistAccent.a} 70%, ${theme.color.text.primary})`
    : theme.color.brand.jungle[700];

export const slotColor = (theme: DefaultTheme, state: TSlotState): string => {
  switch (state) {
    case 'libre':
      return theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[200];
    case 'ocupada':
      return bookedColor(theme);
    case 'bloqueada':
      return theme.color.brand.clay[500];
  }
};

// ── Typography helpers ───────────────────────────────────────────────────────

export const eyebrowText = css`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
  `}
`;

export const serifTitle = css`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.15;
    color: ${theme.color.text.primary};
  `}
`;

// ── Pill buttons ─────────────────────────────────────────────────────────────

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
    text-decoration: none;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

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

/** Small pale count chip («2 centros»). */
export const StyledCountChip = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    padding: ${theme.spacing.xxs} ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.brand.jungle.bg};
    color: ${theme.isDark ? theme.color.text.secondary : theme.color.brand.jungle[700]};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
  `}
`;

// ── Status pills ─────────────────────────────────────────────────────────────

export type TStatusTone = 'ok' | 'busy' | 'muted' | 'warn';

export const centroStatusTone: Record<TCentroOpenStatus, TStatusTone> = {
  abierto: 'ok',
  cerrado: 'muted',
  inactivo: 'warn',
};

export const salaStatusTone: Record<TSalaStatus, TStatusTone> = {
  disponible: 'ok',
  en_sesion: 'busy',
  mantenimiento: 'warn',
};

const toneColors = (theme: DefaultTheme, tone: TStatusTone): { bg: string; fg: string } => {
  const { brand, intent, text, background } = theme.color;
  switch (tone) {
    case 'ok':
      return theme.isDark
        ? { bg: background.elevated, fg: intent.success }
        : { bg: brand.therapistAccent.dBg, fg: brand.jungle[700] };
    case 'busy':
      return theme.isDark
        ? { bg: background.elevated, fg: brand.therapistAccent.a }
        : { bg: brand.therapistAccent.aBg, fg: brand.ink[900] };
    case 'muted':
      return { bg: warmFill(theme), fg: text.secondary };
    case 'warn':
      return theme.isDark
        ? { bg: background.elevated, fg: brand.clay[500] }
        : { bg: brand.clay.bg, fg: brand.clay[600] };
  }
};

export const StyledStatusPill = styled.span<{ readonly $tone: TStatusTone }>`
  ${({ theme, $tone }) => {
    const { bg, fg } = toneColors(theme, $tone);
    return css`
      display: inline-flex;
      align-items: center;
      gap: ${theme.spacing.xs};
      flex-shrink: 0;
      padding: ${theme.spacing.xxs} ${theme.spacing.sm};
      border-radius: ${theme.border.radius.full};
      background: ${bg};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.xs};
      font-weight: ${theme.typography.weight.medium};
      white-space: nowrap;

      &::before {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: ${theme.border.radius.full};
        background: currentColor;
      }
    `;
  }}
`;

// ── Slot bar ─────────────────────────────────────────────────────────────────

/** Row of 30-min slots. `role="img"` + aria-label is set by the consumer. */
export const StyledSlotBar = styled.span<{ readonly $gap?: 'sm' | 'xs' }>`
  ${({ theme, $gap = 'sm' }) => css`
    display: flex;
    gap: ${$gap === 'sm' ? '3px' : theme.border.width.xs};
    width: 100%;
    min-width: 0;
  `}
`;

export const StyledSlot = styled.span<{ readonly $state: TSlotState; readonly $tall?: boolean }>`
  ${({ theme, $state, $tall = false }) => css`
    flex: 1 1 0;
    min-width: 0;
    height: ${$tall ? '32px' : '6px'};
    border-radius: ${$tall ? theme.border.radius.sm : theme.border.radius.full};
    background: ${slotColor(theme, $state)};
  `}
`;

// ── Progress bar ─────────────────────────────────────────────────────────────

export const StyledProgress = styled.span<{ readonly $pct: number }>`
  ${({ theme, $pct }) => css`
    position: relative;
    display: block;
    height: 4px;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
    overflow: hidden;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: ${bookedColor(theme)};
      transform-origin: left center;
      transform: scaleX(${String(Math.min(Math.max($pct, 0), 100) / 100)});
      transition: transform ${theme.transition.duration.slow} ${theme.transition.timing.easeOut};
    }

    @media (prefers-reduced-motion: reduce) {
      &::after {
        transition: none;
      }
    }
  `}
`;
