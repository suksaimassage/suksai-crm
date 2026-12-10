/**
 * useRitualesListState — UI state of the Masajes catalogue: filters (estado
 * tab, categoría, centro, duración, búsqueda), sort key and grid / list view.
 * Pure state only; filtering / counting lives in `@infra/utils/rituales.list`.
 */

import { useState } from 'react';
import type { TCentroId, TTipoServicioId } from '@domain/types';
import { RITUALES_FILTROS_INICIALES } from '@infra/utils/rituales.list';
import type {
  IRitualesFiltros,
  TDuracionFiltro,
  TRitualesSortKey,
  TRitualesTab,
} from '@infra/utils/rituales.list';

export type TRitualesView = 'cuadricula' | 'lista';

export const RITUALES_SORT_KEYS: readonly TRitualesSortKey[] = ['nombre', 'precio', 'duracion'];

export interface IRitualesListState {
  readonly filtros: IRitualesFiltros;
  readonly sortKey: TRitualesSortKey;
  readonly view: TRitualesView;
  /** True when any filter differs from the initial state («Limpiar filtros»). */
  readonly hasCustomFilters: boolean;
  readonly setTab: (tab: TRitualesTab) => void;
  readonly setCategoria: (id: TTipoServicioId | null) => void;
  readonly setCentro: (id: TCentroId | null) => void;
  readonly setDuracion: (duracion: TDuracionFiltro) => void;
  readonly setBusqueda: (value: string) => void;
  readonly setSortKey: (key: TRitualesSortKey) => void;
  readonly setView: (view: TRitualesView) => void;
  readonly clearFilters: () => void;
}

export const useRitualesListState = (): IRitualesListState => {
  const [filtros, setFiltros] = useState<IRitualesFiltros>(RITUALES_FILTROS_INICIALES);
  const [sortKey, setSortKey] = useState<TRitualesSortKey>('nombre');
  const [view, setView] = useState<TRitualesView>('cuadricula');

  const patch = (next: Partial<IRitualesFiltros>): void => {
    setFiltros((prev) => ({ ...prev, ...next }));
  };

  const initial = RITUALES_FILTROS_INICIALES;
  const hasCustomFilters =
    filtros.tab !== initial.tab ||
    filtros.tipoServicioId !== initial.tipoServicioId ||
    filtros.centroId !== initial.centroId ||
    filtros.duracion !== initial.duracion ||
    filtros.busqueda.trim() !== initial.busqueda;

  return {
    filtros,
    sortKey,
    view,
    hasCustomFilters,
    setTab: (tab) => {
      patch({ tab });
    },
    setCategoria: (tipoServicioId) => {
      patch({ tipoServicioId });
    },
    setCentro: (centroId) => {
      patch({ centroId });
    },
    setDuracion: (duracion) => {
      patch({ duracion });
    },
    setBusqueda: (busqueda) => {
      patch({ busqueda });
    },
    setSortKey,
    setView,
    clearFilters: () => {
      setFiltros(RITUALES_FILTROS_INICIALES);
    },
  };
};
