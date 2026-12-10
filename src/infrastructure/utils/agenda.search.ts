/**
 * agenda.search.ts — client-side text search over the citas already loaded by
 * the studio agenda (Día / Semana / Lista).
 *
 * The search is accent- and case-insensitive and matches a substring of the
 * client, service, therapist or room name. Therapist names are not carried by
 * `IAgendaAppointment`, so the caller passes a lookup built from the therapist
 * lists it already has.
 */

import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { TUserId } from '@domain/types';

/** Lower-cases and strips diacritics («Jazmín» → «jazmin»). */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * True when `normalizedQuery` (already passed through `normalizeSearchText`) is
 * empty or appears in the cita's client, service, therapist or room name.
 */
export function matchesAgendaSearch(
  appointment: IAgendaAppointment,
  normalizedQuery: string,
  therapistNames: ReadonlyMap<TUserId, string>,
): boolean {
  if (normalizedQuery === '') return true;
  const therapistName =
    appointment.therapistId !== null ? (therapistNames.get(appointment.therapistId) ?? '') : '';
  const fields = [appointment.clientName, appointment.serviceName, therapistName, appointment.sala];
  return fields.some(
    (field) =>
      field !== null && field !== '' && normalizeSearchText(field).includes(normalizedQuery),
  );
}
