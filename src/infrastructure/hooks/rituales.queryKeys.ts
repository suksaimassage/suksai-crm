/**
 * rituales.queryKeys.ts — React Query key factory for the Masajes catalogue
 * (route `/dashboard/rituales`, i18n namespace `rituales`).
 *
 * Every key starts with `['rituales']` so a single prefix invalidation can reset
 * the whole page. Mutations are the owners of cache updates: they invalidate
 * these keys in `onSuccess`; pages never call `refetch()` after mutating.
 */

import type { TCentroId, TServicioId } from '@domain/types';

export const RITUALES_QUERY_KEYS = {
  all: ['rituales'] as const,
  /** Full catalogue (every estado) with assigned centroIds. */
  catalogo: ['rituales', 'catalogo'] as const,
  tipoServicios: ['rituales', 'tipo-servicios'] as const,
  /** Prefix for every per-service centro assignment query. */
  servicioCentrosAll: ['rituales', 'servicio-centros'] as const,
  servicioCentros: (servicioId: TServicioId) =>
    ['rituales', 'servicio-centros', servicioId] as const,
  reservasMes: (centroId: TCentroId | null, year: number, month: number) =>
    ['rituales', 'reservas-mes', centroId, year, month] as const,
} as const;

/**
 * Agenda's servicio picker (`useServiciosActivosCentro`) lists bookable
 * (estado 'activo') services per centro — any catalogue mutation can change it.
 */
export const AGENDA_SERVICIO_PICKER_KEY = ['agenda', 'picker', 'servicios'] as const;

/** Minimal QueryClient surface needed to invalidate (keeps this file hook-free). */
interface IInvalidatingClient {
  invalidateQueries: (filters: { readonly queryKey: readonly unknown[] }) => Promise<void>;
}

/**
 * Invalidates everything a catalogue mutation can change: the catalogue, the
 * per-service centro assignments (one service or all) and the agenda picker.
 */
export async function invalidateCatalogoServicios(
  qc: IInvalidatingClient,
  servicioId?: TServicioId,
): Promise<void> {
  await Promise.all([
    qc.invalidateQueries({ queryKey: RITUALES_QUERY_KEYS.catalogo }),
    qc.invalidateQueries({
      queryKey:
        servicioId !== undefined
          ? RITUALES_QUERY_KEYS.servicioCentros(servicioId)
          : RITUALES_QUERY_KEYS.servicioCentrosAll,
    }),
    qc.invalidateQueries({ queryKey: AGENDA_SERVICIO_PICKER_KEY }),
  ]);
}
