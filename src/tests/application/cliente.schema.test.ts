import { describe, it, expect } from 'vitest';
import {
  clienteCreateSchema,
  clienteUpdateSchema,
  CLIENTE_OBSERVACIONES_MAX,
} from '@app/schemas/cliente.schema';

const base = { nombre: 'Lucía', apellidos: 'Ramos' } as const;

/** First issue message for a parse with the given telefono (undefined when valid). */
const telefonoError = (telefono: string): string | undefined => {
  const result = clienteCreateSchema.safeParse({ ...base, telefono });
  return result.success ? undefined : result.error.issues[0]?.message;
};

const parsedTelefono = (telefono: string): string | undefined => {
  const result = clienteCreateSchema.safeParse({ ...base, telefono });
  if (!result.success) throw new Error(`expected "${telefono}" to be valid`);
  return result.data.telefono;
};

describe('clienteCreateSchema — telefono', () => {
  it('empty telefono is valid', () => {
    expect(telefonoError('')).toBeUndefined();
  });

  it('omitted telefono is valid', () => {
    expect(clienteCreateSchema.safeParse(base).success).toBe(true);
  });

  it('removes whitespace from the output (stored «+34 600 100 012» re-validates on edit)', () => {
    expect(parsedTelefono('+34 600 100 012')).toBe('+34600100012');
    expect(parsedTelefono(' 611  234\t567 ')).toBe('611234567');
  });

  it('accepts a plain local number of 9 digits', () => {
    expect(telefonoError('611234567')).toBeUndefined();
  });

  it('accepts a «+cc» prefix', () => {
    expect(telefonoError('+34611234567')).toBeUndefined();
  });

  it('local length boundaries without prefix: 6 and 14 digits valid, 5 and 15 invalid', () => {
    expect(telefonoError('123456')).toBeUndefined();
    expect(telefonoError('12345678901234')).toBeUndefined();
    expect(telefonoError('12345')).toBe('clientes:modal.validation.telefonoLength');
    expect(telefonoError('123456789012345')).toBe('clientes:modal.validation.telefonoLength');
  });

  it('prefix + local digits follow the PhoneNumber VO pattern (1–3 + 6–14)', () => {
    expect(telefonoError('+34612345678')).toBeUndefined();
    // 1-digit country code + 6 local digits is valid (no greedy prefix strip).
    expect(telefonoError('+1 234567')).toBeUndefined();
    // At most 1 + 6 = 7 digits after «+» can be valid; 6 or fewer never are.
    expect(telefonoError('+123456')).toBe('clientes:modal.validation.telefonoLength');
    // More than 3 + 14 = 17 digits after «+» is always too long.
    expect(telefonoError('+' + '1'.repeat(18))).toBe('clientes:modal.validation.telefonoLength');
  });

  it.each([['611-234-567'], ['abc123456'], ['611234567x'], ['34+611234567'], ['++34611234567']])(
    'rejects non-digit characters / misplaced «+»: %j',
    (telefono) => {
      expect(telefonoError(telefono)).toBe('clientes:modal.validation.telefonoFormat');
    },
  );

  it('a lone «+» is rejected', () => {
    expect(telefonoError('+')).toBeDefined();
  });
});

describe('clienteCreateSchema — other fields', () => {
  it('nombre and apellidos are required (trimmed)', () => {
    const result = clienteCreateSchema.safeParse({ nombre: '  ', apellidos: '' });
    expect(result.success).toBe(false);
    if (result.success) return;
    const messages = result.error.issues.map((i) => i.message);
    expect(messages).toContain('clientes:modal.validation.nombreRequired');
    expect(messages).toContain('clientes:modal.validation.apellidosRequired');
  });

  it('empty email is valid; malformed email is rejected', () => {
    expect(clienteCreateSchema.safeParse({ ...base, email: '' }).success).toBe(true);
    const bad = clienteCreateSchema.safeParse({ ...base, email: 'no-es-email' });
    expect(bad.success).toBe(false);
    if (bad.success) return;
    expect(bad.error.issues[0]?.message).toBe('clientes:modal.validation.emailInvalid');
  });

  it(`observaciones up to ${String(CLIENTE_OBSERVACIONES_MAX)} chars`, () => {
    expect(
      clienteCreateSchema.safeParse({
        ...base,
        observaciones: 'a'.repeat(CLIENTE_OBSERVACIONES_MAX),
      }).success,
    ).toBe(true);
    const tooLong = clienteCreateSchema.safeParse({
      ...base,
      observaciones: 'a'.repeat(CLIENTE_OBSERVACIONES_MAX + 1),
    });
    expect(tooLong.success).toBe(false);
  });

  it('update schema applies the same rules as create', () => {
    expect(clienteUpdateSchema).toBe(clienteCreateSchema);
  });
});
