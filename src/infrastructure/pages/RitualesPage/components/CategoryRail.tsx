/**
 * CategoryRail — «Categorías de la carta»: «Todos los masajes» + one toggle
 * per category (dot, name, counter, proportion bar) and the «Resumen» block.
 *
 * ≥ lg it is a sticky side card; below lg the same buttons become a row of
 * scrollable chips and the «Resumen» block is hidden (pure CSS: one DOM, so
 * the accessibility tree never holds two copies). Toggles use `aria-pressed`
 * in a labelled group; counters are repeated as hidden text.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { ITipoServicio } from '@domain/models';
import type { TTipoServicioId } from '@domain/types';
import type { ICategoriaCounts } from '@infra/utils/rituales.list';
import type { IRitualesKPI } from '@infra/utils/rituales.stats';
import { formatEuros, toneOf } from './rituales.utils';
import type { TCategoriaTone, TToneMap } from './rituales.utils';
import {
  StyledRail,
  StyledRailBar,
  StyledRailCount,
  StyledRailDot,
  StyledRailItem,
  StyledRailLabel,
  StyledRailList,
  StyledRailTitle,
  StyledSummary,
  StyledSummaryList,
  StyledSummaryRow,
  StyledSummaryTitle,
} from './CategoryRail.styles';

interface ICategoryRailProps {
  readonly tipos: readonly ITipoServicio[];
  readonly toneMap: TToneMap;
  readonly counts: ICategoriaCounts;
  readonly selectedId: TTipoServicioId | null;
  readonly kpi: IRitualesKPI;
  readonly isLoading: boolean;
  readonly locale: string;
  readonly onSelect: (id: TTipoServicioId | null) => void;
}

interface IRailItemProps {
  readonly label: string;
  readonly count: number;
  readonly pct: number;
  readonly tone: TCategoriaTone;
  readonly isActive: boolean;
  readonly isLoading: boolean;
  readonly onClick: () => void;
}

const RailItem = ({
  label,
  count,
  pct,
  tone,
  isActive,
  isLoading,
  onClick,
}: IRailItemProps): ReactElement => {
  const { t } = useTranslation('rituales');
  return (
    <StyledRailItem type="button" aria-pressed={isActive} $empty={count === 0} onClick={onClick}>
      <StyledRailDot aria-hidden="true" $tone={tone} $empty={count === 0} />
      <StyledRailLabel>{label}</StyledRailLabel>
      {!isLoading && (
        <>
          <StyledRailCount aria-hidden="true">{count}</StyledRailCount>
          <VisuallyHidden>{`, ${t('filters.countAria', { count })}`}</VisuallyHidden>
        </>
      )}
      <StyledRailBar aria-hidden="true" $tone={tone} $pct={isLoading ? 0 : pct} />
    </StyledRailItem>
  );
};

export const CategoryRail = ({
  tipos,
  toneMap,
  counts,
  selectedId,
  kpi,
  isLoading,
  locale,
  onSelect,
}: ICategoryRailProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const titleId = useId();
  const summaryId = useId();
  const empty = t('kpi.empty');

  const pctOf = (count: number): number => (counts.total > 0 ? (count / counts.total) * 100 : 0);

  const rango =
    kpi.precioMin === null || kpi.precioMax === null
      ? empty
      : t('rail.summary.rangoValue', {
          min: formatEuros(kpi.precioMin, locale),
          max: formatEuros(kpi.precioMax, locale),
        });

  return (
    <StyledRail aria-labelledby={titleId}>
      <StyledRailTitle id={titleId}>{t('rail.title')}</StyledRailTitle>

      <StyledRailList role="group" aria-labelledby={titleId}>
        <RailItem
          label={t('rail.all')}
          count={counts.total}
          pct={counts.total > 0 ? 100 : 0}
          tone="gold"
          isActive={selectedId === null}
          isLoading={isLoading}
          onClick={() => {
            onSelect(null);
          }}
        />
        {tipos.map((tipo) => {
          const count = counts.porCategoria.get(tipo.id) ?? 0;
          return (
            <RailItem
              key={tipo.id}
              label={tipo.nombre}
              count={count}
              pct={pctOf(count)}
              tone={toneOf(toneMap, tipo.id)}
              isActive={selectedId === tipo.id}
              isLoading={isLoading}
              onClick={() => {
                onSelect(tipo.id);
              }}
            />
          );
        })}
      </StyledRailList>

      <StyledSummary aria-labelledby={summaryId}>
        <StyledSummaryTitle id={summaryId}>{t('rail.summary.title')}</StyledSummaryTitle>
        <StyledSummaryList>
          <StyledSummaryRow>
            <dt>{t('rail.summary.total')}</dt>
            <dd>{isLoading ? empty : kpi.enCarta}</dd>
          </StyledSummaryRow>
          <StyledSummaryRow>
            <dt>{t('rail.summary.precioMedio')}</dt>
            <dd>
              {isLoading || kpi.precioMedio === null ? empty : formatEuros(kpi.precioMedio, locale)}
            </dd>
          </StyledSummaryRow>
          <StyledSummaryRow>
            <dt>{t('rail.summary.rango')}</dt>
            <dd>{isLoading ? empty : rango}</dd>
          </StyledSummaryRow>
          <StyledSummaryRow>
            <dt>{t('rail.summary.duracionMedia')}</dt>
            <dd>
              {isLoading || kpi.duracionMedia === null
                ? empty
                : t('card.minutos', { min: kpi.duracionMedia })}
            </dd>
          </StyledSummaryRow>
        </StyledSummaryList>
      </StyledSummary>
    </StyledRail>
  );
};
