/**
 * useDashboardData.test.tsx
 *
 * Single data source of the redesigned Dashboard. The three ADAPTERS are
 * class-mocked (never Supabase, never the domain): the real `dashboardMetrics`
 * derivations run on the mapped rows.
 *
 * Contract under test:
 *   - centro scope    → fetchDashboardCitas(scope, window) + horarios.findByCentro
 *                       + usuarios.findByCentro (team names)
 *   - terapeuta scope → horarios.findByUsuario, no usuarios query
 *   - null scope      → nothing fetched, empty result
 *   - row mapping (precio string → number, null joins, null estado, full names)
 *   - team names: usuarios map → cita therapist name → '—'
 *   - error flag, period change → new fetch window
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const fetchDashboardCitas = vi.fn();
const horarioFindByCentro = vi.fn();
const horarioFindByUsuario = vi.fn();
const usuarioFindByCentro = vi.fn();

// Real classes so the hook's module-scope `new XxxAdapter()` is valid; prototype
// methods delegate to the shared spies through closure.
vi.mock('@infra/adapters/SupabaseDashboardAdapter', () => ({
  SupabaseDashboardAdapter: class {
    fetchDashboardCitas(...args: unknown[]): unknown {
      return fetchDashboardCitas(...args);
    }
  },
}));

vi.mock('@infra/adapters/SupabaseHorarioAdapter', () => ({
  SupabaseHorarioAdapter: class {
    findByCentro(...args: unknown[]): unknown {
      return horarioFindByCentro(...args);
    }
    findByUsuario(...args: unknown[]): unknown {
      return horarioFindByUsuario(...args);
    }
  },
}));

vi.mock('@infra/adapters/SupabaseUsuarioAdapter', () => ({
  SupabaseUsuarioAdapter: class {
    findByCentro(...args: unknown[]): unknown {
      return usuarioFindByCentro(...args);
    }
  },
}));

import { useDashboardData } from '@infra/hooks/useDashboardData';
import type { TDashboardScope } from '@infra/hooks/useDashboardData';
import type { IDashboardCitaRow } from '@infra/adapters/SupabaseDashboardAdapter';
import { resolveFetchWindow } from '@domain/services/dashboardMetrics';
import type { TDashboardPeriod } from '@domain/services/dashboardMetrics';
import type { IHorarioTrabajo } from '@domain/models';

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** Wed 18 Mar 2026, 08:00 local (Europe/Madrid, UTC+1). */
const NOW = new Date(2026, 2, 18, 8, 0);
const CENTRO_SCOPE: TDashboardScope = { kind: 'centro', centroId: 10 };
const TERAPEUTA_SCOPE: TDashboardScope = { kind: 'terapeuta', usuarioId: 7 };

function row(overrides: Partial<IDashboardCitaRow> = {}): IDashboardCitaRow {
  return {
    id: 1,
    usuario_id: 1,
    cliente_id: 100,
    // 10:00–11:00 Madrid.
    fecha_inicio: '2026-03-18T09:00:00.000Z',
    fecha_fin: '2026-03-18T10:00:00.000Z',
    estado: 'confirmada',
    clientes: { nombre: 'Lucía', apellidos: 'Gómez' },
    usuarios: { nombre: 'Ana', apellidos: 'Pérez' },
    salas: { nombre: 'Sala Loto' },
    servicios: { nombre: 'Thai', precio: 45 },
    ...overrides,
  };
}

function horario(usuarioId: number, overrides: Partial<IHorarioTrabajo> = {}): IHorarioTrabajo {
  return {
    id: usuarioId,
    usuarioId,
    centroId: 10,
    tipo: 'recurrente',
    diaSemana: 3, // Wednesday
    fecha: null,
    horaInicio: '10:00',
    horaFin: '14:00',
    activo: true,
    ...overrides,
  };
}

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

beforeEach(() => {
  vi.clearAllMocks();
  fetchDashboardCitas.mockResolvedValue([]);
  horarioFindByCentro.mockResolvedValue([]);
  horarioFindByUsuario.mockResolvedValue([]);
  usuarioFindByCentro.mockResolvedValue([]);
});

// ════════════════════════════════════════════════════════════════════════════
// Scope → adapter calls
// ════════════════════════════════════════════════════════════════════════════

describe('useDashboardData — centro scope', () => {
  it('fetches the centre citas over the period fetch window', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.kpis).not.toBeNull();
    });
    const window = resolveFetchWindow('hoy', NOW);
    expect(fetchDashboardCitas).toHaveBeenCalledWith(CENTRO_SCOPE, window.from, window.to);
  });

  it('fetches the centre horarios and usuarios, not the therapist horarios', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.kpis).not.toBeNull();
    });
    expect(horarioFindByCentro).toHaveBeenCalledWith(10);
    expect(usuarioFindByCentro).toHaveBeenCalledWith(10);
    expect(horarioFindByUsuario).not.toHaveBeenCalled();
  });
});

