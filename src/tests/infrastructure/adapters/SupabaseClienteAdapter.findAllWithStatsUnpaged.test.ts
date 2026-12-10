/**
 * SupabaseClienteAdapter.findAllWithStatsUnpaged.test.ts
 *
 * Contract of the single-load client list query: five PostgREST reads
 * (clientes, completed past citas, clientes_ultima_visita view, upcoming citas,
 * tipo_servicios), each looped over `.range()` windows by `fetchAllRows`, then
 * folded by `aggregateClienteStats` (covered in depth by clientes.stats.test.ts).
 *
 * The supabase singleton is replaced by a recording query builder: every
 * `from(table)` returns a fresh chain that records its calls, and the awaited
 * response is resolved per query (table + estado filter + range window).
 */

import { vi, describe, it, expect, beforeEach } from 'vitest';

// ── Recording query builder ───────────────────────────────────────────────────

type TQueryKind = 'clientes' | 'visits' | 'ultima' | 'upcoming' | 'tipos';

interface IRecordedQuery {
  readonly table: string;
  readonly calls: { readonly method: string; readonly args: readonly unknown[] }[];
}

interface IResponse {
  readonly data: readonly unknown[] | null;
  readonly error: { readonly message: string } | null;
}

const { recorded, responders, fromMock } = vi.hoisted(() => {
  const recordedQueries: IRecordedQuery[] = [];
  const responderMap = new Map<TQueryKind, (from: number, to: number) => IResponse>();

  const kindOf = (query: IRecordedQuery): TQueryKind => {
    if (query.table === 'clientes') return 'clientes';
    if (query.table === 'clientes_ultima_visita') return 'ultima';
    if (query.table === 'tipo_servicios') return 'tipos';
    return query.calls.some((c) => c.method === 'eq' && c.args[1] === 'completada')
      ? 'visits'
      : 'upcoming';
  };

  const from = (table: string): unknown => {
    const query: IRecordedQuery = { table, calls: [] };
    recordedQueries.push(query);
    const chain: Record<string, unknown> = {};
    for (const method of ['select', 'eq', 'in', 'gt', 'gte', 'lte', 'order']) {
      chain[method] = (...args: unknown[]) => {
        query.calls.push({ method, args });
        return chain;
      };
    }
    chain.range = (fromIdx: number, toIdx: number) => {
      query.calls.push({ method: 'range', args: [fromIdx, toIdx] });
      const responder = responderMap.get(kindOf(query));
      return Promise.resolve(
        responder !== undefined ? responder(fromIdx, toIdx) : { data: [], error: null },
      );
    };
    return chain;
  };

  return { recorded: recordedQueries, responders: responderMap, fromMock: vi.fn(from) };
});

vi.mock('@infra/adapters/supabase.client', () => ({
  supabase: { from: fromMock, rpc: vi.fn() },
}));

const { SupabaseClienteAdapter } = await import('@infra/adapters/SupabaseClienteAdapter');
const { POSTGREST_MAX_ROWS } = await import('@infra/adapters/pagination.helper');

// ── Fixtures ──────────────────────────────────────────────────────────────────

const NOW = new Date(2026, 5, 15, 12, 0, 0); // 15 Jun 2026, local

