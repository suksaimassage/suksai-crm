/**
 * servicio.schema.test.ts — form schema of the Masajes modal (create + edit):
 * every boundary and i18n message key, the output transform, and the lenient
 * preview parsers (parsePrecio / tryParsePrecio / tryParseEntero).
 */

import { describe, it, expect } from 'vitest';
import {
  SERVICIO_DESCRIPCION_MAX,
  SERVICIO_DURACION_MAX,
  SERVICIO_DURACION_MIN,
  SERVICIO_NOMBRE_MAX,
  SERVICIO_PRECIO_MAX,
  SERVICIO_SESIONES_MIN,
  parsePrecio,
  servicioCreateSchema,
  servicioFormSchema,
  servicioUpdateSchema,
  tryParseEntero,
  tryParsePrecio,
} from '@app/schemas/servicio.schema';
import type { TServicioFormInput } from '@app/schemas/servicio.schema';

const V = 'rituales:modal.validation.';

const valid: TServicioFormInput = {
  nombre: 'Masaje Thai',
  tipoServicioId: '1',
  duracionMinutos: '60',
  precioBase: '55,00',
  esBono: false,
  tieneDescuento: false,
  porcentajeDescuento: '',
  descripcion: '',
  centroIds: [10],
};

/** Messages of the issues on `field` (empty when the field is valid). */
function messagesFor(input: Partial<TServicioFormInput>, field: string): string[] {
  const result = servicioFormSchema.safeParse({ ...valid, ...input });
  if (result.success) return [];
  return result.error.issues.filter((i) => i.path[0] === field).map((i) => i.message);
}

// ── Constants ─────────────────────────────────────────────────────────────────

describe('servicio.schema — constants', () => {
  it('exposes the documented limits', () => {
    expect({
      nombre: SERVICIO_NOMBRE_MAX,
      descripcion: SERVICIO_DESCRIPCION_MAX,
      durMin: SERVICIO_DURACION_MIN,
      durMax: SERVICIO_DURACION_MAX,
      sesiones: SERVICIO_SESIONES_MIN,
      precio: SERVICIO_PRECIO_MAX,
    }).toEqual({
      nombre: 120,
      descripcion: 500,
      durMin: 15,
      durMax: 480,
      sesiones: 2,
      precio: 99_999.99,
    });
  });

  it('create and update share the same schema', () => {
    expect(servicioCreateSchema).toBe(servicioFormSchema);
    expect(servicioUpdateSchema).toBe(servicioFormSchema);
  });
});

// ── Happy path + transform ────────────────────────────────────────────────────

describe('servicioFormSchema — output', () => {
  it('parses a valid form into numbers', () => {
    const result = servicioFormSchema.parse(valid);
    expect(result).toEqual({
      nombre: 'Masaje Thai',
      tipoServicioId: 1,
      duracionMinutos: 60,
      precioBase: 55,
      esBono: false,
      sesionesTotales: undefined,
      tieneDescuento: false,
      porcentajeDescuento: undefined,
      descripcion: '',
      centroIds: [10],
    });
  });

  it('trims nombre and descripcion', () => {
    const result = servicioFormSchema.parse({
      ...valid,
      nombre: '  Thai  ',
      descripcion: '  texto ',
    });
    expect(result.nombre).toBe('Thai');
    expect(result.descripcion).toBe('texto');
  });

  it('missing descripcion becomes "" and missing centroIds becomes []', () => {
    const { descripcion: _d, centroIds: _c, ...rest } = valid;
    const result = servicioFormSchema.parse(rest);
    expect(result.descripcion).toBe('');
    expect(result.centroIds).toEqual([]);
  });

  it('drops sesionesTotales when the bono switch is off', () => {
    expect(servicioFormSchema.parse({ ...valid, sesionesTotales: 5 }).sesionesTotales).toBe(
      undefined,
    );
  });

  it('keeps sesionesTotales when the bono switch is on', () => {
    expect(
      servicioFormSchema.parse({ ...valid, esBono: true, sesionesTotales: 5 }).sesionesTotales,
    ).toBe(5);
  });

  it('drops porcentajeDescuento when the descuento switch is off', () => {
    expect(
      servicioFormSchema.parse({ ...valid, porcentajeDescuento: '20' }).porcentajeDescuento,
    ).toBe(undefined);
  });

  it('converts porcentajeDescuento to a number when the switch is on', () => {
    expect(
      servicioFormSchema.parse({ ...valid, tieneDescuento: true, porcentajeDescuento: '20' })
        .porcentajeDescuento,
    ).toBe(20);
  });
});

// ── nombre ────────────────────────────────────────────────────────────────────

describe('servicioFormSchema — nombre', () => {
  it('required (whitespace only counts as empty)', () => {
    expect(messagesFor({ nombre: '   ' }, 'nombre')).toEqual([`${V}nombreRequired`]);
  });

  it(`max ${String(SERVICIO_NOMBRE_MAX)} chars`, () => {
    expect(messagesFor({ nombre: 'a'.repeat(120) }, 'nombre')).toEqual([]);
    expect(messagesFor({ nombre: 'a'.repeat(121) }, 'nombre')).toEqual([`${V}nombreMax`]);
  });
});

// ── tipoServicioId ────────────────────────────────────────────────────────────

describe('servicioFormSchema — categoría', () => {
  it.each(['', '0', 'abc', '-1', '1.5'])('"%s" → categoriaRequired', (value) => {
    expect(messagesFor({ tipoServicioId: value }, 'tipoServicioId')).toEqual([
      `${V}categoriaRequired`,
    ]);
  });

  it('a positive id is valid', () => {
    expect(messagesFor({ tipoServicioId: '3' }, 'tipoServicioId')).toEqual([]);
  });
});

