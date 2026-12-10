import { SupabaseCitaAdapter } from '@infra/adapters/SupabaseCitaAdapter';
import type { TCentroId } from '@domain/types';

const adapter = new SupabaseCitaAdapter();

/** Window of the delete guard (same as the sala guard). */
const GUARD_WINDOW_DAYS = 30;

export interface IUseActiveCitasByCentroResult {
  /** Counts pendiente / confirmada / en_curso citas of the centro in the next 30 days. */
  readonly check: (centroId: TCentroId) => Promise<number>;
}

/**
 * Manual trigger that counts the active citas of a centro over the next 30
 * days. Used as the delete guard before deactivating («eliminar») a centro —
 * mirror of `useActiveCitasBySala`.
 */
export function useActiveCitasByCentro(): IUseActiveCitasByCentroResult {
  const check = async (centroId: TCentroId): Promise<number> => {
    const from = new Date();
    const to = new Date(from);
    to.setDate(to.getDate() + GUARD_WINDOW_DAYS);
    return adapter.countActiveCitasByCentro(centroId, from, to);
  };

  return { check };
}
