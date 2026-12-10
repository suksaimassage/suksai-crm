/**
 * centros.queryKeys.ts — React Query keys of the Centros page.
 *
 * The page hook (`useCentrosPage`) and the detail hook (`useCentroDetail`) read
 * the SAME network citas query (one fetch for the day, filtered per centre in
 * memory), so they share `networkCitas`. The literal arrays are the ones the
 * centre/sala mutation hooks already invalidate — keep them in sync.
 */

import type { TCentroId } from '@domain/types';

export const CENTROS_QUERY_KEYS = {
  centros: ['centros-page', 'centros'] as const,
  salas: ['centros-page', 'salas'] as const,
  staff: ['centros-page', 'staff'] as const,
  /** `dayKey` = local `YYYY-MM-DD` of the day. */
  networkCitas: (dayKey: string) => ['centros-page', 'network-citas', dayKey] as const,
  centroSalas: (centroId: TCentroId) => ['centro-detail', centroId, 'salas'] as const,
} as const;

/** Citas change during the day: refetch on focus after 2 min. */
export const CENTROS_CITAS_STALE_MS = 1000 * 60 * 2;
/** Centres, salas and staff change rarely. */
export const CENTROS_CATALOG_STALE_MS = 1000 * 60 * 5;
