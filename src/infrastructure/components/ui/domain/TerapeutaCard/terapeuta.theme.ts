/**
 * terapeuta.theme.ts — mode-aware colour helpers + style fragments shared by
 * the Terapeutas redesign (TerapeutaCard, TerapeutaAddCard, KPI strip and the
 * page-local sections of TerapeutasPage). Same visual language as the
 * Clientes / Masajes redesign. Brand tokens have no dark override, so every
 * helper branches on `theme.isDark`.
 *
 * Dark-mode rules: fills on cards use `background.elevated` (`background.neutral`
 * equals the card colour), borders use `border.color.neutral.medium` (`light`
 * is invisible), focus rings use `intent.focusRing`.
 */

import { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TTerapeutaTone } from '@infra/utils/terapeutas.directory';

// ── Style fragments ─────────────────────────────────────────────────────────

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

export const softBorder = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light;

export const controlBorder = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300];

/** Card surface (KPI cards, toolbar, therapist cards, add band). */
export const cardSurface = css`
  ${({ theme }) => css`
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${softBorder(theme)};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
  `}
`;

/** Muted warm fill (chips, search field, footers, inactive controls). */
export const warmFill = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100];

export const warmFillHover = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.neutral[500] : theme.color.neutralWarm[200];

/** Track of the thin progress bars. */
export const trackFill = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200];

/** Dark «primary» fill of the redesign (jungle in light, gold in dark). */
export const solidFill = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900];

export const solidFillHover = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.jungle[700];

export const solidText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.shell.text;

/** Small uppercase section label colour («ESPECIALIDADES», «SEMANA»…). */
export const eyebrowText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.text.secondary : theme.color.brand.jungle[700];

/** Gold used for money / «hoy» highlights, readable on light and dark cards. */
export const goldText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700];

// ── Therapist tones ─────────────────────────────────────────────────────────

/** Strong hue of a therapist tone (segmented bar, accents). */
export const toneAccent = (theme: DefaultTheme, tone: TTerapeutaTone): string => {
  const { gold, therapistAccent } = theme.color.brand;
  switch (tone) {
    case 'gold':
      return gold[400];
    case 'jungle':
      return therapistAccent.d;
    case 'clay':
      return therapistAccent.c;
    case 'violet':
      return therapistAccent.f;
    case 'teal':
      return therapistAccent.a;
    case 'lotus':
      return therapistAccent.b;
  }
};

/** Translucent tint of a tone (avatar background). Reads on light and dark cards. */
export const toneTint = (theme: DefaultTheme, tone: TTerapeutaTone): string => {
  const { gold, therapistAccent } = theme.color.brand;
  switch (tone) {
    case 'gold':
      return theme.isDark ? gold.bgHero : gold.bg;
    case 'jungle':
      return therapistAccent.dBg;
    case 'clay':
      return therapistAccent.cBg;
    case 'violet':
      return therapistAccent.fBg;
    case 'teal':
      return therapistAccent.aBg;
    case 'lotus':
      return therapistAccent.bBg;
  }
};

/**
 * Text colour of a tone over its tint: the accent pulled towards the mode's
 * primary text (darker in light, lighter in dark) so it keeps contrast.
 */
export const toneText = (theme: DefaultTheme, tone: TTerapeutaTone): string => {
  if (tone === 'gold') return goldText(theme);
  return `color-mix(in oklch, ${toneAccent(theme, tone)} 55%, ${theme.color.text.primary})`;
};

// ── Pill buttons ────────────────────────────────────────────────────────────
// Shared by the TerapeutasPage header/sections and the WorkScheduleCalendar
// toolbar «Añadir horario» so every primary page action is the same dark pill.

export const pillBase = css`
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

/** Primary dark pill («Nuevo terapeuta», «Añadir horario»). */
export const solidPill = css`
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
