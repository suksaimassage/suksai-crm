/**
 * agendaGrid.shared.styles.ts — visual language shared by the redesigned admin
 * Day grid, Week grid, detail popover and cluster popover: the estado pill and
 * the per-variant / per-therapist accent (left bar + tint).
 */
import styled from 'styled-components';
import type { TAgendaEvtVariant, TAgendaTherapistColor, TEstadoCita } from '@domain/types';
import type { TTheme } from '@infra/styles/themes/light.theme';

// ── Estado pill ──────────────────────────────────────────────────────────────

interface IPillColors {
  readonly bg: string;
  readonly fg: string;
}

export function estadoPillColors(estado: TEstadoCita, theme: TTheme): IPillColors {
  const { brand, background, text, intent, neutralWarm } = theme.color;
  const dark = theme.isDark;
  switch (estado) {
    case 'pendiente':
      return {
        bg: dark ? brand.gold.bgHero : brand.gold[100],
        fg: dark ? brand.gold[300] : brand.gold[700],
      };
    case 'confirmada':
      return {
        bg: dark ? brand.jungle.bg : intent.successZone,
        fg: dark ? intent.success : brand.jungle[700],
      };
    case 'en_curso':
      return { bg: brand.clay.tint, fg: dark ? text.primary : brand.clay[600] };
    case 'completada':
      return {
        bg: dark ? background.elevated : neutralWarm[100],
        fg: dark ? text.secondary : brand.ink[700],
      };
    case 'cancelada':
      return {
        bg: dark ? background.elevated : neutralWarm[100],
        fg: dark ? text.muted : brand.ink[500],
      };
    case 'no_presentado':
      return { bg: brand.lotus.bg, fg: dark ? theme.color.tertiary[300] : brand.lotus.text };
    case 'sin_asignar':
      return { bg: brand.clay.tint, fg: dark ? text.primary : brand.clay[600] };
  }
}

/** Small rounded status pill. Decorative when the estado is already in the
 * owning control's accessible name (render it `aria-hidden` there). */
export const StyledEstadoPill = styled.span<{ $estado: TEstadoCita }>`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  white-space: nowrap;
  background: ${({ $estado, theme }) => estadoPillColors($estado, theme).bg};
  color: ${({ $estado, theme }) => estadoPillColors($estado, theme).fg};
`;

// ── Accent (left bar) colors ─────────────────────────────────────────────────

/** Event-variant accent: the 3px left bar colour of a Day-grid card. */
export function variantAccent(variant: TAgendaEvtVariant, theme: TTheme): string {
  const { brand, neutralWarm, intent } = theme.color;
  switch (variant) {
    case 'gold':
    case 'pending':
      return brand.gold[400];
    case 'jungle':
      return theme.isDark ? intent.success : brand.therapistAccent.d;
    case 'clay':
    case 'unassigned':
      return brand.clay[500];
    case 'lotus':
      return brand.therapistAccent.b;
    case 'sand':
    case 'break':
      return neutralWarm[400];
  }
}

/** Event-variant tint: the card surface of a Day-grid card. */
export function variantTint(variant: TAgendaEvtVariant, theme: TTheme): string {
  const { brand, neutralWarm, background } = theme.color;
  switch (variant) {
    case 'gold':
    case 'pending':
    case 'unassigned':
      return brand.gold.bg;
    case 'jungle':
      return brand.jungle.bg;
    case 'clay':
      return brand.clay.bg;
    case 'lotus':
      return brand.lotus.bg;
    case 'sand':
    case 'break':
      return theme.isDark ? background.elevated : neutralWarm[100];
  }
}

/** Therapist identity accent (Week grid, week list, cluster rows). */
export function therapistAccent(color: TAgendaTherapistColor, theme: TTheme): IPillColors {
  const acc = theme.color.brand.therapistAccent;
  switch (color) {
    case 'a':
      return { bg: acc.aBg, fg: acc.a };
    case 'b':
      return { bg: acc.bBg, fg: acc.b };
    case 'c':
      return { bg: acc.cBg, fg: acc.c };
    case 'd':
      return { bg: acc.dBg, fg: acc.d };
    case 'e':
      return { bg: acc.eBg, fg: acc.e };
    case 'f':
      return { bg: acc.fBg, fg: acc.f };
  }
}

/** Primary text on a tinted card (client name). */
export function cardInk(theme: TTheme): string {
  return theme.isDark ? theme.color.text.primary : theme.color.brand.ink[900];
}

/** Secondary text on a tinted card (time · service). */
export function cardInkSoft(theme: TTheme): string {
  return theme.isDark ? theme.color.text.secondary : theme.color.brand.ink[700];
}
