import { describe, it, expect } from 'vitest';
import { clientePrefillFromQuery } from '@infra/components/ui/domain/modals/cita-modal.utils';

describe('clientePrefillFromQuery', () => {
  it('returns no values for an empty or blank query', () => {
    expect(clientePrefillFromQuery('')).toEqual({});
    expect(clientePrefillFromQuery('   ')).toEqual({});
  });

  it('uses the first word as nombre and the rest as apellidos', () => {
    expect(clientePrefillFromQuery('  Ana   López Ruiz ')).toEqual({
      nombre: 'Ana',
      apellidos: 'López Ruiz',
    });
  });

  it('a single word fills only nombre (apellidos empty)', () => {
    expect(clientePrefillFromQuery('Ana')).toEqual({ nombre: 'Ana', apellidos: '' });
  });

  it('a phone-like query goes to telefono without separators', () => {
    expect(clientePrefillFromQuery('600 123 456')).toEqual({ telefono: '600123456' });
    expect(clientePrefillFromQuery('+34 (600) 12-34-56')).toEqual({ telefono: '+34600123456' });
  });

  it('text mixed with digits is treated as a name', () => {
    expect(clientePrefillFromQuery('Ana 600')).toEqual({ nombre: 'Ana', apellidos: '600' });
  });
});
