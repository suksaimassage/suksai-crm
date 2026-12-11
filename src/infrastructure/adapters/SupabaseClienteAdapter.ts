import { supabase } from './supabase.client';
import { buildPaginatedResult, fetchAllRows } from './pagination.helper';
import type { IClientesRow } from './database.types';
import type { IClienteRepositoryPort } from '@domain/ports';
import type { ICliente, ICreateClienteDTO, IUpdateClienteDTO } from '@domain/models';
import type { TClienteId, IPaginationParams, IPaginatedResult } from '@domain/types';
import {
  aggregateClienteStats,
  toEuros,
  visitsWindowStart,
  type ICompletedVisitRow,
  type IClienteWithStats,
  type IUpcomingCitaRow,
} from '@infra/utils/clientes.stats';

export type { IClienteWithStats } from '@infra/utils/clientes.stats';

/** Columns selected for every `clientes` read — mapped by `#toModel`. */
const CLIENTE_COLUMNS =
  'id, nombre, apellidos, email, telefono, observaciones, activo, created_at, updated_at';

/** Estados that count as an upcoming (still open) cita for `proximaCita`. */
const UPCOMING_ESTADOS = ['sin_asignar', 'pendiente', 'confirmada'] as const;

// ── Raw row narrowing (PostgREST payloads are untyped at runtime) ────────────

interface ICompletedVisitRaw {
  readonly cliente_id: number | null;
  readonly fecha_inicio: string | null;
  readonly servicio_id: number | null;
  readonly servicios: { readonly precio: unknown; readonly tipo_servicio: number | null } | null;
}

interface IUpcomingRaw {
  readonly cliente_id: number | null;
  readonly fecha_inicio: string | null;
}

interface IUltimaVisitaRaw {
  readonly cliente_id: number | null;
  readonly ultima_visita: string | null;
}