const clienteRow = (
  id: number,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> => ({
  id,
  nombre: `Nombre${String(id)}`,
  apellidos: `Apellido${String(id)}`,
  email: `c${String(id)}@example.com`,
  telefono: '612345678',
  observaciones: null,
  activo: true,
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-02T00:00:00Z',
  ...overrides,
});

const daysAgoIso = (days: number): string =>
  new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

const respond = (kind: TQueryKind, data: readonly unknown[]): void => {
  responders.set(kind, () => ({ data, error: null }));
};

const queriesOf = (table: string): IRecordedQuery[] => recorded.filter((q) => q.table === table);

const callArgs = (query: IRecordedQuery, method: string): (readonly unknown[])[] =>
  query.calls.filter((c) => c.method === method).map((c) => c.args);

beforeEach(() => {
  recorded.length = 0;
  responders.clear();
  fromMock.mockClear();
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('SupabaseClienteAdapter.findAllWithStatsUnpaged — queries', () => {
  it('issues the five reads (clientes, 2× citas, view, tipo_servicios)', async () => {
    await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(recorded.map((q) => q.table).sort()).toEqual(
      ['citas', 'citas', 'clientes', 'clientes_ultima_visita', 'tipo_servicios'].sort(),
    );
  });

  it('completed-visits query: estado=completada, window [visitsWindowStart, now], ordered by id', async () => {
    await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    const visits = queriesOf('citas').find((q) =>
      q.calls.some((c) => c.method === 'eq' && c.args[1] === 'completada'),
    );
    expect(visits).toBeDefined();
    if (visits === undefined) return;
    // window start = min(1 Jan local, now − 365 d) → now − 365 d here
    expect(callArgs(visits, 'gte')).toEqual([['fecha_inicio', daysAgoIso(365)]]);
    expect(callArgs(visits, 'lte')).toEqual([['fecha_inicio', NOW.toISOString()]]);
    expect(callArgs(visits, 'order')).toEqual([['id']]);
    expect(String(callArgs(visits, 'select')[0]?.[0])).toContain(
      'servicios(precio, tipo_servicio)',
    );
  });

  it('upcoming query: estado IN (sin_asignar, pendiente, confirmada) and fecha_inicio > now', async () => {
    await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    const upcoming = queriesOf('citas').find((q) => q.calls.some((c) => c.method === 'in'));
    expect(upcoming).toBeDefined();
    if (upcoming === undefined) return;
    expect(callArgs(upcoming, 'in')).toEqual([
      ['estado', ['sin_asignar', 'pendiente', 'confirmada']],
    ]);
    expect(callArgs(upcoming, 'gt')).toEqual([['fecha_inicio', NOW.toISOString()]]);
  });

  it('never filters citas by cliente id (window queries only)', async () => {
    await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    for (const q of queriesOf('citas')) {
      expect(q.calls.some((c) => c.args[0] === 'cliente_id')).toBe(false);
    }
  });

  it('every query requests the first window [0, POSTGREST_MAX_ROWS − 1]', async () => {
    await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    for (const q of recorded) {
      expect(callArgs(q, 'range')).toEqual([[0, POSTGREST_MAX_ROWS - 1]]);
    }
  });

  it('loops over .range() windows when the clientes table exceeds the PostgREST cap', async () => {
    const all = Array.from({ length: POSTGREST_MAX_ROWS + 2 }, (_, i) => clienteRow(i + 1));
    responders.set('clientes', (from, to) => ({ data: all.slice(from, to + 1), error: null }));

    const result = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(result).toHaveLength(POSTGREST_MAX_ROWS + 2);
    expect(queriesOf('clientes').map((q) => callArgs(q, 'range')[0])).toEqual([
      [0, POSTGREST_MAX_ROWS - 1],
      [POSTGREST_MAX_ROWS, 2 * POSTGREST_MAX_ROWS - 1],
    ]);
  });
});

describe('SupabaseClienteAdapter.findAllWithStatsUnpaged — mapping', () => {
  it('returns [] when there are no clients', async () => {
    await expect(new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW)).resolves.toEqual([]);
  });

  it('includes deactivated clients and maps the cliente model', async () => {
    respond('clientes', [clienteRow(1), clienteRow(2, { activo: false, apellidos: null })]);

    const [first, second] = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(first.cliente).toMatchObject({ id: 1, nombre: 'Nombre1', activo: true });
    expect(second.cliente).toMatchObject({ id: 2, activo: false, apellidos: '' });
  });

  it('zero stats for a client without citas', async () => {
    respond('clientes', [clienteRow(1)]);

    const [row] = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(row).toMatchObject({
      ultimaVisita: null,
      totalVisitasAnio: 0,
      frecuenciaVisitas: 0,
      ritualFavorito: null,
      gastoAnual: 0,
      proximaCita: null,
    });
  });

  it('aggregates visits: gasto in EUROS from numeric strings, ritual name from tipo_servicios', async () => {
    respond('clientes', [clienteRow(1)]);
    respond('visits', [
      {
        id: 10,
        cliente_id: 1,
        fecha_inicio: daysAgoIso(10),
        servicio_id: 5,
        servicios: { precio: '45.50', tipo_servicio: 3 },
      },
      {
        id: 11,
        cliente_id: 1,
        fecha_inicio: daysAgoIso(20),
        servicio_id: 5,
        servicios: { precio: 60, tipo_servicio: 3 },
      },
    ]);
    respond('tipos', [{ id: 3, nombre: 'Tradicional Tailandés' }]);

    const [row] = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(row.gastoAnual).toBe(105.5);
    expect(row.totalVisitasAnio).toBe(2);
    expect(row.frecuenciaVisitas).toBe(0.3); // 2 / 6 → 0.33 → 0.3
    expect(row.ritualFavorito).toBe('Tradicional Tailandés');
  });

  it('treats a missing servicios join as 0 € and no ritual type', async () => {
    respond('clientes', [clienteRow(1)]);
    respond('visits', [
      { id: 10, cliente_id: 1, fecha_inicio: daysAgoIso(5), servicio_id: 9, servicios: null },
    ]);

    const [row] = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(row.gastoAnual).toBe(0);
    expect(row.totalVisitasAnio).toBe(1);
    expect(row.ritualFavorito).toBeNull();
  });

  it('skips cita rows with null cliente_id or null fecha_inicio', async () => {
    respond('clientes', [clienteRow(1)]);
    respond('visits', [
      { id: 1, cliente_id: null, fecha_inicio: daysAgoIso(5), servicio_id: 1, servicios: null },
      { id: 2, cliente_id: 1, fecha_inicio: null, servicio_id: 1, servicios: null },
    ]);
    respond('upcoming', [
      { id: 3, cliente_id: null, fecha_inicio: daysAgoIso(-3) },
      { id: 4, cliente_id: 1, fecha_inicio: null },
    ]);

    const [row] = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(row.totalVisitasAnio).toBe(0);
    expect(row.proximaCita).toBeNull();
  });

  it('ultimaVisita comes from the clientes_ultima_visita view; null rows are ignored', async () => {
    respond('clientes', [clienteRow(1), clienteRow(2)]);
    respond('ultima', [
      { cliente_id: 1, ultima_visita: '2026-05-01T10:00:00Z' },
      { cliente_id: 2, ultima_visita: null },
      { cliente_id: null, ultima_visita: '2026-05-02T10:00:00Z' },
    ]);

    const [first, second] = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(first.ultimaVisita?.toISOString()).toBe('2026-05-01T10:00:00.000Z');
    expect(second.ultimaVisita).toBeNull();
  });

  it('proximaCita is the earliest upcoming cita of the client', async () => {
    respond('clientes', [clienteRow(1)]);
    respond('upcoming', [
      { id: 1, cliente_id: 1, fecha_inicio: daysAgoIso(-7) },
      { id: 2, cliente_id: 1, fecha_inicio: daysAgoIso(-2) },
    ]);

    const [row] = await new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW);

    expect(row.proximaCita?.inicio.toISOString()).toBe(daysAgoIso(-2));
  });
});

describe('SupabaseClienteAdapter.findAllWithStatsUnpaged — errors', () => {
  it.each<[TQueryKind]>([['clientes'], ['visits'], ['ultima'], ['upcoming'], ['tipos']])(
    'rejects with the PostgREST message when the %s query fails',
    async (kind) => {
      responders.set(kind, () => ({ data: null, error: { message: `${kind} failed` } }));

      await expect(new SupabaseClienteAdapter().findAllWithStatsUnpaged(NOW)).rejects.toThrow(
        `${kind} failed`,
      );
    },
  );
});
