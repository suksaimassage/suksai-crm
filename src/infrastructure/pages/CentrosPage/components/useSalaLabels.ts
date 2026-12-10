/**
 * useSalaLabels — display strings shared by the three sala views.
 *
 * Subtitle rule: the sala's own description when it has one, otherwise its
 * type from the capacity («Suite de pareja» when capacity ≥ 2, «Sala de
 * tratamiento» otherwise); always followed by «· N plaza(s)».
 */

import { useTranslation } from 'react-i18next';
import type { ISala } from '@domain/models';
import type { ISalaDaySlots } from '@domain/services/centroOccupancy';
import { CENTRO_SLOTS_PER_DAY, SUITE_PAREJA_MIN_CAPACIDAD } from '@domain/services/centroOccupancy';
import type { TSalaStatus } from './centros.types';
import { STATUS_KEY } from './centros.types';

export interface ISalaLabels {
  readonly tipo: (sala: ISala) => string;
  readonly subtitle: (sala: ISala) => string;
  /** Description when present, otherwise the type — without the plazas suffix. */
  readonly kind: (sala: ISala) => string;
  readonly plazas: (sala: ISala) => string;
  readonly status: (status: TSalaStatus) => string;
  readonly code: (code: string) => string;
  /** «x / N franjas» and the bar's accessible label. */
  readonly fraction: (slots: ISalaDaySlots | undefined) => string;
  readonly fractionShort: (slots: ISalaDaySlots | undefined) => string;
  readonly barLabel: (slots: ISalaDaySlots | undefined) => string;
}

export function useSalaLabels(): ISalaLabels {
  const { t } = useTranslation(['dashboard']);

  const counts = (slots: ISalaDaySlots | undefined): { used: number; total: number } => ({
    used: slots?.ocupadas ?? 0,
    total: slots?.slots.length ?? CENTRO_SLOTS_PER_DAY,
  });

  const tipo = (sala: ISala): string =>
    sala.capacidad >= SUITE_PAREJA_MIN_CAPACIDAD
      ? t('dashboard:centros.sala.tipo.pareja')
      : t('dashboard:centros.sala.tipo.tratamiento');

  const plazas = (sala: ISala): string =>
    t('dashboard:centros.sala.plazas', { count: sala.capacidad });

  const kind = (sala: ISala): string => {
    const descripcion = sala.descripcion?.trim() ?? '';
    return descripcion !== '' ? descripcion : tipo(sala);
  };

  return {
    tipo,
    plazas,
    kind,
    subtitle: (sala) => `${kind(sala)} · ${plazas(sala)}`,
    status: (status) => t(`dashboard:centros.sala.status.${STATUS_KEY[status]}`),
    code: (code) => t('dashboard:centros.sala.code', { code }),
    fraction: (slots) => t('dashboard:centros.sala.slotFraction', counts(slots)),
    fractionShort: (slots) => t('dashboard:centros.sala.slotFractionShort', counts(slots)),
    barLabel: (slots) => t('dashboard:centros.sala.slotBarAriaLabel', counts(slots)),
  };
}
