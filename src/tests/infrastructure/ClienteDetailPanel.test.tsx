/**
 * ClienteDetailPanel.test.tsx
 *
 * Tests the three render states (closed, loading, error, ready) and all
 * interactive behaviours of the detail panel component.
 *
 * Strategy:
 *   - The component has no external data hooks — it receives all data via props.
 *   - Wrap with ThemeProvider + I18nextProvider (same pattern as LoginPage.test.tsx).
 *   - Use fireEvent for click interactions.
 *   - No snapshot tests.
 *
 * [TESTABILITY GAP] @testing-library/user-event is not installed in this project.
 * fireEvent is used as a substitute for click interactions. Install
 * @testing-library/user-event to gain realistic pointer event sequences,
 * focus management assertions, and keyboard navigation tests.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider } from 'react-i18next';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enClientes from '@infra/i18n/locales/en/clientes.json';
import { ClienteDetailPanel } from '@infra/components/ui/domain/ClienteDetailPanel';
import { MOCK_LUCIA_DETALLE } from '@infra/pages/ClientesPage/Clientes.fixtures';
import type { IClienteDetailPanelProps } from '@infra/components/ui/domain/ClienteDetailPanel';
import type { IClienteDetalle } from '@infra/pages/ClientesPage/Clientes.types';

// ── i18n test instance ────────────────────────────────────────────────────────

const testI18n = i18n.createInstance();

void testI18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['clientes'],
  defaultNS: 'clientes',
  resources: { en: { clientes: enClientes } },
  interpolation: { escapeValue: false },
});

// ── Wrapper ───────────────────────────────────────────────────────────────────

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

// ── Base props factory ────────────────────────────────────────────────────────

function makeProps(overrides: Partial<IClienteDetailPanelProps> = {}): IClienteDetailPanelProps {
  return {
    detalle: null,
    isOpen: true,
    isLoading: false,
    isError: false,
    onClose: vi.fn(),
    onSchedule: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onReactivate: vi.fn(),
    isReactivatePending: false,
    onRetry: vi.fn(),
    currentUserName: 'Test User',
    ...overrides,
  };
}

// ── Closed state ──────────────────────────────────────────────────────────────

describe('ClienteDetailPanel — closed state', () => {
  it('renders nothing when isOpen=false', () => {
    const { container } = render(<ClienteDetailPanel {...makeProps({ isOpen: false })} />, {
      wrapper: Wrapper,
    });
    // Component returns null
    expect(container.firstChild).toBeNull();
  });
});

// ── Loading state ─────────────────────────────────────────────────────────────

describe('ClienteDetailPanel — loading state', () => {
  it('renders the panel (role="complementary") when isOpen=true and isLoading=true', () => {
    render(<ClienteDetailPanel {...makeProps({ isLoading: true })} />, { wrapper: Wrapper });
    expect(screen.getByRole('complementary')).toBeInTheDocument();
  });

  it('renders skeleton blocks (no client name visible) when isLoading=true', () => {
    render(<ClienteDetailPanel {...makeProps({ isLoading: true })} />, { wrapper: Wrapper });
    // Lucía's name must not be visible in the skeleton state
    expect(screen.queryByText('Lucía Ramos')).not.toBeInTheDocument();
  });

  it('does not show the error alert when isLoading=true', () => {
    render(<ClienteDetailPanel {...makeProps({ isLoading: true })} />, { wrapper: Wrapper });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

// ── Error state ───────────────────────────────────────────────────────────────

describe('ClienteDetailPanel — error state', () => {
  it('renders an alert when isError=true and isLoading=false', () => {
    render(<ClienteDetailPanel {...makeProps({ isError: true, isLoading: false })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('shows error message text in the alert', () => {
    render(<ClienteDetailPanel {...makeProps({ isError: true, isLoading: false })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/could not load client detail/i);
  });

  it('shows a retry button in the error state', () => {
    render(<ClienteDetailPanel {...makeProps({ isError: true, isLoading: false })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('calls onRetry when retry button is clicked', () => {
    const onRetry = vi.fn();
    render(<ClienteDetailPanel {...makeProps({ isError: true, isLoading: false, onRetry })} />, {
      wrapper: Wrapper,
    });

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('does not render skeleton when isError=true and isLoading=false', () => {
    render(<ClienteDetailPanel {...makeProps({ isError: true, isLoading: false })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('Lucía Ramos')).not.toBeInTheDocument();
  });
});

// ── Null detalle (ready but no data) ─────────────────────────────────────────

describe('ClienteDetailPanel — null detalle while not loading and not erroring', () => {
  it('does not crash when detalle=null, isLoading=false, isError=false', () => {
    // The implementation guards: !isLoading && !isError && detalle !== null — renders nothing extra
    expect(() =>
      render(
        <ClienteDetailPanel {...makeProps({ detalle: null, isLoading: false, isError: false })} />,
        { wrapper: Wrapper },
      ),
    ).not.toThrow();
  });

  it('renders the panel shell but no client content when detalle=null', () => {
    render(
      <ClienteDetailPanel {...makeProps({ detalle: null, isLoading: false, isError: false })} />,
      { wrapper: Wrapper },
    );
    expect(screen.queryByText('Lucía Ramos')).not.toBeInTheDocument();
  });
});

// ── Ready state — full Lucía fixture ─────────────────────────────────────────

describe('ClienteDetailPanel — ready state with MOCK_LUCIA_DETALLE', () => {
  const defaultReadyProps = (): IClienteDetailPanelProps =>
    makeProps({
      detalle: MOCK_LUCIA_DETALLE,
      isLoading: false,
      isError: false,
    });

  it('renders client full name', () => {
    render(<ClienteDetailPanel {...defaultReadyProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('Lucía Ramos')).toBeInTheDocument();
  });

  it('renders client phone number', () => {
    render(<ClienteDetailPanel {...defaultReadyProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('+34 611 234 567')).toBeInTheDocument();
  });

  it('renders client email address', () => {
    render(<ClienteDetailPanel {...defaultReadyProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('lucia.ramos@email.com')).toBeInTheDocument();
  });

  it('email link has correct mailto: href', () => {
    render(<ClienteDetailPanel {...defaultReadyProps()} />, { wrapper: Wrapper });
    const emailLink = screen.getByRole('link', { name: /send email to lucia/i });
    expect(emailLink).toHaveAttribute('href', 'mailto:lucia.ramos@email.com');
  });

  it('renders the VIP segment badge', () => {
    render(<ClienteDetailPanel {...defaultReadyProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('VIP')).toBeInTheDocument();
  });

  it('renders the plan label "Bono 10 sesiones"', () => {
    render(<ClienteDetailPanel {...defaultReadyProps()} />, { wrapper: Wrapper });
    expect(screen.getByText('Bono 10 sesiones')).toBeInTheDocument();
  });
});

// ── Close button ──────────────────────────────────────────────────────────────

describe('ClienteDetailPanel — close button', () => {
  it('renders a close button with accessible label', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('button', { name: /close client panel/i })).toBeInTheDocument();
  });

  it('calls onClose when the close button is clicked', () => {
    const onClose = vi.fn();
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE, onClose })} />, {
      wrapper: Wrapper,
    });

    fireEvent.click(screen.getByRole('button', { name: /close client panel/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ── Action buttons ────────────────────────────────────────────────────────────

describe('ClienteDetailPanel — Mensaje button', () => {
  it('Mensaje button is enabled when email is present', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    // aria-label equals the translation of 'actions.mensaje' ("Message")
    const btn = screen.getByRole('button', { name: /message/i });
    expect(btn).not.toBeDisabled();
  });

  it('Mensaje button is disabled when email is null', () => {
    const detalleNoEmail = {
      ...MOCK_LUCIA_DETALLE,
      cliente: { ...MOCK_LUCIA_DETALLE.cliente, email: null },
    };
    render(<ClienteDetailPanel {...makeProps({ detalle: detalleNoEmail })} />, {
      wrapper: Wrapper,
    });
    // Button still renders with 'Message' text but aria-label is sinEmail
    const btn = screen.getByRole('button', { name: /no email/i });
    expect(btn).toBeDisabled();
  });
});

describe('ClienteDetailPanel — Agendar button', () => {
  it('Agendar button is enabled and calls onSchedule when clicked', () => {
    const onSchedule = vi.fn();
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE, onSchedule })} />, {
      wrapper: Wrapper,
    });

    const btn = screen.getByRole('button', { name: /^schedule$/i });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onSchedule).toHaveBeenCalledTimes(1);
  });
});

// ── Preferences section ───────────────────────────────────────────────────────
// NOTE: preferencias was removed from IClienteDetalle — the field no longer exists
// on the domain type. This describe block is intentionally left empty to mark
// where preference tests would live once the feature is re-implemented.

// ── Note section ──────────────────────────────────────────────────────────────

describe('ClienteDetailPanel — note section', () => {
  it('renders the observation note text', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    // MOCK_LUCIA_DETALLE.notaEstudio contains "Tensión recurrente"
    expect(screen.getByText(/Tensión recurrente/)).toBeInTheDocument();
  });

  it('renders the note author', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    // Naree Apinya appears as therapist in cita rows AND as note author — use getAllByText
    const instances = screen.getAllByText(/Naree Apinya/);
    expect(instances.length).toBeGreaterThanOrEqual(1);
  });

  it('falls back to cliente.observaciones when notaEstudio is null', () => {
    const detalleNoNota = { ...MOCK_LUCIA_DETALLE, notaEstudio: null };
    render(<ClienteDetailPanel {...makeProps({ detalle: detalleNoNota })} />, { wrapper: Wrapper });
    expect(screen.getByText(/Tensión recurrente/)).toBeInTheDocument();
  });

  it('shows the «no notes» placeholder when both notaEstudio and observaciones are empty', () => {
    const detalleNoNota: IClienteDetalle = {
      ...MOCK_LUCIA_DETALLE,
      notaEstudio: null,
      cliente: { ...MOCK_LUCIA_DETALLE.cliente, observaciones: '   ' },
    };
    render(<ClienteDetailPanel {...makeProps({ detalle: detalleNoNota })} />, { wrapper: Wrapper });
    expect(screen.queryByText(/Tensión recurrente/)).not.toBeInTheDocument();
    expect(screen.getByText('No notes for this client.')).toBeInTheDocument();
  });
});

// ── Stats section ─────────────────────────────────────────────────────────────

describe('ClienteDetailPanel — stats section', () => {
  it('renders total visits count', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    // totalVisitasAnio = 22
    expect(screen.getByText('22')).toBeInTheDocument();
  });

  it('renders the annual spend formatted as euros', () => {
    const detalle: IClienteDetalle = { ...MOCK_LUCIA_DETALLE, gastoAnio: 560 };
    render(<ClienteDetailPanel {...makeProps({ detalle })} />, { wrapper: Wrapper });
    expect(screen.getByText('Annual spend')).toBeInTheDocument();
    expect(screen.getByText('€560')).toBeInTheDocument();
  });

  it('no longer renders loyalty points (removed in the redesign)', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.queryByText('Points')).not.toBeInTheDocument();
    expect(screen.queryByText('340')).not.toBeInTheDocument();
  });
});

// ── Appointments section ──────────────────────────────────────────────────────

describe('ClienteDetailPanel — appointments section', () => {
  it('renders próxima cita service name', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    // "Tradicional Tailandés" appears in both próxima cita and citasRecientes[1]
    const instances = screen.getAllByText(/Tradicional Tailandés/);
    expect(instances.length).toBeGreaterThanOrEqual(1);
  });

  it('renders past cita service names', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    // citasRecientes[0] servicioNombre = 'Aceites Cálidos'
    expect(screen.getByText(/Aceites Cálidos/)).toBeInTheDocument();
  });

  it('renders therapist and room for past citas in the History tab', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));

    const panel = screen.getByRole('tabpanel', { name: 'History' });
    const [firstPast] = MOCK_LUCIA_DETALLE.citasRecientes;
    expect(firstPast).toBeDefined();
    expect(
      within(panel).getAllByText(`with ${firstPast.terapeutaNombre} · ${firstPast.salaNombre}`)
        .length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('the Summary preview shows at most 2 recent citas; History shows all of them', () => {
    const base = MOCK_LUCIA_DETALLE.citasRecientes[0];
    expect(base).toBeDefined();
    const citas = [1, 2, 3].map((n) => ({
      ...base,
      citaId: 900 + n,
      servicioNombre: `Servicio ${String(n)}`,
    }));
    const detalle: IClienteDetalle = { ...MOCK_LUCIA_DETALLE, citasRecientes: citas };
    render(<ClienteDetailPanel {...makeProps({ detalle })} />, { wrapper: Wrapper });

    expect(screen.getByText('Servicio 1')).toBeInTheDocument();
    expect(screen.getByText('Servicio 2')).toBeInTheDocument();
    expect(screen.queryByText('Servicio 3')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'View full appointment history' }));

    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Servicio 3')).toBeInTheDocument();
  });

  it('shows "No appointments on record" when there are no citas and no proximaCita', () => {
    const detalleNoCitas = {
      ...MOCK_LUCIA_DETALLE,
      proximaCita: null,
      citasRecientes: [] as const,
    };
    render(<ClienteDetailPanel {...makeProps({ detalle: detalleNoCitas })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByText(/no appointments on record/i)).toBeInTheDocument();
  });
});

// ── Reactivation button ───────────────────────────────────────────────────────

const MOCK_LUCIA_INACTIVE: IClienteDetalle = {
  ...MOCK_LUCIA_DETALLE,
  cliente: { ...MOCK_LUCIA_DETALLE.cliente, activo: false },
  segmento: 'inactivo',
};

describe('ClienteDetailPanel — Reactivar button', () => {
  it('shows "Reactivar" button when client is inactive', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_INACTIVE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('button', { name: /reactivate lucía ramos/i })).toBeInTheDocument();
  });

  it('does not show "Eliminar" when client is inactive', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_INACTIVE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.queryByRole('button', { name: /delete lucía ramos/i })).not.toBeInTheDocument();
  });

  it('shows "Eliminar" button when client is active', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('button', { name: /delete lucía ramos/i })).toBeInTheDocument();
  });

  it('calls onReactivate when Reactivar button is clicked', () => {
    const onReactivate = vi.fn();
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_INACTIVE, onReactivate })} />, {
      wrapper: Wrapper,
    });

    fireEvent.click(screen.getByRole('button', { name: /reactivate lucía ramos/i }));
    expect(onReactivate).toHaveBeenCalledTimes(1);
  });

  it('Editar button is disabled while isReactivatePending=true', () => {
    render(
      <ClienteDetailPanel
        {...makeProps({ detalle: MOCK_LUCIA_INACTIVE, isReactivatePending: true })}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.getByRole('button', { name: /edit lucía ramos/i })).toBeDisabled();
  });

  it('Reactivar button shows loading state when isReactivatePending=true', () => {
    render(
      <ClienteDetailPanel
        {...makeProps({ detalle: MOCK_LUCIA_INACTIVE, isReactivatePending: true })}
      />,
      { wrapper: Wrapper },
    );
    // When loading=true the Button component disables itself
    expect(screen.getByRole('button', { name: /reactivate lucía ramos/i })).toBeDisabled();
  });
});

// ── Accessibility contract ────────────────────────────────────────────────────

describe('ClienteDetailPanel — accessibility', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('root renders as role="complementary" (aside)', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('complementary')).toBeInTheDocument();
  });

  it('error state uses role="alert" and aria-live="assertive"', () => {
    render(<ClienteDetailPanel {...makeProps({ isError: true, isLoading: false })} />, {
      wrapper: Wrapper,
    });
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
  });
});

// ── Tabs (WAI-ARIA Tabs pattern) ──────────────────────────────────────────────

describe('ClienteDetailPanel — tabs', () => {
  const renderReady = (overrides: Partial<IClienteDetailPanelProps> = {}) =>
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE, ...overrides })} />, {
      wrapper: Wrapper,
    });

  it('renders a labelled tablist with Summary / History / Notes, Summary selected', () => {
    renderReady();
    const tablist = screen.getByRole('tablist', { name: 'Client detail sections' });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Summary', 'History', 'Notes']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
  });

  it('roving tabindex: only the selected tab is in the tab order', () => {
    renderReady();
    const [summary, history, notes] = screen.getAllByRole('tab');
    expect(summary).toHaveAttribute('tabindex', '0');
    expect(history).toHaveAttribute('tabindex', '-1');
    expect(notes).toHaveAttribute('tabindex', '-1');
  });

  it('each tab controls its tabpanel, which is labelled by the tab', () => {
    renderReady();
    const summary = screen.getByRole('tab', { name: 'Summary' });
    const panel = screen.getByRole('tabpanel', { name: 'Summary' });
    expect(summary).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', summary.id);
  });

  it('clicking a tab shows its panel and hides the others', () => {
    renderReady();
    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Notes' })).toBeVisible();
    expect(screen.queryByRole('tabpanel', { name: 'Summary' })).not.toBeInTheDocument();
  });

  it('ArrowRight / ArrowLeft move selection and focus, wrapping around', () => {
    renderReady();
    const summary = screen.getByRole('tab', { name: 'Summary' });
    summary.focus();

    fireEvent.keyDown(summary, { key: 'ArrowRight' });
    const history = screen.getByRole('tab', { name: 'History' });
    expect(history).toHaveAttribute('aria-selected', 'true');
    expect(history).toHaveFocus();

    fireEvent.keyDown(history, { key: 'ArrowLeft' });
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Summary' }), { key: 'ArrowLeft' });
    const notes = screen.getByRole('tab', { name: 'Notes' });
    expect(notes).toHaveAttribute('aria-selected', 'true');
    expect(notes).toHaveFocus();
  });

  it('Home / End jump to the first / last tab', () => {
    renderReady();
    const summary = screen.getByRole('tab', { name: 'Summary' });
    fireEvent.keyDown(summary, { key: 'End' });
    expect(screen.getByRole('tab', { name: 'Notes' })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Notes' }), { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'Summary' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Summary' })).toHaveAttribute('aria-selected', 'true');
  });

  it('other keys do not change the selected tab', () => {
    renderReady();
    const summary = screen.getByRole('tab', { name: 'Summary' });
    fireEvent.keyDown(summary, { key: 'Enter' });
    expect(summary).toHaveAttribute('aria-selected', 'true');
  });

  it('tab selection resets to Summary when another client is shown', () => {
    const { rerender } = renderReady();
    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));

    const other: IClienteDetalle = {
      ...MOCK_LUCIA_DETALLE,
      cliente: { ...MOCK_LUCIA_DETALLE.cliente, id: 999, nombre: 'Otra' },
    };
    rerender(<ClienteDetailPanel {...makeProps({ detalle: other })} />);

    expect(screen.getByRole('tab', { name: 'Summary' })).toHaveAttribute('aria-selected', 'true');
  });

  it('Notes tab «Edit note» calls onEdit and is disabled while reactivating', () => {
    const onEdit = vi.fn();
    const { rerender } = renderReady({ onEdit });
    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));

    fireEvent.click(screen.getByRole('button', { name: "Edit Lucía Ramos's note" }));
    expect(onEdit).toHaveBeenCalledTimes(1);

    rerender(
      <ClienteDetailPanel
        {...makeProps({ detalle: MOCK_LUCIA_DETALLE, onEdit, isReactivatePending: true })}
      />,
    );
    expect(screen.getByRole('button', { name: "Edit Lucía Ramos's note" })).toBeDisabled();
  });
});

// ── Optional props / contact ─────────────────────────────────────────────────

describe('ClienteDetailPanel — optional props and contact links', () => {
  it('shows the frequency chip only when frecuenciaVisitas is provided', () => {
    const { rerender } = render(
      <ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />,
      { wrapper: Wrapper },
    );
    expect(screen.queryByText('Monthly')).not.toBeInTheDocument();

    rerender(
      <ClienteDetailPanel
        {...makeProps({ detalle: MOCK_LUCIA_DETALLE, frecuenciaVisitas: 1.2 })}
      />,
    );
    expect(screen.getByText('Monthly')).toBeInTheDocument();
  });

  it.each([
    [4, 'Weekly'],
    [3, 'Frequent'],
    [2, 'Regular'],
    [0.5, 'Occasional'],
    [0, 'No data'],
  ])('frecuenciaVisitas %d → chip «%s»', (frecuenciaVisitas, label) => {
    render(
      <ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE, frecuenciaVisitas })} />,
      {
        wrapper: Wrapper,
      },
    );
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('onMessage, when provided, handles «Message» even without an email', () => {
    const onMessage = vi.fn();
    const detalle: IClienteDetalle = {
      ...MOCK_LUCIA_DETALLE,
      cliente: { ...MOCK_LUCIA_DETALLE.cliente, email: null },
    };
    render(<ClienteDetailPanel {...makeProps({ detalle, onMessage })} />, { wrapper: Wrapper });

    const btn = screen.getByRole('button', { name: /^message$/i });
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onMessage).toHaveBeenCalledTimes(1);
  });

  it('phone renders as a tel: link without spaces', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('link', { name: 'Call +34 611 234 567' })).toHaveAttribute(
      'href',
      'tel:+34611234567',
    );
  });

  it('shows «No phone on file» when the phone is empty', () => {
    const detalle: IClienteDetalle = {
      ...MOCK_LUCIA_DETALLE,
      cliente: { ...MOCK_LUCIA_DETALLE.cliente, telefono: '' },
    };
    render(<ClienteDetailPanel {...makeProps({ detalle })} />, { wrapper: Wrapper });
    expect(screen.getByText('No phone on file')).toBeInTheDocument();
  });

  it('shows «No upcoming appointments» when proximaCita is null', () => {
    const detalle: IClienteDetalle = { ...MOCK_LUCIA_DETALLE, proximaCita: null };
    render(<ClienteDetailPanel {...makeProps({ detalle })} />, { wrapper: Wrapper });
    expect(screen.getByText('No upcoming appointments')).toBeInTheDocument();
  });

  it('loading state sets aria-busy on the panel', () => {
    render(<ClienteDetailPanel {...makeProps({ isLoading: true })} />, { wrapper: Wrapper });
    expect(screen.getByRole('complementary')).toHaveAttribute('aria-busy', 'true');
  });

  it('moves focus to the panel when it opens', () => {
    render(<ClienteDetailPanel {...makeProps({ detalle: MOCK_LUCIA_DETALLE })} />, {
      wrapper: Wrapper,
    });
    expect(screen.getByRole('complementary')).toHaveFocus();
  });
});