describe('useDashboardData — terapeuta scope', () => {
  it("fetches the therapist's own citas and horarios", async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(TERAPEUTA_SCOPE, 'semana', NOW), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.kpis).not.toBeNull();
    });
    const window = resolveFetchWindow('semana', NOW);
    expect(fetchDashboardCitas).toHaveBeenCalledWith(TERAPEUTA_SCOPE, window.from, window.to);
    expect(horarioFindByUsuario).toHaveBeenCalledWith(7);
    expect(horarioFindByCentro).not.toHaveBeenCalled();
  });

  it('does not run the usuarios-del-centro query', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(TERAPEUTA_SCOPE, 'hoy', NOW), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.kpis).not.toBeNull();
    });
    expect(usuarioFindByCentro).not.toHaveBeenCalled();
  });
});

describe('useDashboardData — null scope', () => {
  it('fetches nothing and returns the empty result without loading', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(null, 'hoy', NOW), { wrapper });

    // Give React Query a tick to (not) fire anything.
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchDashboardCitas).not.toHaveBeenCalled();
    expect(horarioFindByCentro).not.toHaveBeenCalled();
    expect(horarioFindByUsuario).not.toHaveBeenCalled();
    expect(usuarioFindByCentro).not.toHaveBeenCalled();
    expect(result.current).toEqual({
      kpis: null,
      density: null,
      agendaHoy: [],
      pendientes: [],
      nextCita: null,
      team: [],
      weekSummary: null,
      upcomingDays: [],
      isLoading: false,
      isError: false,
    });
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Loading / error
// ════════════════════════════════════════════════════════════════════════════

describe('useDashboardData — status flags', () => {
  it('is loading while the citas request is pending', () => {
    fetchDashboardCitas.mockReturnValue(new Promise(() => undefined));
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.kpis).toBeNull();
  });

  it('exposes isError when the citas adapter rejects', async () => {
    fetchDashboardCitas.mockRejectedValue(new Error('network'));
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.kpis).toBeNull();
  });

  it('exposes isError when the horarios adapter rejects', async () => {
    horarioFindByCentro.mockRejectedValue(new Error('rls'));
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Row mapping
// ════════════════════════════════════════════════════════════════════════════

describe('useDashboardData — row mapping', () => {
  it('maps a full row to the cita view (string precio → number, full names)', async () => {
    fetchDashboardCitas.mockResolvedValue([
      row({ servicios: { nombre: 'Thai', precio: '45.00' } }),
    ]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.agendaHoy).toHaveLength(1);
    });
    expect(result.current.agendaHoy[0]).toEqual({
      id: 1,
      usuarioId: 1,
      clienteId: 100,
      inicio: new Date('2026-03-18T09:00:00.000Z'),
      fin: new Date('2026-03-18T10:00:00.000Z'),
      estado: 'confirmada',
      precio: 45,
      servicioNombre: 'Thai',
      clienteNombre: 'Lucía Gómez',
      terapeutaNombre: 'Ana Pérez',
      salaNombre: 'Sala Loto',
    });
  });

  it('null joins map to null names and null precio; null estado → sin_asignar', async () => {
    fetchDashboardCitas.mockResolvedValue([
      row({
        usuario_id: null,
        cliente_id: null,
        estado: null,
        clientes: null,
        usuarios: null,
        salas: null,
        servicios: null,
      }),
    ]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.agendaHoy).toHaveLength(1);
    });
    expect(result.current.agendaHoy[0]).toMatchObject({
      usuarioId: null,
      clienteId: null,
      estado: 'sin_asignar',
      precio: null,
      servicioNombre: null,
      clienteNombre: null,
      terapeutaNombre: null,
      salaNombre: null,
    });
  });

  it('a null apellidos is dropped from the full name', async () => {
    fetchDashboardCitas.mockResolvedValue([
      row({ clientes: { nombre: 'Lucía', apellidos: null } }),
    ]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.agendaHoy).toHaveLength(1);
    });
    expect(result.current.agendaHoy[0]?.clienteNombre).toBe('Lucía');
  });

  it('a non-numeric or null servicio precio maps to null', async () => {
    fetchDashboardCitas.mockResolvedValue([
      row({ id: 1, servicios: { nombre: 'Thai', precio: 'n/a' } }),
      row({
        id: 2,
        fecha_inicio: '2026-03-18T11:00:00.000Z',
        fecha_fin: '2026-03-18T12:00:00.000Z',
        servicios: { nombre: 'Pies', precio: null },
      }),
    ]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.agendaHoy).toHaveLength(2);
    });
    expect(result.current.agendaHoy.map((c) => c.precio)).toEqual([null, null]);
  });

  it('feeds the mapped citas to the KPIs (string precio summed as euros)', async () => {
    fetchDashboardCitas.mockResolvedValue([
      row({ id: 1, servicios: { nombre: 'Thai', precio: '45.00' } }),
      row({
        id: 2,
        fecha_inicio: '2026-03-18T11:00:00.000Z',
        fecha_fin: '2026-03-18T12:00:00.000Z',
        servicios: { nombre: 'Pies', precio: 30 },
      }),
    ]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.kpis).not.toBeNull();
    });
    expect(result.current.kpis?.reservas.value).toBe(2);
    expect(result.current.kpis?.ingresos.value).toBe(75);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Team names
