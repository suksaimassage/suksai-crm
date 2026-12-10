import { supabase } from './supabase.client';
import { buildPaginatedResult, fetchAllRows } from './pagination.helper';
import type { IServiciosRow, IServiciosCentroRow } from './database.types';
import type { IServicioRepositoryPort } from '@domain/ports';
import type {
  IServicio,
  IServicioCatalogo,
  ICreateServicioDTO,
  IUpdateServicioDTO,
  IServicioCentro,
} from '@domain/models';
import type {
  TServicioId,
  TCentroId,
  IPaginationParams,
  IPaginatedResult,
  TEstadoServicio,
} from '@domain/types';
import { BusinessRuleViolation } from '@domain/types';
import { toEuros } from '@infra/utils/clientes.stats';

const SELECT_SERVICIO =
  'id, nombre, descripcion, duracion, precio, descuento, permite_bono, sesiones_totales, tipo_servicio, estado, created_at, updated_at';

/** Row shape of a `servicios_centro` read used to build the catalogue. */
interface IServicioCentroRaw {
  readonly servicio_id: number;
  readonly centro_id: number;
}

/** Columns writable through `update()`. */
interface IServicioPatch {
  nombre?: string;
  descripcion?: string | null;
  duracion?: number;
  precio?: number | null;
  descuento?: number;
  permite_bono?: boolean;
  sesiones_totales?: number | null;
  tipo_servicio?: number;
  estado?: string;
}

/**
 * Coerces a PostgREST numeric/bigint value to a finite number.
 * PostgREST may serialize `numeric` columns as strings — never trust the
 * generated type at runtime (CLAUDE.md, lesson 6022f4f).
 */
