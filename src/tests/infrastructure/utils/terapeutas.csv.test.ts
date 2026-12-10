/**
 * terapeutas.csv.test.ts
 *
 * Pure CSV serialisation of the Terapeutas «Exportar» (redesign Fase 5):
 * `;` separator, UTF-8 BOM, CRLF, quoting, formula-injection guard, decimal
 * separator and a file name built from the LOCAL date (never toISOString).
 * No mocks — plain inputs and assertions.
 */

import { describe, it, expect } from 'vitest';
import {
  TERAPEUTAS_CSV_BOM,
  TERAPEUTAS_CSV_SEPARATOR,
  buildTerapeutasCsv,
  escapeTerapeutasCsvField,
  guardCsvFormula,
  terapeutasCsvFilename,
} from '@infra/utils/terapeutas.csv';
import type { ITerapeutasCsvLabels } from '@infra/utils/terapeutas.csv';
import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';

// ── Fixtures ────────────────────────────────────────────────────────────────

function makeAggregate(overrides: Partial<ITerapeutaAggregate> = {}): ITerapeutaAggregate {
  return {
    usuarioId: 1,
    nombre: 'Ana',
    apellidos: 'García',
    email: 'ana@example.com',
    telefono: null,
    activo: true,
    createdAt: new Date(2024, 0, 1),
    estadoActual: 'disponible',
    salaActual: null,
    proximaCita: null,
    proximaCitaSala: null,
    horariosSemanales: [],
    totalHorasSemana: 32.5,
    sesionesEstaSemana: 12,
    ingresosSemana: 625.4,
    valoracionMedia: null,
    especialidades: [],
    roles: ['masajista'],
    servicioMasRealizado: 'Masaje tailandés',
    ...overrides,
  };
}

const LABELS: ITerapeutasCsvLabels = {
  headers: {
    nombre: 'Nombre',
    apellidos: 'Apellidos',
    roles: 'Roles',
    estado: 'Estado',
    centro: 'Centro',
    horasSemana: 'Horas semana',
    sesionesSemana: 'Sesiones semana',
    topServicio: 'Top servicio',
    ingresosSemana: 'Ingresos semana (€)',
  },
  estados: {
    en_sala: 'En sala',
    disponible: 'Disponible',
    descanso: 'Descanso',
    ausente: 'Ausente',
    inactivo: 'Inactivo',
  },
  rol: (r) => (r === 'masajista' ? 'Masajista' : r === 'recepcionista' ? 'Recepción' : r),
  centro: 'Suksai Centro',
};

/** CSV body lines without the BOM and the trailing empty line. */
function lines(csv: string): string[] {
  return csv.slice(TERAPEUTAS_CSV_BOM.length).split('\r\n').slice(0, -1);
}

// ── Document format ─────────────────────────────────────────────────────────

describe('buildTerapeutasCsv — document format', () => {
  it('starts with the UTF-8 BOM so Excel detects the encoding', () => {
    const csv = buildTerapeutasCsv([], LABELS);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(TERAPEUTAS_CSV_BOM).toBe('﻿');
  });

  it('uses `;` as the separator', () => {
    expect(TERAPEUTAS_CSV_SEPARATOR).toBe(';');
    const [header] = lines(buildTerapeutasCsv([], LABELS));
    expect(header.split(';')).toHaveLength(9);
  });

  it('writes the translated headers in column order', () => {
    const [header] = lines(buildTerapeutasCsv([], LABELS));
    expect(header).toBe(
      'Nombre;Apellidos;Roles;Estado;Centro;Horas semana;Sesiones semana;Top servicio;Ingresos semana (€)',
    );
  });

  it('ends every line with CRLF (including the last one)', () => {
    const csv = buildTerapeutasCsv([makeAggregate()], LABELS);
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(csv.split('\r\n')).toHaveLength(3); // header + 1 row + trailing ''
  });

  it('an empty list yields just the header line', () => {
    expect(lines(buildTerapeutasCsv([], LABELS))).toHaveLength(1);
  });

  it('writes one line per therapist in the given order', () => {
    const csv = buildTerapeutasCsv(
      [makeAggregate({ nombre: 'Ana' }), makeAggregate({ usuarioId: 2, nombre: 'Bruno' })],
      LABELS,
    );
    const body = lines(csv).slice(1);
    expect(body).toHaveLength(2);
    expect(body[0]?.startsWith('Ana;')).toBe(true);
    expect(body[1]?.startsWith('Bruno;')).toBe(true);
  });
});

// ── Row content ─────────────────────────────────────────────────────────────

