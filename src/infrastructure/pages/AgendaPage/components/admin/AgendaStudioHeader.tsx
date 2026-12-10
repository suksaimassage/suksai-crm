/**
 * AgendaStudioHeader — page heading of the studio agenda (Fase 2 · bloque A).
 *
 * Date eyebrow, «Agenda del estudio.» and TODAY's summary for the active centre
 * (whatever date the agenda is showing): citas hoy, por confirmar, € previstos
 * (only for roles that may see revenue) and active therapists. On tablet and
 * desktop the summary is a row of chips; on mobile it collapses into one line.
 * «Nueva cita» lives here (it left the filter bar).
 *
 * Values come from the `IAgendaKpi` list by id; labels come from i18n (the
 * domain `kpi.label` is a fixed Spanish string).
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import type { IAgendaKpi } from '@domain/models/agenda.models';
import {
  StyledAction,
  StyledChip,
  StyledChipList,
  StyledChipValue,
  StyledEyebrow,
  StyledNewButton,
  StyledStudioHeader,
  StyledSummary,
  StyledTitle,
  StyledTitleBlock,
} from './AgendaStudioHeader.styles';

interface IAgendaStudioHeaderProps {
  readonly titleId: string;
  /** Today's KPIs for the active centre (empty while loading / without centre). */
  readonly kpis: readonly IAgendaKpi[];
  /** `FeaturePermissionService.canSeeRevenue(roles)`. */
  readonly showRevenue: boolean;
  /** Show «Nueva cita» (superadmin / recepcionista). */
  readonly canCreate: boolean;
  readonly createDisabled: boolean;
  readonly onNewAppointment: () => void;
}

const PlusIcon = (): React.ReactElement => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const AgendaStudioHeader = ({
  titleId,
  kpis,
  showRevenue,
  canCreate,
  createDisabled,
  onNewAppointment,
}: IAgendaStudioHeaderProps): React.ReactElement => {
  const { t, i18n } = useTranslation('agenda');

  const now = new Date();
  const dayName = new Intl.DateTimeFormat(i18n.language, { weekday: 'long' }).format(now);
  const date = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const kpiById = (id: string): IAgendaKpi | undefined => kpis.find((k) => k.id === id);
  const citasHoy = kpiById('reservas-hoy');
  const porConfirmar = kpiById('por-confirmar');
  const ingresos = kpiById('ingresos-previstos');
  const terapeutas = kpiById('terapeutas-activos');

  const amount =
    ingresos !== undefined
      ? new Intl.NumberFormat(i18n.language, {
          style: 'currency',
          currency: 'EUR',
          maximumFractionDigits: 0,
        }).format(ingresos.value)
      : null;

  const summaryParts: string[] = [];
  if (citasHoy !== undefined) {
    summaryParts.push(t('studio.summary.citasHoy', { count: citasHoy.value }));
  }
  if (porConfirmar !== undefined) {
    summaryParts.push(t('studio.summary.porConfirmar', { count: porConfirmar.value }));
  }
  if (showRevenue && amount !== null) {
    summaryParts.push(t('studio.summary.previstos', { amount }));
  }

  return (
    <StyledStudioHeader>
      <StyledTitleBlock>
        <StyledEyebrow>{t('dateEyebrow', { dayName, date })}</StyledEyebrow>
        <StyledTitle id={titleId}>{t('pageTitle')}</StyledTitle>
      </StyledTitleBlock>

      {summaryParts.length > 0 && <StyledSummary>{summaryParts.join(' · ')}</StyledSummary>}

      {kpis.length > 0 && (
        <StyledChipList aria-label={t('studio.chipsAriaLabel')}>
          {citasHoy !== undefined && (
            <StyledChip $tone="neutral">
              <StyledChipValue>{citasHoy.value}</StyledChipValue>
              {t('studio.chips.citasHoy', { count: citasHoy.value })}
            </StyledChip>
          )}
          {porConfirmar !== undefined && (
            <StyledChip $tone="warning">
              <StyledChipValue>{porConfirmar.value}</StyledChipValue>
              {t('studio.chips.porConfirmar')}
            </StyledChip>
          )}
          {showRevenue && amount !== null && (
            <StyledChip $tone="neutral">
              <StyledChipValue>{amount}</StyledChipValue>
              {t('studio.chips.previstos')}
            </StyledChip>
          )}
          {terapeutas !== undefined && (
            <StyledChip $tone="neutral">
              <StyledChipValue>
                {terapeutas.denominator !== null
                  ? `${String(terapeutas.value)}/${String(terapeutas.denominator)}`
                  : terapeutas.value}
              </StyledChipValue>
              {t('studio.chips.terapeutas')}
            </StyledChip>
          )}
        </StyledChipList>
      )}

      {canCreate && (
        <StyledAction>
          <StyledNewButton type="button" onClick={onNewAppointment} disabled={createDisabled}>
            <PlusIcon />
            {t('filter.newAppointment')}
          </StyledNewButton>
        </StyledAction>
      )}
    </StyledStudioHeader>
  );
};
