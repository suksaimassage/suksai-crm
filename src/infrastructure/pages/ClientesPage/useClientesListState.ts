/**
 * useClientesListState — view state of the client list (segment, search, sort,
 * page, page size, list/grid view) and the rows derived from it.
 *
 * Every change of segment / search / sort / page size goes back to page 1; the
 * rendered page is always clamped (`paginate` → `clampPage`) so a shrinking set
 * never leaves the user on an empty page.
 *
 * No memoization: filtering + sorting a few hundred rows is O(n log n) and cheap,
 * and none of the derived values feed a memo() child or an effect dependency.
 */

import { useState } from 'react';
import { useDebouncedValue } from '@infra/hooks/useDebouncedValue';
import {
  clampPage,
  countBySegment,
  filterBySegment,
  matchesClienteSearch,
  paginate,
  sortClientes,
} from '@infra/utils/clientes.list';
import type { IPaginatedRows, TClienteSortKey } from '@infra/utils/clientes.list';
import type { IClienteTableRow, TClienteSegmentFilter } from './Clientes.types';

export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
export type TPageSize = (typeof PAGE_SIZE_OPTIONS)[number];

export const SORT_KEYS: readonly TClienteSortKey[] = [
  'ultimaVisita',
  'nombre',
  'proximaCita',
  'gastoAnual',
  'frecuencia',
];

export type TClientesView = 'lista' | 'cuadricula';

export interface IClientesListState {
  readonly segment: TClienteSegmentFilter;
  readonly search: string;
  readonly sortKey: TClienteSortKey;
  readonly pageSize: TPageSize;
  readonly view: TClientesView;
  /** Tab counters over ALL rows (not the filtered view). */
  readonly counts: Readonly<Record<TClienteSegmentFilter, number>>;
  /** Filtered + searched + sorted rows (every page) — what «Exportar» downloads. */
  readonly visibleRows: readonly IClienteTableRow[];
  readonly pageData: IPaginatedRows<IClienteTableRow>;
  readonly isFiltered: boolean;
  readonly setSegment: (segment: TClienteSegmentFilter) => void;
  readonly setSearch: (value: string) => void;
  readonly setSortKey: (key: TClienteSortKey) => void;
  readonly setPageSize: (size: TPageSize) => void;
  readonly setPage: (page: number) => void;
  readonly setView: (view: TClientesView) => void;
  readonly clearFilters: () => void;
}

const SEARCH_DEBOUNCE_MS = 150;

export const useClientesListState = (rows: readonly IClienteTableRow[]): IClientesListState => {
  const [segment, setSegmentState] = useState<TClienteSegmentFilter>('todos');
  const [search, setSearchState] = useState('');
  const [sortKey, setSortKeyState] = useState<TClienteSortKey>('ultimaVisita');
  const [pageSize, setPageSizeState] = useState<TPageSize>(10);
  const [page, setPageState] = useState(1);
  const [view, setView] = useState<TClientesView>('lista');

  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);

  const counts = countBySegment(rows);
  const visibleRows = sortClientes(
    filterBySegment(rows, segment).filter((row) => matchesClienteSearch(row, debouncedSearch)),
    sortKey,
  );
  const pageData = paginate(visibleRows, page, pageSize);

  const setSegment = (next: TClienteSegmentFilter): void => {
    setSegmentState(next);
    setPageState(1);
  };
  const setSearch = (value: string): void => {
    setSearchState(value);
    setPageState(1);
  };
  const setSortKey = (key: TClienteSortKey): void => {
    setSortKeyState(key);
    setPageState(1);
  };
  const setPageSize = (size: TPageSize): void => {
    setPageSizeState(size);
    setPageState(1);
  };
  const setPage = (next: number): void => {
    setPageState(clampPage(next, visibleRows.length, pageSize));
  };
  const clearFilters = (): void => {
    setSegmentState('todos');
    setSearchState('');
    setPageState(1);
  };

  return {
    segment,
    search,
    sortKey,
    pageSize,
    view,
    counts,
    visibleRows,
    pageData,
    isFiltered: segment !== 'todos' || search.trim() !== '',
    setSegment,
    setSearch,
    setSortKey,
    setPageSize,
    setPage,
    setView,
    clearFilters,
  };
};
