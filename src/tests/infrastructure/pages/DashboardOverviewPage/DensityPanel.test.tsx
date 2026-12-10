/**
 * DensityPanel.test.tsx — «Densidad de citas» weekday × hour table.
 *
 * Accessibility contract: a real <table> whose column headers carry the full
 * weekday name and whose row headers carry the hour, so each cell is announced
 * through header association; the peak cell carries a hidden «(pico)» note;
 * today's column header has aria-current="date"; the legend is a labelled img.
 */

import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { DensityPanel } from '@infra/pages/DashboardOverviewPage/DensityPanel';
import { DENSITY_FIRST_HOUR, DENSITY_LAST_HOUR } from '@domain/index';
import type { IDensityCell, IDensityResult } from '@domain/index';
import { OverviewWrapper, RAW_KEY_PATTERN, at, panelAlert } from './overview.testkit';

function density(values: readonly IDensityCell[]): IDensityResult {
  const cells: IDensityCell[] = [];
  for (let weekday = 1; weekday <= 7; weekday++) {
    for (let hour = DENSITY_FIRST_HOUR; hour <= DENSITY_LAST_HOUR; hour++) {
      const hit = values.find((v) => v.weekday === weekday && v.hour === hour);
      cells.push({ weekday, hour, value: hit?.value ?? 0 });
    }
  }
  const max = Math.max(0, ...values.map((v) => v.value));
  const peak = values.find((v) => v.value === max && max > 0) ?? null;
  return { cells, max, peak };
}

// Saturday 11:00 is the busiest slot; Monday 10:00 has one cita.
const BUSY = density([
  { weekday: 6, hour: 11, value: 3 },
  { weekday: 1, hour: 10, value: 1 },
]);

function renderPanel(
  props: Partial<{ density: IDensityResult | null; isLoading: boolean; isError: boolean }> = {},
): ReturnType<typeof render> {
  return render(
    <DensityPanel
      density={props.density === undefined ? BUSY : props.density}
      now={at(9)}
      isLoading={props.isLoading ?? false}
      isError={props.isError ?? false}
    />,
    { wrapper: OverviewWrapper },
  );
}

/** Cell of the given ISO weekday (1–7) in the row whose header is `hour`. */
function cellAt(hour: string, weekday: number): HTMLElement {
  const header = screen.getByRole('rowheader', { name: hour });
  const row = header.closest('tr');
  if (row === null) throw new Error(`row ${hour} not found`);
  return within(row).getAllByRole('cell')[weekday - 1];
}

describe('DensityPanel — table semantics', () => {
  it('renders a table captioned for screen readers', () => {
    renderPanel();
    expect(
      screen.getByRole('table', { name: 'Citas por día de la semana y hora' }),
    ).toBeInTheDocument();
  });

  it('names every column header with the full weekday', () => {
    renderPanel();
    const names = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(names.join('|')).toContain('Lunes');
    expect(screen.getByRole('columnheader', { name: 'Sábado' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Domingo' })).toBeInTheDocument();
  });

  it('renders one row header per hour from 09:00 to 20:00', () => {
    renderPanel();
    const hours = screen.getAllByRole('rowheader').map((h) => h.textContent);
    expect(hours[0]).toBe('09:00');
    expect(hours.at(-1)).toBe('20:00');
    expect(hours).toHaveLength(DENSITY_LAST_HOUR - DENSITY_FIRST_HOUR + 1);
  });

  it('marks today’s weekday header with aria-current="date"', () => {
    renderPanel();
    expect(screen.getByRole('columnheader', { name: 'Lunes' })).toHaveAttribute(
      'aria-current',
      'date',
    );
    expect(screen.getByRole('columnheader', { name: 'Martes' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});

describe('DensityPanel — cells', () => {
  it('shows the count in the cell of its weekday and hour', () => {
    renderPanel();
    expect(cellAt('10:00', 1)).toHaveTextContent(/^1$/);
  });

  it('appends a hidden «(pico)» note to the peak cell', () => {
    renderPanel();
    expect(cellAt('11:00', 6)).toHaveTextContent('3 (pico)');
  });

  it('leaves empty cells blank', () => {
    renderPanel();
    expect(cellAt('15:00', 3)).toHaveTextContent(/^$/);
  });
});

describe('DensityPanel — header adornments', () => {
  it('shows the peak pill with the short weekday and hour', () => {
    renderPanel();
    expect(screen.getByText('Pico · Sáb 11:00')).toBeInTheDocument();
  });

  it('hides the peak pill when the period has no citas', () => {
    renderPanel({ density: density([]) });
    expect(screen.queryByText(/^Pico/)).not.toBeInTheDocument();
  });

  it('renders the legend as a labelled image', () => {
    renderPanel();
    // Two placements (header / footer) exist; CSS shows one per breakpoint.
    expect(
      screen.getByRole('img', { name: 'Escala de color: de menos a más citas' }),
    ).toBeInTheDocument();
  });
});

describe('DensityPanel — states', () => {
  it('shows a skeleton and no table while the density is not available', () => {
    renderPanel({ density: null, isLoading: true });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Densidad de citas' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('shows an alert and no legend when the data failed', () => {
    renderPanel({ isError: true });
    expect(panelAlert()).toHaveTextContent('No se pudieron cargar los datos');
    expect(
      screen.queryByRole('img', { name: /Escala de color/, hidden: true }),
    ).not.toBeInTheDocument();
  });

  it('resolves every i18n key', () => {
    const { container } = renderPanel();
    expect(container.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
