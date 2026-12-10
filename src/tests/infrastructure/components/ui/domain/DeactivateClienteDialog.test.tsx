/**
 * DeactivateClienteDialog.test.tsx — «Delete client» confirmation (Fase 3).
 *
 * Built on the shared ActionDialog (real Modal rendered). The two data hooks
 * (`useDeactivateCliente` for the future-cita count + soft delete,
 * `useClienteDetalle` for the first upcoming cita line) and the toast are mocked.
 *
 * [TESTABILITY GAP] user-event is not installed — fireEvent is used.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enClientes from '@infra/i18n/locales/en/clientes.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import { MOCK_LUCIA_DETALLE } from '@infra/pages/ClientesPage/Clientes.fixtures';
import type { IClienteDetalle } from '@infra/pages/ClientesPage/Clientes.types';
import type { IUseDeactivateClienteResult } from '@infra/hooks/useDeactivateCliente';
import type { TClienteId } from '@domain/types';

// ── Mocks ─────────────────────────────────────────────────────────────────────

const mockDeactivate = vi.fn<() => Promise<void>>();
const mockReset = vi.fn();
const mockToastWarning = vi.fn();
const deactivateHookArgs: (TClienteId | null)[] = [];
const detalleHookArgs: (TClienteId | null)[] = [];

let deactivateState: Omit<IUseDeactivateClienteResult, 'deactivate' | 'reset'>;
let detalleState: IClienteDetalle | null = null;

vi.mock('@infra/hooks/useDeactivateCliente', () => ({
  useDeactivateCliente: (clienteId: TClienteId | null): IUseDeactivateClienteResult => {
    deactivateHookArgs.push(clienteId);
    return { ...deactivateState, deactivate: mockDeactivate, reset: mockReset };
  },
}));
vi.mock('@infra/hooks/useClienteDetalle', () => ({
  useClienteDetalle: (clienteId: TClienteId | null): unknown => {
    detalleHookArgs.push(clienteId);
    return { detalle: detalleState, isLoading: false, isError: false, refetch: vi.fn() };
  },
}));
vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: (): unknown => ({ success: vi.fn(), error: vi.fn(), warning: mockToastWarning }),
}));

import { DeactivateClienteDialog } from '@infra/components/ui/domain/DeactivateClienteDialog';
import type { IDeactivateClienteDialogProps } from '@infra/components/ui/domain/DeactivateClienteDialog/DeactivateClienteDialog';

// ── i18n + wrapper ────────────────────────────────────────────────────────────

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['clientes', 'common'],
  defaultNS: 'clientes',
  resources: { en: { clientes: enClientes, common: enCommon } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

// ── Helpers ───────────────────────────────────────────────────────────────────

const NOW = new Date(2026, 5, 15, 9, 0, 0);

const readyState = (count: number): typeof deactivateState => ({
  futureCitasCount: count,
  isCountLoading: false,
  isCountError: false,
  isPending: false,
  isError: false,
  error: null,
});

const renderDialog = (overrides: Partial<IDeactivateClienteDialogProps> = {}) => {
  const props: IDeactivateClienteDialogProps = {
    open: true,
    onClose: vi.fn(),
    clienteId: 1,
    clienteName: 'Lucía Ramos',
    onSuccess: vi.fn(),
    ...overrides,
  };
  return { ...render(<DeactivateClienteDialog {...props} />, { wrapper: Wrapper }), props };
};

const withProxima = (fechaHoraInicio: Date): IClienteDetalle => {
  const base = MOCK_LUCIA_DETALLE.proximaCita;
  if (base === null) throw new Error('fixture needs a proximaCita');
  return {
    ...MOCK_LUCIA_DETALLE,
    proximaCita: { ...base, fechaHoraInicio, servicioNombre: 'Masaje Tailandés' },
  };
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  vi.clearAllMocks();
  deactivateHookArgs.length = 0;
  detalleHookArgs.length = 0;
  deactivateState = readyState(0);
  detalleState = null;
  mockDeactivate.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
});

// ── Rendering ─────────────────────────────────────────────────────────────────

describe('DeactivateClienteDialog — content', () => {
  it('renders a dialog titled «Delete client» with the personalised question', () => {
    renderDialog();
    expect(screen.getByRole('dialog', { name: 'Delete client' })).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete Lucía Ramos?')).toBeInTheDocument();
  });

  it('uses the generic question when the name is blank', () => {
    renderDialog({ clienteName: '  ' });
    expect(screen.getByText('Are you sure you want to delete this client?')).toBeInTheDocument();
  });

  it('without future citas: no warning, reactivation hint and confirm button', () => {
    renderDialog();
    expect(screen.queryByText(/upcoming appointment/i)).not.toBeInTheDocument();
    expect(screen.getByText(/reactivate them from the «Inactive» filter/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm deletion' })).toBeEnabled();
  });

  it('with future citas: pluralised warning', () => {
    deactivateState = readyState(3);
    renderDialog();
    expect(
      screen.getByText(
        'This client has 3 upcoming appointments that will be cancelled automatically.',
      ),
    ).toBeInTheDocument();
  });

  it('singular warning for exactly one future cita', () => {
    deactivateState = readyState(1);
    renderDialog();
    expect(
      screen.getByText(
        'This client has 1 upcoming appointment that will be cancelled automatically.',
      ),
    ).toBeInTheDocument();
  });

  it('shows the first upcoming cita as «Today HH:MM · servicio» when it is today', () => {
    deactivateState = readyState(2);
    detalleState = withProxima(new Date(2026, 5, 15, 11, 30));
    renderDialog();
    expect(screen.getByText('Today 11:30 AM · Masaje Tailandés')).toBeInTheDocument();
  });

  it('labels tomorrow’s cita as «Tomorrow»', () => {
    deactivateState = readyState(1);
    detalleState = withProxima(new Date(2026, 5, 16, 17, 0));
    renderDialog();
    expect(screen.getByText(/^Tomorrow .* · Masaje Tailandés$/)).toBeInTheDocument();
  });

  it('omits the next-cita line when the detail has no proximaCita', () => {
    deactivateState = readyState(2);
    detalleState = { ...MOCK_LUCIA_DETALLE, proximaCita: null };
    renderDialog();
    expect(screen.queryByText(/Masaje Tailandés/)).not.toBeInTheDocument();
  });

  it('does not show the next-cita line when the count is 0', () => {
    detalleState = withProxima(new Date(2026, 5, 15, 11, 30));
    renderDialog();
    expect(screen.queryByText(/Masaje Tailandés/)).not.toBeInTheDocument();
  });

  it('while counting: announces loading and hides the confirm button', () => {
    deactivateState = { ...readyState(0), futureCitasCount: null, isCountLoading: true };
    renderDialog();
    expect(screen.getByText('Checking upcoming appointments…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirm deletion' })).not.toBeInTheDocument();
  });

  it('count error: alert and no confirm button', () => {
    deactivateState = { ...readyState(0), futureCitasCount: null, isCountError: true };
    renderDialog();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Could not verify pending appointments. Please try again.',
    );
    expect(screen.queryByRole('button', { name: 'Confirm deletion' })).not.toBeInTheDocument();
  });

  it('only queries the hooks with the client id while open', () => {
    renderDialog({ open: false, clienteId: 5 });
    expect(deactivateHookArgs.every((id) => id === null)).toBe(true);
    expect(detalleHookArgs.every((id) => id === null)).toBe(true);
  });
});

// ── Actions ───────────────────────────────────────────────────────────────────

describe('DeactivateClienteDialog — actions', () => {
  it('Confirm deactivates, shows the toast, notifies success and closes', async () => {
    const { props } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm deletion' }));

    await waitFor(() => {
      expect(props.onSuccess).toHaveBeenCalledTimes(1);
    });
    expect(mockDeactivate).toHaveBeenCalledTimes(1);
    expect(mockToastWarning).toHaveBeenCalledWith('Client deleted');
    expect(mockReset).toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('a failed deactivation does not close the dialog', async () => {
    mockDeactivate.mockRejectedValue(new Error('rls denied'));
    const { props } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm deletion' }));

    await waitFor(() => {
      expect(mockDeactivate).toHaveBeenCalled();
    });
    expect(props.onSuccess).not.toHaveBeenCalled();
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('surfaces the mutation error in an alert', () => {
    deactivateState = { ...readyState(0), isError: true, error: new Error('rls denied') };
    renderDialog();
    expect(screen.getByRole('alert')).toHaveTextContent('rls denied');
  });

  it('Cancel resets the mutation and closes', () => {
    const { props } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockReset).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape closes when idle', () => {
    const { props } = renderDialog();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('while deleting: Escape, ✕ and Cancel do nothing; confirm shows «Deleting…»', () => {
    deactivateState = { ...readyState(0), isPending: true };
    const { props } = renderDialog();

    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(props.onClose).not.toHaveBeenCalled();

    const confirm = screen.getByRole('button', { name: /deleting/i });
    expect(confirm).toBeDisabled();
    expect(confirm).toHaveAttribute('aria-busy', 'true');
  });
});
