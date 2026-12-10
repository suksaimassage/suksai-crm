/**
 * CenterList — «Estudios de la red»: one selectable card per centre (icon,
 * «Estudio …», ciudad · dirección, % hoy, salas, personal, Abierto / Cerrado /
 * Inactivo pill and occupancy bar), «+ Añadir centro» (managers only) and the
 * «Resumen de la red» (salas, personal, franjas hoy — desktop only).
 *
 * Each card is a toggle button (`aria-pressed`) that selects the centre shown
 * in the detail panel.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { ICentro } from '@domain/models';
import type { TCentroId } from '@domain/types';
import type { ICentroStats } from '@infra/hooks/useCentrosPage';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { centroDisplayName, centroOpenStatus } from '../centros.view';
import { IcoDoor, IcoPerson, IcoPin, IcoPlus } from './centros.icons';
import {
  StyledCountChip,
  StyledOutlinePill,
  StyledProgress,
  StyledStatusPill,
  centroStatusTone,
} from './centros.shared.styles';
import {
  StyledCenterCard,
  StyledCenterGlyph,
  StyledCenterHead,
  StyledCenterMeta,
  StyledCenterName,
  StyledCenterOcc,
  StyledCenterOccLabel,
  StyledCenterOccValue,
  StyledCenterStat,
  StyledCenterStats,
  StyledCenterText,
  StyledCenterItems,
  StyledEmptyList,
  StyledListCard,
  StyledListHeader,
  StyledListTitle,
  StyledSummary,
  StyledSummaryCell,
  StyledSummaryLabel,
  StyledSummaryTitle,
  StyledSummaryValue,
} from './CenterList.styles';

export interface INetworkSummary {
  readonly salas: number;
  readonly personal: number;
  readonly franjas: number;
}

interface ICenterListProps {
  readonly centros: readonly ICentro[];
  readonly centroStats: ReadonlyMap<TCentroId, ICentroStats>;
  readonly selectedId: TCentroId | null;
  readonly summary: INetworkSummary;
  readonly isLoading: boolean;
  readonly onSelect: (id: TCentroId) => void;
  readonly onAddCentro: (() => void) | null;
}

export const CenterList = ({
  centros,
  centroStats,
  selectedId,
  summary,
  isLoading,
  onSelect,
  onAddCentro,
}: ICenterListProps): ReactElement => {
  const { t, i18n } = useTranslation(['dashboard']);
  const integer = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const prefix = t('dashboard:centros.detail.namePrefix');

  return (
    <StyledListCard aria-labelledby="centros-list-title">
      <StyledListHeader>
        <StyledListTitle id="centros-list-title">
          {t('dashboard:centros.list.headerTitle')}
        </StyledListTitle>
        <StyledCountChip>
          {t('dashboard:centros.list.centrosCount', { count: centros.length })}
        </StyledCountChip>
      </StyledListHeader>

      {centros.length === 0 && !isLoading ? (
        <StyledEmptyList>{t('dashboard:centros.list.noResults')}</StyledEmptyList>
      ) : (
        <StyledCenterItems aria-label={t('dashboard:centros.list.ariaLabel')}>
          {centros.map((centro) => {
            const stats = centroStats.get(centro.id);
            const isSelected = centro.id === selectedId;
            const status = centroOpenStatus(centro, stats);
            const pct = stats?.ocupacionPct ?? 0;
            const pctText = percent.format(pct / 100);
            const meta = [centro.ciudad, centro.direccion].filter((v) => v.trim() !== '');

            return (
              <li key={centro.id}>
                <StyledCenterCard
                  type="button"
                  aria-pressed={isSelected}
                  $inactive={!centro.activo}
                  onClick={() => {
                    onSelect(centro.id);
                  }}
                >
                  <StyledCenterHead>
                    <StyledCenterGlyph aria-hidden="true">
                      <IcoPin />
                    </StyledCenterGlyph>
                    <StyledCenterText>
                      <StyledCenterName>
                        {centroDisplayName(centro.nombre, prefix)}
                      </StyledCenterName>
                      <StyledCenterMeta>
                        {meta.length > 0 ? meta.join(' · ') : '—'}
                      </StyledCenterMeta>
                    </StyledCenterText>
                    <StyledCenterOcc>
                      <StyledCenterOccValue aria-hidden="true">{pctText}</StyledCenterOccValue>
                      <StyledCenterOccLabel aria-hidden="true">
                        {t('dashboard:centros.list.occupancyToday')}
                      </StyledCenterOccLabel>
                      <VisuallyHidden>
                        {`, ${t('dashboard:centros.list.occupancyAria', { pct: pctText })}`}
                      </VisuallyHidden>
                    </StyledCenterOcc>
                  </StyledCenterHead>

                  <StyledCenterStats>
                    <StyledCenterStat>
                      <IcoDoor />
                      {t('dashboard:centros.list.statsSalas', { count: stats?.salaCount ?? 0 })}
                    </StyledCenterStat>
                    <StyledCenterStat>
                      <IcoPerson />
                      {t('dashboard:centros.list.statsStaff', { count: stats?.staffCount ?? 0 })}
                    </StyledCenterStat>
                    <StyledStatusPill $tone={centroStatusTone[status]}>
                      {t(`dashboard:centros.list.status.${status}`)}
                    </StyledStatusPill>
                  </StyledCenterStats>

                  <StyledProgress $pct={pct} aria-hidden="true" />
                </StyledCenterCard>
              </li>
            );
          })}
        </StyledCenterItems>
      )}

      {onAddCentro !== null && (
        <StyledOutlinePill type="button" onClick={onAddCentro}>
          <IcoPlus />
          {t('dashboard:centros.list.addCentro')}
        </StyledOutlinePill>
      )}

      <StyledSummary aria-labelledby="centros-summary-title">
        <StyledSummaryTitle id="centros-summary-title">
          {t('dashboard:centros.list.summary.title')}
        </StyledSummaryTitle>
        <dl>
          {/* dt before dd in the DOM; the value is shown on top via column-reverse. */}
          <StyledSummaryCell>
            <StyledSummaryLabel>
              {t('dashboard:centros.list.summary.salas', { count: summary.salas })}
            </StyledSummaryLabel>
            <StyledSummaryValue>{integer.format(summary.salas)}</StyledSummaryValue>
          </StyledSummaryCell>
          <StyledSummaryCell>
            <StyledSummaryLabel>{t('dashboard:centros.list.summary.personal')}</StyledSummaryLabel>
            <StyledSummaryValue>{integer.format(summary.personal)}</StyledSummaryValue>
          </StyledSummaryCell>
          <StyledSummaryCell>
            <StyledSummaryLabel>{t('dashboard:centros.list.summary.franjas')}</StyledSummaryLabel>
            <StyledSummaryValue>{integer.format(summary.franjas)}</StyledSummaryValue>
          </StyledSummaryCell>
        </dl>
      </StyledSummary>
    </StyledListCard>
  );
};
