import { supabase } from './supabase.client';
import type { ITipoServiciosRow } from './database.types';
import type { ITipoServicioRepositoryPort } from '@domain/ports';
import type { ITipoServicio } from '@domain/models';
import type { TTipoServicioId } from '@domain/types';

const SELECT_TIPO_SERVICIO = 'id, nombre, categoria, created_at';

export class SupabaseTipoServicioAdapter implements ITipoServicioRepositoryPort {
  #toModel(row: ITipoServiciosRow): ITipoServicio {
    return {
      id: row.id,
      nombre: row.nombre,
      // NOT NULL in DB; `??` guards a malformed payload (generated types are not runtime-safe).
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      categoria: row.categoria ?? '',
    };
  }

  async findAll(): Promise<readonly ITipoServicio[]> {
    const result = await supabase.from('tipo_servicios').select(SELECT_TIPO_SERVICIO).order('id');
    if (!result.success) throw new Error(result.error.message);
    return (result.data as ITipoServiciosRow[]).map((r) => this.#toModel(r));
  }

  async findById(id: TTipoServicioId): Promise<ITipoServicio | null> {
    const result = await supabase
      .from('tipo_servicios')
      .select(SELECT_TIPO_SERVICIO)
      .eq('id', id)
      .maybeSingle();
    if (!result.success) throw new Error(result.error.message);
    const row = result.data;
    return row !== null ? this.#toModel(row) : null;
  }
}
