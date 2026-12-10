import { describe, it, expect } from 'vitest';
import {
  aggregateClienteStats,
  toEuros,
  visitsWindowStart,
  type ICompletedVisitRow,
  type IClienteStatsInput,
  type IUpcomingCitaRow,
} from '@infra/utils/clientes.stats';
import type { ICliente } from '@domain/models';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const NOW = new Date(2026, 5, 15, 12, 0, 0); // 15 Jun 2026, local
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * DAY_MS);

const cliente = (id: number): ICliente => ({
  id,
  nombre: `N${String(id)}`,
  apellidos: `A${String(id)}`,
  email: null,
  telefono: '',
  fechaNacimiento: null,
  observaciones: null,
  activo: true,
  createdAt: new Date(2024, 0, 1),
  updatedAt: new Date(2024, 0, 1),
});

const visit = (overrides: Partial<ICompletedVisitRow> = {}): ICompletedVisitRow => ({
  clienteId: 1,
  inicio: daysAgo(10),
  servicioId: 1,
  tipoServicioId: 100,
  precioEuros: 50,
  ...overrides,
});

const input = (overrides: Partial<IClienteStatsInput> = {}): IClienteStatsInput => ({
  clientes: [cliente(1)],
  visits: [],
  ultimaVisitaByCliente: new Map(),
  upcoming: [],
  tipoServicioNombreById: new Map([
    [100, 'Tailandés'],
    [200, 'Aromaterapia'],
  ]),
  ...overrides,
});

const single = (overrides: Partial<IClienteStatsInput> = {}) => {
  const [first] = aggregateClienteStats(input(overrides), NOW);
  return first;
};

// ── toEuros ───────────────────────────────────────────────────────────────────

describe('toEuros', () => {
  it.each<[unknown, number]>([
    [45.5, 45.5],
    ['45.50', 45.5],
    ['0', 0],
    ['1200', 1200],
    [0, 0],
  ])('toEuros(%o) = %d', (raw, expected) => {
    expect(toEuros(raw)).toBe(expected);
  });

  it.each<[unknown]>([
    [null],
    [undefined],
    ['abc'],
    [Number.NaN],
    [Number.POSITIVE_INFINITY],
    [{}],
  ])('returns 0 for a non-numeric value: %o', (raw) => {
    expect(toEuros(raw)).toBe(0);
  });
});

// ── visitsWindowStart ─────────────────────────────────────────────────────────

describe('visitsWindowStart', () => {
  it('mid-year → now − 365 days (older than 1 January)', () => {
    expect(visitsWindowStart(NOW).getTime()).toBe(daysAgo(365).getTime());
  });

  it('is never later than 1 January of the current year', () => {
    const now = new Date(2026, 11, 31, 23, 0);
    expect(visitsWindowStart(now).getTime()).toBeLessThanOrEqual(new Date(2026, 0, 1).getTime());
  });
});

// ── aggregateClienteStats ────────────────────────────────────────────────────

