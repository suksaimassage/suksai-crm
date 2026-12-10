import type { IPaginationParams, IPaginatedResult } from '@domain/types';

/**
 * PostgREST caps every response at `max-rows` (1000 on Supabase by default).
 * `fetchAllRows` requests consecutive `.range(from, to)` windows of this size
 * until a short page signals the end.
 */
export const POSTGREST_MAX_ROWS = 1000;

/** Minimal shape of an awaited PostgREST list response. */
interface IPostgrestListResponse {
  readonly data: readonly unknown[] | null;
  readonly error: { readonly message: string } | null;
}

/**
 * Downloads every row of a query by looping over `.range()` windows.
 *
 * `buildPage(from, to)` must return the query with `.range(from, to)` applied
 * AND a deterministic `.order(...)` (otherwise pages may overlap or skip rows).
 * Rows are returned untyped (`unknown`) — callers narrow them.
 *
 * @throws Error with the PostgREST message when any page fails.
 */
export async function fetchAllRows(
  buildPage: (from: number, to: number) => PromiseLike<IPostgrestListResponse>,
  pageSize: number = POSTGREST_MAX_ROWS,
): Promise<readonly unknown[]> {
  // A non-positive page size would never advance `from` — fail fast instead of looping.
  if (!Number.isInteger(pageSize) || pageSize < 1) {
    throw new RangeError(
      `fetchAllRows: pageSize must be a positive integer (got ${String(pageSize)})`,
    );
  }
  const rows: unknown[] = [];
  for (let from = 0; ; from += pageSize) {
    const result = await buildPage(from, from + pageSize - 1);
    if (result.error !== null) throw new Error(result.error.message);
    const page = result.data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export function buildPaginatedResult<T>(
  data: T[],
  count: number | null,
  params?: IPaginationParams,
): IPaginatedResult<T> {
  const perPage = params?.perPage ?? 50;
  const page = params?.page ?? 1;
  const total = count ?? data.length;
  return {
    data,
    total,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage),
  };
}
