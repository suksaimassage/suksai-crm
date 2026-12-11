/**
 * cita-modal.utils.ts — pure helpers for CitaModal.
 */
import type { IClienteModalInitialValues } from './ClienteModal';

// Digits with the usual phone separators; must start with a digit or "+".
const PHONE_LIKE = /^[+\d][\d\s()-]*$/;

/**
 * Prefill for «Crear cliente» from the text typed in the cliente search:
 * - a phone-like query goes to Teléfono (separators stripped, "+" kept);
 * - otherwise the first word is the Nombre and the rest the Apellidos.
 */
export function clientePrefillFromQuery(query: string): IClienteModalInitialValues {
  const trimmed = query.trim();
  if (trimmed === '') return {};
  if (PHONE_LIKE.test(trimmed)) return { telefono: trimmed.replace(/[^\d+]/g, '') };
  const [nombre = '', ...rest] = trimmed.split(/\s+/);
  return { nombre, apellidos: rest.join(' ') };
}
