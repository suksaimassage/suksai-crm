import { vi, describe, it, expect, beforeEach } from 'vitest';
import { buildMockChain, buildSupabaseMock } from './supabase.mock';
import type { TMockChain } from './supabase.mock';
import type { IServiciosRow, IServiciosCentroRow } from '@infra/adapters/database.types';
import { BusinessRuleViolation } from '@domain/types';

// ── Mock ───────────────────────────────────────────────────────────────────
const { mockSupabase, mockChain } = buildSupabaseMock();

vi.mock('@infra/adapters/supabase.client', () => ({
  supabase: mockSupabase,
}));

const { SupabaseServicioAdapter, buildServicioPatch } =
  await import('@infra/adapters/SupabaseServicioAdapter');

// ── Fixtures ───────────────────────────────────────────────────────────────
const servicioRow: IServiciosRow = {
  id: 1,
  nombre: 'Masaje Sueco 60min',
  descripcion: null,
  duracion: 60,
  precio: 65,
  descuento: 0,
  permite_bono: true,
  sesiones_totales: null,
  tipo_servicio: 1,
  estado: 'activo',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const servicioBono: IServiciosRow = {
  id: 2,
  nombre: 'Bono 10 Sesiones',
  descripcion: 'Paquete de 10 sesiones de masaje',
  duracion: 60,
  precio: 500,
  descuento: 20,
  permite_bono: true,
  sesiones_totales: 10,
  tipo_servicio: 2,
  estado: 'activo',
  created_at: '2024-02-01T00:00:00Z',
  updated_at: '2024-02-01T00:00:00Z',
};

const servicioCentroRow: IServiciosCentroRow = {
  id: 1,
  centro_id: 10,
  servicio_id: 1,
  created_at: '2024-01-01T00:00:00Z',
};

// ── Helpers ────────────────────────────────────────────────────────────────
function resetMocks() {
  vi.clearAllMocks();
  const methods = [
    'select',
    'eq',
    'neq',
    'in',
    'or',
    'gte',
    'lte',
    'lt',
    'range',
    'order',
    'limit',
    'insert',
    'update',
    'delete',
    'upsert',
  ];
  for (const m of methods) {
    mockChain[m].mockReturnValue(mockChain);
  }
  mockSupabase.from.mockReturnValue(mockChain);
}

// ── Tests ──────────────────────────────────────────────────────────────────
describe('SupabaseServicioAdapter', () => {
  let adapter: InstanceType<typeof SupabaseServicioAdapter>;

  beforeEach(() => {
    resetMocks();
    adapter = new SupabaseServicioAdapter();
  });

  // ── findById ───────────────────────────────────────────────────────────
  describe('findById', () => {
    it('returns mapped IServicio when found', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: servicioRow,
        error: null,
        count: null,
      });

      const result = await adapter.findById(1);

      expect(result).not.toBeNull();
      expect(result!.id).toBe(1);
      expect(result!.nombre).toBe('Masaje Sueco 60min');
      expect(result!.duracionMinutos).toBe(60);
      expect(result!.precioBase).toBe(65);
      expect(result!.esBono).toBe(true);
      expect(result!.estado).toBe('activo');
    });

    it('maps null precio to 0', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: { ...servicioRow, precio: null },
        error: null,
        count: null,
      });

      const result = await adapter.findById(1);
      expect(result!.precioBase).toBe(0);
    });

    it('maps tieneDescuento correctly when descuento > 0', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: servicioBono,
        error: null,
        count: null,
      });

      const result = await adapter.findById(2);
      expect(result!.tieneDescuento).toBe(true);
      expect(result!.porcentajeDescuento).toBe(20);
    });

    it('maps tieneDescuento to false when descuento is 0', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: servicioRow,
        error: null,
        count: null,
      });

      const result = await adapter.findById(1);
      expect(result!.tieneDescuento).toBe(false);
      expect(result!.porcentajeDescuento).toBe(0);
    });

    it('returns null when not found', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: null,
        error: null,
        count: null,
      });

      const result = await adapter.findById(999);
      expect(result).toBeNull();
    });

    it('throws Error on DB error', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: false,
        data: null,
        error: { message: 'db error' },
        count: null,
      });

      await expect(adapter.findById(1)).rejects.toThrow('db error');
    });
  });

  // ── findAll ────────────────────────────────────────────────────────────
  describe('findAll', () => {
    it('returns paginated result', async () => {
      mockChain.range.mockResolvedValue({
        success: true,
        data: [servicioRow, servicioBono],
        error: null,
        count: 2,
      });

      const result = await adapter.findAll();

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.perPage).toBe(50);
    });

    it('throws Error on DB error', async () => {
      mockChain.range.mockResolvedValue({
        success: false,
        data: null,
        error: { message: 'timeout' },
        count: null,
      });

      await expect(adapter.findAll()).rejects.toThrow('timeout');
    });
  });

  // ── findByCentro ───────────────────────────────────────────────────────
  describe('findByCentro', () => {
    it('returns servicios available at a centro', async () => {
      mockChain.eq.mockResolvedValue({
        success: true,
        data: [{ servicios: servicioRow }],
        error: null,
        count: null,
      });

      const result = await adapter.findByCentro(10);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(1);
    });

    it('filters out null servicio entries from join', async () => {
      mockChain.eq.mockResolvedValue({
        success: true,
        data: [{ servicios: null }],
        error: null,
        count: null,
      });

      const result = await adapter.findByCentro(10);
      expect(result).toHaveLength(0);
    });

    it('throws Error on DB error', async () => {
      mockChain.eq.mockResolvedValue({
        success: false,
        data: null,
        error: { message: 'join error' },
        count: null,
      });

      await expect(adapter.findByCentro(10)).rejects.toThrow('join error');
    });
  });

  // ── findActivos ────────────────────────────────────────────────────────
  describe('findActivos', () => {
    it('returns only servicios with estado = activo', async () => {
      mockChain.setResolution({
        success: true,
        data: [servicioRow],
        error: null,
        count: null,
      });

      const result = await adapter.findActivos();
      expect(result).toHaveLength(1);
    });

    it('throws Error on DB error', async () => {
      mockChain.setResolution({
        success: false,
        data: null,
        error: { message: 'error' },
        count: null,
      });

      await expect(adapter.findActivos()).rejects.toThrow('error');
    });
  });

  // ── findBonos ─────────────────────────────────────────────────────────
  describe('findBonos', () => {
    it('returns servicios with permite_bono=true and estado=activo', async () => {
      mockChain.setResolution({
        success: true,
        data: [servicioBono],
        error: null,
        count: null,
      });

      const result = await adapter.findBonos();
      expect(result).toHaveLength(1);
      expect(result[0].esBono).toBe(true);
      expect(result[0].sesionesTotales).toBe(10);
    });

    it('throws Error on DB error', async () => {
      mockChain.setResolution({
        success: false,
        data: null,
        error: { message: 'bono error' },
        count: null,
      });

      await expect(adapter.findBonos()).rejects.toThrow('bono error');
    });
  });

  // ── create ─────────────────────────────────────────────────────────────
  describe('create', () => {
    it('returns mapped IServicio from inserted row', async () => {
      mockChain.single.mockResolvedValue({
        success: true,
        data: servicioRow,
        error: null,
        count: null,
      });

      const result = await adapter.create({
        nombre: 'Masaje Sueco 60min',
        duracionMinutos: 60,
        tipoServicioId: 1,
        precioBase: 65,
      });

      expect(result.nombre).toBe('Masaje Sueco 60min');
    });

    it('throws Error on DB error', async () => {
      mockChain.single.mockResolvedValue({
        success: false,
        data: null,
        error: { message: 'insert error' },
        count: null,
      });

      await expect(
        adapter.create({ nombre: 'X', duracionMinutos: 30, tipoServicioId: 1, precioBase: 0 }),
      ).rejects.toThrow('insert error');
    });
  });

  // ── update ─────────────────────────────────────────────────────────────
  describe('update', () => {
    it('returns updated IServicio', async () => {
      const updatedRow = { ...servicioRow, nombre: 'Masaje Actualizado' };
      mockChain.single.mockResolvedValue({
        success: true,
        data: updatedRow,
        error: null,
        count: null,
      });

      const result = await adapter.update(1, { nombre: 'Masaje Actualizado' });
      expect(result.nombre).toBe('Masaje Actualizado');
    });

    it('throws Error on DB error', async () => {
      mockChain.single.mockResolvedValue({
        success: false,
        data: null,
        error: { message: 'update error' },
        count: null,
      });

      await expect(adapter.update(1, { nombre: 'X' })).rejects.toThrow('update error');
    });
  });

  // ── assignToCentro ─────────────────────────────────────────────────────
  describe('assignToCentro', () => {
    it('returns IServicioCentro on successful assignment', async () => {
      mockChain.single.mockResolvedValue({
        success: true,
        data: servicioCentroRow,
        error: null,
        count: null,
      });

      const result = await adapter.assignToCentro({
        servicioId: 1,
        centroId: 10,
        precioPersonalizado: null,
        activo: true,
      });

      expect(result.servicioId).toBe(1);
      expect(result.centroId).toBe(10);
      expect(result.precioPersonalizado).toBeNull();
      expect(result.activo).toBe(true);
    });

    it('throws BusinessRuleViolation when servicio already assigned', async () => {
      mockChain.single.mockResolvedValue({
        success: false,
        data: null,
        error: { code: '23505', message: 'duplicate' },
        count: null,
      });

      const dto = { servicioId: 1, centroId: 10, precioPersonalizado: null, activo: true };
      await expect(adapter.assignToCentro(dto)).rejects.toThrow(BusinessRuleViolation);
      await expect(adapter.assignToCentro(dto)).rejects.toMatchObject({
        code: 'SERVICIO_ALREADY_ASSIGNED',
      });
    });

    it('throws generic Error on non-duplicate DB error', async () => {
      mockChain.single.mockResolvedValue({
        success: false,
        data: null,
        error: { code: '42000', message: 'syntax error' },
        count: null,
      });

      await expect(
        adapter.assignToCentro({
          servicioId: 1,
          centroId: 10,
          precioPersonalizado: null,
          activo: true,
        }),
      ).rejects.toThrow('syntax error');
    });
  });

  // ── removeFromCentro ───────────────────────────────────────────────────
  // This method chains .delete().eq().eq() where the whole expression is awaited.
  // The chain object itself must be thenable — use setResolution() helper.
  describe('removeFromCentro', () => {
    it('resolves when at least one junction row was deleted', async () => {
      mockChain.setResolution({
        success: true,
        data: [{ id: 5 }],
        error: null,
        count: null,
      });

      await expect(adapter.removeFromCentro(1, 10)).resolves.toBeUndefined();
    });

    it('hard-deletes the (servicio, centro) row and returns its id', async () => {
      mockChain.setResolution({ success: true, data: [{ id: 5 }], error: null, count: null });

      await adapter.removeFromCentro(1, 10);

      expect(mockSupabase.from).toHaveBeenCalledWith('servicios_centro');
      expect(mockChain.delete).toHaveBeenCalledTimes(1);
      expect(mockChain.eq).toHaveBeenCalledWith('servicio_id', 1);
      expect(mockChain.eq).toHaveBeenCalledWith('centro_id', 10);
      expect(mockChain.select).toHaveBeenCalledWith('id');
    });

    it('throws BusinessRuleViolation SERVICIO_CENTRO_NOT_REMOVED when 0 rows were deleted (RLS)', async () => {
      mockChain.setResolution({ success: true, data: [], error: null, count: null });

      await expect(adapter.removeFromCentro(1, 10)).rejects.toThrow(BusinessRuleViolation);
      await expect(adapter.removeFromCentro(1, 10)).rejects.toMatchObject({
        code: 'SERVICIO_CENTRO_NOT_REMOVED',
      });
    });

    it('throws Error on DB error', async () => {
      mockChain.setResolution({
        success: false,
        data: null,
        error: { message: 'delete error' },
      });

      await expect(adapter.removeFromCentro(1, 10)).rejects.toThrow('delete error');
    });
  });

  // ── findServicioCentro ─────────────────────────────────────────────────
  describe('findServicioCentro', () => {
    it('returns IServicioCentro when found', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: servicioCentroRow,
        error: null,
        count: null,
      });

      const result = await adapter.findServicioCentro(1, 10);

      expect(result).not.toBeNull();
      expect(result!.servicioId).toBe(1);
      expect(result!.centroId).toBe(10);
    });

    it('limits the lookup to one row (duplicates must not break maybeSingle)', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: servicioCentroRow,
        error: null,
        count: null,
      });

      await adapter.findServicioCentro(1, 10);
      expect(mockChain.limit).toHaveBeenCalledWith(1);
    });

    it('returns null when not found', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: null,
        error: null,
        count: null,
      });

      const result = await adapter.findServicioCentro(1, 99);
      expect(result).toBeNull();
    });

    it('throws Error on DB error', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: false,
        data: null,
        error: { message: 'lookup error' },
        count: null,
      });

      await expect(adapter.findServicioCentro(1, 10)).rejects.toThrow('lookup error');
    });
  });

  // ── #toModel: PostgREST numeric strings ───────────────────────────────────
  describe('row mapping (numeric columns may arrive as strings)', () => {
    it('converts a string precio to euros and string ids/descuento to numbers', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: { ...servicioBono, precio: '55.50', descuento: '10', tipo_servicio: '3' },
        error: null,
        count: null,
      });

      const result = await adapter.findById(2);

      expect(result?.precioBase).toBe(55.5);
      expect(result?.porcentajeDescuento).toBe(10);
      expect(result?.tieneDescuento).toBe(true);
      expect(result?.tipoServicioId).toBe(3);
    });

    it('maps a non-numeric precio string to 0', async () => {
      mockChain.maybeSingle.mockResolvedValue({
        success: true,
        data: { ...servicioRow, precio: 'abc' },
        error: null,
        count: null,
      });

      const result = await adapter.findById(1);
      expect(result?.precioBase).toBe(0);
    });
  });

  // ── findCatalogo ─────────────────────────────────────────────────────────
  // Two paged reads (servicios + servicios_centro) — one chain per table so
  // each `.range()` page resolves independently.
  describe('findCatalogo', () => {
    let serviciosChain: TMockChain;
    let centrosChain: TMockChain;

    beforeEach(() => {
      serviciosChain = buildMockChain();
      centrosChain = buildMockChain();
      mockSupabase.from.mockImplementation((table: string) =>
        table === 'servicios' ? serviciosChain : centrosChain,
      );
    });

    it('returns every servicio with its deduplicated, ascending centroIds', async () => {
      serviciosChain.range.mockResolvedValue({
        data: [servicioRow, servicioBono],
        error: null,
      });
      centrosChain.range.mockResolvedValue({
        data: [
          { servicio_id: 1, centro_id: 20 },
          { servicio_id: 1, centro_id: 10 },
          { servicio_id: 1, centro_id: 20 }, // duplicate junction row (no UNIQUE in DB)
        ],
        error: null,
      });

      const result = await adapter.findCatalogo();

      expect(result.map((s) => s.id)).toEqual([1, 2]);
      expect(result[0]?.centroIds).toEqual([10, 20]);
      expect(result[1]?.centroIds).toEqual([]);
    });

    it('groups junction rows whose ids arrive as strings', async () => {
      serviciosChain.range.mockResolvedValue({ data: [servicioRow], error: null });
      centrosChain.range.mockResolvedValue({
        data: [{ servicio_id: '1', centro_id: '7' }],
        error: null,
      });

      const result = await adapter.findCatalogo();
      expect(result[0]?.centroIds).toEqual([7]);
    });

    it('converts a string precio of each catalogue row to euros', async () => {
      serviciosChain.range.mockResolvedValue({
        data: [{ ...servicioRow, precio: '49.99' }],
        error: null,
      });
      centrosChain.range.mockResolvedValue({ data: [], error: null });

      const result = await adapter.findCatalogo();
      expect(result[0]?.precioBase).toBe(49.99);
    });

    it('reads both tables ordered by id from the first page window', async () => {
      serviciosChain.range.mockResolvedValue({ data: [], error: null });
      centrosChain.range.mockResolvedValue({ data: [], error: null });

      await adapter.findCatalogo();

      expect(mockSupabase.from).toHaveBeenCalledWith('servicios');
      expect(mockSupabase.from).toHaveBeenCalledWith('servicios_centro');
      expect(serviciosChain.order).toHaveBeenCalledWith('id');
      expect(centrosChain.order).toHaveBeenCalledWith('id');
      expect(serviciosChain.range).toHaveBeenCalledWith(0, 999);
      expect(centrosChain.select).toHaveBeenCalledWith('servicio_id, centro_id');
    });

    it('keeps paging while a page is full (1000 rows)', async () => {
      const fullPage = Array.from({ length: 1000 }, (_, i) => ({ ...servicioRow, id: i + 1 }));
      serviciosChain.range
        .mockResolvedValueOnce({ data: fullPage, error: null })
        .mockResolvedValueOnce({ data: [{ ...servicioRow, id: 1001 }], error: null });
      centrosChain.range.mockResolvedValue({ data: [], error: null });

      const result = await adapter.findCatalogo();

      expect(result).toHaveLength(1001);
      expect(serviciosChain.range).toHaveBeenNthCalledWith(2, 1000, 1999);
    });

    it('rejects when the servicios_centro read fails', async () => {
      serviciosChain.range.mockResolvedValue({ data: [servicioRow], error: null });
      centrosChain.range.mockResolvedValue({ data: null, error: { message: 'junction down' } });

      await expect(adapter.findCatalogo()).rejects.toThrow('junction down');
    });

    it('rejects when the servicios read fails', async () => {
      serviciosChain.range.mockResolvedValue({ data: null, error: { message: 'servicios down' } });
      centrosChain.range.mockResolvedValue({ data: [], error: null });

      await expect(adapter.findCatalogo()).rejects.toThrow('servicios down');
    });
  });

  // ── findCentroIds ────────────────────────────────────────────────────────
  describe('findCentroIds', () => {
    it('returns the deduplicated, ascending centro ids of one servicio', async () => {
      mockChain.setResolution({
        success: true,
        data: [
          { servicio_id: 4, centro_id: 30 },
          { servicio_id: 4, centro_id: 10 },
          { servicio_id: 4, centro_id: 30 },
        ],
        error: null,
        count: null,
      });

      const result = await adapter.findCentroIds(4);

      expect(result).toEqual([10, 30]);
      expect(mockChain.eq).toHaveBeenCalledWith('servicio_id', 4);
    });

    it('returns [] when the servicio has no assignment', async () => {
      mockChain.setResolution({ success: true, data: [], error: null, count: null });

      await expect(adapter.findCentroIds(4)).resolves.toEqual([]);
    });

    it('throws Error on DB error', async () => {
      mockChain.setResolution({ success: false, data: null, error: { message: 'ids error' } });

      await expect(adapter.findCentroIds(4)).rejects.toThrow('ids error');
    });
  });

  // ── setEstado / deactivate ───────────────────────────────────────────────
  describe('setEstado', () => {
    it('updates estado and returns the mapped row (select + single)', async () => {
      mockChain.single.mockResolvedValue({
        success: true,
        data: { ...servicioRow, estado: 'archivado' },
        error: null,
        count: null,
      });

      const result = await adapter.setEstado(1, 'archivado');

      expect(mockChain.update).toHaveBeenCalledWith({ estado: 'archivado' });
      expect(mockChain.eq).toHaveBeenCalledWith('id', 1);
      expect(mockChain.single).toHaveBeenCalledTimes(1);
      expect(result.estado).toBe('archivado');
    });

    it('throws when no row was updated (RLS denial surfaces from single())', async () => {
      mockChain.single.mockResolvedValue({
        success: false,
        data: null,
        error: { message: 'JSON object requested, multiple (or no) rows returned' },
        count: null,
      });

      await expect(adapter.setEstado(1, 'activo')).rejects.toThrow(/no\) rows returned/);
    });

    it('deactivate() delegates to setEstado(id, "inactivo")', async () => {
      mockChain.single.mockResolvedValue({
        success: true,
        data: { ...servicioRow, estado: 'inactivo' },
        error: null,
        count: null,
      });

      await expect(adapter.deactivate(1)).resolves.toBeUndefined();
      expect(mockChain.update).toHaveBeenCalledWith({ estado: 'inactivo' });
    });
  });

  // ── create payload ───────────────────────────────────────────────────────
  describe('create — payload', () => {
    beforeEach(() => {
      mockChain.single.mockResolvedValue({
        success: true,
        data: servicioRow,
        error: null,
        count: null,
      });
    });

    it('writes descuento 0 and no sessions when the switches are off', async () => {
      await adapter.create({
        nombre: 'X',
        duracionMinutos: 60,
        tipoServicioId: 1,
        precioBase: 50,
        esBono: false,
        sesionesTotales: 5,
        tieneDescuento: false,
        porcentajeDescuento: 15,
      });

      expect(mockChain.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          descuento: 0,
          permite_bono: false,
          sesiones_totales: null,
          descripcion: null,
        }),
      );
    });

    it('writes sessions and the discount when the switches are on', async () => {
      await adapter.create({
        nombre: 'Bono',
        duracionMinutos: 60,
        tipoServicioId: 2,
        precioBase: 300,
        esBono: true,
        sesionesTotales: 5,
        tieneDescuento: true,
        porcentajeDescuento: 15,
        descripcion: 'Cinco sesiones',
      });

      expect(mockChain.insert).toHaveBeenCalledWith({
        nombre: 'Bono',
        duracion: 60,
        tipo_servicio: 2,
        descripcion: 'Cinco sesiones',
        precio: 300,
        descuento: 15,
        permite_bono: true,
        sesiones_totales: 5,
      });
    });
  });

  // ── update → buildServicioPatch ──────────────────────────────────────────
  describe('update — sends buildServicioPatch(dto)', () => {
    it('passes the translated patch to supabase.update', async () => {
      mockChain.single.mockResolvedValue({
        success: true,
        data: servicioRow,
        error: null,
        count: null,
      });

      await adapter.update(1, { tipoServicioId: 3, esBono: false });

      expect(mockChain.update).toHaveBeenCalledWith({
        tipo_servicio: 3,
        permite_bono: false,
        sesiones_totales: null,
      });
    });
  });
});

