/**
 * PorConfirmarPanel.test.tsx — «Por confirmar» + ReasignarCitaDialog.
 *
 * Mutation hooks (useConfirmCita, useReassignCita) and the therapist list
 * (useCentroMasajistas) are mocked at the hook boundary; the Toast context is
 * replaced by spies. The real Modal, RadioGroup and Button render.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type * as TanstackRouter from '@tanstack/react-router';
import type * as ToastModule from '@infra/components/ui/common/Toast';
import type { ReactNode } from 'react';

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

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

vi.mock('@infra/components/ui/common/Toast', async (importOriginal) => {
  const actual = await importOriginal<typeof ToastModule>();
  return { ...actual, useToast: () => toast };
});

vi.mock('@infra/hooks/useConfirmCita', () => ({ useConfirmCita: vi.fn() }));
vi.mock('@infra/hooks/useReassignCita', () => ({ useReassignCita: vi.fn() }));
vi.mock('@infra/hooks/useCentroMasajistas', () => ({ useCentroMasajistas: vi.fn() }));

import { useConfirmCita } from '@infra/hooks/useConfirmCita';
import { useReassignCita } from '@infra/hooks/useReassignCita';
import { useCentroMasajistas } from '@infra/hooks/useCentroMasajistas';
import { PorConfirmarPanel } from '@infra/pages/DashboardOverviewPage/PorConfirmarPanel';
import type { IDashboardCitaView } from '@infra/hooks/useDashboardData';
import type { IUseCentroMasajistasResult } from '@infra/hooks/useCentroMasajistas';
import { OverviewWrapper, RAW_KEY_PATTERN, at, citaView, panelAlert } from './overview.testkit';

// ── Mutation mocks ────────────────────────────────────────────────────────────

interface IMutationCallbacks {
  readonly onSuccess?: () => void;
  readonly onError?: (err: Error) => void;
}

const confirmMutate = vi.fn();
const reassignMutate = vi.fn();
const reassignReset = vi.fn();

function mockConfirm(state: { isPending?: boolean; variables?: number } = {}): void {
  vi.mocked(useConfirmCita).mockReturnValue({
    mutate: confirmMutate,
    isPending: state.isPending ?? false,
    variables: state.variables,
  } as unknown as ReturnType<typeof useConfirmCita>);
}

function mockReassign(isPending = false): void {
  vi.mocked(useReassignCita).mockReturnValue({
    mutate: reassignMutate,
    reset: reassignReset,
    isPending,
  } as unknown as ReturnType<typeof useReassignCita>);
}

function mockMasajistas(result: Partial<IUseCentroMasajistasResult> = {}): void {
  vi.mocked(useCentroMasajistas).mockReturnValue({
    masajistas: [
      { id: 10, nombre: 'Ana', apellidos: 'López', isActive: true },
      { id: 11, nombre: 'Bruno', apellidos: 'Díaz', isActive: true },
    ],
    isLoading: false,
    isError: false,
    ...result,
  });
}

// ── Fixtures ──────────────────────────────────────────────────────────────────

const NOW = at(9);
const TODAY = citaView({
  id: 3,
  inicio: at(16),
  fin: at(17),
  estado: 'pendiente',
  clienteNombre: 'Pablo Sanz',
  usuarioId: 10,
});
const TOMORROW = citaView({
  id: 4,
  inicio: at(10, 0, 8),
  fin: at(11, 0, 8),
  estado: 'pendiente',
  clienteNombre: 'Marta Ruiz',
  servicioNombre: null,
});
const LATER = citaView({
  id: 5,
  inicio: at(10, 0, 9),
  fin: at(11, 0, 9),
  estado: 'pendiente',
  clienteNombre: null,
});

function renderPanel(
  props: Partial<{
    pendientes: readonly IDashboardCitaView[];
    isLoading: boolean;
    isError: boolean;
  }> = {},
): ReturnType<typeof render> {
  return render(
    <PorConfirmarPanel
      pendientes={props.pendientes ?? [TODAY, TOMORROW, LATER]}
      now={NOW}
      centroId={1}
      isLoading={props.isLoading ?? false}
      isError={props.isError ?? false}
    />,
    { wrapper: OverviewWrapper },
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockConfirm();
  mockReassign();
  mockMasajistas();
});

// ── Rows ──────────────────────────────────────────────────────────────────────

describe('PorConfirmarPanel — rows', () => {
  it('labels a cita of today as «Hoy HH:MM» with its service', () => {
    renderPanel();
    expect(screen.getByText('Hoy 16:00 · Masaje tailandés')).toBeInTheDocument();
  });

  it('labels a cita of tomorrow as «Mañana HH:MM» without a service', () => {
    renderPanel();
    expect(screen.getByText('Mañana 10:00')).toBeInTheDocument();
  });

  it('labels a later cita with short weekday and date', () => {
    renderPanel();
    expect(screen.getByText(/^Mié 9 dic\.? 10:00/)).toBeInTheDocument();
  });

  it('falls back to «Cliente sin nombre» for a cita without client name', () => {
    renderPanel();
    expect(screen.getByText('Cliente sin nombre')).toBeInTheDocument();
  });

  it('shows at most five rows', () => {
    const many = Array.from({ length: 7 }, (_, i) =>
      citaView({ id: 20 + i, estado: 'pendiente', clienteNombre: `Cliente ${String(i)}` }),
    );
    renderPanel({ pendientes: many });
    expect(screen.getAllByRole('button', { name: /^Confirmar la cita de/ })).toHaveLength(5);
  });

  it('announces the total count next to the title', () => {
    renderPanel();
    expect(screen.getByText('3 citas por confirmar')).toBeInTheDocument();
  });

  it('uses the singular count for one pending cita', () => {
    renderPanel({ pendientes: [TODAY] });
    expect(screen.getByText('1 cita por confirmar')).toBeInTheDocument();
  });
});

// ── Confirm ───────────────────────────────────────────────────────────────────

describe('PorConfirmarPanel — confirmar', () => {
  it('calls the confirm mutation with the cita id', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar la cita de Pablo Sanz' }));
    expect(confirmMutate).toHaveBeenCalledWith(3, expect.any(Object));
  });

  it('shows a success toast and announces the confirmation politely', () => {
    confirmMutate.mockImplementation((_id: number, cb: IMutationCallbacks) => {
      cb.onSuccess?.();
    });
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar la cita de Pablo Sanz' }));
    expect(toast.success).toHaveBeenCalledWith('Cita confirmada');
    expect(screen.getByText('Cita de Pablo Sanz confirmada')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  it('shows an error toast with the error message on failure', () => {
    confirmMutate.mockImplementation((_id: number, cb: IMutationCallbacks) => {
      cb.onError?.(new Error('boom'));
    });
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar la cita de Pablo Sanz' }));
    expect(toast.error).toHaveBeenCalledWith('No se pudo confirmar la cita', {
      description: 'boom',
    });
  });

  it('disables both actions of the row being confirmed only', () => {
    mockConfirm({ isPending: true, variables: 3 });
    renderPanel();
    expect(screen.getByRole('button', { name: 'Confirmar la cita de Pablo Sanz' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reasignar la cita de Pablo Sanz' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Confirmar la cita de Marta Ruiz' })).toBeEnabled();
  });
});

// ── Reassign dialog ───────────────────────────────────────────────────────────

const openDialog = (cliente = 'Pablo Sanz'): HTMLElement => {
  fireEvent.click(screen.getByRole('button', { name: `Reasignar la cita de ${cliente}` }));
  return screen.getByRole('dialog', { name: 'Reasignar cita' });
};

const submitButton = (dialog: HTMLElement): HTMLElement =>
  within(dialog).getByRole('button', { name: 'Reasignar' });

describe('ReasignarCitaDialog', () => {
  it('is closed until «Reasignar» is pressed', () => {
    renderPanel();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useCentroMasajistas).toHaveBeenLastCalledWith(null);
  });

  it('opens with the client and the time of the cita', () => {
    renderPanel();
    const dialog = openDialog();
    expect(
      within(dialog).getByText('Elige el terapeuta para Pablo Sanz · Hoy 16:00'),
    ).toBeInTheDocument();
  });

  it('loads the therapists of the panel’s centre', () => {
    renderPanel();
    openDialog();
    expect(useCentroMasajistas).toHaveBeenLastCalledWith(1);
  });

  it('lists the centre therapists with the current one marked and checked', () => {
    renderPanel();
    const dialog = openDialog();
    const current = within(dialog).getByRole('radio', { name: /Ana López.*Asignado actualmente/ });
    expect(current).toBeChecked();
    expect(within(dialog).getByRole('radio', { name: 'Bruno Díaz' })).not.toBeChecked();
  });

  it('keeps submit disabled until another therapist is chosen', () => {
    renderPanel();
    const dialog = openDialog();
    expect(submitButton(dialog)).toBeDisabled();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bruno Díaz' }));
    expect(submitButton(dialog)).toBeEnabled();
  });

  it('submits {citaId, usuarioId} of the chosen therapist', () => {
    renderPanel();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bruno Díaz' }));
    fireEvent.click(submitButton(dialog));
    expect(reassignMutate).toHaveBeenCalledWith({ citaId: 3, usuarioId: 11 }, expect.any(Object));
  });

  it('shows a success toast and closes on success', () => {
    reassignMutate.mockImplementation((_input: unknown, cb: IMutationCallbacks) => {
      cb.onSuccess?.();
    });
    renderPanel();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bruno Díaz' }));
    act(() => {
      fireEvent.click(submitButton(dialog));
    });
    expect(toast.success).toHaveBeenCalledWith('Cita reasignada');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows an error toast and stays open on failure', () => {
    reassignMutate.mockImplementation((_input: unknown, cb: IMutationCallbacks) => {
      cb.onError?.(new Error('Fuera de horario'));
    });
    renderPanel();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bruno Díaz' }));
    fireEvent.click(submitButton(dialog));
    expect(toast.error).toHaveBeenCalledWith('No se pudo reasignar la cita', {
      description: 'Fuera de horario',
    });
    expect(screen.getByRole('dialog', { name: 'Reasignar cita' })).toBeInTheDocument();
  });

  it('«Cancelar» closes the dialog and resets the mutation', () => {
    renderPanel();
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(reassignReset).toHaveBeenCalled();
  });

  it('forgets the previous pick when reopened', () => {
    renderPanel();
    let dialog = openDialog();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bruno Díaz' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    dialog = openDialog();
    expect(submitButton(dialog)).toBeDisabled();
  });

  it('disables the actions while the reassignment is pending', () => {
    mockReassign(true);
    renderPanel();
    const dialog = openDialog();
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });

  it('shows a loading status while the therapists load', () => {
    mockMasajistas({ masajistas: [], isLoading: true });
    renderPanel();
    const dialog = openDialog();
    expect(
      within(dialog).getByRole('status', { name: 'Cargando terapeutas…' }),
    ).toBeInTheDocument();
  });

  it('shows an empty message when the centre has no therapists', () => {
    mockMasajistas({ masajistas: [] });
    renderPanel();
    const dialog = openDialog();
    expect(within(dialog).getByText('No hay terapeutas en este centro.')).toBeInTheDocument();
  });

  it('shows an alert when the therapists failed to load', () => {
    mockMasajistas({ masajistas: [], isError: true });
    renderPanel();
    const dialog = openDialog();
    expect(panelAlert(within(dialog))).toHaveTextContent('No se pudieron cargar los terapeutas.');
  });
});

// ── States ────────────────────────────────────────────────────────────────────

describe('PorConfirmarPanel — states', () => {
  it('shows «Todo confirmado» when nothing is pending', () => {
    renderPanel({ pendientes: [] });
    expect(screen.getByText('Todo confirmado')).toBeInTheDocument();
    expect(screen.queryByText(/por confirmar$/)).not.toBeInTheDocument();
  });

  it('marks the panel busy and hides the count while loading', () => {
    renderPanel({ isLoading: true });
    expect(screen.getByRole('region', { name: /^Por confirmar/ })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByText('3 citas por confirmar')).not.toBeInTheDocument();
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
