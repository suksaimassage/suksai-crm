/**
 * useCatalogoServicios.ts — full Masajes catalogue for RitualesPage.
 *
 * Loads EVERY service (activo / inactivo / archivado) with the centros it is
 * assigned to, plus the service categories. Filtering (estado tab, categoría,
 * centro, duración, búsqueda) happens in the browser via
 * `@infra/utils/rituales.list`. Never depends on the user's first centro.
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SupabaseServicioAdapter } from '@infra/adapters/SupabaseServicioAdapter';
import { useTipoServicios } from '@infra/hooks/useTipoServicios';
import { RITUALES_QUERY_KEYS } from '@infra/hooks/rituales.queryKeys';
import type { IServicioCatalogo, ITipoServicio } from '@domain/models';

// Adapter singleton — module scope avoids re-instantiation on every render
const servicioAdapter = new SupabaseServicioAdapter();

export interface IUseCatalogoServiciosResult {
  readonly servicios: readonly IServicioCatalogo[];
  readonly tipoServicios: readonly ITipoServicio[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  /** Retries both reads (for the error state's «Reintentar»). */
  readonly refetch: () => Promise<void>;
}

export const useCatalogoServicios = (): IUseCatalogoServiciosResult => {
  const catalogo = useQuery({
    queryKey: RITUALES_QUERY_KEYS.catalogo,
    queryFn: () => servicioAdapter.findCatalogo(),
    staleTime: 1000 * 60 * 5, // 5 min — catalogue changes infrequently
  });
  const tipos = useTipoServicios();
  const qc = useQueryClient();

  const refetch = async (): Promise<void> => {
    await Promise.all([
      catalogo.refetch(),
      qc.refetchQueries({ queryKey: RITUALES_QUERY_KEYS.tipoServicios }),
    ]);
  };

  return {
    servicios: catalogo.data ?? [],
    tipoServicios: tipos.tipoServicios,
    isLoading: catalogo.isLoading || tipos.isLoading,
    isError: catalogo.isError || tipos.isError,
    refetch,
  };
};
