/**
 * AgendaEnrichmentService.workingWindows.test.ts
 *
 * Pure unit tests for `AgendaEnrichmentService.deriveWorkingWindows(horariosMap,
 * date)` — the per-therapist working windows of the admin Day grid (occupancy,
 * "Descanso" gaps, where «+ Añadir cita» is offered).
 *
 * Contract:
 *   - a specific-date row (`tipo: 'especifico'`, `fecha === date`) REPLACES the
 *     recurring rows for that therapist on that date;
 *   - otherwise the recurring rows whose `diaSemana` is the date's ISO weekday
 *     (1 = lunes … 7 = domingo) apply;
 *   - a therapist with no applicable rows is ABSENT from the result (not an
 *     empty array) — the grid treats absence as "schedule unknown".
 *
 * Dates are built from LOCAL parts (`new Date(y, m, d)`) — vitest pins
 * TZ=Europe/Madrid; no toISOString().
 */

import { describe, it, expect } from 'vitest';
import { AgendaEnrichmentService } from '@domain/services/AgendaEnrichmentService';
import type { IHorarioForDateRow } from '@domain/models/agenda.models';
import type { TUserId } from '@domain/types';

// 2026-05-18 is a Monday (diaSemana 1); 2026-05-24 is a Sunday (diaSemana 7).
const MONDAY = new Date(2026, 4, 18);
const SUNDAY = new Date(2026, 4, 24);

const rec = (
  usuarioId: TUserId,
  diaSemana: number,
  horaInicio: string,
  horaFin: string,
): IHorarioForDateRow => ({
  usuarioId,
  tipo: 'recurrente',
  diaSemana,
  fecha: null,
  horaInicio,
  horaFin,
});

const esp = (
  usuarioId: TUserId,
  fecha: string,
  horaInicio: string,
  horaFin: string,
): IHorarioForDateRow => ({
  usuarioId,
  tipo: 'especifico',
  diaSemana: null,
  fecha,
  horaInicio,
  horaFin,
});

const derive = (
  entries: readonly (readonly [TUserId, readonly IHorarioForDateRow[]])[],
  date: Date = MONDAY,
) => AgendaEnrichmentService.deriveWorkingWindows(new Map(entries), date);

describe('AgendaEnrichmentService.deriveWorkingWindows', () => {
  it('empty map → empty result', () => {
    expect(derive([]).size).toBe(0);
  });

  it('recurring rows for the weekday map to { horaInicio, horaFin } windows', () => {
    const result = derive([[10, [rec(10, 1, '10:00', '14:00'), rec(10, 1, '15:00', '20:00')]]]);
    expect(result.get(10)).toEqual([
      { horaInicio: '10:00', horaFin: '14:00' },
      { horaInicio: '15:00', horaFin: '20:00' },
    ]);
  });

  it('ignores recurring rows of other weekdays', () => {
    const result = derive([[10, [rec(10, 1, '10:00', '14:00'), rec(10, 2, '16:00', '20:00')]]]);
    expect(result.get(10)).toEqual([{ horaInicio: '10:00', horaFin: '14:00' }]);
  });

  it('Sunday resolves to diaSemana 7 (not 0)', () => {
    const result = derive(
      [[10, [rec(10, 7, '11:00', '15:00'), rec(10, 0, '09:00', '10:00')]]],
      SUNDAY,
    );
    expect(result.get(10)).toEqual([{ horaInicio: '11:00', horaFin: '15:00' }]);
  });

  it('a specific row for the date REPLACES the recurring ones', () => {
    const result = derive([
      [10, [rec(10, 1, '10:00', '20:00'), esp(10, '2026-05-18', '12:00', '16:00')]],
    ]);
    expect(result.get(10)).toEqual([{ horaInicio: '12:00', horaFin: '16:00' }]);
  });

  it('several specific rows for the date are all kept (split shift)', () => {
    const result = derive([
      [
        10,
        [
          rec(10, 1, '10:00', '20:00'),
          esp(10, '2026-05-18', '10:00', '13:00'),
          esp(10, '2026-05-18', '17:00', '21:00'),
        ],
      ],
    ]);
    expect(result.get(10)).toEqual([
      { horaInicio: '10:00', horaFin: '13:00' },
      { horaInicio: '17:00', horaFin: '21:00' },
    ]);
  });

  it('a specific row for ANOTHER date does not override the recurring schedule', () => {
    const result = derive([
      [10, [rec(10, 1, '10:00', '20:00'), esp(10, '2026-05-19', '12:00', '16:00')]],
    ]);
    expect(result.get(10)).toEqual([{ horaInicio: '10:00', horaFin: '20:00' }]);
  });

  it('the override is per therapist: another therapist keeps their recurring rows', () => {
    const result = derive([
      [10, [rec(10, 1, '10:00', '20:00'), esp(10, '2026-05-18', '12:00', '16:00')]],
      [11, [rec(11, 1, '09:00', '13:00')]],
    ]);
    expect(result.get(10)).toEqual([{ horaInicio: '12:00', horaFin: '16:00' }]);
    expect(result.get(11)).toEqual([{ horaInicio: '09:00', horaFin: '13:00' }]);
  });

  it('a therapist with no rows is absent (not an empty array)', () => {
    const result = derive([
      [10, []],
      [11, [rec(11, 1, '10:00', '14:00')]],
    ]);
    expect(result.has(10)).toBe(false);
    expect(result.has(11)).toBe(true);
  });

  it('a therapist whose rows do not apply to the date is absent', () => {
    const result = derive([
      [10, [rec(10, 3, '10:00', '14:00'), esp(10, '2026-06-01', '10:00', '12:00')]],
    ]);
    expect(result.has(10)).toBe(false);
  });

  it('drops the row metadata (only horaInicio / horaFin are exposed)', () => {
    const [window] = derive([[10, [rec(10, 1, '10:00', '14:00')]]]).get(10) ?? [];
    expect(Object.keys(window).sort()).toEqual(['horaFin', 'horaInicio']);
  });
});
