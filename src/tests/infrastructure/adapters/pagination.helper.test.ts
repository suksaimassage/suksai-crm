import { describe, it, expect, vi } from 'vitest';
import {
  buildPaginatedResult,
  fetchAllRows,
  POSTGREST_MAX_ROWS,
} from '@infra/adapters/pagination.helper';

describe('fetchAllRows', () => {
  /** Serves `total` sequential rows in [from, to] windows, like PostgREST .range(). */
  const serve = (total: number) =>
    vi.fn((from: number, to: number) =>
      Promise.resolve({
        data: Array.from(
          { length: Math.max(0, Math.min(to, total - 1) - from + 1) },
          (_, i) => from + i,
        ),
        error: null,
      }),
    );

  it('defaults the window size to the PostgREST cap (1000)', async () => {
    expect(POSTGREST_MAX_ROWS).toBe(1000);
    const buildPage = serve(3);

    await fetchAllRows(buildPage);

    expect(buildPage).toHaveBeenCalledWith(0, 999);
  });

  it('a short first page ends the loop after one request', async () => {
    const buildPage = serve(3);

    await expect(fetchAllRows(buildPage, 10)).resolves.toEqual([0, 1, 2]);
    expect(buildPage).toHaveBeenCalledTimes(1);
  });

  it('loops over consecutive windows and concatenates every page in order', async () => {
    const buildPage = serve(25);

    const rows = await fetchAllRows(buildPage, 10);

    expect(rows).toEqual(Array.from({ length: 25 }, (_, i) => i));
    expect(buildPage.mock.calls).toEqual([
      [0, 9],
      [10, 19],
      [20, 29],
    ]);
  });

  it('an exact multiple of the page size needs one extra (empty) request', async () => {
    const buildPage = serve(20);

    await expect(fetchAllRows(buildPage, 10)).resolves.toHaveLength(20);
    expect(buildPage).toHaveBeenCalledTimes(3);
  });

  it('treats data: null as an empty page', async () => {
    const buildPage = vi.fn(() => Promise.resolve({ data: null, error: null }));

    await expect(fetchAllRows(buildPage, 10)).resolves.toEqual([]);
  });

  it('throws with the PostgREST message when a later page fails (no partial result)', async () => {
    const buildPage = vi.fn((from: number) =>
      Promise.resolve(
        from === 0
          ? { data: Array.from({ length: 10 }, (_, i) => i), error: null }
          : { data: null, error: { message: 'canceling statement due to timeout' } },
      ),
    );

    await expect(fetchAllRows(buildPage, 10)).rejects.toThrow('canceling statement due to timeout');
  });

  it.each([[0], [-5], [2.5]])(
    'rejects a non-positive / non-integer page size (%j) without querying',
    async (pageSize) => {
      const buildPage = serve(3);

      await expect(fetchAllRows(buildPage, pageSize)).rejects.toThrow(RangeError);
      expect(buildPage).not.toHaveBeenCalled();
    },
  );
});

describe('buildPaginatedResult', () => {
  it('returns correct structure with explicit params', () => {
    const data = ['a', 'b', 'c'];
    const result = buildPaginatedResult(data, 10, { page: 1, perPage: 3 });

    expect(result.data).toEqual(['a', 'b', 'c']);
    expect(result.total).toBe(10);
    expect(result.page).toBe(1);
    expect(result.perPage).toBe(3);
    expect(result.totalPages).toBe(4); // ceil(10/3)
  });

  it('uses data.length as total when count is null', () => {
    const data = [1, 2, 3];
    const result = buildPaginatedResult(data, null, { page: 1, perPage: 10 });

    expect(result.total).toBe(3);
    expect(result.totalPages).toBe(1);
  });

  it('defaults to page=1 and perPage=50 when params are undefined', () => {
    const data = ['x'];
    const result = buildPaginatedResult(data, 1, undefined);

    expect(result.page).toBe(1);
    expect(result.perPage).toBe(50);
  });

  it('computes totalPages as ceil(total / perPage)', () => {
    const result = buildPaginatedResult([], 101, { page: 1, perPage: 50 });
    expect(result.totalPages).toBe(3); // ceil(101/50)
  });

  it('returns totalPages=0 for empty dataset with count=0', () => {
    const result = buildPaginatedResult([], 0, { page: 1, perPage: 10 });
    expect(result.totalPages).toBe(0); // ceil(0/10)
  });

  it('returns totalPages=1 when total equals perPage exactly', () => {
    const data = [1, 2, 3, 4, 5];
    const result = buildPaginatedResult(data, 5, { page: 1, perPage: 5 });
    expect(result.totalPages).toBe(1);
  });

  it('preserves provided page number', () => {
    const result = buildPaginatedResult([], 100, { page: 5, perPage: 10 });
    expect(result.page).toBe(5);
  });

  it('works with empty data array', () => {
    const result = buildPaginatedResult([], null, undefined);
    expect(result.data).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(0);
  });
});
