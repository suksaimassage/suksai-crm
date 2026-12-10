/**
 * centros.types.ts — UI types and constants shared by the CentrosPage parts.
 */

import type { ISalaDaySlots } from '@domain/services/centroOccupancy';

// ── Sala status (pill) ────────────────────────────────────────────────────────

export type TSalaStatus = 'en_sesion' | 'disponible' | 'mantenimiento';

export const STATUS_KEY: Record<TSalaStatus, string> = {
  en_sesion: 'enSesion',
  disponible: 'disponible',
  mantenimiento: 'mantenimiento',
};

/** Inactive sala → «Inactiva»; a billable cita running now → «En sesión». */
export function deriveSalaStatus(activa: boolean, slots: ISalaDaySlots | undefined): TSalaStatus {
  if (!activa) return 'mantenimiento';
  if (slots?.enSesion === true) return 'en_sesion';
  return 'disponible';
}

// ── Sala view mode ────────────────────────────────────────────────────────────

export const SALA_VIEW_MODES = ['grid', 'list', 'schedule'] as const;
export type TSalaViewMode = (typeof SALA_VIEW_MODES)[number];

// ── Tabs ──────────────────────────────────────────────────────────────────────

export const TABS = ['todos', 'abiertos', 'suite_pareja', 'incidencias'] as const;
export type TTab = (typeof TABS)[number];

export const TAB_I18N_KEY: Record<TTab, string> = {
  todos: 'todos',
  abiertos: 'abiertos',
  suite_pareja: 'suitePareja',
  incidencias: 'incidencias',
};

// ── Sort ──────────────────────────────────────────────────────────────────────

export const CENTRO_SORT_KEYS = ['nombreAsc', 'nombreDesc', 'ocupacionDesc', 'salasDesc'] as const;
export type TCentroSortKey = (typeof CENTRO_SORT_KEYS)[number];

export const isCentroSortKey = (value: string): value is TCentroSortKey =>
  (CENTRO_SORT_KEYS as readonly string[]).includes(value);

// ── Centre open status (list card pill) ──────────────────────────────────────

export type TCentroOpenStatus = 'abierto' | 'cerrado' | 'inactivo';
