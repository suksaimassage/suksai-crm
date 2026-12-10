/**
 * TuSemanaPanel.test.tsx — masajista «Tu semana» summary (description list).
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type * as TanstackRouter from '@tanstack/react-router';
import type { ReactNode } from 'react';

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof TanstackRouter>();
  return {
    ...actual,
    Link: ({
      to,
      children,
      ...rest
    }: {
      to: string;
      children?: ReactNode;
      [k: string]: unknown;
    }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  };
});

import { TuSemanaPanel } from '@infra/pages/DashboardOverviewPage/TuSemanaPanel';
import type { IWeekSummary } from '@domain/index';
import { OverviewWrapper, RAW_KEY_PATTERN, panelAlert } from './overview.testkit';

const SUMMARY: IWeekSummary = {
  citas: 14,
  completadas: 9,
  minutosEnSala: 588,
  servicioTop: 'Masaje tailandés',
};

function renderPanel(
  props: Partial<{ summary: IWeekSummary | null; isLoading: boolean; isError: boolean }> = {},
): ReturnType<typeof render> {
  return render(
    <TuSemanaPanel
      summary={props.summary === undefined ? SUMMARY : props.summary}
      isLoading={props.isLoading ?? false}
      isError={props.isError ?? false}
    />,
    { wrapper: OverviewWrapper },
  );
}

/** Value (`dd`) paired with a term (`dt`). */
function valueOf(term: string): string | null {
  return screen.getByText(term).nextElementSibling?.textContent ?? null;
}

describe('TuSemanaPanel', () => {
  it('shows the week citas and completadas as integers', () => {
    renderPanel();
    expect(valueOf('Citas')).toBe('14');
    expect(valueOf('Completadas')).toBe('9');
  });

  it('formats the time in session as hours and minutes', () => {
    renderPanel();
    expect(valueOf('En sala')).toBe('9h 48m');
  });

  it('formats whole hours without minutes', () => {
    renderPanel({ summary: { ...SUMMARY, minutosEnSala: 180 } });
    expect(valueOf('En sala')).toBe('3h');
  });

  it('formats less than an hour in minutes', () => {
    renderPanel({ summary: { ...SUMMARY, minutosEnSala: 45 } });
    expect(valueOf('En sala')).toBe('45 min');
  });

  it('shows the most frequent service', () => {
    renderPanel();
    expect(valueOf('Más realizado')).toBe('Masaje tailandés');
  });

  it('shows «—» when there is no service yet', () => {
    renderPanel({ summary: { ...SUMMARY, servicioTop: null } });
    expect(valueOf('Más realizado')).toBe('—');
  });

  it('links to the own week in the agenda', () => {
    renderPanel();
    expect(screen.getByRole('link', { name: 'Ver mi semana' })).toHaveAttribute(
      'href',
      '/dashboard/agenda',
    );
  });

  it('shows a busy skeleton while loading', () => {
    renderPanel({ summary: null, isLoading: true });
    expect(screen.getByRole('region', { name: 'Tu semana' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Citas')).not.toBeInTheDocument();
  });

  it('shows an alert when the data failed', () => {
    renderPanel({ isError: true });
    expect(panelAlert()).toHaveTextContent('No se pudieron cargar los datos');
  });

  it('resolves every i18n key', () => {
    const { container } = renderPanel();
    expect(container.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
