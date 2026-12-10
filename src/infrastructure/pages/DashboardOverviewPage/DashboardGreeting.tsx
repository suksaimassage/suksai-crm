/**
 * DashboardGreeting.tsx
 *
 * Heading block of the Dashboard overview: full local date, gender-neutral
 * time-of-day greeting, today's summary line and the page controls.
 *
 * The period control is a group of toggle buttons (`aria-pressed`), the same
 * pattern used for every segmented control of the redesign.
 */

import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { DASHBOARD_PERIODS } from '@domain/index';
import type { TDashboardPeriod } from '@domain/index';
import type { TCentroId } from '@domain/types';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { IcoCaret, IcoMapPin, IcoPlus } from './DashboardOverview.icons';
import { dayPartOf } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import { StyledPillButton } from './DashboardPanel.styles';
import {
  StyledActions,
  StyledCentroSelect,
  StyledControls,
  StyledEyebrow,
  StyledGreeting,
  StyledGreetingText,
  StyledPeriodSlot,
  StyledSegment,
  StyledSegmented,
  StyledSummary,
  StyledTitle,
  StyledTitleAccent,
  StyledTitleRow,
} from './DashboardGreeting.styles';

export interface IGreetingCentroOption {
  readonly id: TCentroId;
  readonly nombre: string;
}

export interface IGreetingSummary {
  readonly citasHoy: number;
  /** «por confirmar» (centre) or «completadas» (masajista). */
  readonly second: { readonly kind: 'porConfirmar' | 'completadas'; readonly count: number };
  /** Minutes until today's next cita, or null when none is left today. */
  readonly nextInMinutes: number | null;
}

interface IDashboardGreetingProps {
  readonly titleId: string;
  readonly firstName: string;
  readonly now: Date;
  readonly summary: IGreetingSummary | null;
  readonly period: TDashboardPeriod;
  readonly onPeriodChange: (period: TDashboardPeriod) => void;
  /** Centre selector — omitted for the masajista view. */
  readonly centros?: {
    readonly options: readonly IGreetingCentroOption[];
    readonly selectedId: TCentroId | null;
    readonly onChange: (id: TCentroId) => void;
  };
  /** «Nuevo cliente» / «Nueva cita» (superadmin + recepcionista). */
  readonly showActions: boolean;
}

export const DashboardGreeting = ({
  titleId,
  firstName,
  now,
  summary,
  period,
  onPeriodChange,
  centros,
  showActions,
}: IDashboardGreetingProps): ReactElement => {
  const { t, locale, inTime } = useOverviewFormat();

  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(now);
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const eyebrow = t('overview.eyebrow', { weekday, date });

  const summaryText =
    summary === null
      ? null
      : [
          t('overview.summary.citasHoy', { count: summary.citasHoy }),
          t(`overview.summary.${summary.second.kind}`, { count: summary.second.count }),
          summary.nextInMinutes !== null
            ? t('overview.summary.proxima', { time: inTime(summary.nextInMinutes) })
            : null,
        ]
          .filter((part): part is string => part !== null)
          .join(' · ');

  const centroSelectId = `${titleId}-centro`;

  return (
    <StyledGreeting>
      <StyledGreetingText>
        <StyledEyebrow>{eyebrow}</StyledEyebrow>
        <StyledTitleRow>
          <StyledTitle id={titleId}>
            {t(`overview.greeting.${dayPartOf(now)}`)}{' '}
            <StyledTitleAccent>{t('overview.greetingName', { name: firstName })}</StyledTitleAccent>
          </StyledTitle>
          {summaryText !== null && <StyledSummary>{summaryText}</StyledSummary>}
        </StyledTitleRow>
      </StyledGreetingText>

      <StyledControls>
        {centros !== undefined && centros.options.length > 0 && (
          <StyledCentroSelect htmlFor={centroSelectId}>
            <VisuallyHidden>{t('overview.controls.centroLabel')}</VisuallyHidden>
            <IcoMapPin size={16} />
            <select
              id={centroSelectId}
              value={centros.selectedId ?? ''}
              onChange={(e) => {
                const id = Number(e.target.value);
                if (Number.isFinite(id)) centros.onChange(id);
              }}
            >
              {centros.options.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <IcoCaret size={14} />
          </StyledCentroSelect>
        )}

        <StyledPeriodSlot $alone={centros === undefined}>
          <StyledSegmented role="group" aria-label={t('overview.controls.periodLabel')}>
            {DASHBOARD_PERIODS.map((p) => (
              <StyledSegment
                key={p}
                type="button"
                aria-pressed={p === period}
                onClick={() => {
                  onPeriodChange(p);
                }}
              >
                {t(`overview.controls.period.${p}`)}
              </StyledSegment>
            ))}
          </StyledSegmented>
        </StyledPeriodSlot>

        {showActions && (
          <StyledActions>
            <StyledPillButton as={Link} to="/dashboard/clientes" $variant="outline">
              {t('overview.controls.nuevoCliente')}
            </StyledPillButton>
            <StyledPillButton as={Link} to="/dashboard/agenda" $variant="dark">
              <IcoPlus size={16} />
              {t('overview.controls.nuevaCita')}
            </StyledPillButton>
          </StyledActions>
        )}
      </StyledControls>
    </StyledGreeting>
  );
};
