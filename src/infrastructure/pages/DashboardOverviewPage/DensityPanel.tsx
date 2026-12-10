/**
 * DensityPanel.tsx
 *
 * «Densidad de citas» of the selected period: a real <table> (weekday columns ×
 * hour rows) so screen readers announce «Sábado, 11:00, 3» through the header
 * association, without per-cell labels. Empty cells stay blank; the peak cell
 * carries a hidden «pico» note. Today's weekday header is emphasised.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { DENSITY_FIRST_HOUR, DENSITY_LAST_HOUR, isoWeekday } from '@domain/index';
import type { IDensityCell, IDensityResult } from '@domain/index';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { DashboardPanel } from './DashboardPanel';
import { StyledChip } from './DashboardPanel.styles';
import { WEEKDAY_KEYS, densityLevelOf } from './dashboardOverview.utils';
import type { TDensityLevel } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import {
  StyledCell,
  StyledDayHeader,
  StyledHourCol,
  StyledHourHeader,
  StyledLegend,
  StyledScroll,
  StyledSwatch,
  StyledSwatches,
  StyledTable,
} from './DensityPanel.styles';

const LEVELS: readonly TDensityLevel[] = [0, 1, 2, 3];

const HOURS: readonly number[] = Array.from(
  { length: DENSITY_LAST_HOUR - DENSITY_FIRST_HOUR + 1 },
  (_, i) => DENSITY_FIRST_HOUR + i,
);

const hourLabel = (hour: number): string => `${String(hour).padStart(2, '0')}:00`;

interface IDensityPanelProps {
  readonly density: IDensityResult | null;
  readonly now: Date;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export const DensityPanel = ({
  density,
  now,
  isLoading,
  isError,
}: IDensityPanelProps): ReactElement => {
  const { t } = useOverviewFormat();
  const titleId = useId();
  const todayWeekday = isoWeekday(now);

  const legend = (placement: 'header' | 'footer'): ReactElement => (
    <StyledLegend $placement={placement} role="img" aria-label={t('overview.density.legendAria')}>
      <span aria-hidden="true">{t('overview.density.legendLess')}</span>
      <StyledSwatches aria-hidden="true">
        {LEVELS.map((level) => (
          <StyledSwatch key={level} $level={level} />
        ))}
      </StyledSwatches>
      <span aria-hidden="true">{t('overview.density.legendMore')}</span>
    </StyledLegend>
  );

  const peak = density?.peak ?? null;
  const peakPill =
    peak !== null ? (
      <StyledChip $tone="gold">
        {t('overview.density.peak', {
          day: t(`heatmap.days.${WEEKDAY_KEYS[peak.weekday - 1] ?? 'mon'}`),
          time: hourLabel(peak.hour),
        })}
      </StyledChip>
    ) : undefined;

  const renderTable = (result: IDensityResult): ReactElement => {
    const byKey = new Map<string, IDensityCell>(
      result.cells.map((c) => [`${c.weekday}-${c.hour}`, c]),
    );
    return (
      <StyledScroll>
        <StyledTable>
          <caption>
            <VisuallyHidden>{t('overview.density.caption')}</VisuallyHidden>
          </caption>
          <colgroup>
            <StyledHourCol />
            {WEEKDAY_KEYS.map((key) => (
              <col key={key} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td />
              {WEEKDAY_KEYS.map((key, i) => (
                <StyledDayHeader
                  key={key}
                  scope="col"
                  $today={i + 1 === todayWeekday}
                  aria-current={i + 1 === todayWeekday ? 'date' : undefined}
                >
                  <span data-density-label="initial" aria-hidden="true">
                    {t(`overview.density.dayInitials.${key}`)}
                  </span>
                  <span data-density-label="short" aria-hidden="true">
                    {t(`heatmap.days.${key}`)}
                  </span>
                  <VisuallyHidden>{t(`heatmap.daysFull.${key}`)}</VisuallyHidden>
                </StyledDayHeader>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((hour) => (
              <tr key={hour}>
                <StyledHourHeader scope="row">{hourLabel(hour)}</StyledHourHeader>
                {WEEKDAY_KEYS.map((key, i) => {
                  const weekday = i + 1;
                  const value = byKey.get(`${weekday}-${hour}`)?.value ?? 0;
                  const isPeak = peak !== null && peak.weekday === weekday && peak.hour === hour;
                  return (
                    <StyledCell key={key} $level={densityLevelOf(value, result.max)} $peak={isPeak}>
                      {value > 0 ? value : null}
                      {isPeak && (
                        <VisuallyHidden>{` (${t('overview.density.peakCell')})`}</VisuallyHidden>
                      )}
                    </StyledCell>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </StyledTable>
      </StyledScroll>
    );
  };

  const renderContent = (): ReactElement => {
    if (isError) return <DashboardPanel.Message kind="error" />;
    if (isLoading || density === null) return <DashboardPanel.Skeleton rows={6} rowHeight={28} />;
    return (
      <>
        {renderTable(density)}
        {legend('footer')}
      </>
    );
  };

  return (
    <DashboardPanel labelledBy={titleId} aria-busy={isLoading}>
      <DashboardPanel.Header
        titleId={titleId}
        title={t('overview.density.title')}
        adornment={peakPill}
        aside={density !== null && !isError ? legend('header') : undefined}
      />
      {renderContent()}
    </DashboardPanel>
  );
};