describe('aggregateClienteStats', () => {
  it('keeps the input order of clientes and gives zero stats when there is no data', () => {
    const rows = aggregateClienteStats(input({ clientes: [cliente(3), cliente(1)] }), NOW);
    expect(rows.map((r) => r.cliente.id)).toEqual([3, 1]);
    expect(rows[0]).toMatchObject({
      ultimaVisita: null,
      totalVisitasAnio: 0,
      frecuenciaVisitas: 0,
      ritualFavorito: null,
      gastoAnual: 0,
      proximaCita: null,
    });
  });

  it('YTD visits and spend count only visits since 1 January (local)', () => {
    const row = single({
      visits: [
        visit({ inicio: new Date(2026, 0, 1, 0, 0), precioEuros: 40 }), // 1 Jan 00:00 counts
        visit({ inicio: new Date(2025, 11, 31, 23, 59), precioEuros: 999 }), // last year
        visit({ inicio: daysAgo(3), precioEuros: 25.25 }),
      ],
    });
    expect(row.totalVisitasAnio).toBe(2);
    expect(row.gastoAnual).toBe(65.25);
  });

  it('rounds gastoAnual to 2 decimals', () => {
    const row = single({
      visits: [visit({ precioEuros: 0.1 }), visit({ precioEuros: 0.2 })],
    });
    expect(row.gastoAnual).toBe(0.3);
  });

  it('ignores future visits and invalid dates', () => {
    const row = single({
      visits: [visit({ inicio: daysAgo(-1) }), visit({ inicio: new Date('invalid') })],
    });
    expect(row.totalVisitasAnio).toBe(0);
    expect(row.frecuenciaVisitas).toBe(0);
  });

  it('frecuenciaVisitas = visits in the last 180 days / 6, 1 decimal', () => {
    const row = single({
      visits: [
        visit({ inicio: daysAgo(1) }),
        visit({ inicio: daysAgo(100) }),
        visit({ inicio: daysAgo(180) }), // boundary: included
        visit({ inicio: daysAgo(181) }), // outside the window
      ],
    });
    expect(row.frecuenciaVisitas).toBe(0.5); // 3 / 6
  });

  it('ritualFavorito = tipo name of the most frequent servicio in the last 365 days', () => {
    const row = single({
      visits: [
        visit({ servicioId: 1, tipoServicioId: 100 }),
        visit({ servicioId: 2, tipoServicioId: 200 }),
        visit({ servicioId: 2, tipoServicioId: 200 }),
        // older than 365 d → ignored even if frequent
        visit({ servicioId: 1, tipoServicioId: 100, inicio: daysAgo(366) }),
        visit({ servicioId: 1, tipoServicioId: 100, inicio: daysAgo(370) }),
      ],
    });
    expect(row.ritualFavorito).toBe('Aromaterapia');
  });

  it('ties for ritualFavorito keep the first servicio seen', () => {
    const row = single({
      visits: [
        visit({ servicioId: 2, tipoServicioId: 200 }),
        visit({ servicioId: 1, tipoServicioId: 100 }),
      ],
    });
    expect(row.ritualFavorito).toBe('Aromaterapia');
  });

  it('ritualFavorito is null when the winning servicio has no tipo or an unknown tipo', () => {
    expect(single({ visits: [visit({ tipoServicioId: null })] }).ritualFavorito).toBeNull();
    expect(single({ visits: [visit({ tipoServicioId: 999 })] }).ritualFavorito).toBeNull();
  });

  it('visits without servicioId still count for YTD/frecuencia but not for the ritual', () => {
    const row = single({ visits: [visit({ servicioId: null })] });
    expect(row.totalVisitasAnio).toBe(1);
    expect(row.ritualFavorito).toBeNull();
  });

  it('ultimaVisita comes from the map', () => {
    const last = daysAgo(4);
    expect(single({ ultimaVisitaByCliente: new Map([[1, last]]) }).ultimaVisita).toBe(last);
  });

  it('proximaCita = earliest strictly-future upcoming cita; past/now/invalid ones are ignored', () => {
    const soon = daysAgo(-1);
    const upcoming: IUpcomingCitaRow[] = [
      { clienteId: 1, inicio: daysAgo(-5) },
      { clienteId: 1, inicio: soon },
      { clienteId: 1, inicio: NOW },
      { clienteId: 1, inicio: daysAgo(2) },
      { clienteId: 1, inicio: new Date('invalid') },
    ];
    expect(single({ upcoming }).proximaCita).toEqual({ inicio: soon });
  });

  it('attributes stats to the right client and ignores citas of unknown clients', () => {
    const rows = aggregateClienteStats(
      input({
        clientes: [cliente(1), cliente(2)],
        visits: [visit({ clienteId: 2 }), visit({ clienteId: 2 }), visit({ clienteId: 99 })],
      }),
      NOW,
    );
    expect(rows.map((r) => r.totalVisitasAnio)).toEqual([0, 2]);
  });
});
