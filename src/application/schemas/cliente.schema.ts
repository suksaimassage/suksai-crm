import { z } from 'zod';

/**
 * Cliente form schema (create + edit share the same rules).
 *
 * Messages are i18n keys (precedent: `loginSchema.ts`) — `ClienteModal`
 * translates them with `t()` so validation copy follows the active language.
 *
 * Teléfono: same rule as the domain VO `PhoneNumber` — whitespace is removed
 * (so stored values such as «+34 600 100 012» still validate when editing), an
 * optional «+cc» prefix (1–3 digits) is allowed, then 6–14 digits. The output is
 * the normalised value without spaces.
 */

const MSG = {
  nombreRequired: 'clientes:modal.validation.nombreRequired',
  apellidosRequired: 'clientes:modal.validation.apellidosRequired',
  emailInvalid: 'clientes:modal.validation.emailInvalid',
  telefonoFormat: 'clientes:modal.validation.telefonoFormat',
  telefonoLength: 'clientes:modal.validation.telefonoLength',
  observacionesMax: 'clientes:modal.validation.observacionesMax',
} as const;

export const CLIENTE_OBSERVACIONES_MAX = 1000;
const TELEFONO_MIN_DIGITS = 6;
const TELEFONO_MAX_DIGITS = 14;
const TELEFONO_PATTERN = new RegExp(
  `^(\\+\\d{1,3})?\\d{${String(TELEFONO_MIN_DIGITS)},${String(TELEFONO_MAX_DIGITS)}}$`,
);

const emailFormat = z.email();

export const clienteCreateSchema = z.object({
  nombre: z.string().trim().min(1, MSG.nombreRequired),
  apellidos: z.string().trim().min(1, MSG.apellidosRequired),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || emailFormat.safeParse(v).success, MSG.emailInvalid)
    .optional(),
  telefono: z
    .string()
    .transform((v) => v.replace(/\s+/g, ''))
    .pipe(
      z
        .string()
        .regex(/^(\+\d{1,3})?\d*$/, MSG.telefonoFormat)
        // Same backtracking pattern as the PhoneNumber VO: «+1234567» is valid
        // (+1 + 6 digits) — a greedy prefix strip would wrongly reject it.
        .refine((v) => v === '' || TELEFONO_PATTERN.test(v), MSG.telefonoLength),
    )
    .optional(),
  observaciones: z.string().max(CLIENTE_OBSERVACIONES_MAX, MSG.observacionesMax).optional(),
});

/** Edit uses the same rules: nombre + apellidos stay mandatory. */
export const clienteUpdateSchema = clienteCreateSchema;

export type TClienteCreateInput = z.infer<typeof clienteCreateSchema>;
export type TClienteUpdateInput = z.infer<typeof clienteUpdateSchema>;
