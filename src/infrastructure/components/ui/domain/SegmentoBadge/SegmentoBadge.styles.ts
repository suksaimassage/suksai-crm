/**
 * SegmentoBadge.styles.ts
 *
 * Uses direct OKLCH values for segment-specific colors because these
 * semantic stops do not exist in the current theme token set.
 * TOKEN GAP — segment-specific colors, not in theme yet.
 */

import styled from 'styled-components';
import type { TClienteSegmento } from '@infra/pages/ClientesPage/Clientes.types';

/* [TOKEN GAP] — segment-specific colors, not in theme yet */
const SEGMENT_STYLES: Record<
  TClienteSegmento,
  { background: string; color: string; border: string }
> = {
  vip: {
    background: 'oklch(0.95 0.05 56)',
    color: 'oklch(0.44 0.14 56)',
    border: 'oklch(0.84 0.13 56)',
  },
  activo: {
    background: 'oklch(0.93 0.04 132)',
    color: 'oklch(0.39 0.10 132)',
    border: 'oklch(0.76 0.10 132)',
  },
  nuevo: {
    /* [TOKEN GAP] rose variant — no theme token yet */
    background: 'oklch(0.95 0.04 350)',
    color: 'oklch(0.42 0.18 350)',
    border: 'oklch(0.76 0.15 350)',
  },
  en_riesgo: {
    background: 'oklch(0.95 0.05 56)',
    color: 'oklch(0.44 0.14 56)',
    border: 'oklch(0.84 0.13 56)',
  },
  inactivo: {
    background: 'oklch(0.94 0.01 67)',
    color: 'oklch(0.52 0.03 67)',
    border: 'oklch(0.82 0.02 67)',
  },
} as const;

/*
 * Dark mode: the pastel fills above glare on the petrol surface, and tinted
 * translucent fills mix to mud. Use a neutral light lift for the fill and keep
 * the segment identity in a lighter text + border of the same hue.
 * [TOKEN GAP] — same segment hues, dark-surface stops.
 */
const SEGMENT_STYLES_DARK: Record<
  TClienteSegmento,
  { background: string; color: string; border: string }
> = {
  vip: {
    background: 'oklch(0.97 0.008 217 / 0.07)',
    color: 'oklch(0.84 0.12 56)',
    border: 'oklch(0.72 0.13 56 / 0.55)',
  },
  activo: {
    background: 'oklch(0.97 0.008 217 / 0.07)',
    color: 'oklch(0.82 0.11 132)',
    border: 'oklch(0.70 0.11 132 / 0.55)',
  },
  nuevo: {
    background: 'oklch(0.97 0.008 217 / 0.07)',
    color: 'oklch(0.82 0.11 350)',
    border: 'oklch(0.70 0.14 350 / 0.55)',
  },
  en_riesgo: {
    background: 'oklch(0.97 0.008 217 / 0.07)',
    color: 'oklch(0.84 0.12 56)',
    border: 'oklch(0.72 0.13 56 / 0.55)',
  },
  inactivo: {
    background: 'oklch(0.97 0.008 217 / 0.05)',
    color: 'oklch(0.78 0.024 217)',
    border: 'oklch(0.56 0.04 217)',
  },
} as const;

/** `dark` forces the dark-surface stops (e.g. the always-dark panel header). */
export type TSegmentoSurface = 'auto' | 'dark';

const segmentStyle = (
  isDark: boolean,
  segment: TClienteSegmento,
  surface: TSegmentoSurface,
): { background: string; color: string; border: string } =>
  (isDark || surface === 'dark' ? SEGMENT_STYLES_DARK : SEGMENT_STYLES)[segment];

export const StyledSegmentoBadge = styled.span<{
  $segment: TClienteSegmento;
  $size: 'sm' | 'md';
  $surface: TSegmentoSurface;
}>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: ${({ $size }) => ($size === 'sm' ? '2px 6px' : '3px 8px')};
  border-radius: 9999px;
  border: 1px solid
    ${({ $segment, $surface, theme }) => segmentStyle(theme.isDark, $segment, $surface).border};
  background: ${({ $segment, $surface, theme }) =>
    segmentStyle(theme.isDark, $segment, $surface).background};
  color: ${({ $segment, $surface, theme }) => segmentStyle(theme.isDark, $segment, $surface).color};
  font-size: ${({ $size }) => ($size === 'sm' ? '11px' : '12px')};
  font-weight: 500;
  font-family: ${({ theme }) => theme.typography.font.body};
  white-space: nowrap;
  line-height: 1.4;
  /* theme.typography.size used for font-size via the $size prop above */
`;

export const StyledSegmentoGlyph = styled.span`
  font-size: 10px;
  line-height: 1;
`;
