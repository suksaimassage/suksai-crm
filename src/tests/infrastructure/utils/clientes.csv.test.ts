import { describe, it, expect } from 'vitest';
import {
  buildClientesCsv,
  escapeCsvField,
  formatCsvDate,
  CSV_BOM,
  CSV_SEPARATOR,
  type IClientesCsvLabels,
} from '@infra/utils/clientes.csv';
import type { IClienteTableRow } from '@infra/pages/ClientesPage/Clientes.types';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const LABELS: IClientesCsvLabels = {
  headers: {
    nombre: 'Nombre',
    email: 'Email',
    telefono: 'Teléfono',
    estado: 'Estado',
    frecuencia: 'Frecuencia',
    ultimaVisita: 'Última visita',
    proximaCita: 'Próxima cita',
    servicioFavorito: 'Servicio favorito',
    visitasAnio: 'Visitas año',
    gastoAnio: 'Gasto año',
  },
  segmentos: {
    vip: 'VIP',
    activo: 'Activo',
    nuevo: 'Nuevo',
    en_riesgo: 'En riesgo',
    inactivo: 'Inactivo',
  },
};

const row = (overrides: Partial<IClienteTableRow> = {}): IClienteTableRow => ({
  clienteId: 1,
  nombreCompleto: 'Lucía Ramos',
  telefono: '+34 611 234 567',
  email: 'lucia@example.com',
  segmento: 'vip',
  activo: true,
  ultimaVisita: new Date(2026, 3, 10, 18, 30),
  ritualFavorito: 'Tradicional Tailandés',
  duracionRitual: null,
  frecuenciaVisitas: 2,
  gastoAnual: 1234.5,
  totalVisitasAnio: 22,
  proximaCita: { inicio: new Date(2026, 6, 1, 9, 0) },
  createdAt: new Date(2024, 0, 1),
  ...overrides,
});

/** Data lines of a CSV document (BOM stripped, header + trailing EOL dropped). */
const dataLines = (csv: string): string[] => csv.slice(CSV_BOM.length).split('\r\n').slice(1, -1);

/** Splits a line that contains NO quoted separators. */
const cellsOf = (line: string): string[] => line.split(CSV_SEPARATOR);

// ── Document structure ────────────────────────────────────────────────────────

describe('buildClientesCsv — document structure', () => {
  it('starts with the UTF-8 BOM', () => {
    const csv = buildClientesCsv([], LABELS);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.startsWith(CSV_BOM)).toBe(true);
  });

  it('uses «;» as separator and the translated headers in column order', () => {
    const csv = buildClientesCsv([], LABELS);
    expect(csv).toBe(
      `${CSV_BOM}Nombre;Email;Teléfono;Estado;Frecuencia;Última visita;Próxima cita;Servicio favorito;Visitas año;Gasto año\r\n`,
    );
  });

  it('writes one CRLF-terminated line per row', () => {
    const csv = buildClientesCsv([row(), row({ clienteId: 2 })], LABELS);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(dataLines(csv)).toHaveLength(2);
  });
});

// ── Cell formatting ───────────────────────────────────────────────────────────

describe('buildClientesCsv — cell formatting', () => {
  it('serialises a row: translated estado, local dd/mm/aaaa dates, «,» decimals', () => {
    const [line] = dataLines(buildClientesCsv([row()], LABELS));
    expect(cellsOf(line)).toEqual([
      'Lucía Ramos',
      'lucia@example.com',
      '+34 611 234 567',
      'VIP',
      '2,0',
      '10/04/2026',
      '01/07/2026',
      'Tradicional Tailandés',
      '22',
      '1234,50',
    ]);
  });

  it('honours decimalSeparator «.»', () => {
    const [line] = dataLines(buildClientesCsv([row()], { ...LABELS, decimalSeparator: '.' }));
    const cells = cellsOf(line);
    expect(cells[4]).toBe('2.0');
    expect(cells[9]).toBe('1234.50');
  });

  it('null email, dates and ritual become empty cells', () => {
    const [line] = dataLines(
      buildClientesCsv(
        [row({ email: null, ultimaVisita: null, proximaCita: null, ritualFavorito: null })],
        LABELS,
      ),
    );
    const cells = cellsOf(line);
    expect(cells[1]).toBe('');
    expect(cells[5]).toBe('');
    expect(cells[6]).toBe('');
    expect(cells[7]).toBe('');
  });
});