// ── duracionMinutos ───────────────────────────────────────────────────────────

describe('servicioFormSchema — duración', () => {
  // Zod refinements are non-aborting: an empty value also fails the format
  // check. The modal shows the FIRST issue per field, which is «required».
  it('required (first issue)', () => {
    expect(messagesFor({ duracionMinutos: '' }, 'duracionMinutos')[0]).toBe(`${V}duracionRequired`);
  });

  it.each(['abc', '60.5', '-30'])('"%s" → duracionInvalid', (value) => {
    expect(messagesFor({ duracionMinutos: value }, 'duracionMinutos')).toEqual([
      `${V}duracionInvalid`,
    ]);
  });

  it.each([
    ['14', [`${V}duracionRange`]],
    ['15', []],
    ['480', []],
    ['481', [`${V}duracionRange`]],
  ])('%s min → %j', (value, expected) => {
    expect(messagesFor({ duracionMinutos: value }, 'duracionMinutos')).toEqual(expected);
  });
});

// ── precioBase ────────────────────────────────────────────────────────────────

describe('servicioFormSchema — precio', () => {
  it('required (first issue)', () => {
    expect(messagesFor({ precioBase: ' ' }, 'precioBase')[0]).toBe(`${V}precioRequired`);
  });

  it.each(['abc', '12,345', '-5', '1.2.3', '5,'])('"%s" → precioInvalid', (value) => {
    expect(messagesFor({ precioBase: value }, 'precioBase')).toEqual([`${V}precioInvalid`]);
  });

  it.each([
    ['0', 0],
    ['55', 55],
    ['55,5', 55.5],
    ['55.50', 55.5],
    ['99999,99', 99_999.99],
  ])('"%s" → %d €', (value, euros) => {
    expect(servicioFormSchema.parse({ ...valid, precioBase: value }).precioBase).toBe(euros);
  });

  it('above the cap → precioMax', () => {
    expect(messagesFor({ precioBase: '100000' }, 'precioBase')).toEqual([`${V}precioMax`]);
  });
});

// ── bono ──────────────────────────────────────────────────────────────────────

describe('servicioFormSchema — bono (sesiones)', () => {
  it.each([
    [undefined, [`${V}sesionesMin`]],
    [1, [`${V}sesionesMin`]],
    [2.5, [`${V}sesionesMin`]],
    [2, []],
    [10, []],
  ])('esBono with sesiones=%s → %j', (sesiones, expected) => {
    expect(messagesFor({ esBono: true, sesionesTotales: sesiones }, 'sesionesTotales')).toEqual(
      expected,
    );
  });

  it('sesiones are not validated when the switch is off', () => {
    expect(messagesFor({ esBono: false, sesionesTotales: 1 }, 'sesionesTotales')).toEqual([]);
  });
});

// ── descuento ─────────────────────────────────────────────────────────────────

describe('servicioFormSchema — descuento', () => {
  it('switch on + empty → descuentoRequired', () => {
    expect(
      messagesFor({ tieneDescuento: true, porcentajeDescuento: '' }, 'porcentajeDescuento'),
    ).toEqual([`${V}descuentoRequired`]);
  });

  it('switch on + undefined → descuentoRequired', () => {
    expect(
      messagesFor({ tieneDescuento: true, porcentajeDescuento: undefined }, 'porcentajeDescuento'),
    ).toEqual([`${V}descuentoRequired`]);
  });

  it.each([
    ['0', [`${V}descuentoRange`]],
    ['1', []],
    ['100', []],
    ['101', [`${V}descuentoRange`]],
    ['12.5', [`${V}descuentoRange`]],
    ['abc', [`${V}descuentoRange`]],
  ])('switch on + "%s" → %j', (value, expected) => {
    expect(
      messagesFor({ tieneDescuento: true, porcentajeDescuento: value }, 'porcentajeDescuento'),
    ).toEqual(expected);
  });

  it('not validated when the switch is off', () => {
    expect(
      messagesFor({ tieneDescuento: false, porcentajeDescuento: 'abc' }, 'porcentajeDescuento'),
    ).toEqual([]);
  });
});

// ── descripcion ───────────────────────────────────────────────────────────────

describe('servicioFormSchema — descripción', () => {
  it(`max ${String(SERVICIO_DESCRIPCION_MAX)} chars`, () => {
    expect(messagesFor({ descripcion: 'x'.repeat(500) }, 'descripcion')).toEqual([]);
    expect(messagesFor({ descripcion: 'x'.repeat(501) }, 'descripcion')).toEqual([
      `${V}descripcionMax`,
    ]);
  });
});

// ── Parsers ───────────────────────────────────────────────────────────────────

describe('parsePrecio / tryParsePrecio / tryParseEntero', () => {
  it('parsePrecio accepts comma or dot', () => {
    expect(parsePrecio(' 55,5 ')).toBe(55.5);
    expect(parsePrecio('55.25')).toBe(55.25);
  });

  it('tryParsePrecio returns euros for valid strings, null otherwise', () => {
    expect(tryParsePrecio('49,99')).toBe(49.99);
    expect(tryParsePrecio('')).toBeNull();
    expect(tryParsePrecio('4,999')).toBeNull();
    expect(tryParsePrecio('abc')).toBeNull();
  });

  it('tryParseEntero returns whole non-negative numbers, null otherwise', () => {
    expect(tryParseEntero(' 60 ')).toBe(60);
    expect(tryParseEntero('0')).toBe(0);
    expect(tryParseEntero('')).toBeNull();
    expect(tryParseEntero('6.5')).toBeNull();
    expect(tryParseEntero('-1')).toBeNull();
  });
});
