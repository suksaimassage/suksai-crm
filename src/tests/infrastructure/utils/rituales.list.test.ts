/**
 * rituales.list.test.ts — pure list logic of the Masajes catalogue: estado
 * tabs, categoría / centro / duración / búsqueda filters, facet counters,
 * sort, principales / complementos split and the centro-assignment diff.
 */

import { describe, it, expect } from 'vitest';
import {
  DURACION_RANGOS,
  RITUALES_FILTROS_INICIALES,
  RITUALES_TABS,
  buildTipoNombreMap,
  countByCategoria,
  countByTab,
  diffCentroIds,
  filterServicios,
  matchesBusqueda,
  matchesCategoria,
  matchesCentro,
  matchesDuracion,
  matchesTab,
  separarPrincipalesComplementos,
  sortServicios,
  uniqueCentroIds,
} from '@infra/utils/rituales.list';
import type { IRitualesFiltros } from '@infra/utils/rituales.list';
import { CATALOGO, TIPOS, makeServicio } from '../../fixtures/rituales.fixtures';

const tipoNombres = buildTipoNombreMap(TIPOS);
const filtros = (overrides: Partial<IRitualesFiltros> = {}): IRitualesFiltros => ({
  ...RITUALES_FILTROS_INICIALES,
  ...overrides,
});
const ids = (list: readonly { readonly id: number }[]): number[] => list.map((s) => s.id);

// ── Constants ─────────────────────────────────────────────────────────────────

describe('rituales.list — constants', () => {
  it('initial filters: activos tab, no categoría/centro, todas duraciones, empty search', () => {
    expect(RITUALES_FILTROS_INICIALES).toEqual({
      tab: 'activos',
      tipoServicioId: null,
      centroId: null,
      duracion: 'todas',
      busqueda: '',
    });
  });

  it('tabs are activos, inactivos, archivados, todos (in that order)', () => {
    expect(RITUALES_TABS).toEqual(['activos', 'inactivos', 'archivados', 'todos']);
  });

  it('duration buckets are contiguous (no minute falls between two ranges)', () => {
    expect(DURACION_RANGOS.hasta60.min).toBe(DURACION_RANGOS.hasta45.max + 1);
    expect(DURACION_RANGOS.hasta90.min).toBe(DURACION_RANGOS.hasta60.max + 1);
    expect(DURACION_RANGOS.mas90.min).toBe(DURACION_RANGOS.hasta90.max + 1);
  });

  it('buildTipoNombreMap maps id → nombre', () => {
    expect(tipoNombres.get(2)).toBe('Aromaterapia');
    expect(tipoNombres.size).toBe(3);
  });
});

// ── Single predicates ─────────────────────────────────────────────────────────

