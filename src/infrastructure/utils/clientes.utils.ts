import type { TClienteSegmento } from '@infra/pages/ClientesPage/Clientes.types';
import { VIP_THRESHOLD_EUROS } from '@infra/pages/ClientesPage/Clientes.types';

/**
 * Derives the CRM segment of a client.
 *
 * @param activo           `clientes.activo` — a client deactivated in DB is always «inactivo».
 * @param gastoAnual       Spend in the current calendar year, in EUROS (completed visits).
 * @param createdAt        `clientes.created_at`.
 * @param ultimaVisita     Most recent completed visit, or null.
 * @param totalVisitasAnio Completed visits in the current calendar year.
 */
export function deriveSegmento(
  activo: boolean,
  gastoAnual: number,
  createdAt: Date,
  ultimaVisita: Date | null,
  totalVisitasAnio: number,
): TClienteSegmento {
  if (!activo) return 'inactivo';

  const now = new Date();
  const daysSinceCreated = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);

  if (gastoAnual >= VIP_THRESHOLD_EUROS) return 'vip';
  if (daysSinceCreated <= 30) return 'nuevo';
  if (totalVisitasAnio < 3) return 'nuevo';
  if (ultimaVisita === null) return 'inactivo';

  const daysSinceVisit = (now.getTime() - ultimaVisita.getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceVisit > 90) return 'inactivo';
  if (daysSinceVisit > 60) return 'en_riesgo';
  return 'activo';
}