// ── buildServicioPatch (pure) ────────────────────────────────────────────────
describe('buildServicioPatch', () => {
  it('returns an empty patch for an empty DTO («no tocar»)', () => {
    expect(buildServicioPatch({})).toEqual({});
  });

  it('maps every plain field to its column', () => {
    expect(
      buildServicioPatch({
        nombre: 'Thai',
        tipoServicioId: 4,
        descripcion: 'Texto',
        duracionMinutos: 90,
        precioBase: 70,
        estado: 'inactivo',
      }),
    ).toEqual({
      nombre: 'Thai',
      tipo_servicio: 4,
      descripcion: 'Texto',
      duracion: 90,
      precio: 70,
      estado: 'inactivo',
    });
  });

  it('changes the categoría alone (tipo_servicio only)', () => {
    expect(buildServicioPatch({ tipoServicioId: 2 })).toEqual({ tipo_servicio: 2 });
  });

  it('descripcion: null clears the description', () => {
    expect(buildServicioPatch({ descripcion: null })).toEqual({ descripcion: null });
  });

  it('quitar bono (esBono false) writes permite_bono=false AND clears sesiones_totales', () => {
    expect(buildServicioPatch({ esBono: false, sesionesTotales: 8 })).toEqual({
      permite_bono: false,
      sesiones_totales: null,
    });
  });

  it('esBono true writes the session count', () => {
    expect(buildServicioPatch({ esBono: true, sesionesTotales: 6 })).toEqual({
      permite_bono: true,
      sesiones_totales: 6,
    });
  });

  it('sesionesTotales: null alone clears only the session count', () => {
    expect(buildServicioPatch({ sesionesTotales: null })).toEqual({ sesiones_totales: null });
  });

  it('quitar descuento (tieneDescuento false) writes descuento 0 even with a porcentaje', () => {
    expect(buildServicioPatch({ tieneDescuento: false, porcentajeDescuento: 25 })).toEqual({
      descuento: 0,
    });
  });

  it('tieneDescuento true writes the porcentaje', () => {
    expect(buildServicioPatch({ tieneDescuento: true, porcentajeDescuento: 25 })).toEqual({
      descuento: 25,
    });
  });

  it('a porcentaje without the switch still updates descuento', () => {
    expect(buildServicioPatch({ porcentajeDescuento: 5 })).toEqual({ descuento: 5 });
  });
});
