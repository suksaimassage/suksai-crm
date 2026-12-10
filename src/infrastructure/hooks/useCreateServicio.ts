import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';
import { SupabaseServicioAdapter } from '@infra/adapters/SupabaseServicioAdapter';
import { invalidateCatalogoServicios } from '@infra/hooks/rituales.queryKeys';
import { uniqueCentroIds } from '@infra/utils/rituales.list';
import type { ICreateServicioDTO, IServicio } from '@domain/models';
import type { TCentroId } from '@domain/types';

const adapter = new SupabaseServicioAdapter();

export interface ICreateServicioInput {
  readonly dto: ICreateServicioDTO;
  readonly centroIds: readonly TCentroId[];
}

/**
 * Creates a servicio and assigns it to each selected centro (deduplicated —
 * `servicios_centro` has no UNIQUE constraint). Owns the cache: invalidates the
 * catalogue on settle, so a partial failure (servicio created, an assignment
 * failed) is still reflected.
 */
export function useCreateServicio(): UseMutationResult<IServicio, Error, ICreateServicioInput> {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ dto, centroIds }: ICreateServicioInput) => {
      const servicio = await adapter.create(dto);
      await Promise.all(
        uniqueCentroIds(centroIds).map((centroId) =>
          adapter.assignToCentro({
            servicioId: servicio.id,
            centroId,
            precioPersonalizado: null,
            activo: true,
          }),
        ),
      );
      return servicio;
    },
    onSettled: (servicio) => invalidateCatalogoServicios(qc, servicio?.id),
  });
}
