/**
 * terapeutas.csv.ts — pure CSV serialisation of the (filtered) therapist list
 * (TerapeutasPage «Exportar»). No DOM access here; the download lives in
 * `csv.download.ts`.
 *
 * Same format as the Clientes export (Spanish-locale spreadsheet friendly):
 *   · UTF-8 with BOM (so Excel detects the encoding)
 *   · `;` separator, CRLF line endings
 *   · a field is quoted when it contains `;`, `,`, `"`, CR/LF or edge spaces;
 *     inner quotes are doubled
 *   · decimals with `,` by default
 *   · formula-injection guard: text cells starting with `=`, `+`, `-`, `@`,
 *     TAB or CR get a leading `'`
 *   · file name with the LOCAL date (never toISOString — it shifts the day)
 */

import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';
import type { TTerapeutaEstado } from '@domain/types';

export const TERAPEUTAS_CSV_SEPARATOR = ';';
export const TERAPEUTAS_CSV_BOM = '﻿';
const CSV_EOL = '\r\n';

/** Already-translated header texts, in column order. */
export interface ITerapeutasCsvHeaders {
  readonly nombre: string;
  readonly apellidos: string;
  readonly roles: string;
  readonly estado: string;
  readonly centro: string;
  readonly horasSemana: string;
  readonly sesionesSemana: string;
  readonly topServicio: string;
  readonly ingresosSemana: string;
}

export interface ITerapeutasCsvLabels {
  readonly headers: ITerapeutasCsvHeaders;
  /** Translated label of each estado. */
  readonly estados: Readonly<Record<TTerapeutaEstado, string>>;
  /** Translates a role name (unknown roles fall back to the raw name). */
  readonly rol: (rol: string) => string;
  /** Name of the centro the list belongs to ('' when unknown). */
  readonly centro: string;
  /** Decimal separator for numbers. Default `,`. */
  readonly decimalSeparator?: ',' | '.';
}

const COLUMN_ORDER: readonly (keyof ITerapeutasCsvHeaders)[] = [
  'nombre',
  'apellidos',
  'roles',
  'estado',
  'centro',
  'horasSemana',
  'sesionesSemana',
  'topServicio',
  'ingresosSemana',
];

const FORMULA_TRIGGERS = ['=', '+', '-', '@', '\t', '\r'];

/** Neutralises spreadsheet formula triggers in free-text cells. */
export function guardCsvFormula(value: string): string {
  if (value === '') return value;
  return FORMULA_TRIGGERS.includes(value.charAt(0)) ? `'${value}` : value;
}

/** Quotes a field when needed and doubles inner quotes. */
export function escapeTerapeutasCsvField(value: string): string {
  const needsQuotes =
    value.includes(TERAPEUTAS_CSV_SEPARATOR) ||
    value.includes(',') ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r') ||
    value !== value.trim();
  return needsQuotes ? `"${value.replace(/"/g, '""')}"` : value;
}

function formatNumber(value: number, decimals: number, decimalSeparator: ',' | '.'): string {
  const fixed = (Number.isFinite(value) ? value : 0).toFixed(decimals);
  return decimalSeparator === ',' ? fixed.replace('.', ',') : fixed;
}

/** Builds the full CSV document (BOM + header line + one line per therapist). */
export function buildTerapeutasCsv(
  rows: readonly ITerapeutaAggregate[],
  labels: ITerapeutasCsvLabels,
): string {
  const decimalSeparator = labels.decimalSeparator ?? ',';

  const toCells = (row: ITerapeutaAggregate): Record<keyof ITerapeutasCsvHeaders, string> => ({
    nombre: guardCsvFormula(row.nombre),
    apellidos: guardCsvFormula(row.apellidos),
    roles: guardCsvFormula(row.roles.map((r) => labels.rol(r)).join(' / ')),
    estado: labels.estados[row.estadoActual],
    centro: guardCsvFormula(labels.centro),
    horasSemana: formatNumber(row.totalHorasSemana, 1, decimalSeparator),
    sesionesSemana: String(row.sesionesEstaSemana),
    topServicio: guardCsvFormula(row.servicioMasRealizado ?? ''),
    ingresosSemana: formatNumber(row.ingresosSemana, 2, decimalSeparator),
  });

  const headerLine = COLUMN_ORDER.map((key) => escapeTerapeutasCsvField(labels.headers[key])).join(
    TERAPEUTAS_CSV_SEPARATOR,
  );
  const lines = rows.map((row) => {
    const cells = toCells(row);
    return COLUMN_ORDER.map((key) => escapeTerapeutasCsvField(cells[key])).join(
      TERAPEUTAS_CSV_SEPARATOR,
    );
  });

  return TERAPEUTAS_CSV_BOM + [headerLine, ...lines].join(CSV_EOL) + CSV_EOL;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** `terapeutas-YYYY-MM-DD.csv` with the LOCAL date of `date`. */
export function terapeutasCsvFilename(date: Date): string {
  return `terapeutas-${String(date.getFullYear())}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}.csv`;
}
