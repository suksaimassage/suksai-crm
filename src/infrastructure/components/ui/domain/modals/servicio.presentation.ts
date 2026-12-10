/**
 * servicio.presentation.ts — presentation helpers shared by `ServicioModal` and
 * `ArchiveServicioDialog` (redesign «Masajes», modales.png).
 *
 * - `servicioCategoryTone`: deterministic colour family per category (position
 *   of the tipo in the catalogue list, cycled) — drives the select dot, the
 *   preview header tint and the glyph bubble.
 * - `servicioToneColors`: theme tokens for each tone. `brand` has no dark
 *   variant, so every brand colour is gated on `theme.isDark`.
 * - `formatEuros`: «49,50 €» in the active locale.
 */
import type { DefaultTheme } from 'styled-components';
import type { ITipoServicio } from '@domain/models';
import type { TTipoServicioId } from '@domain/types';

export type TServicioTone = 'gold' | 'jungle' | 'clay' | 'lotus' | 'neutral';

const TONE_CYCLE: readonly TServicioTone[] = ['gold', 'jungle', 'clay', 'lotus'];

export function servicioCategoryTone(
  tipoServicioId: TTipoServicioId | null,
  tipos: readonly ITipoServicio[],
): TServicioTone {
  if (tipoServicioId === null) return 'neutral';
  const index = tipos.findIndex((tipo) => tipo.id === tipoServicioId);
  if (index < 0) return 'neutral';
  return TONE_CYCLE[index % TONE_CYCLE.length] ?? 'neutral';
}

export interface IServicioToneColors {
  /** Solid accent: select dot, glyph stroke, eyebrow-like text. */
  readonly accent: string;
  /** Tinted surface: preview header, glyph bubble. */
  readonly tint: string;
}

export function servicioToneColors(tone: TServicioTone, theme: DefaultTheme): IServicioToneColors {
  const { brand } = theme.color;
  switch (tone) {
    case 'gold':
      return {
        accent: theme.isDark ? brand.gold[300] : brand.gold[700],
        tint: theme.isDark ? brand.gold.bgHero : brand.gold[100],
      };
    case 'jungle':
      return {
        accent: theme.isDark ? theme.color.intent.success : brand.jungle[700],
        tint: theme.isDark ? theme.color.background.dark : brand.jungle.bg,
      };
    case 'clay':
      return {
        accent: theme.isDark ? brand.clay[500] : brand.clay[600],
        tint: theme.isDark ? brand.clay.tint : brand.clay.bg,
      };
    case 'lotus':
      return {
        accent: theme.isDark ? theme.color.tertiary[300] : brand.lotus.text,
        tint: theme.isDark ? theme.color.background.dark : brand.lotus.bg,
      };
    case 'neutral':
      return {
        accent: theme.color.text.muted,
        tint: theme.isDark ? theme.color.background.dark : theme.color.background.neutral,
      };
  }
}

export function formatEuros(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}