export class SupabaseClienteAdapter implements IClienteRepositoryPort {
  #toModel(row: IClientesRow): ICliente {
    return {
      id: row.id,
      nombre: row.nombre,
      apellidos: row.apellidos ?? '',
      email: row.email,
      telefono: row.telefono ?? '',
      fechaNacimiento: null,
      observaciones: row.observaciones,
      activo: row.activo ?? true,
      createdAt: new Date(row.created_at),
      // updated_at is selected in CLIENTE_COLUMNS; fall back to created_at only
      // if a caller's payload lacks it (defensive — generated types are optional).
      updatedAt: new Date(row.updated_at ?? row.created_at),
    };
  }

  async findById(id: TClienteId): Promise<ICliente | null> {
    const result = await supabase
      .from('clientes')
      .select(CLIENTE_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (result.error !== null) throw new Error(result.error.message);
    const row = result.data as IClientesRow | null;
    return row !== null ? this.#toModel(row) : null;
  }

  async findByEmail(email: string): Promise<ICliente | null> {
    const result = await supabase
      .from('clientes')
      .select(CLIENTE_COLUMNS)
      .eq('email', email)
      .maybeSingle();
    if (result.error !== null) throw new Error(result.error.message);
    const row = result.data as IClientesRow | null;
    return row !== null ? this.#toModel(row) : null;
  }

  async findByTelefono(telefono: string): Promise<ICliente | null> {
    const result = await supabase
      .from('clientes')
      .select(CLIENTE_COLUMNS)
      .eq('telefono', telefono)
      .maybeSingle();
    if (result.error !== null) throw new Error(result.error.message);
    const row = result.data as IClientesRow | null;
    return row !== null ? this.#toModel(row) : null;
  }

  async findAll(params?: IPaginationParams): Promise<IPaginatedResult<ICliente>> {
    const perPage = params?.perPage ?? 50;
    const page = params?.page ?? 1;
    const result = await supabase
      .from('clientes')
      .select(CLIENTE_COLUMNS, {
        count: 'exact',
      })
      .range((page - 1) * perPage, page * perPage - 1);
    if (result.error !== null) throw new Error(result.error.message);
    const rows = result.data as IClientesRow[];
    return buildPaginatedResult(
      rows.map((r) => this.#toModel(r)),
      result.count,
      params,
    );
  }

  async search(query: string): Promise<readonly ICliente[]> {
    const result = await supabase
      .from('clientes')
      .select(CLIENTE_COLUMNS)
      .or(
        'nombre.ilike.%' + query + '%,apellidos.ilike.%' + query + '%,email.ilike.%' + query + '%',
      );
    if (result.error !== null) throw new Error(result.error.message);
    return (result.data as IClientesRow[]).map((r) => this.#toModel(r));
  }

  async create(data: ICreateClienteDTO): Promise<ICliente> {
    const result = await supabase
      .from('clientes')
      .insert({
        nombre: data.nombre,
        apellidos: data.apellidos,
        email: data.email ?? null,
        telefono: data.telefono || null,
        // '' (empty textarea) is stored as null, same as update().
        observaciones:
          data.observaciones === undefined || data.observaciones === '' ? null : data.observaciones,
      })
      .select(CLIENTE_COLUMNS)
      .single();
    if (result.error !== null) throw new Error(result.error.message);
    return this.#toModel(result.data);
  }

  async update(id: TClienteId, data: IUpdateClienteDTO): Promise<ICliente> {
    const patch: {
      nombre?: string;
      apellidos?: string | null;
      email?: string | null;
      telefono?: string | null;
      observaciones?: string | null;
    } = {};
    if (data.nombre !== undefined) patch.nombre = data.nombre;
    if (data.apellidos !== undefined) patch.apellidos = data.apellidos;
    if (data.email !== undefined) patch.email = data.email || null;
    if (data.telefono !== undefined) patch.telefono = data.telefono || null;
    if (data.observaciones !== undefined) patch.observaciones = data.observaciones || null;

    const result = await supabase
      .from('clientes')
      .update(patch)
      .eq('id', id)
      .select(CLIENTE_COLUMNS)
      .single();
    if (result.error !== null) throw new Error(result.error.message);
    return this.#toModel(result.data);
  }

  async deactivate(id: TClienteId): Promise<void> {
    const result = await supabase.from('clientes').update({ activo: false }).eq('id', id);
    if (result.error !== null) throw new Error(result.error.message);
  }

  async reactivate(id: TClienteId): Promise<void> {
    const result = await supabase.from('clientes').update({ activo: true }).eq('id', id);
    if (result.error !== null) throw new Error(result.error.message);
  }

  async deactivateWithCancellation(id: TClienteId): Promise<number> {
    const deactivateResult = await supabase.from('clientes').update({ activo: false }).eq('id', id);
    if (deactivateResult.error !== null) throw new Error(deactivateResult.error.message);

    const now = new Date().toISOString();
    const cancelResult = await supabase
      .from('citas')
      .update({ estado: 'cancelada' })
      .eq('cliente_id', id)
      .gt('fecha_inicio', now)
      .not('estado', 'in', '("cancelada","completada","no_presentado")');
    if (cancelResult.error !== null) throw new Error(cancelResult.error.message);

    return cancelResult.count ?? 0;
  }

  // ── Full client list with stats (single load, no pagination) ──────────────

  /**
   * Every client (active AND deactivated — read `cliente.activo`) with its
   * aggregated stats, in one load. Aggregation rules live in
   * `@infra/utils/clientes.stats` (single visit criterion: completed past cita).
   *
   * Citas are fetched by TIME WINDOW, never filtered by cliente id (no giant
   * `.in('cliente_id', ids)` URLs), and every query loops over `.range()`
   * windows so PostgREST's 1000-row cap never truncates results:
   *   Q1 clientes                — all rows, ordered by id
   *   Q2 completed past citas    — window: min(1 Jan, now − 365 d) → now,
   *                                with servicios(precio, tipo_servicio)
   *   Q3 clientes_ultima_visita  — view (MAX completed fecha_inicio per client)
   *   Q4 upcoming citas          — fecha_inicio > now, estado sin_asignar/pendiente/confirmada
   *   Q5 tipo_servicios          — id → nombre catalog (for ritualFavorito)
   */
  async findAllWithStatsUnpaged(now: Date = new Date()): Promise<readonly IClienteWithStats[]> {
    const nowIso = now.toISOString();
    const windowStartIso = visitsWindowStart(now).toISOString();

    const [clienteRows, visitRows, ultimaRows, upcomingRows, tipoRows] = await Promise.all([
      fetchAllRows((from, to) =>
        supabase.from('clientes').select(CLIENTE_COLUMNS).order('id').range(from, to),
      ),
      fetchAllRows((from, to) =>
        supabase
          .from('citas')
          .select('id, cliente_id, fecha_inicio, servicio_id, servicios(precio, tipo_servicio)')
          .eq('estado', 'completada')
          .gte('fecha_inicio', windowStartIso)
          .lte('fecha_inicio', nowIso)
          .order('id')
          .range(from, to),
      ),
      fetchAllRows((from, to) =>
        supabase
          .from('clientes_ultima_visita')
          .select('cliente_id, ultima_visita')
          .order('cliente_id')
          .range(from, to),
      ),
      fetchAllRows((from, to) =>
        supabase
          .from('citas')
          .select('id, cliente_id, fecha_inicio')
          .in('estado', [...UPCOMING_ESTADOS])
          .gt('fecha_inicio', nowIso)
          .order('id')
          .range(from, to),
      ),
      fetchAllRows((from, to) =>
        supabase.from('tipo_servicios').select('id, nombre').order('id').range(from, to),
      ),
    ]);

    const clientes = (clienteRows as IClientesRow[]).map((r) => this.#toModel(r));

    const visits: ICompletedVisitRow[] = [];
    for (const row of visitRows as ICompletedVisitRaw[]) {
      if (row.cliente_id === null || row.fecha_inicio === null) continue;
      visits.push({
        clienteId: row.cliente_id,
        inicio: new Date(row.fecha_inicio),
        servicioId: row.servicio_id,
        tipoServicioId: row.servicios?.tipo_servicio ?? null,
        precioEuros: toEuros(row.servicios?.precio),
      });
    }

    const ultimaVisitaByCliente = new Map<TClienteId, Date>();
    for (const row of ultimaRows as IUltimaVisitaRaw[]) {
      if (row.cliente_id === null || row.ultima_visita === null) continue;
      ultimaVisitaByCliente.set(row.cliente_id, new Date(row.ultima_visita));
    }

    const upcoming: IUpcomingCitaRow[] = [];
    for (const row of upcomingRows as IUpcomingRaw[]) {
      if (row.cliente_id === null || row.fecha_inicio === null) continue;
      upcoming.push({ clienteId: row.cliente_id, inicio: new Date(row.fecha_inicio) });
    }

    const tipoServicioNombreById = new Map<number, string>();
    for (const row of tipoRows as { id: number; nombre: string }[]) {
      tipoServicioNombreById.set(row.id, row.nombre);
    }

    return aggregateClienteStats(
      { clientes, visits, ultimaVisitaByCliente, upcoming, tipoServicioNombreById },
      now,
    );
  }

  // ── KPI: recurrence (server-side) ─────────────────────────────────────────

  /**
   * Recurrence percentage (0–100) from the `kpi_recurrencia_90d` RPC. The other
   * KPIs are derived client-side from `findAllWithStatsUnpaged` rows
   * (`computeClientesKPI` in `@infra/utils/clientes.list`).
   */
  async findRecurrenciaPct(): Promise<number> {
    const result = await supabase.rpc('kpi_recurrencia_90d');
    if (result.error !== null) throw new Error(result.error.message);
    // Runtime guard: RPC payloads are not trusted to match the generated type.
    const raw: unknown = result.data;
    const value = typeof raw === 'string' ? Number(raw) : raw;
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
  }
}
