import { z } from 'zod';

/**
 * Servicio form schema (create + edit share the same rules — the modal always
 * sends every field).
 *
 * Input shape = what the controlled form holds: text inputs stay strings
 * (`tipoServicioId`, `duracionMinutos`, `precioBase`, `porcentajeDescuento`) so
 * an empty field is a real "required" error instead of `Number('') === 0`
 * slipping through. Output = numbers ready for the DTO.
 *
 * Messages are i18n keys (precedent: `cliente.schema.ts`) — `ServicioModal`
 * translates them with `t()`.
 *
 * Rules (redesign «Masajes», modales.png):
 *   - nombre: required, ≤ SERVICIO_NOMBRE_MAX.
 *   - tipoServicioId: required (a positive id).
 *   - duracionMinutos: whole minutes, SERVICIO_DURACION_MIN–SERVICIO_DURACION_MAX.
 *   - precioBase: ≥ 0, up to 2 decimals, comma or dot («55,00» / «55.5»).
 *   - esBono → sesionesTotales integer ≥ SERVICIO_SESIONES_MIN.
 *   - tieneDescuento → porcentajeDescuento integer 1–100.
 *   - descripcion: optional, ≤ SERVICIO_DESCRIPCION_MAX.
 *   - centroIds: optional (a servicio may exist outside every centro).
 */

const MSG = {
  nombreRequired: 'rituales:modal.validation.nombreRequired',
  nombreMax: 'rituales:modal.validation.nombreMax',
  categoriaRequired: 'rituales:modal.validation.categoriaRequired',
  duracionRequired: 'rituales:modal.validation.duracionRequired',
  duracionInvalid: 'rituales:modal.validation.duracionInvalid',
  duracionRange: 'rituales:modal.validation.duracionRange',
  precioRequired: 'rituales:modal.validation.precioRequired',
  precioInvalid: 'rituales:modal.validation.precioInvalid',
  precioMax: 'rituales:modal.validation.precioMax',
  sesionesMin: 'rituales:modal.validation.sesionesMin',
  descuentoRequired: 'rituales:modal.validation.descuentoRequired',
  descuentoRange: 'rituales:modal.validation.descuentoRange',
  descripcionMax: 'rituales:modal.validation.descripcionMax',
} as const;

export const SERVICIO_NOMBRE_MAX = 120;
export const SERVICIO_DESCRIPCION_MAX = 500;
export const SERVICIO_DURACION_MIN = 15;
export const SERVICIO_DURACION_MAX = 480;
export const SERVICIO_SESIONES_MIN = 2;
export const SERVICIO_DESCUENTO_MIN = 1;
export const SERVICIO_DESCUENTO_MAX = 100;
/** numeric(10,2) in DB; the UI caps far below the column limit. */
export const SERVICIO_PRECIO_MAX = 99_999.99;

const PRECIO_PATTERN = /^\d+(?:[.,]\d{1,2})?$/;
const INTEGER_PATTERN = /^\d+$/;

/** «55,5» / «55.50» → 55.5 — only call on strings that matched PRECIO_PATTERN. */
export function parsePrecio(value: string): number {
  return Number(value.trim().replace(',', '.'));
}

/** Lenient read for live previews: a valid price string → euros, else null. */
export function tryParsePrecio(value: string): number | null {
  return PRECIO_PATTERN.test(value.trim()) ? parsePrecio(value) : null;
}

/** Lenient read for live previews: a whole non-negative number → number, else null. */
export function tryParseEntero(value: string): number | null {
  return INTEGER_PATTERN.test(value.trim()) ? Number(value.trim()) : null;
}

const servicioFormObjectSchema = z.object({
  nombre: z.string().trim().min(1, MSG.nombreRequired).max(SERVICIO_NOMBRE_MAX, MSG.nombreMax),
  tipoServicioId: z
    .string()
    .trim()
    .refine((v) => INTEGER_PATTERN.test(v) && Number(v) > 0, MSG.categoriaRequired)
    .transform(Number),
  duracionMinutos: z
    .string()
    .trim()
    .min(1, MSG.duracionRequired)
    .refine((v) => INTEGER_PATTERN.test(v), MSG.duracionInvalid)
    .transform(Number)
    .pipe(
      z
        .number()
        .min(SERVICIO_DURACION_MIN, MSG.duracionRange)
        .max(SERVICIO_DURACION_MAX, MSG.duracionRange),
    ),
  precioBase: z
    .string()
    .trim()
    .min(1, MSG.precioRequired)
    .refine((v) => PRECIO_PATTERN.test(v), MSG.precioInvalid)
    .transform(parsePrecio)
    .pipe(z.number().max(SERVICIO_PRECIO_MAX, MSG.precioMax)),
  esBono: z.boolean(),
  sesionesTotales: z.number().optional(),
  tieneDescuento: z.boolean(),
  porcentajeDescuento: z.string().trim().optional(),
  descripcion: z.string().trim().max(SERVICIO_DESCRIPCION_MAX, MSG.descripcionMax).optional(),
  centroIds: z.array(z.number()).default([]),
});

export const servicioFormSchema = servicioFormObjectSchema
  .superRefine((data, ctx) => {
    if (data.esBono) {
      const sesiones = data.sesionesTotales;
      if (
        sesiones === undefined ||
        !Number.isInteger(sesiones) ||
        sesiones < SERVICIO_SESIONES_MIN
      ) {
        ctx.addIssue({ code: 'custom', message: MSG.sesionesMin, path: ['sesionesTotales'] });
      }
    }
    if (data.tieneDescuento) {
      const raw = data.porcentajeDescuento ?? '';
      if (raw === '') {
        ctx.addIssue({
          code: 'custom',
          message: MSG.descuentoRequired,
          path: ['porcentajeDescuento'],
        });
      } else if (
        !INTEGER_PATTERN.test(raw) ||
        Number(raw) < SERVICIO_DESCUENTO_MIN ||
        Number(raw) > SERVICIO_DESCUENTO_MAX
      ) {
        ctx.addIssue({
          code: 'custom',
          message: MSG.descuentoRange,
          path: ['porcentajeDescuento'],
        });
      }
    }
  })
  .transform((data) => ({
    nombre: data.nombre,
    tipoServicioId: data.tipoServicioId,
    duracionMinutos: data.duracionMinutos,
    precioBase: data.precioBase,
    esBono: data.esBono,
    // Only meaningful when the matching switch is on (validated above).
    sesionesTotales: data.esBono ? data.sesionesTotales : undefined,
    tieneDescuento: data.tieneDescuento,
    porcentajeDescuento:
      data.tieneDescuento && data.porcentajeDescuento !== undefined
        ? Number(data.porcentajeDescuento)
        : undefined,
    descripcion: data.descripcion ?? '',
    centroIds: data.centroIds,
  }));

/** Create and edit validate the same fields. */
export const servicioCreateSchema = servicioFormSchema;
export const servicioUpdateSchema = servicioFormSchema;

export type TServicioFormInput = z.input<typeof servicioFormSchema>;
export type TServicioFormOutput = z.output<typeof servicioFormSchema>;
/** @deprecated alias kept for existing imports — use TServicioFormOutput. */
export type TServicioCreateInput = TServicioFormOutput;
/** @deprecated alias kept for existing imports — use TServicioFormOutput. */
export type TServicioUpdateInput = TServicioFormOutput;
