import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import { SupabaseServicioAdapter } from '@infra/adapters/SupabaseServicioAdapter';
import { RITUALES_QUERY_KEYS } from '@infra/hooks/rituales.queryKeys';
import type { TServicioId, TCentroId } from '@domain/types';

const servicioAdapter = new SupabaseServicioAdapter();

/**
 * Returns the centroIds a servicio is currently assigned to (one read on
 * `servicios_centro`, deduplicated). Enabled only when servicioId is defined.
 */
export function useServicioCentros(
  servicioId: TServicioId | undefined,
): UseQueryResult<readonly TCentroId[]> {
  return useQuery({
    queryKey:
      servicioId !== undefined
        ? RITUALES_QUERY_KEYS.servicioCentros(servicioId)
        : RITUALES_QUERY_KEYS.servicioCentrosAll,
    queryFn: async (): Promise<readonly TCentroId[]> => {
      if (servicioId === undefined) return [];
      return servicioAdapter.findCentroIds(servicioId);
    },
    enabled: servicioId !== undefined,
    staleTime: 1000 * 60 * 2,
  });
}
