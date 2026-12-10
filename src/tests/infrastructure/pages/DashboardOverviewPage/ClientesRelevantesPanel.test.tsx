/**
 * ClientesRelevantesPanel.test.tsx — «Clientes relevantes» (top LTV clients).
 * `useDashboardTopClientes` is mocked at the hook boundary.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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

vi.mock('@infra/hooks/useDashboardTopClientes', () => ({ useDashboardTopClientes: vi.fn() }));

import { useDashboardTopClientes } from '@infra/hooks/useDashboardTopClientes';
import type {
  IDashboardClientRow,
  IUseDashboardTopClientesResult,
} from '@infra/hooks/useDashboardTopClientes';
import { ClientesRelevantesPanel } from '@infra/pages/DashboardOverviewPage/ClientesRelevantesPanel';
import { OverviewWrapper, RAW_KEY_PATTERN, panelAlert } from './overview.testkit';

function client(overrides: Partial<IDashboardClientRow> = {}): IDashboardClientRow {
  return {
    id: 1,
    nombre: 'Lucía',
    apellidos: 'Gómez',
    ltv: 1160,
    numeroVisitas: 3,
    nextAppointment: null,
    lastAppointment: null,
    ...overrides,
  };
}

function mockClients(result: Partial<IUseDashboardTopClientesResult> = {}): void {
  vi.mocked(useDashboardTopClientes).mockReturnValue({
    data: [],
    isLoading: false,
    isError: false,
    ...result,
  });
}

const dayMonth = (iso: string): string =>
  new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })
    .format(new Date(iso))
    .replace('.', '');

const renderPanel = (): ReturnType<typeof render> =>
  render(<ClientesRelevantesPanel centroId={4} />, { wrapper: OverviewWrapper });

beforeEach(() => {
  vi.clearAllMocks();
  mockClients();
});

describe('ClientesRelevantesPanel', () => {
  it('queries the top clients of the given centre', () => {
    renderPanel();
    expect(useDashboardTopClientes).toHaveBeenCalledWith(4);
  });

  it('shows the full name and the LTV in euros', () => {
    mockClients({ data: [client()] });
    renderPanel();
    expect(screen.getByText('Lucía Gómez')).toBeInTheDocument();
    expect(screen.getByText('1160 €')).toBeInTheDocument();
  });

  it('prefers the next cita in the meta line', () => {
    const next = '2026-12-09T10:00:00.000Z';
    mockClients({
      data: [client({ nextAppointment: next, lastAppointment: '2026-11-02T10:00:00.000Z' })],
    });
    renderPanel();
    expect(screen.getByText(`3 visitas · Próx. ${dayMonth(next)}`)).toBeInTheDocument();
  });

  it('falls back to the last cita when there is no next one', () => {
    const last = '2026-11-02T10:00:00.000Z';
    mockClients({ data: [client({ numeroVisitas: 1, lastAppointment: last })] });
    renderPanel();
    expect(screen.getByText(`1 visita · Últ. ${dayMonth(last)}`)).toBeInTheDocument();
  });

  it('shows only the visits when the client has no dated cita', () => {
    mockClients({ data: [client()] });
    renderPanel();
    expect(screen.getByText('3 visitas')).toBeInTheDocument();
  });

  it('trims the name when apellidos is empty', () => {
    mockClients({ data: [client({ apellidos: '' })] });
    renderPanel();
    expect(screen.getByText('Lucía')).toBeInTheDocument();
  });

  it('lists at most six clients, in the given order', () => {
    mockClients({
      data: Array.from({ length: 8 }, (_, i) =>
        client({ id: i + 1, nombre: `Cliente${String(i + 1)}`, apellidos: '', ltv: 800 - i * 50 }),
      ),
    });
    renderPanel();
    // The 6th row is CSS-hidden outside the tablet 2-column grid → count DOM rows.
    const items = within(screen.getByRole('list')).getAllByRole('listitem', { hidden: true });
    expect(items).toHaveLength(6);
    expect(items[0]).toHaveTextContent('Cliente1');
    expect(screen.queryByText('Cliente7')).not.toBeInTheDocument();
  });

  it('links to Clientes', () => {
    renderPanel();
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute(
      'href',
      '/dashboard/clientes',
    );
  });

  it('shows the empty state when there are no clients', () => {
    renderPanel();
    expect(screen.getByText('Sin clientes destacados')).toBeInTheDocument();
  });

  it('shows a busy skeleton while loading', () => {
    mockClients({ isLoading: true });
    renderPanel();
    expect(screen.getByRole('region', { name: 'Clientes relevantes' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByText('Sin clientes destacados')).not.toBeInTheDocument();
  });

  it('shows an alert when the query failed', () => {
    mockClients({ isError: true });
    renderPanel();
    expect(panelAlert()).toHaveTextContent('No se pudieron cargar los datos');
  });

  it('resolves every i18n key', () => {
    mockClients({ data: [client({ nextAppointment: '2026-12-09T10:00:00.000Z' })] });
    const { container } = renderPanel();
    expect(container.textContent).not.toMatch(RAW_KEY_PATTERN);
  });
});
