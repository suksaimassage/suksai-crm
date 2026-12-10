/**
 * rituales.fixtures.ts — shared fixtures for the Masajes catalogue
 * (RitualesPage, ServicioModal, rituales.list / rituales.stats, hooks).
 *
 * Prices are EUROS (IServicio.precioBase) — see the money units convention.
 * Dates are fixed so the fixtures are deterministic.
 */

import type { ICentro, IServicioCatalogo, ITipoServicio } from '@domain/models';

const FIXED_DATE = new Date(2024, 0, 1, 10, 0, 0);

export const TIPO_TAILANDES: ITipoServicio = {
  id: 1,
  nombre: 'Masaje tailandés',
  categoria: 'masaje',
};
export const TIPO_AROMA: ITipoServicio = { id: 2, nombre: 'Aromaterapia', categoria: 'masaje' };
export const TIPO_RITUAL: ITipoServicio = { id: 3, nombre: 'Ritual', categoria: 'ritual' };

export const TIPOS: readonly ITipoServicio[] = [TIPO_TAILANDES, TIPO_AROMA, TIPO_RITUAL];

export function makeServicio(overrides: Partial<IServicioCatalogo> = {}): IServicioCatalogo {
  return {
    id: 1,
    tipoServicioId: TIPO_TAILANDES.id,
    nombre: 'Masaje Thai',
    descripcion: null,
    duracionMinutos: 60,
    precioBase: 50,
    esBono: false,
    sesionesTotales: null,
    tieneDescuento: false,
    porcentajeDescuento: 0,
    estado: 'activo',
    createdAt: FIXED_DATE,
    updatedAt: FIXED_DATE,
    centroIds: [10],
    ...overrides,
  };
}

export function makeCentro(overrides: Partial<ICentro> = {}): ICentro {
  return {
    id: 10,
    nombre: 'Suksai Centro',
    direccion: 'Calle Mayor 1',
    ciudad: 'Madrid',
    codigoPostal: '28001',
    telefono: null,
    email: null,
    activo: true,
    createdAt: FIXED_DATE,
    updatedAt: FIXED_DATE,
    ...overrides,
  };
}

export const CENTRO_CENTRO = makeCentro();
export const CENTRO_NORTE = makeCentro({ id: 20, nombre: 'Suksai Norte' });
export const CENTROS: readonly ICentro[] = [CENTRO_CENTRO, CENTRO_NORTE];

/**
 * Catalogue covering every filter dimension:
 *   id 1  Masaje Thai        tailandés  60 min  50 €        activo     [10]
 *   id 2  Aromaterapia Relax aroma      45 min  40 € −10%   activo     [10, 20]
 *   id 3  Ritual Lotus       ritual    120 min  90 €        inactivo   [20]
 *   id 4  Masaje de Pies     tailandés  30 min  25 €        archivado  []
 *   id 5  Bono Thai x5       tailandés  60 min 220 €        activo     [10]  (complemento)
 */
export const CATALOGO: readonly IServicioCatalogo[] = [
  makeServicio(),
  makeServicio({
    id: 2,
    tipoServicioId: TIPO_AROMA.id,
    nombre: 'Aromaterapia Relax',
    duracionMinutos: 45,
    precioBase: 40,
    tieneDescuento: true,
    porcentajeDescuento: 10,
    centroIds: [10, 20],
  }),
  makeServicio({
    id: 3,
    tipoServicioId: TIPO_RITUAL.id,
    nombre: 'Ritual Lotus',
    duracionMinutos: 120,
    precioBase: 90,
    estado: 'inactivo',
    centroIds: [20],
  }),
  makeServicio({
    id: 4,
    nombre: 'Masaje de Pies',
    duracionMinutos: 30,
    precioBase: 25,
    estado: 'archivado',
    centroIds: [],
  }),
  makeServicio({
    id: 5,
    nombre: 'Bono Thai x5',
    precioBase: 220,
    esBono: true,
    sesionesTotales: 5,
  }),
];