describe('buildTerapeutasCsv — row content', () => {
  it('serialises every column with comma decimals by default', () => {
    const [, row] = lines(buildTerapeutasCsv([makeAggregate()], LABELS));
    // Decimal commas force quoting (the field contains `,`).
    expect(row).toBe(
      'Ana;García;Masajista;Disponible;Suksai Centro;"32,5";12;Masaje tailandés;"625,40"',
    );
  });

  it('uses `.` decimals when decimalSeparator is "."', () => {
    const [, row] = lines(
      buildTerapeutasCsv([makeAggregate()], { ...LABELS, decimalSeparator: '.' }),
    );
    expect(row.split(';')[5]).toBe('32.5');
    expect(row.split(';')[8]).toBe('625.40');
  });

  it('joins several roles with " / " using the translated names', () => {
    const [, row] = lines(
      buildTerapeutasCsv([makeAggregate({ roles: ['masajista', 'recepcionista'] })], LABELS),
    );
    expect(row.split(';')[2]).toBe('Masajista / Recepción');
  });

  it('translates the estado', () => {
    const [, row] = lines(buildTerapeutasCsv([makeAggregate({ estadoActual: 'en_sala' })], LABELS));
    expect(row.split(';')[3]).toBe('En sala');
  });

  it('writes an empty top-servicio cell when there is none', () => {
    const [, row] = lines(
      buildTerapeutasCsv([makeAggregate({ servicioMasRealizado: null })], LABELS),
    );
    expect(row.split(';')[7]).toBe('');
  });

  it('non-finite numbers are written as 0', () => {
    const [, row] = lines(
      buildTerapeutasCsv(
        [makeAggregate({ totalHorasSemana: Number.NaN, ingresosSemana: Infinity })],
        { ...LABELS, decimalSeparator: '.' },
      ),
    );
    expect(row.split(';')[5]).toBe('0.0');
    expect(row.split(';')[8]).toBe('0.00');
  });

  it('quotes a name that contains the separator and doubles inner quotes', () => {
    const [, row] = lines(
      buildTerapeutasCsv([makeAggregate({ nombre: 'Ana "La Rápida"; jefa' })], LABELS),
    );
    expect(row.startsWith('"Ana ""La Rápida""; jefa";')).toBe(true);
  });
});

// ── Formula-injection guard ─────────────────────────────────────────────────

describe('guardCsvFormula / CSV formula-injection protection', () => {
  it.each([['=SUM(A1)'], ['+1'], ['-1'], ['@cmd'], ['\tx'], ['\rx']])(
    'prefixes %j with an apostrophe',
    (input) => {
      expect(guardCsvFormula(input)).toBe(`'${input}`);
    },
  );

  it('leaves ordinary text untouched', () => {
    expect(guardCsvFormula('Ana')).toBe('Ana');
  });

  it('leaves the empty string untouched', () => {
    expect(guardCsvFormula('')).toBe('');
  });

  it('only checks the FIRST character (an inner "=" is harmless)', () => {
    expect(guardCsvFormula('a=b')).toBe('a=b');
  });

  it('guards nombre, apellidos, centro and top-servicio cells in the export', () => {
    const [, row] = lines(
      buildTerapeutasCsv(
        [
          makeAggregate({
            nombre: '=HYPERLINK("x")',
            apellidos: '+34',
            servicioMasRealizado: '@evil',
          }),
        ],
        { ...LABELS, centro: '-centro' },
      ),
    );
    const cells = row.split(';');
    expect(cells[0]).toBe('"\'=HYPERLINK(""x"")"');
    expect(cells[1]).toBe("'+34");
    expect(cells[4]).toBe("'-centro");
    expect(cells[7]).toBe("'@evil");
  });

  it('guards a translated role that starts with a trigger', () => {
    const [, row] = lines(
      buildTerapeutasCsv([makeAggregate({ roles: ['=x'] })], { ...LABELS, rol: (r) => r }),
    );
    expect(row.split(';')[2]).toBe("'=x");
  });
});

// ── Field escaping ──────────────────────────────────────────────────────────

describe('escapeTerapeutasCsvField', () => {
  it('returns a plain value as-is', () => {
    expect(escapeTerapeutasCsvField('Ana')).toBe('Ana');
  });

  it.each([
    ['a;b', '"a;b"'],
    ['a,b', '"a,b"'],
    ['a\nb', '"a\nb"'],
    ['a\rb', '"a\rb"'],
    [' lead', '" lead"'],
    ['trail ', '"trail "'],
    ['say "hi"', '"say ""hi"""'],
  ])('quotes %j → %j', (input, expected) => {
    expect(escapeTerapeutasCsvField(input)).toBe(expected);
  });
});

// ── File name ───────────────────────────────────────────────────────────────

describe('terapeutasCsvFilename', () => {
  it('builds terapeutas-YYYY-MM-DD.csv with zero padding', () => {
    expect(terapeutasCsvFilename(new Date(2026, 0, 5, 12))).toBe('terapeutas-2026-01-05.csv');
  });

  it('uses the LOCAL date, not UTC (00:30 in Madrid is still the same local day)', () => {
    // Europe/Madrid (vitest TZ): 2026-12-06 00:30 local = 2026-12-05T23:30Z.
    // toISOString would give the 5th; the local file name must say the 6th.
    const justAfterMidnight = new Date(2026, 11, 6, 0, 30);
    expect(justAfterMidnight.toISOString().startsWith('2026-12-05')).toBe(true);
    expect(terapeutasCsvFilename(justAfterMidnight)).toBe('terapeutas-2026-12-06.csv');
  });

  it('uses the local date late in the evening too', () => {
    expect(terapeutasCsvFilename(new Date(2026, 5, 30, 23, 59))).toBe('terapeutas-2026-06-30.csv');
  });
});
