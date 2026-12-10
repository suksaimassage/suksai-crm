/**
 * clientes.csv.ts — pure CSV serialisation of the client list (ClientesPage
 * «Exportar»). No DOM access here; the download lives in `csv.download.ts`.
 *
 * Format (Spanish-locale spreadsheet friendly):
 *   · UTF-8 with BOM (so Excel detects the encoding)
 *   · `;` separator, CRLF line endings
 *   · every field quoted when it contains `;`, `"`, CR/LF or edge spaces;
 *     inner quotes doubled
 *   · dates as local dd/mm/aaaa (never toISOString — that shifts the day)
 *   · decimals with `,` by default
 *   · formula-injection guard: text cells starting with `=`, `@`, TAB or CR —
 *     or `+`/`-` not followed by a phone-like value — get a leading `'`
 */

import type { IClienteTableRow, TClienteSegmento } from '@infra/pages/ClientesPage/Clientes.types';

export const CSV_SEPARATOR = ';';
export const CSV_BOM = '﻿';
const CSV_EOL = '\r\n';

/** Already-translated header texts, in column order. */
export interface IClientesCsvHeaders {
  readonly nombre: string;
  readonly email: string;
  readonly telefono: string;
  readonly estado: string;
  readonly frecuencia: string;
  readonly ultimaVisita: string;
  readonly proximaCita: string;
  readonly servicioFavorito: string;
  readonly visitasAnio: string;
  readonly gastoAnio: string;
}

export interface IClientesCsvLabels {
  readonly headers: IClientesCsvHeaders;
  /** Translated label for each derived segment (the «estado» column). */
  readonly segmentos: Readonly<Record<TClienteSegmento, string>>;
  /** Decimal separator for numbers. Default `,`. */
  readonly decimalSeparator?: ',' | '.';
}

const COLUMN_ORDER: readonly (keyof IClientesCsvHeaders)[] = [
  'nombre',
  'email',
  'telefono',
  'estado',
  'frecuencia',
  'ultimaVisita',
  'proximaCita',
  'servicioFavorito',
  'visitasAnio',
  'gastoAnio',
];

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Local-time dd/mm/aaaa; empty string for null. */
export function formatCsvDate(date: Date | null): string {
  if (date === null || Number.isNaN(date.getTime())) return '';
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${String(date.getFullYear())}`;
}

const PHONE_LIKE = /^[+-][\d\s().-]*$/;

/** Neutralises spreadsheet formula triggers in free-text cells. */
function guardFormula(value: string): string {
  if (value === '') return value;
  const first = value.charAt(0);
  if (first === '=' || first === '@' || first === '\t' || first === '\r') return `'${value}`;
  if ((first === '+' || first === '-') && !PHONE_LIKE.test(value)) return `'${value}`;
  return value;
}

/** Quotes a field when needed and doubles inner quotes. */
export function escapeCsvField(value: string): string {
  const needsQuotes =
    value.includes(CSV_SEPARATOR) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r') ||
    value !== value.trim();
  return needsQuotes ? `"${value.replace(/"/g, '""')}"` : value;
}

function formatNumber(value: number, decimals: number, decimalSeparator: ',' | '.'): string {
  const fixed = value.toFixed(decimals);
  return decimalSeparator === ',' ? fixed.replace('.', ',') : fixed;
}

/** Builds the full CSV document (BOM + header line + one line per row). */
export function buildClientesCsv(
  rows: readonly IClienteTableRow[],
  labels: IClientesCsvLabels,
): string {
  const decimalSeparator = labels.decimalSeparator ?? ',';

  const toCells = (row: IClienteTableRow): Record<keyof IClientesCsvHeaders, string> => ({
    nombre: guardFormula(row.nombreCompleto),
    email: guardFormula(row.email ?? ''),
    telefono: guardFormula(row.telefono),
    estado: labels.segmentos[row.segmento],
    frecuencia: formatNumber(row.frecuenciaVisitas, 1, decimalSeparator),
    ultimaVisita: formatCsvDate(row.ultimaVisita),
    proximaCita: formatCsvDate(row.proximaCita?.inicio ?? null),
    servicioFavorito: guardFormula(row.ritualFavorito ?? ''),
    visitasAnio: String(row.totalVisitasAnio),
    gastoAnio: formatNumber(row.gastoAnual, 2, decimalSeparator),
  });

  const headerLine = COLUMN_ORDER.map((key) => escapeCsvField(labels.headers[key])).join(
    CSV_SEPARATOR,
  );
  const lines = rows.map((row) => {
    const cells = toCells(row);
    return COLUMN_ORDER.map((key) => escapeCsvField(cells[key])).join(CSV_SEPARATOR);
  });

  return CSV_BOM + [headerLine, ...lines].join(CSV_EOL) + CSV_EOL;
}
