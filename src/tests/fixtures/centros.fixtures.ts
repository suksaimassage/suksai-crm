/**
 * centros.fixtures.ts — shared fixtures of the Centros & Salas page tests
 * (redesign Fase 6). Shapes mirror `useCentrosPage` / `useCentroDetail`.
 */
import type { ICentro, ISala } from '@domain/models';
import type { TCentroId, TSalaId } from '@domain/types';
import type {
  ICentroStats,
  INetworkKPIs,
  IUseCentrosPageResult,
} from '@infra/hooks/useCentrosPage';
import type { IUseCentroDetailResult } from '@infra/hooks/useCentroDetail';
import type { ISalaDaySlots, TSlotState } from '@domain/services/centroOccupancy';

export function makeCentro(overrides: Partial<ICentro> = {}): ICentro {
  return {
    id: 1,
    nombre: 'Suksai Madrid',
    direccion: 'Calle Mayor 10',
    ciudad: 'Madrid',
    codigoPostal: '28001',
    telefono: '+34 910 000 000',
    email: 'madrid@suksai.com',
    activo: true,
    createdAt: new Date(2024, 0, 1),
    updatedAt: new Date(2024, 0, 1),
    ...overrides,
  };
}

export function makeSala(overrides: Partial<ISala> = {}): ISala {
  return {
    id: 10,
    centroId: 1,
    nombre: 'Lotus',
    capacidad: 1,
    activa: true,
    descripcion: null,
    ...overrides,
  };
}

export function makeCentroStats(overrides: Partial<ICentroStats> = {}): ICentroStats {
  return {
    salaCount: 2,
    salasInactivas: 0,
    tieneSuitePareja: false,
    staffCount: 3,
    ocupacion: { ocupadas: 0, disponibles: 46, pct: 0 },
    ocupacionPct: 0,
    abiertoHoy: true,
    abiertoAhora: true,
    ...overrides,
  };
}

export function makeNetworkKPIs(overrides: Partial<INetworkKPIs> = {}): INetworkKPIs {
  return {
    centrosTotales: 1,
    centrosActivos: 1,
    salasTotales: 2,
    salasPorCentro: [{ centroId: 1, count: 2 }],
    ocupacion: { ocupadas: 4, disponibles: 46, pct: 9 },
    ocupacionHoyPct: 9,
    enMantenimiento: 0,
    personal: 3,
    ...overrides,
  };
}

export function makeCentrosPageResult(
  centros: readonly ICentro[],
  stats: ReadonlyMap<TCentroId, ICentroStats>,
  overrides: Partial<IUseCentrosPageResult> = {},
): IUseCentrosPageResult {
  return {
    centros,
    networkKPIs: makeNetworkKPIs({
      centrosTotales: centros.length,
      centrosActivos: centros.filter((c) => c.activo).length,
    }),
    centroStats: stats,
    isLoading: false,
    isError: false,
    ...overrides,
  };
}

export function makeDaySlots(
  salaId: TSalaId,
  ocupadas: number,
  overrides: Partial<ISalaDaySlots> = {},
): ISalaDaySlots {
  const slots: TSlotState[] = Array.from({ length: 23 }, (_, i) =>
    i < ocupadas ? 'ocupada' : 'libre',
  );
  return { salaId, slots, ocupadas, disponibles: 23, enSesion: false, ...overrides };
}

export function makeCentroDetailResult(
  salas: readonly ISala[],
  overrides: Partial<IUseCentroDetailResult> = {},
): IUseCentroDetailResult {
  return {
    salas,
    salaSlots: new Map(salas.map((s) => [s.id, makeDaySlots(s.id, 2)])),
    detailKPIs: {
      salaCount: salas.length,
      ocupacion: { ocupadas: 4, disponibles: 46, pct: 9 },
      ocupacionPct: 9,
      sesionesHoy: 5,
      ingresoHoyEuros: 120,
    },
    isLoading: false,
    isError: false,
    ...overrides,
  };
}
