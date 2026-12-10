/**
 * servicio.actions.tsx — the «…» menu entries of a service, by estado:
 *
 *   activo     Editar · Desactivar · Eliminar
 *   inactivo   Editar · Activar    · Eliminar
 *   archivado  Editar · Restaurar
 *
 * Estado changes are disabled while a mutation for the same service is
 * pending. Shared by the grid card and the list row.
 */

import type { TFunction } from 'i18next';
import type { IServicioCatalogo } from '@domain/models';
import type { TServicioId } from '@domain/types';
import type { IServicioMenuAction } from './ServicioActionsMenu';
import { IcoPencil, IcoPower, IcoRestore, IcoTrash } from './rituales.icons';

export interface IServicioHandlers {
  readonly onEdit: (servicio: IServicioCatalogo) => void;
  readonly onDesactivar: (servicio: IServicioCatalogo) => void;
  /** Activar (inactivo → activo) and Restaurar (archivado → activo). */
  readonly onActivar: (servicio: IServicioCatalogo) => void;
  /** «Eliminar» = archive (recoverable); opens the confirmation dialog. */
  readonly onEliminar: (servicio: IServicioCatalogo) => void;
  /** Service whose estado mutation is in flight (its estado actions are disabled). */
  readonly busyId: TServicioId | null;
}

export function buildServicioActions(
  servicio: IServicioCatalogo,
  handlers: IServicioHandlers,
  t: TFunction<'rituales'>,
): readonly IServicioMenuAction[] {
  const busy = handlers.busyId === servicio.id;
  const edit: IServicioMenuAction = {
    id: 'edit',
    label: t('card.menu.editar'),
    icon: <IcoPencil />,
    onSelect: () => {
      handlers.onEdit(servicio);
    },
  };
  const eliminar: IServicioMenuAction = {
    id: 'eliminar',
    label: t('card.menu.eliminar'),
    icon: <IcoTrash />,
    danger: true,
    disabled: busy,
    onSelect: () => {
      handlers.onEliminar(servicio);
    },
  };

  switch (servicio.estado) {
    case 'activo':
      return [
        edit,
        {
          id: 'desactivar',
          label: t('card.menu.desactivar'),
          icon: <IcoPower />,
          disabled: busy,
          onSelect: () => {
            handlers.onDesactivar(servicio);
          },
        },
        eliminar,
      ];
    case 'inactivo':
      return [
        edit,
        {
          id: 'activar',
          label: t('card.menu.activar'),
          icon: <IcoPower />,
          disabled: busy,
          onSelect: () => {
            handlers.onActivar(servicio);
          },
        },
        eliminar,
      ];
    case 'archivado':
      return [
        edit,
        {
          id: 'restaurar',
          label: t('card.menu.restaurar'),
          icon: <IcoRestore />,
          disabled: busy,
          onSelect: () => {
            handlers.onActivar(servicio);
          },
        },
      ];
  }
}
