/**
 * DashboardKpiRow.test.tsx — KPI cards of the overview.
 *
 * Covers card set per variant/role, period-aware labels and captions, value
 * formatting (integer, %, € with compact thousands), and the delta chip
 * (percent vs percentage points, suppressed when the baseline is 0).
 * The chip is rendered twice (top / bottom placements, one hidden by CSS per
 * breakpoint) — assertions use getAllByText accordingly.
 */

import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { DashboardKpiRow } from '@infra/pages/DashboardOverviewPage/DashboardKpiRow';
import type { IDashboardKpis, TDashboardPeriod } from '@domain/index';
import { OverviewWrapper, RAW_KEY_PATTERN, kpiValue, kpis } from './overview.testkit';

interface IRenderOptions {
  readonly data?: IDashboardKpis | null;
  readonly period?: TDashboardPeriod;
  readonly variant?: 'centro' | 'terapeuta';
  readonly showRevenue?: boolean;
  readonly isLoading?: boolean;
}

function renderRow({
  data = kpis(),
  period = 'hoy',
  variant = 'centro',
  showRevenue = true,
  isLoading = false,
}: IRenderOptions = {}): ReturnType<typeof render> {
  return render(
    <DashboardKpiRow
      kpis={data}
      period={period}
      variant={variant}
      showRevenue={showRevenue}
      isLoading={isLoading}
    />,
    { wrapper: OverviewWrapper },
  );
}

const row = (): HTMLElement => screen.getByRole('list', { name: 'Indicadores del periodo' });

function card(label: string): HTMLElement {
  const article = screen.getByRole('heading', { name: label }).closest('article');
  if (article === null) throw new Error(`card ${label} not found`);
  return article;
}

const CHIP = /^[+\-−]\d/;

describe('DashboardKpiRow — card set', () => {
  it('shows Reservas, Ingresos, Ocupación and Completadas in the centre view with revenue', () => {
    renderRow();
    const headings = within(row())
      .getAllByRole('heading')
      .map((h) => h.textContent);
    expect(headings).toEqual(['Reservas hoy', 'Ingresos hoy', 'Ocupación hoy', 'Completadas hoy']);
  });

  it('hides Ingresos when revenue is not allowed', () => {
    renderRow({ showRevenue: false });
    expect(within(row()).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByRole('heading', { name: /Ingresos/ })).not.toBeInTheDocument();
  });

  it('shows «Mis citas» and never Ingresos in the masajista view', () => {
    renderRow({ variant: 'terapeuta', showRevenue: true });
    const headings = within(row())
      .getAllByRole('heading')
      .map((h) => h.textContent);
    expect(headings).toEqual(['Mis citas hoy', 'Ocupación hoy', 'Completadas hoy']);
  });
});

describe('DashboardKpiRow — period', () => {
  it.each([
    ['semana', 'Reservas · semana', 'vs semana anterior'],
    ['mes', 'Reservas · mes', 'vs mes anterior'],
    ['hoy', 'Reservas hoy', 'vs mismo día de la semana previa'],
  ] as const)('labels and captions follow the %s period', (period, label, caption) => {
    renderRow({ period });
    expect(within(card(label)).getByText(caption)).toBeInTheDocument();
  });
});

describe('DashboardKpiRow — values', () => {
  it('formats counts as integers', () => {
    renderRow();
    expect(within(card('Reservas hoy')).getByText('12')).toBeInTheDocument();
  });

  it('formats occupancy as a percentage', () => {
    renderRow();
    expect(within(card('Ocupación hoy')).getByText('65 %')).toBeInTheDocument();
  });

  it('formats revenue under 1000 as whole euros', () => {
    renderRow();
    expect(within(card('Ingresos hoy')).getByText('720 €')).toBeInTheDocument();
  });

  it('formats revenue from 1000 in compact thousands', () => {
    renderRow({ data: kpis({ ingresos: kpiValue(11600, 10000) }) });
    expect(within(card('Ingresos hoy')).getByText('11,6K €')).toBeInTheDocument();
  });
});

describe('DashboardKpiRow — delta chip', () => {
  it('shows a signed percentage change for counts', () => {
    renderRow();
    expect(within(card('Reservas hoy')).getAllByText('+20,0 %').length).toBeGreaterThan(0);
  });

  it('shows a negative change for a drop', () => {
    renderRow({ data: kpis({ reservas: kpiValue(8, 10) }) });
    expect(within(card('Reservas hoy')).getAllByText('-20,0 %').length).toBeGreaterThan(0);
  });

  it('uses percentage points («pts») for occupancy', () => {
    renderRow();
    expect(within(card('Ocupación hoy')).getAllByText('+5,0 pts').length).toBeGreaterThan(0);
  });

  it('suppresses the chip when the previous value is 0', () => {
    renderRow({ data: kpis({ completadas: kpiValue(4, 0) }) });
    expect(within(card('Completadas hoy')).queryAllByText(CHIP)).toHaveLength(0);
  });

  it('shows «0,0 %» without sign when nothing changed', () => {
    renderRow({ data: kpis({ reservas: kpiValue(10, 10) }) });
    expect(within(card('Reservas hoy')).getAllByText('0,0 %').length).toBeGreaterThan(0);
  });
});

describe('DashboardKpiRow — loading', () => {
  it('renders a busy list of skeleton slots while the KPIs are not available', () => {
    renderRow({ data: null, isLoading: true });
    expect(row()).toHaveAttribute('aria-busy', 'true');
    expect(within(row()).getAllByRole('listitem')).toHaveLength(4);
    expect(within(row()).queryAllByRole('heading')).toHaveLength(0);
  });

  it('renders three skeleton slots for the masajista view', () => {
    renderRow({ data: null, isLoading: true, variant: 'terapeuta' });
    expect(within(row()).getAllByRole('listitem')).toHaveLength(3);
  });

  it('resolves every i18n key', () => {
    const { container } = renderRow();
    expect(container.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