// ════════════════════════════════════════════════════════════════════════════

describe('useDashboardData — team names', () => {
  it('uses the centre usuarios map, then the cita therapist name, then "—"', async () => {
    fetchDashboardCitas.mockResolvedValue([
      row({ id: 1, usuario_id: 1, usuarios: { nombre: 'Ana', apellidos: 'Pérez' } }),
      row({ id: 2, usuario_id: 2, usuarios: { nombre: 'Bea', apellidos: null } }),
    ]);
    // u3 only has a schedule (no cita, not in the usuarios list).
    horarioFindByCentro.mockResolvedValue([horario(1), horario(2), horario(3)]);
    usuarioFindByCentro.mockResolvedValue([
      { id: 1, nombre: 'Ana María', apellidos: 'Pérez Ruiz' },
    ]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.team).toHaveLength(3);
    });
    await waitFor(() => {
      expect(result.current.team.find((m) => m.usuarioId === 1)?.nombre).toBe(
        'Ana María Pérez Ruiz',
      );
    });
    const names = new Map(result.current.team.map((m) => [m.usuarioId, m.nombre]));
    expect(names.get(2)).toBe('Bea');
    expect(names.get(3)).toBe('—');
  });

  it('trims an empty apellidos from the usuarios map name', async () => {
    horarioFindByCentro.mockResolvedValue([horario(1)]);
    usuarioFindByCentro.mockResolvedValue([{ id: 1, nombre: 'Ana', apellidos: '' }]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.team[0]?.nombre).toBe('Ana');
    });
  });

  it('terapeuta scope (no usuarios map) falls back to the cita therapist name', async () => {
    fetchDashboardCitas.mockResolvedValue([
      row({ usuario_id: 7, usuarios: { nombre: 'Carla', apellidos: 'Soto' } }),
    ]);
    horarioFindByUsuario.mockResolvedValue([horario(7)]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(TERAPEUTA_SCOPE, 'hoy', NOW), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.team).toHaveLength(1);
    });
    expect(result.current.team[0]).toMatchObject({ usuarioId: 7, nombre: 'Carla Soto' });
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Derived blocks + period change
// ════════════════════════════════════════════════════════════════════════════

describe('useDashboardData — derived blocks', () => {
  it('exposes every derived block once both queries resolve', async () => {
    fetchDashboardCitas.mockResolvedValue([row({ estado: 'pendiente' })]);
    const { wrapper } = setup();
    const { result } = renderHook(() => useDashboardData(CENTRO_SCOPE, 'hoy', NOW), { wrapper });

    await waitFor(() => {
      expect(result.current.kpis).not.toBeNull();
    });
    expect(result.current.density?.cells).toHaveLength(84);
    expect(result.current.pendientes).toHaveLength(1);
    expect(result.current.nextCita?.id).toBe(1);
    expect(result.current.weekSummary?.citas).toBe(1);
    expect(result.current.upcomingDays).toHaveLength(5);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isError).toBe(false);
  });
});

describe('useDashboardData — period change', () => {
  it('changing the period refetches over the new window', async () => {
    const { wrapper } = setup();
    const { result, rerender } = renderHook(
      ({ period }: { period: TDashboardPeriod }) => useDashboardData(CENTRO_SCOPE, period, NOW),
      { wrapper, initialProps: { period: 'hoy' } },
    );

    await waitFor(() => {
      expect(result.current.kpis).not.toBeNull();
    });
    rerender({ period: 'mes' });

    const mes = resolveFetchWindow('mes', NOW);
    await waitFor(() => {
      expect(fetchDashboardCitas).toHaveBeenCalledWith(CENTRO_SCOPE, mes.from, mes.to);
    });
    expect(fetchDashboardCitas).toHaveBeenCalledTimes(2);
    // Mes window starts on 1 Feb, hoy window on 11 Mar.
    expect(mes.from).toEqual(new Date(2026, 1, 1));
    expect(resolveFetchWindow('hoy', NOW).from).toEqual(new Date(2026, 2, 11));
  });
});
