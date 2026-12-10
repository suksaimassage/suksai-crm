import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';
import { SupabaseServicioAdapter } from '@infra/adapters/SupabaseServicioAdapter';
import { invalidateCatalogoServicios } from '@infra/hooks/rituales.queryKeys';
import { diffCentroIds } from '@infra/utils/rituales.list';
import type { IServicio, IUpdateServicioDTO } from '@domain/models';
import type { TServicioId, TCentroId } from '@domain/types';

const adapter = new SupabaseServicioAdapter();

export interface IUpdateServicioInput {
  readonly id: TServicioId;
  readonly dto: IUpdateServicioDTO;
  /**
   * Desired centro assignment. Omit to leave assignments untouched. The diff is
   * computed against what is stored NOW (`findCentroIds`), not against a
   * possibly stale client copy, so rows are never duplicated.
   */
  readonly centroIds?: readonly TCentroId[];
}

export function useUpdateServicio(): UseMutationResult<IServicio, Error, IUpdateServicioInput> {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, dto, centroIds }: IUpdateServicioInput) => {
      const servicio = await adapter.update(id, dto);
      if (centroIds === undefined) return servicio;

      const current = await adapter.findCentroIds(id);
      const { toAdd, toRemove } = diffCentroIds(current, centroIds);
      await Promise.all([
        ...toAdd.map((centroId) =>
          adapter.assignToCentro({
            servicioId: id,
            centroId,
            precioPersonalizado: null,
            activo: true,
          }),
        ),
        ...toRemove.map((centroId) => adapter.removeFromCentro(id, centroId)),
      ]);
      return servicio;
    },
    // onSettled: a partial failure (fields saved, a centro change failed) must
    // still refresh the catalogue.
    onSettled: (_servicio, _error, { id }) => invalidateCatalogoServicios(qc, id),
  });
}
