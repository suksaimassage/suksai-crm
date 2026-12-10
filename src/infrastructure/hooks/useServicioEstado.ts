/**
 * useServicioEstado.ts — estado transitions for a servicio.
 *
 *   useArchivarServicio   → 'archivado'  («Eliminar servicio»: recoverable soft-delete)
 *   useDesactivarServicio → 'inactivo'
 *   useActivarServicio    → 'activo'     (also «Restaurar» from archivado)
 *
 * Each mutation takes the servicio id and owns the cache invalidation.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';
import { SupabaseServicioAdapter } from '@infra/adapters/SupabaseServicioAdapter';
import { invalidateCatalogoServicios } from '@infra/hooks/rituales.queryKeys';
import type { IServicio } from '@domain/models';
import type { TEstadoServicio, TServicioId } from '@domain/types';

const adapter = new SupabaseServicioAdapter();

export type TServicioEstadoMutation = UseMutationResult<IServicio, Error, TServicioId>;

function useSetEstadoServicio(estado: TEstadoServicio): TServicioEstadoMutation {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: TServicioId) => adapter.setEstado(id, estado),
    onSuccess: (_servicio, id) => invalidateCatalogoServicios(qc, id),
  });
}

export const useArchivarServicio = (): TServicioEstadoMutation => useSetEstadoServicio('archivado');

export const useDesactivarServicio = (): TServicioEstadoMutation =>
  useSetEstadoServicio('inactivo');

export const useActivarServicio = (): TServicioEstadoMutation => useSetEstadoServicio('activo');
