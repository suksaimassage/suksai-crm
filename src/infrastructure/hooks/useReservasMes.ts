import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { SupabaseCitaAdapter } from '@infra/adapters/SupabaseCitaAdapter';
import { RITUALES_QUERY_KEYS } from '@infra/hooks/rituales.queryKeys';
import type { TCentroId } from '@domain/types';

const adapter = new SupabaseCitaAdapter();

/**
 * Non-cancelled / non-no-show citas in the current local calendar month —
 * across every centro when `centroId` is null, or for the chosen centro.
 */
export const useReservasMes = (centroId: TCentroId | null): UseQueryResult<number> => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  return useQuery({
    queryKey: RITUALES_QUERY_KEYS.reservasMes(centroId, year, month),
    queryFn: () => adapter.countReservasMes(centroId, year, month),
    staleTime: 5 * 60_000,
  });
};
