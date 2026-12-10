/**
 * SalaModal.test.tsx — create / edit a sala (redesign Fase 6).
 *
 * Renders the REAL common Modal so the house CRUD convention can be asserted:
 * Escape / backdrop never close it and ✕ / Cancel ask to discard unsaved input.
 *
 * Mocks stop at the hook boundary: mutation hooks, the active-citas guard
 * (`useActiveCitasBySala`) and `useToast`. `useSalaDeletion` runs for real.
 *
 * [TESTABILITY GAP] `@testing-library/user-event` is not installed in the repo
 * (see task/todo.md, Fase 0 review), so interactions use `fireEvent`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enDashboard from '@infra/i18n/locales/en/dashboard.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import type { ISala } from '@domain/models';

// ── Hook mocks ────────────────────────────────────────────────────────────────

const mockCreateMutateAsync = vi.fn();
const mockUpdateMutateAsync = vi.fn();
const mockDeleteMutateAsync = vi.fn();
const mockCheckCitas = vi.fn();
const mockUseCreateSala = vi.fn();

vi.mock('@infra/hooks/useCreateSala', () => ({
  useCreateSala: (centroId: number) => {
    mockUseCreateSala(centroId);
    return { mutateAsync: mockCreateMutateAsync, isPending: false };
  },
}));

vi.mock('@infra/hooks/useUpdateSala', () => ({
  useUpdateSala: () => ({ mutateAsync: mockUpdateMutateAsync, isPending: false }),
}));

vi.mock('@infra/hooks/useDeleteSala', () => ({
  useDeleteSala: () => ({ mutateAsync: mockDeleteMutateAsync, isPending: false }),
}));

vi.mock('@infra/hooks/useActiveCitasBySala', () => ({
  useActiveCitasBySala: () => ({ check: mockCheckCitas }),
}));

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: () => ({ success: mockToastSuccess, error: mockToastError }),
  ToastProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

// ── Import component after mocks ──────────────────────────────────────────────

import { SalaModal } from './SalaModal';

// ── i18n ──────────────────────────────────────────────────────────────────────

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['dashboard', 'common'],
  defaultNS: 'dashboard',
  resources: { en: { dashboard: enDashboard, common: enCommon } },
  interpolation: { escapeValue: false },
});

function Wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={testI18n}>
        <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
}

// ── Fixtures ──────────────────────────────────────────────────────────────────

const SALA: ISala = {
  id: 42,
  centroId: 1,
  nombre: 'Sala Loto',
  capacidad: 2,
  activa: true,
  descripcion: 'Suite con vistas',
};

type TProps = Parameters<typeof SalaModal>[0];

function renderCreate(props: Partial<TProps> = {}) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();
  render(
    <SalaModal
      open
      mode="create"
      centroId={1}
      centroNombre="Suksai Madrid"
      onClose={onClose}
      onSuccess={onSuccess}
      {...props}
    />,
    { wrapper: Wrapper },
  );
  return { onClose, onSuccess };
}

function renderEdit(props: Partial<TProps> = {}) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();
  render(
    <SalaModal
      open
      mode="edit"
      centroId={1}
      centroNombre="Suksai Madrid"
      salaId={42}
      initialData={SALA}
      salaCode="03"
      onClose={onClose}
      onSuccess={onSuccess}
      {...props}
    />,
    { wrapper: Wrapper },
  );
  return { onClose, onSuccess };
}

const modal = (name: RegExp) => screen.getByRole('dialog', { name });
const nombreInput = () => screen.getByRole('textbox', { name: /room name/i });
const capacidadInput = () => screen.getByRole('spinbutton', { name: /capacity/i });
const descripcionInput = () => screen.getByRole('textbox', { name: /description/i });

beforeEach(() => {
  vi.clearAllMocks();
  mockCreateMutateAsync.mockResolvedValue(SALA);
  mockUpdateMutateAsync.mockResolvedValue(SALA);
  mockDeleteMutateAsync.mockResolvedValue(undefined);
  mockCheckCitas.mockResolvedValue(0);
});

// ── Rendering ─────────────────────────────────────────────────────────────────

describe('SalaModal — create mode rendering', () => {
  it('renders a dialog named by the create title', () => {
    renderCreate();
    expect(modal(/new room/i)).toBeInTheDocument();
  });

  it('shows the «Studio rooms» eyebrow', () => {
    renderCreate();
    expect(screen.getByText('Studio rooms')).toBeInTheDocument();
  });

  it('shows the centre the room belongs to', () => {
    renderCreate();
    const band = screen.getByRole('group', { name: /centre this room belongs to/i });
    expect(band).toHaveTextContent('Suksai Madrid');
  });

  it('renders an empty name, capacity 1 and an empty description', () => {
    renderCreate();
    expect(nombreInput()).toHaveValue('');
    expect(capacidadInput()).toHaveValue(1);
    expect(descripcionInput()).toHaveValue('');
  });

  it('focuses the name input on open', () => {
    renderCreate();
    expect(nombreInput()).toHaveFocus();
  });

  it('does not render the switch nor the delete button', () => {
    renderCreate();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete room/i })).not.toBeInTheDocument();
  });

  it('wires the mutation hooks to the centre', () => {
    renderCreate({ centroId: 9 });
    expect(mockUseCreateSala).toHaveBeenCalledWith(9);
  });

  it('renders nothing when open is false', () => {
    renderCreate({ open: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('SalaModal — edit mode rendering', () => {
  it('renders a dialog named by the edit title', () => {
    renderEdit();
    expect(modal(/edit room/i)).toBeInTheDocument();
  });

  it('shows the sala code as eyebrow («RM · 03»)', () => {
    renderEdit();
    expect(screen.getByText('RM · 03')).toBeInTheDocument();
  });

  it('omits the eyebrow when no sala code is given', () => {
    renderEdit({ salaCode: undefined });
    expect(screen.queryByText(/^RM · /)).not.toBeInTheDocument();
  });

  it('pre-fills name, capacity and description', () => {
    renderEdit();
    expect(nombreInput()).toHaveValue('Sala Loto');
    expect(capacidadInput()).toHaveValue(2);
    expect(descripcionInput()).toHaveValue('Suite con vistas');
  });

  it('renders «Room active» checked for an active sala', () => {
    renderEdit();
    expect(screen.getByRole('switch', { name: /room active/i })).toBeChecked();
  });

  it('renders «Room active» unchecked for an inactive sala', () => {
    renderEdit({ initialData: { ...SALA, activa: false } });
    expect(screen.getByRole('switch', { name: /room active/i })).not.toBeChecked();
  });

  it('renders «Delete room» and «Save changes»', () => {
    renderEdit();
    expect(screen.getByRole('button', { name: /delete room/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });
});

// ── Switch ────────────────────────────────────────────────────────────────────

describe('SalaModal — «Room active» switch', () => {
  it('toggles when its label text is clicked', () => {
    renderEdit();
    fireEvent.click(screen.getByText('Room active'));
    expect(screen.getByRole('switch', { name: /room active/i })).not.toBeChecked();
  });

  it('sends activa:false on save after switching it off', async () => {
    renderEdit();
    fireEvent.click(screen.getByText('Room active'));
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith({
        id: 42,
        dto: expect.objectContaining({ activa: false }) as Record<string, unknown>,
      });
    });
  });
});

// ── Validation ────────────────────────────────────────────────────────────────

describe('SalaModal — validation on submit', () => {
  it('shows «Name is required», marks and focuses the field', async () => {
    renderCreate();
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(nombreInput()).toHaveAttribute('aria-invalid', 'true');
    expect(nombreInput()).toHaveFocus();
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();
  });

  it('shows «Minimum capacity is 1» when capacity is 0', async () => {
    renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Sala Nueva' } });
    fireEvent.change(capacidadInput(), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    expect(await screen.findByText('Minimum capacity is 1')).toBeInTheDocument();
    expect(capacidadInput()).toHaveAccessibleDescription(/minimum capacity is 1/i);
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();
  });
});

// ── Create ────────────────────────────────────────────────────────────────────

describe('SalaModal — create submission', () => {
  it('creates the sala in the centre with numeric capacity', async () => {
    renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Sala Nueva' } });
    fireEvent.change(capacidadInput(), { target: { value: '2' } });
    fireEvent.change(descripcionInput(), { target: { value: 'Suite pareja' } });
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    await waitFor(() => {
      expect(mockCreateMutateAsync).toHaveBeenCalledWith({
        centroId: 1,
        nombre: 'Sala Nueva',
        capacidad: 2,
        descripcion: 'Suite pareja',
      });
    });
  });

  it('sends descripcion undefined when left empty', async () => {
    renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Sala Nueva' } });
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    await waitFor(() => {
      expect(mockCreateMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ descripcion: undefined }),
      );
    });
  });

  it('toasts «Room created successfully», reports «created» and closes', async () => {
    const { onClose, onSuccess } = renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Sala Nueva' } });
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('created');
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Room created successfully');
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the error in a banner when the mutation throws', async () => {
    mockCreateMutateAsync.mockRejectedValue(new Error('Duplicate'));
    const { onClose } = renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Sala Nueva' } });
    fireEvent.click(screen.getByRole('button', { name: /create room/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Duplicate');
    expect(onClose).not.toHaveBeenCalled();
  });
});

// ── Edit ──────────────────────────────────────────────────────────────────────

describe('SalaModal — edit submission', () => {
  it('updates the sala with the form values and activa', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith({
        id: 42,
        dto: { nombre: 'Sala Loto', capacidad: 2, descripcion: 'Suite con vistas', activa: true },
      });
    });
  });

  it('toasts «Room updated», reports «updated» and closes', async () => {
    const { onClose, onSuccess } = renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('updated');
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Room updated');
    expect(onClose).toHaveBeenCalled();
  });
});

// ── House CRUD convention ─────────────────────────────────────────────────────

describe('SalaModal — close convention', () => {
  it('Escape does NOT close the modal', () => {
    const { onClose } = renderCreate();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(modal(/new room/i)).toBeInTheDocument();
  });

  it('a click on the backdrop does NOT close the modal', () => {
    const { onClose } = renderCreate();
    const container = modal(/new room/i).parentElement;
    expect(container).not.toBeNull();
    if (container !== null) fireEvent.click(container);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Cancel closes directly when nothing was typed', () => {
    const { onClose } = renderCreate();
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('✕ closes directly when nothing was typed', () => {
    const { onClose } = renderCreate();
    fireEvent.click(screen.getByRole('button', { name: /close modal/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Cancel with unsaved input asks to discard instead of closing', () => {
    const { onClose } = renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Algo' } });
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(screen.getByRole('dialog', { name: /discard changes/i })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('toggling the switch counts as unsaved input', () => {
    const { onClose } = renderEdit();
    fireEvent.click(screen.getByText('Room active'));
    fireEvent.click(screen.getByRole('button', { name: /close modal/i }));
    expect(screen.getByRole('dialog', { name: /discard changes/i })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('«Keep editing» keeps the modal open with its input', () => {
    const { onClose } = renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Algo' } });
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    fireEvent.click(screen.getByRole('button', { name: /keep editing/i }));
    expect(screen.queryByRole('dialog', { name: /discard changes/i })).not.toBeInTheDocument();
    expect(nombreInput()).toHaveValue('Algo');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('«Discard» closes the modal', () => {
    const { onClose } = renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Algo' } });
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^discard$/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

// ── Delete (soft) ─────────────────────────────────────────────────────────────

const confirmDialog = () => screen.findByRole('dialog', { name: /^delete room$/i });

describe('SalaModal — delete flow (no active citas)', () => {
  it('checks the active citas of the sala', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    await confirmDialog();
    expect(mockCheckCitas).toHaveBeenCalledWith(42);
  });

  it('opens a confirmation with honest, reversible copy naming the sala', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    const dialog = await confirmDialog();
    expect(dialog).toHaveTextContent('Are you sure you want to delete the room “Sala Loto”?');
    expect(dialog).toHaveTextContent(/you can reactivate it from edit room/i);
  });

  it('confirming deactivates the sala, toasts, reports «deleted» and closes', async () => {
    const { onClose, onSuccess } = renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    fireEvent.click(within(await confirmDialog()).getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('deleted');
    });
    expect(mockDeleteMutateAsync).toHaveBeenCalledWith(42);
    expect(mockToastSuccess).toHaveBeenCalledWith('Room deleted');
    expect(onClose).toHaveBeenCalled();
  });

  it('a failed delete toasts an error and keeps the confirmation open', async () => {
    mockDeleteMutateAsync.mockRejectedValue(new Error('boom'));
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    fireEvent.click(within(await confirmDialog()).getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith('Could not delete the room');
    });
    expect(screen.getByRole('dialog', { name: /^delete room$/i })).toBeInTheDocument();
  });

  it('Cancel in the confirmation closes it without deleting', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    fireEvent.click(within(await confirmDialog()).getByRole('button', { name: /^cancel$/i }));
    expect(screen.queryByRole('dialog', { name: /^delete room$/i })).not.toBeInTheDocument();
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled();
  });
});

describe('SalaModal — delete guard (active citas)', () => {
  beforeEach(() => {
    mockCheckCitas.mockResolvedValue(3);
  });

  it('shows «Cannot be deleted» with the number of active citas', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    const dialog = await screen.findByRole('dialog', { name: /cannot be deleted/i });
    expect(dialog).toHaveTextContent('Sala Loto has 3 active appointment(s) in the next 30 days.');
  });

  it('uses the unnamed copy when the sala has no name', async () => {
    renderEdit({ initialData: { ...SALA, nombre: '' } });
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    expect(await screen.findByRole('dialog', { name: /cannot be deleted/i })).toHaveTextContent(
      'This room has 3 active appointment(s) in the next 30 days.',
    );
  });

  it('does not open the confirmation nor delete', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    await screen.findByRole('dialog', { name: /cannot be deleted/i });
    expect(screen.queryByRole('dialog', { name: /^delete room$/i })).not.toBeInTheDocument();
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled();
  });

  it('«Got it» closes the guard and leaves the edit modal open', async () => {
    const { onClose } = renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete room/i }));
    const dialog = await screen.findByRole('dialog', { name: /cannot be deleted/i });
    fireEvent.click(within(dialog).getByRole('button', { name: /got it/i }));
    expect(screen.queryByRole('dialog', { name: /cannot be deleted/i })).not.toBeInTheDocument();
    expect(modal(/edit room/i)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