// ── Escaping ──────────────────────────────────────────────────────────────────

describe('escapeCsvField', () => {
  it('leaves a plain value untouched', () => {
    expect(escapeCsvField('Lucía')).toBe('Lucía');
  });

  it('quotes a value containing the separator', () => {
    expect(escapeCsvField('Ramos; Lucía')).toBe('"Ramos; Lucía"');
  });

  it('quotes and doubles inner quotes', () => {
    expect(escapeCsvField('Ana "la jefa"')).toBe('"Ana ""la jefa"""');
  });

  it.each([['línea1\nlínea2'], ['línea1\r\nlínea2']])(
    'quotes a value with line breaks: %j',
    (v) => {
      expect(escapeCsvField(v)).toBe(`"${v}"`);
    },
  );

  it('quotes values with leading/trailing spaces', () => {
    expect(escapeCsvField(' Ana ')).toBe('" Ana "');
  });
});

describe('buildClientesCsv — escaping inside the document', () => {
  it('a name with «;» and quotes stays one cell', () => {
    const csv = buildClientesCsv([row({ nombreCompleto: 'Ana "Nani"; Ruiz' })], LABELS);
    expect(dataLines(csv)[0]?.startsWith('"Ana ""Nani""; Ruiz";')).toBe(true);
  });
});

// ── Formula injection guard ──────────────────────────────────────────────────

describe('buildClientesCsv — formula-injection guard', () => {
  const firstCell = (nombreCompleto: string): string =>
    cellsOf(dataLines(buildClientesCsv([row({ nombreCompleto })], LABELS))[0] ?? '')[0] ?? '';

  it.each([
    ['=HYPERLINK("http://x")', `"'=HYPERLINK(""http://x"")"`],
    ['=1+1', "'=1+1"],
    ['@SUM(A1)', "'@SUM(A1)"],
    ['+cmd', "'+cmd"],
    ['-2+3', "'-2+3"],
  ])('prefixes %j with an apostrophe', (input, expected) => {
    expect(firstCell(input)).toBe(expected);
  });

  it('prefixes a leading TAB', () => {
    expect(firstCell('\t=1')).toBe("'\t=1");
  });

  it('does NOT prefix a phone-like value starting with «+»', () => {
    const [line] = dataLines(buildClientesCsv([row({ telefono: '+34 611 234 567' })], LABELS));
    expect(cellsOf(line)[2]).toBe('+34 611 234 567');
  });

  it('guards the email and favourite-service columns too', () => {
    const [line] = dataLines(
      buildClientesCsv([row({ email: '=evil@x.com', ritualFavorito: '@cmd' })], LABELS),
    );
    const cells = cellsOf(line);
    expect(cells[1]).toBe("'=evil@x.com");
    expect(cells[7]).toBe("'@cmd");
  });

  it('a non-phone value in the phone column starting with «+» is guarded', () => {
    const [line] = dataLines(buildClientesCsv([row({ telefono: '+HYPERLINK' })], LABELS));
    expect(cellsOf(line)[2]).toBe("'+HYPERLINK");
  });
});

// ── Dates ─────────────────────────────────────────────────────────────────────

describe('formatCsvDate', () => {
  it('formats with local getters (no UTC day shift at 00:30 local)', () => {
    expect(formatCsvDate(new Date(2026, 0, 5, 0, 30))).toBe('05/01/2026');
  });

  it('returns "" for null and for an invalid date', () => {
    expect(formatCsvDate(null)).toBe('');
    expect(formatCsvDate(new Date('not a date'))).toBe('');
  });
});
