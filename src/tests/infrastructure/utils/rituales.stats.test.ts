/**
 * rituales.stats.test.ts — pricing (final price, half-up rounding in cents),
 * card code and catalogue KPIs of the Masajes page. Prices are EUROS.
 */

import { describe, it, expect } from 'vitest';
import {
  calcularPrecioFinal,
  computeRitualesKPI,
  deriveServicioCode,
  precioFinalServicio,
} from '@infra/utils/rituales.stats';
import { CATALOGO, TIPOS, TIPO_AROMA, makeServicio } from '../../fixtures/rituales.fixtures';

// ── calcularPrecioFinal ───────────────────────────────────────────────────────

describe('calcularPrecioFinal', () => {
  it('no discount → same price', () => {
    expect(calcularPrecioFinal(55, 0)).toBe(55);
  });

  it('applies the percentage', () => {
    expect(calcularPrecioFinal(40, 10)).toBe(36);
  });

  it('rounds half-up to cents without float drift (55.55 × 0.9 = 49.995 → 50.00)', () => {
    expect(calcularPrecioFinal(55.55, 10)).toBe(50);
  });

  it('rounds to the nearest cent, exact halves up (8.5085 → 8.51; 0.065 → 0.07)', () => {
    expect(calcularPrecioFinal(10.01, 15)).toBe(8.51);
    expect(calcularPrecioFinal(0.13, 50)).toBe(0.07);
  });

  it('100 % discount → 0', () => {
    expect(calcularPrecioFinal(80, 100)).toBe(0);
  });

  it('clamps the discount to 0–100', () => {
    expect(calcularPrecioFinal(80, 150)).toBe(0);
    expect(calcularPrecioFinal(80, -20)).toBe(80);
  });

  it('non-finite inputs count as 0', () => {
    expect(calcularPrecioFinal(Number.NaN, 10)).toBe(0);
    expect(calcularPrecioFinal(80, Number.POSITIVE_INFINITY)).toBe(80);
  });

  it('precioFinalServicio uses the service own discount', () => {
    expect(precioFinalServicio(makeServicio({ precioBase: 60, porcentajeDescuento: 25 }))).toBe(45);
  });
});

// ── deriveServicioCode ────────────────────────────────────────────────────────

describe('deriveServicioCode', () => {
  it('first 2 letters of the category (uppercased) + id padded to 2 digits', () => {
    expect(deriveServicioCode('Masaje tailandés', 3)).toBe('MA · 03');
  });

  it('does not truncate ids with 3+ digits', () => {
    expect(deriveServicioCode('Ritual', 123)).toBe('RI · 123');
  });

  it('trims leading whitespace before taking the prefix', () => {
    expect(deriveServicioCode('  aromaterapia', 7)).toBe('AR · 07');
  });

  it('empty category → only the separator and the id', () => {
    expect(deriveServicioCode('', 5)).toBe(' · 05');
  });
});

// ── computeRitualesKPI ────────────────────────────────────────────────────────

describe('computeRitualesKPI', () => {
  it('empty catalogue → zeros and nulls', () => {
    expect(computeRitualesKPI([], TIPOS)).toEqual({
      activos: 0,
      enCarta: 0,
      precioMedio: null,
      precioMin: null,
      precioMax: null,
      categorias: [],
      duracionMedia: null,
    });
  });

  it('no activos but services in the carta → enCarta counted, figures null', () => {
    const kpi = computeRitualesKPI(
      [makeServicio({ estado: 'inactivo' }), makeServicio({ id: 2, estado: 'archivado' })],
      TIPOS,
    );
    expect(kpi.activos).toBe(0);
    expect(kpi.enCarta).toBe(1);
    expect(kpi.precioMedio).toBeNull();
    expect(kpi.duracionMedia).toBeNull();
    expect(kpi.categorias).toEqual([]);
  });

  it('computes the activos KPIs over FINAL prices (fixture catalogue)', () => {
    // activos: 1 (50 €, 60′), 2 (40 € −10 % = 36 €, 45′), 5 (220 €, 60′)
    const kpi = computeRitualesKPI(CATALOGO, TIPOS);
    expect(kpi.activos).toBe(3);
    expect(kpi.enCarta).toBe(4); // archivado excluded
    expect(kpi.precioMedio).toBe(102); // (50 + 36 + 220) / 3
    expect(kpi.precioMin).toBe(36);
    expect(kpi.precioMax).toBe(220);
    expect(kpi.duracionMedia).toBe(55); // (60 + 45 + 60) / 3
  });

  it('categorías: only those with an activo, in tipos order', () => {
    const kpi = computeRitualesKPI(CATALOGO, TIPOS);
    expect(kpi.categorias.map((t) => t.id)).toEqual([1, 2]);
  });

  it('ignores categories missing from tipos', () => {
    const kpi = computeRitualesKPI([makeServicio({ tipoServicioId: 99 })], [TIPO_AROMA]);
    expect(kpi.categorias).toEqual([]);
    expect(kpi.activos).toBe(1);
  });

  it('rounds the mean price to cents and the mean duration to whole minutes', () => {
    const kpi = computeRitualesKPI(
      [
        makeServicio({ id: 1, precioBase: 10, duracionMinutos: 30 }),
        makeServicio({ id: 2, precioBase: 10, duracionMinutos: 30 }),
        makeServicio({ id: 3, precioBase: 10.01, duracionMinutos: 31 }),
      ],
      TIPOS,
    );
    expect(kpi.precioMedio).toBe(10); // 30.01 / 3 = 10.0033…
    expect(kpi.duracionMedia).toBe(30); // 91 / 3 = 30.33…
  });
});