function toFiniteNumber(raw: unknown): number {
  const value = typeof raw === 'string' ? Number(raw) : raw;
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * Translates the update DTO into a DB patch, distinguishing «no tocar»
 * (field undefined → column omitted) from «quitar» (explicit false/null).
 * Exported for unit tests.
 */
export function buildServicioPatch(data: IUpdateServicioDTO): IServicioPatch {
  const patch: IServicioPatch = {};
  if (data.nombre !== undefined) patch.nombre = data.nombre;
  if (data.tipoServicioId !== undefined) patch.tipo_servicio = data.tipoServicioId;
  if (data.descripcion !== undefined) patch.descripcion = data.descripcion;
  if (data.duracionMinutos !== undefined) patch.duracion = data.duracionMinutos;
  if (data.precioBase !== undefined) patch.precio = data.precioBase;
  if (data.estado !== undefined) patch.estado = data.estado;

  // Descuento: «quitar» (tieneDescuento === false) always writes 0.
  if (data.tieneDescuento === false) {
    patch.descuento = 0;
  } else if (data.porcentajeDescuento !== undefined) {
    patch.descuento = data.porcentajeDescuento;
  }

  // Bono: «quitar» (esBono === false) also clears the session count.
  if (data.esBono === false) {
    patch.permite_bono = false;
    patch.sesiones_totales = null;
  } else {
    if (data.esBono !== undefined) patch.permite_bono = data.esBono;
    if (data.sesionesTotales !== undefined) patch.sesiones_totales = data.sesionesTotales;
  }
  return patch;
}

/** Groups junction rows into `servicioId → sorted, deduplicated centroIds`. */
function groupCentroIds(
  rows: readonly IServicioCentroRaw[],
): ReadonlyMap<TServicioId, readonly TCentroId[]> {
  const sets = new Map<TServicioId, Set<TCentroId>>();
  for (const row of rows) {
    const servicioId = toFiniteNumber(row.servicio_id);
    const centroId = toFiniteNumber(row.centro_id);
    const set = sets.get(servicioId) ?? new Set<TCentroId>();
    set.add(centroId);
    sets.set(servicioId, set);
  }
  const grouped = new Map<TServicioId, readonly TCentroId[]>();
  for (const [servicioId, set] of sets) {
    grouped.set(
      servicioId,
      [...set].sort((a, b) => a - b),
    );
  }
  return grouped;
}

export class SupabaseServicioAdapter implements IServicioRepositoryPort {
  #toModel(row: IServiciosRow): IServicio {
    const descuento = toFiniteNumber(row.descuento);
    return {
      id: row.id,
      tipoServicioId: toFiniteNumber(row.tipo_servicio),
      nombre: row.nombre,
      descripcion: row.descripcion ?? null,
      duracionMinutos: toFiniteNumber(row.duracion),
      // Euros. `precio` is numeric(10,2) → may arrive as string or null.
      precioBase: toEuros(row.precio),
      esBono: row.permite_bono,
      sesionesTotales: row.sesiones_totales ?? null,
      tieneDescuento: descuento > 0,
      porcentajeDescuento: descuento,
      estado: row.estado as TEstadoServicio,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  #toServicioCentroModel(row: IServiciosCentroRow): IServicioCentro {
    return {
      servicioId: row.servicio_id,
      centroId: row.centro_id,
      precioPersonalizado: null,
      activo: true,
    };
  }

  async findById(id: TServicioId): Promise<IServicio | null> {
    const result = await supabase
      .from('servicios')
      .select(SELECT_SERVICIO)
      .eq('id', id)
      .maybeSingle();
    if (!result.success) throw new Error(result.error.message);
    const row = result.data;
    return row !== null ? this.#toModel(row) : null;
  }

  async findAll(params?: IPaginationParams): Promise<IPaginatedResult<IServicio>> {
    const perPage = params?.perPage ?? 50;
    const page = params?.page ?? 1;
    const result = await supabase
      .from('servicios')
      .select(SELECT_SERVICIO, { count: 'exact' })
      .range((page - 1) * perPage, page * perPage - 1);
    if (!result.success) throw new Error(result.error.message);
    const rows = result.data as IServiciosRow[];
    return buildPaginatedResult(
      rows.map((r) => this.#toModel(r)),
      result.count,
      params,
    );
  }

  async findByCentro(centroId: TCentroId): Promise<readonly IServicio[]> {
    const result = await supabase
      .from('servicios_centro')
      .select(`servicios(${SELECT_SERVICIO})`)
      .eq('centro_id', centroId);
    if (!result.success) throw new Error(result.error.message);
    const rows = result.data as unknown as { servicios: IServiciosRow | null }[];
    return rows
      .map((r) => r.servicios)
      .filter((s): s is IServiciosRow => s !== null)
      .map((s) => this.#toModel(s));
  }

  async findActivos(): Promise<readonly IServicio[]> {
    const result = await supabase.from('servicios').select(SELECT_SERVICIO).eq('estado', 'activo');
    if (!result.success) throw new Error(result.error.message);
    return (result.data as IServiciosRow[]).map((r) => this.#toModel(r));
  }

  async findBonos(): Promise<readonly IServicio[]> {
    const result = await supabase
      .from('servicios')
      .select(SELECT_SERVICIO)
      .eq('permite_bono', true)
      .eq('estado', 'activo');
    if (!result.success) throw new Error(result.error.message);
    return (result.data as IServiciosRow[]).map((r) => this.#toModel(r));
  }

  async findCatalogo(): Promise<readonly IServicioCatalogo[]> {
    const [servicioRows, centroRows] = await Promise.all([
      fetchAllRows((from, to) =>
        supabase.from('servicios').select(SELECT_SERVICIO).order('id').range(from, to),
      ),
      fetchAllRows((from, to) =>
        supabase
          .from('servicios_centro')
          .select('servicio_id, centro_id')
          .order('id')
          .range(from, to),
      ),
    ]);
    const centroIdsByServicio = groupCentroIds(centroRows as IServicioCentroRaw[]);
    return (servicioRows as IServiciosRow[]).map((row) => {
      const servicio = this.#toModel(row);
      return { ...servicio, centroIds: centroIdsByServicio.get(servicio.id) ?? [] };
    });
  }

  async findCentroIds(servicioId: TServicioId): Promise<readonly TCentroId[]> {
    const result = await supabase
      .from('servicios_centro')
      .select('servicio_id, centro_id')
      .eq('servicio_id', servicioId);
    if (!result.success) throw new Error(result.error.message);
    return groupCentroIds(result.data).get(servicioId) ?? [];
  }

  async create(data: ICreateServicioDTO): Promise<IServicio> {
    const result = await supabase
      .from('servicios')
      .insert({
        nombre: data.nombre,
        duracion: data.duracionMinutos,
        tipo_servicio: data.tipoServicioId,
        descripcion: data.descripcion ?? null,
        precio: data.precioBase,
        descuento: data.tieneDescuento === false ? 0 : (data.porcentajeDescuento ?? 0),
        permite_bono: data.esBono ?? false,
        sesiones_totales: data.esBono === true ? (data.sesionesTotales ?? null) : null,
      })
      .select(SELECT_SERVICIO)
      .single();
    if (!result.success) throw new Error(result.error.message);
    return this.#toModel(result.data);
  }

  async update(id: TServicioId, data: IUpdateServicioDTO): Promise<IServicio> {
    const result = await supabase
      .from('servicios')
      .update(buildServicioPatch(data))
      .eq('id', id)
      .select(SELECT_SERVICIO)
      .single();
    if (!result.success) throw new Error(result.error.message);
    return this.#toModel(result.data);
  }

  async setEstado(id: TServicioId, estado: TEstadoServicio): Promise<IServicio> {
    // `.single()` errors when RLS filters the row out (0 rows updated), so a
    // silently-denied update surfaces as an error instead of a fake success.
    const result = await supabase
      .from('servicios')
      .update({ estado })
      .eq('id', id)
      .select(SELECT_SERVICIO)
      .single();
    if (!result.success) throw new Error(result.error.message);
    return this.#toModel(result.data);
  }

  async deactivate(id: TServicioId): Promise<void> {
    await this.setEstado(id, 'inactivo');
  }

  async assignToCentro(data: IServicioCentro): Promise<IServicioCentro> {
    const result = await supabase
      .from('servicios_centro')
      .insert({ centro_id: data.centroId, servicio_id: data.servicioId })
      .select('id, centro_id, servicio_id, created_at')
      .single();
    if (!result.success) {
      if (result.error.code === '23505') {
        throw new BusinessRuleViolation(
          'Servicio already assigned to centro',
          'SERVICIO_ALREADY_ASSIGNED',
        );
      }
      throw new Error(result.error.message);
    }
    return this.#toServicioCentroModel(result.data);
  }

  /**
   * Hard-deletes the junction row(s) (RLS policy `servicios_centro_delete_admin`,
   * superadmin only). RLS denial does NOT raise an error in PostgREST — it just
   * affects 0 rows — so the deleted rows are returned and an empty result is
   * reported as a BusinessRuleViolation. Callers only remove existing
   * assignments (diff against `findCentroIds`), so 0 rows means «denied».
   */
  async removeFromCentro(servicioId: TServicioId, centroId: TCentroId): Promise<void> {
    const result = await supabase
      .from('servicios_centro')
      .delete()
      .eq('servicio_id', servicioId)
      .eq('centro_id', centroId)
      .select('id');
    if (!result.success) throw new Error(result.error.message);
    if (result.data.length === 0) {
      throw new BusinessRuleViolation(
        'Servicio could not be removed from centro (0 rows deleted)',
        'SERVICIO_CENTRO_NOT_REMOVED',
      );
    }
  }

  async findServicioCentro(
    servicioId: TServicioId,
    centroId: TCentroId,
  ): Promise<IServicioCentro | null> {
    const result = await supabase
      .from('servicios_centro')
      .select('id, centro_id, servicio_id, created_at')
      .eq('servicio_id', servicioId)
      .eq('centro_id', centroId)
      .limit(1)
      .maybeSingle();
    if (!result.success) throw new Error(result.error.message);
    const row = result.data;
    return row !== null ? this.#toServicioCentroModel(row) : null;
  }
}