describe('matchesTab', () => {
  const activo = makeServicio({ estado: 'activo' });
  const inactivo = makeServicio({ estado: 'inactivo' });
  const archivado = makeServicio({ estado: 'archivado' });

  it('activos → only estado activo', () => {
    expect([activo, inactivo, archivado].map((s) => matchesTab(s, 'activos'))).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('inactivos → only estado inactivo', () => {
    expect([activo, inactivo, archivado].map((s) => matchesTab(s, 'inactivos'))).toEqual([
      false,
      true,
      false,
    ]);
  });

  it('archivados → only estado archivado', () => {
    expect([activo, inactivo, archivado].map((s) => matchesTab(s, 'archivados'))).toEqual([
      false,
      false,
      true,
    ]);
  });

  it('todos → activo + inactivo, never archivado', () => {
    expect([activo, inactivo, archivado].map((s) => matchesTab(s, 'todos'))).toEqual([
      true,
      true,
      false,
    ]);
  });
});

describe('matchesCategoria', () => {
  it('null matches every categoría', () => {
    expect(matchesCategoria(makeServicio({ tipoServicioId: 3 }), null)).toBe(true);
  });

  it('an id matches only that categoría', () => {
    expect(matchesCategoria(makeServicio({ tipoServicioId: 3 }), 3)).toBe(true);
    expect(matchesCategoria(makeServicio({ tipoServicioId: 3 }), 1)).toBe(false);
  });
});

describe('matchesCentro', () => {
  it('null matches every service, even one without centros', () => {
    expect(matchesCentro(makeServicio({ centroIds: [] }), null)).toBe(true);
  });

  it('an id matches services assigned to that centro', () => {
    expect(matchesCentro(makeServicio({ centroIds: [10, 20] }), 20)).toBe(true);
    expect(matchesCentro(makeServicio({ centroIds: [10] }), 20)).toBe(false);
  });
});

describe('matchesDuracion', () => {
  const at = (min: number) => makeServicio({ duracionMinutos: min });

  it('todas matches any duration', () => {
    expect(matchesDuracion(at(999), 'todas')).toBe(true);
  });

  it.each([
    [45, 'hasta45', true],
    [46, 'hasta45', false],
    [46, 'hasta60', true],
    [60, 'hasta60', true],
    [61, 'hasta60', false],
    [61, 'hasta90', true],
    [90, 'hasta90', true],
    [91, 'hasta90', false],
    [91, 'mas90', true],
    [120, 'mas90', true],
    [90, 'mas90', false],
  ] as const)('%i min in %s → %s', (min, bucket, expected) => {
    expect(matchesDuracion(at(min), bucket)).toBe(expected);
  });
});

describe('matchesBusqueda', () => {
  const thai = makeServicio({ nombre: 'Masaje Thái', tipoServicioId: 2 });

  it('empty / whitespace query matches everything', () => {
    expect(matchesBusqueda(thai, '   ', tipoNombres)).toBe(true);
  });

  it('matches the name case- and accent-insensitively', () => {
    expect(matchesBusqueda(thai, 'THAI', tipoNombres)).toBe(true);
  });

  it('matches the category name', () => {
    expect(matchesBusqueda(thai, 'aroma', tipoNombres)).toBe(true);
  });

  it('accent-insensitive on the category name («tailandes» finds «tailandés»)', () => {
    const s = makeServicio({ nombre: 'Clásico', tipoServicioId: 1 });
    expect(matchesBusqueda(s, 'tailandes', tipoNombres)).toBe(true);
  });

  it('does not match unrelated text', () => {
    expect(matchesBusqueda(thai, 'piedras', tipoNombres)).toBe(false);
  });

  it('does not match when the category is unknown', () => {
    const orphan = makeServicio({ nombre: 'X', tipoServicioId: 99 });
    expect(matchesBusqueda(orphan, 'aroma', tipoNombres)).toBe(false);
  });
});

// ── filterServicios ───────────────────────────────────────────────────────────

describe('filterServicios', () => {
  it('initial filters show only the activos', () => {
    expect(ids(filterServicios(CATALOGO, filtros(), tipoNombres))).toEqual([1, 2, 5]);
  });

  it('tab todos hides archivados', () => {
    expect(ids(filterServicios(CATALOGO, filtros({ tab: 'todos' }), tipoNombres))).toEqual([
      1, 2, 3, 5,
    ]);
  });

  it('tab archivados shows only the archived service', () => {
    expect(ids(filterServicios(CATALOGO, filtros({ tab: 'archivados' }), tipoNombres))).toEqual([
      4,
    ]);
  });

  it('combines categoría + centro', () => {
    const result = filterServicios(
      CATALOGO,
      filtros({ tab: 'todos', tipoServicioId: 1, centroId: 10 }),
      tipoNombres,
    );
    expect(ids(result)).toEqual([1, 5]);
  });

  it('combines duración + búsqueda', () => {
    const result = filterServicios(
      CATALOGO,
      filtros({ tab: 'todos', duracion: 'hasta45', busqueda: 'aroma' }),
      tipoNombres,
    );
    expect(ids(result)).toEqual([2]);
  });

  it('returns [] when nothing matches', () => {
    expect(filterServicios(CATALOGO, filtros({ busqueda: 'zzz' }), tipoNombres)).toEqual([]);
  });
});

// ── Counters ──────────────────────────────────────────────────────────────────

describe('countByTab', () => {
  it('counts every estado over the whole catalogue with initial filters', () => {
    expect(countByTab(CATALOGO, filtros(), tipoNombres)).toEqual({
      activos: 3,
      inactivos: 1,
      archivados: 1,
      todos: 4,
    });
  });

  it('ignores the selected tab itself (facet)', () => {
    expect(countByTab(CATALOGO, filtros({ tab: 'archivados' }), tipoNombres)).toEqual(
      countByTab(CATALOGO, filtros({ tab: 'activos' }), tipoNombres),
    );
  });

  it('obeys every other filter (centro 20)', () => {
    expect(countByTab(CATALOGO, filtros({ centroId: 20 }), tipoNombres)).toEqual({
      activos: 1,
      inactivos: 1,
      archivados: 0,
      todos: 2,
    });
  });

  it('a tab count equals what the list shows after clicking it', () => {
    const base = filtros({ tipoServicioId: 1 });
    const counts = countByTab(CATALOGO, base, tipoNombres);
    for (const tab of RITUALES_TABS) {
      expect(filterServicios(CATALOGO, { ...base, tab }, tipoNombres)).toHaveLength(counts[tab]);
    }
  });

  it('all zeros for an empty catalogue', () => {
    expect(countByTab([], filtros(), tipoNombres)).toEqual({
      activos: 0,
      inactivos: 0,
      archivados: 0,
      todos: 0,
    });
  });
});

describe('countByCategoria', () => {
  it('counts per categoría within the current tab, every known tipo present', () => {
    const { porCategoria, total } = countByCategoria(CATALOGO, TIPOS, filtros(), tipoNombres);
    expect([...porCategoria.entries()]).toEqual([
      [1, 2],
      [2, 1],
      [3, 0],
    ]);
    expect(total).toBe(3);
  });

  it('ignores the selected categoría itself (facet)', () => {
    const counts = countByCategoria(CATALOGO, TIPOS, filtros({ tipoServicioId: 3 }), tipoNombres);
    expect(counts.total).toBe(3);
    expect(counts.porCategoria.get(1)).toBe(2);
  });

  it('obeys tab + búsqueda', () => {
    const counts = countByCategoria(
      CATALOGO,
      TIPOS,
      filtros({ tab: 'todos', busqueda: 'ritual' }),
      tipoNombres,
    );
    expect(counts.total).toBe(1);
    expect(counts.porCategoria.get(3)).toBe(1);
    expect(counts.porCategoria.get(1)).toBe(0);
  });

  it('adds services of an unknown categoría to the map and the total', () => {
    const orphan = makeServicio({ id: 9, tipoServicioId: 99 });
    const counts = countByCategoria([orphan], TIPOS, filtros(), tipoNombres);
    expect(counts.porCategoria.get(99)).toBe(1);
    expect(counts.total).toBe(1);
  });
});

// ── Sort ──────────────────────────────────────────────────────────────────────

describe('sortServicios', () => {
  const a = makeServicio({ id: 1, nombre: 'Beta', precioBase: 50, duracionMinutos: 90 });
  const b = makeServicio({
    id: 2,
    nombre: 'alfa',
    precioBase: 60,
    tieneDescuento: true,
    porcentajeDescuento: 50, // final 30 €
    duracionMinutos: 30,
  });
  const c = makeServicio({ id: 3, nombre: 'Ánfora', precioBase: 40, duracionMinutos: 60 });

  it('nombre asc is case- and accent-insensitive (es collator)', () => {
    expect(ids(sortServicios([a, b, c], 'nombre'))).toEqual([2, 3, 1]);
  });

  it('nombre desc reverses', () => {
    expect(ids(sortServicios([a, b, c], 'nombre', 'desc'))).toEqual([1, 3, 2]);
  });

  it('precio sorts by FINAL price (after discount)', () => {
    expect(ids(sortServicios([a, b, c], 'precio'))).toEqual([2, 3, 1]);
  });

  it('duracion asc / desc', () => {
    expect(ids(sortServicios([a, b, c], 'duracion'))).toEqual([2, 3, 1]);
    expect(ids(sortServicios([a, b, c], 'duracion', 'desc'))).toEqual([1, 3, 2]);
  });

  it('ties fall back to nombre ascending, then id', () => {
    const x = makeServicio({ id: 7, nombre: 'Zeta', precioBase: 10 });
    const y = makeServicio({ id: 8, nombre: 'Alfa', precioBase: 10 });
    const z = makeServicio({ id: 6, nombre: 'Alfa', precioBase: 10 });
    expect(ids(sortServicios([x, y, z], 'precio'))).toEqual([6, 8, 7]);
    // desc does not flip the tie-break
    expect(ids(sortServicios([x, y, z], 'precio', 'desc'))).toEqual([6, 8, 7]);
  });

  it('returns a copy (input untouched)', () => {
    const input = [a, b, c];
    sortServicios(input, 'nombre');
    expect(ids(input)).toEqual([1, 2, 3]);
  });
});

// ── Split ─────────────────────────────────────────────────────────────────────

describe('separarPrincipalesComplementos', () => {
  it('esBono services are complementos, the rest principales (order kept)', () => {
    const { principales, complementos } = separarPrincipalesComplementos(CATALOGO);
    expect(ids(principales)).toEqual([1, 2, 3, 4]);
    expect(ids(complementos)).toEqual([5]);
  });

  it('empty input → two empty lists', () => {
    expect(separarPrincipalesComplementos([])).toEqual({ principales: [], complementos: [] });
  });
});

// ── Centro diff ───────────────────────────────────────────────────────────────

describe('uniqueCentroIds', () => {
  it('deduplicates preserving first-seen order', () => {
    expect(uniqueCentroIds([3, 1, 3, 2, 1])).toEqual([3, 1, 2]);
  });
});

describe('diffCentroIds', () => {
  it('computes ids to add and to remove', () => {
    expect(diffCentroIds([1, 2, 3], [2, 3, 4])).toEqual({ toAdd: [4], toRemove: [1] });
  });

  it('no change → empty diff', () => {
    expect(diffCentroIds([1, 2], [2, 1])).toEqual({ toAdd: [], toRemove: [] });
  });

  it('from nothing → add all; to nothing → remove all', () => {
    expect(diffCentroIds([], [5, 6])).toEqual({ toAdd: [5, 6], toRemove: [] });
    expect(diffCentroIds([5, 6], [])).toEqual({ toAdd: [], toRemove: [5, 6] });
  });

  it('duplicates in either input never produce duplicates in the output', () => {
    expect(diffCentroIds([1, 1, 2], [3, 3, 2, 2])).toEqual({ toAdd: [3], toRemove: [1] });
  });
});
