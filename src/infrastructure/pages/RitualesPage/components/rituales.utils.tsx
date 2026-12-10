/**
 * rituales.utils.tsx — view helpers shared across RitualesPage components
 * (category glyph, category tone, locale-aware formatters). Kept in a separate
 * file so react-refresh does not warn about non-component exports co-located
 * with component files. List / KPI logic lives in `@infra/utils/rituales.*`.
 */

import type { ReactNode } from 'react';
import type { ITipoServicio } from '@domain/models';
import type { TTipoServicioId } from '@domain/types';
import {
  IcoCatCouples,
  IcoCatDefault,
  IcoCatDrop,
  IcoCatMassage,
  IcoCatMoon,
  IcoCatPrenatal,
  IcoCatSparkle,
  IcoCatSports,
  IcoCatStone,
} from './RitualesIcons';

// ── Category glyph ────────────────────────────────────────────────────────────

export function getServiceIcon(tipoNombre: string, size: number): ReactNode {
  const n = tipoNombre.toLowerCase();
  if (n.includes('ritual')) return <IcoCatSparkle size={size} />;
  if (n.includes('tradic') || n.includes('masaje')) return <IcoCatMassage size={size} />;
  if (n.includes('aceite') || n.includes('aromaterapia')) return <IcoCatDrop size={size} />;
  if (n.includes('piedra') || n.includes('calor')) return <IcoCatStone size={size} />;
  if (n.includes('facial')) return <IcoCatMoon size={size} />;
  if (n.includes('pareja') || n.includes('suite')) return <IcoCatCouples size={size} />;
  if (n.includes('deport') || n.includes('tissue')) return <IcoCatSports size={size} />;
  if (n.includes('prenatal') || n.includes('embarazo')) return <IcoCatPrenatal size={size} />;
  return <IcoCatDefault size={size} />;
}

// ── Category tone ─────────────────────────────────────────────────────────────

export type TCategoriaTone = 'gold' | 'teal' | 'lotus' | 'clay' | 'jungle' | 'violet';

const TONES: readonly TCategoriaTone[] = ['gold', 'teal', 'lotus', 'clay', 'jungle', 'violet'];

export type TToneMap = ReadonlyMap<TTipoServicioId, TCategoriaTone>;

/** Round-robin tone per category, in catalogue order (stable across renders). */
export function buildToneMap(tipos: readonly ITipoServicio[]): TToneMap {
  return new Map(tipos.map((tipo, idx) => [tipo.id, TONES[idx % TONES.length]]));
}

export function toneOf(toneMap: TToneMap, tipoId: TTipoServicioId): TCategoriaTone {
  return toneMap.get(tipoId) ?? 'gold';
}

/** Short label of a category for the KPI subtitle: «Masaje tailandés» → «tailandés». */
export function shortCategoriaLabel(nombre: string): string {
  const words = nombre.trim().split(/\s+/);
  return (words[words.length - 1] ?? nombre).toLocaleLowerCase();
}

// ── Formatters ────────────────────────────────────────────────────────────────

export function resolveRitualesLocale(language: string): string {
  return language.toLowerCase().startsWith('en') ? 'en-GB' : 'es-ES';
}

/** «40 €» for whole euros, «49,50 €» otherwise. */
export function formatEuros(value: number, locale: string): string {
  const whole = Number.isInteger(value);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(value);
}
