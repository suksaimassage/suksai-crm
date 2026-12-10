/**
 * CentroModal.test.tsx — create / edit a centro (redesign Fase 6).
 *
 * Renders the REAL common Modal (portal, Escape and backdrop handling) so the
 * house CRUD convention can be asserted: Escape / backdrop never close it and
 * ✕ / Cancel ask to discard unsaved input.
 *
 * Mocks stop at the hook boundary: mutation hooks, the active-citas guard
 * (`useActiveCitasByCentro`) and `useToast`. `useCentroDeletion` runs for real.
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
import type { ICentro } from '@domain/models';

// ── Hook mocks ────────────────────────────────────────────────────────────────

const mockCreateMutateAsync = vi.fn();
const mockUpdateMutateAsync = vi.fn();
const mockDeleteMutateAsync = vi.fn();
const mockCheckCitas = vi.fn();

vi.mock('@infra/hooks/useCreateCentro', () => ({
  useCreateCentro: () => ({ mutateAsync: mockCreateMutateAsync, isPending: false }),
}));

vi.mock('@infra/hooks/useUpdateCentro', () => ({
  useUpdateCentro: () => ({ mutateAsync: mockUpdateMutateAsync, isPending: false }),
}));

vi.mock('@infra/hooks/useDeleteCentro', () => ({
  useDeleteCentro: () => ({ mutateAsync: mockDeleteMutateAsync, isPending: false }),
}));

vi.mock('@infra/hooks/useActiveCitasByCentro', () => ({
  useActiveCitasByCentro: () => ({ check: mockCheckCitas }),
}));

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: () => ({ success: mockToastSuccess, error: mockToastError }),
  ToastProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

// ── Import component after mocks ──────────────────────────────────────────────

import { CentroModal } from './CentroModal';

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

const CENTRO: ICentro = {
  id: 1,
  nombre: 'Suksai Madrid',
  direccion: 'Calle Mayor 10',
  ciudad: 'Madrid',
  codigoPostal: '28001',
  telefono: '+34 910 000 000',
  email: 'madrid@suksai.com',
  activo: true,
  createdAt: new Date(2024, 0, 1),
  updatedAt: new Date(2024, 0, 1),
};

function renderCreate(props: Partial<Parameters<typeof CentroModal>[0]> = {}) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();
  render(<CentroModal open mode="create" onClose={onClose} onSuccess={onSuccess} {...props} />, {
    wrapper: Wrapper,
  });
  return { onClose, onSuccess };
}

function renderEdit(props: Partial<Parameters<typeof CentroModal>[0]> = {}) {
  const onClose = vi.fn();
  const onSuccess = vi.fn();
  render(
    <CentroModal
      open
      mode="edit"
      centroId={1}
      initialData={CENTRO}
      onClose={onClose}
      onSuccess={onSuccess}
      {...props}
    />,
    { wrapper: Wrapper },
  );
  return { onClose, onSuccess };
}

const modal = (name: RegExp) => screen.getByRole('dialog', { name });
const nombreInput = () => screen.getByRole('textbox', { name: /centre name/i });
const ciudadInput = () => screen.getByRole('textbox', { name: /city/i });

function fillRequired(nombre = 'Centro Ibiza', ciudad = 'Ibiza') {
  fireEvent.change(nombreInput(), { target: { value: nombre } });
  fireEvent.change(ciudadInput(), { target: { value: ciudad } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockCreateMutateAsync.mockResolvedValue(CENTRO);
  mockUpdateMutateAsync.mockResolvedValue(CENTRO);
  mockDeleteMutateAsync.mockResolvedValue(undefined);
  mockCheckCitas.mockResolvedValue(0);
});

// ── Rendering ─────────────────────────────────────────────────────────────────

describe('CentroModal — create mode rendering', () => {
  it('renders a dialog named by the create title', () => {
    renderCreate();
    expect(modal(/new centre/i)).toBeInTheDocument();
  });

  it('shows the network eyebrow with the studio count', () => {
    renderCreate({ totalCentros: 3 });
    expect(screen.getByText('Suksai network · 3 studios')).toBeInTheDocument();
  });

  it('falls back to «Suksai network» when the studio count is unknown', () => {
    renderCreate();
    expect(screen.getByText('Suksai network')).toBeInTheDocument();
  });

  it('renders empty nombre and ciudad inputs', () => {
    renderCreate();
    expect(nombreInput()).toHaveValue('');
    expect(ciudadInput()).toHaveValue('');
  });

  it('focuses the nombre input on open', () => {
    renderCreate();
    expect(nombreInput()).toHaveFocus();
  });

  it('does not render the «Centre active» switch', () => {
    renderCreate();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('renders «Create centre» and no delete button', () => {
    renderCreate();
    expect(screen.getByRole('button', { name: /create centre/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete centre/i })).not.toBeInTheDocument();
  });

  it('renders nothing when open is false', () => {
    renderCreate({ open: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('CentroModal — edit mode rendering', () => {
  it('renders a dialog named by the edit title', () => {
    renderEdit();
    expect(modal(/edit centre/i)).toBeInTheDocument();
  });

  it('uses the centre name as eyebrow', () => {
    renderEdit();
    expect(within(modal(/edit centre/i)).getByText('Suksai Madrid')).toBeInTheDocument();
  });

  it('pre-fills every field from initialData', () => {
    renderEdit();
    expect(nombreInput()).toHaveValue('Suksai Madrid');
    expect(screen.getByRole('textbox', { name: /address/i })).toHaveValue('Calle Mayor 10');
    expect(ciudadInput()).toHaveValue('Madrid');
    expect(screen.getByRole('textbox', { name: /postcode/i })).toHaveValue('28001');
    expect(screen.getByRole('textbox', { name: /phone/i })).toHaveValue('+34 910 000 000');
    expect(screen.getByRole('textbox', { name: /email/i })).toHaveValue('madrid@suksai.com');
  });

  it('renders the «Centre active» switch checked for an active centre', () => {
    renderEdit();
    expect(screen.getByRole('switch', { name: /centre active/i })).toBeChecked();
  });

  it('renders the switch unchecked for an inactive centre', () => {
    renderEdit({ initialData: { ...CENTRO, activo: false } });
    expect(screen.getByRole('switch', { name: /centre active/i })).not.toBeChecked();
  });

  it('renders «Delete centre» and «Save changes»', () => {
    renderEdit();
    expect(screen.getByRole('button', { name: /delete centre/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });
});

// ── Switch ────────────────────────────────────────────────────────────────────

describe('CentroModal — «Centre active» switch', () => {
  it('toggles when its label text is clicked', () => {
    renderEdit();
    fireEvent.click(screen.getByText('Centre active'));
    expect(screen.getByRole('switch', { name: /centre active/i })).not.toBeChecked();
  });

  it('sends activo:false on save after switching it off', async () => {
    renderEdit();
    fireEvent.click(screen.getByText('Centre active'));
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith({
        id: 1,
        dto: expect.objectContaining({ activo: false }) as Record<string, unknown>,
      });
    });
  });
});

// ── Validation ────────────────────────────────────────────────────────────────

describe('CentroModal — validation on submit', () => {
  it('shows «Name is required» and does not create when nombre is empty', async () => {
    renderCreate();
    fireEvent.change(ciudadInput(), { target: { value: 'Madrid' } });
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();
  });

  it('marks the invalid field and moves focus to it', async () => {
    renderCreate();
    fireEvent.change(ciudadInput(), { target: { value: 'Madrid' } });
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    await waitFor(() => {
      expect(nombreInput()).toHaveAttribute('aria-invalid', 'true');
    });
    expect(nombreInput()).toHaveFocus();
  });

  it('associates the error text with the field via aria-describedby', async () => {
    renderCreate();
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    await screen.findByText('Name is required');
    expect(nombreInput()).toHaveAccessibleDescription(/name is required/i);
  });

  it('shows «City is required» when ciudad is empty', async () => {
    renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Centro Test' } });
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    expect(await screen.findByText('City is required')).toBeInTheDocument();
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();
  });

  it('shows «Enter a valid email address» for a malformed email', async () => {
    renderCreate();
    fillRequired();
    fireEvent.change(screen.getByRole('textbox', { name: /email/i }), {
      target: { value: 'notanemail' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();
  });

  it('keeps the typed values after a failed validation', async () => {
    renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Centro Test' } });
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    await screen.findByText('City is required');
    expect(nombreInput()).toHaveValue('Centro Test');
  });
});

// ── Create ────────────────────────────────────────────────────────────────────

describe('CentroModal — create submission', () => {
  it('creates with trimmed values and empty optional strings', async () => {
    renderCreate();
    fillRequired('  Centro Ibiza  ', 'Ibiza');
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    await waitFor(() => {
      expect(mockCreateMutateAsync).toHaveBeenCalledWith({
        nombre: 'Centro Ibiza',
        direccion: '',
        ciudad: 'Ibiza',
        codigoPostal: '',
        telefono: undefined,
        email: undefined,
      });
    });
  });

  it('toasts «Centre created successfully», reports «created» and closes', async () => {
    const { onClose, onSuccess } = renderCreate();
    fillRequired();
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('created');
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Centre created successfully');
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the error message in a banner when the mutation throws', async () => {
    mockCreateMutateAsync.mockRejectedValue(new Error('Duplicate nombre'));
    const { onClose } = renderCreate();
    fillRequired();
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent('Duplicate nombre');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('falls back to the generic error when the thrown error has no message', async () => {
    mockCreateMutateAsync.mockRejectedValue(new Error(''));
    renderCreate();
    fillRequired();
    fireEvent.click(screen.getByRole('button', { name: /create centre/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The centre could not be saved. Please try again.',
    );
  });
});

// ── Edit ──────────────────────────────────────────────────────────────────────

describe('CentroModal — edit submission', () => {
  it('updates the centre with the form values and activo', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith({
        id: 1,
        dto: {
          nombre: 'Suksai Madrid',
          direccion: 'Calle Mayor 10',
          ciudad: 'Madrid',
          codigoPostal: '28001',
          telefono: '+34 910 000 000',
          email: 'madrid@suksai.com',
          activo: true,
        },
      });
    });
  });

  it('uses initialData.id when centroId is not given', async () => {
    renderEdit({ centroId: undefined, initialData: { ...CENTRO, id: 7 } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(mockUpdateMutateAsync).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
    });
  });

  it('toasts «Centre updated», reports «updated» and closes', async () => {
    const { onClose, onSuccess } = renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('updated');
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Centre updated');
    expect(onClose).toHaveBeenCalled();
  });
});

// ── House CRUD convention ─────────────────────────────────────────────────────

describe('CentroModal — close convention', () => {
  it('Escape does NOT close the modal', () => {
    const { onClose } = renderCreate();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(modal(/new centre/i)).toBeInTheDocument();
  });

  it('a click on the backdrop does NOT close the modal', () => {
    const { onClose } = renderCreate();
    // The presentation container around the dialog is the clickable backdrop area.
    const container = modal(/new centre/i).parentElement;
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

  it('✕ with unsaved input asks to discard', () => {
    renderCreate();
    fireEvent.change(nombreInput(), { target: { value: 'Algo' } });
    fireEvent.click(screen.getByRole('button', { name: /close modal/i }));
    expect(screen.getByRole('dialog', { name: /discard changes/i })).toBeInTheDocument();
  });

  it('toggling the switch counts as unsaved input', () => {
    const { onClose } = renderEdit();
    fireEvent.click(screen.getByText('Centre active'));
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(screen.getByRole('dialog', { name: /discard changes/i })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('«Keep editing» dismisses the prompt and keeps the modal and its input', () => {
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

const confirmDialog = () => screen.findByRole('dialog', { name: /^delete centre$/i });

describe('CentroModal — delete flow (no active citas)', () => {
  it('checks the active citas of the centre', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    await confirmDialog();
    expect(mockCheckCitas).toHaveBeenCalledWith(1);
  });

  it('opens a confirmation with honest, reversible copy naming the centre', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    const dialog = await confirmDialog();
    expect(dialog).toHaveTextContent('Are you sure you want to delete “Suksai Madrid”?');
    expect(dialog).toHaveTextContent(/you can reactivate it from edit centre/i);
    expect(dialog).not.toHaveTextContent(/cannot be undone/i);
  });

  it('uses the unnamed copy when the centre has no name', async () => {
    renderEdit({ initialData: { ...CENTRO, nombre: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    expect(await confirmDialog()).toHaveTextContent('Are you sure you want to delete this centre?');
  });

  it('confirming deactivates the centre, toasts, reports «deleted» and closes', async () => {
    const { onClose, onSuccess } = renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    fireEvent.click(within(await confirmDialog()).getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('deleted');
    });
    expect(mockDeleteMutateAsync).toHaveBeenCalledWith(1);
    expect(mockToastSuccess).toHaveBeenCalledWith('Centre deleted');
    expect(onClose).toHaveBeenCalled();
  });

  it('a failed delete toasts an error and keeps the confirmation open', async () => {
    mockDeleteMutateAsync.mockRejectedValue(new Error('boom'));
    const { onClose } = renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    fireEvent.click(within(await confirmDialog()).getByRole('button', { name: /^delete$/i }));
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith('Could not delete the centre');
    });
    expect(screen.getByRole('dialog', { name: /^delete centre$/i })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Cancel in the confirmation closes it without deleting', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    fireEvent.click(within(await confirmDialog()).getByRole('button', { name: /^cancel$/i }));
    expect(screen.queryByRole('dialog', { name: /^delete centre$/i })).not.toBeInTheDocument();
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled();
  });

  it('a failed guard check falls through to the confirmation', async () => {
    mockCheckCitas.mockRejectedValue(new Error('network'));
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    expect(await confirmDialog()).toBeInTheDocument();
  });
});

describe('CentroModal — delete guard (active citas)', () => {
  beforeEach(() => {
    mockCheckCitas.mockResolvedValue(3);
  });

  it('shows «Cannot be deleted» with the number of active citas', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    const dialog = await screen.findByRole('dialog', { name: /cannot be deleted/i });
    expect(dialog).toHaveTextContent(
      'Suksai Madrid has 3 active appointment(s) in the next 30 days.',
    );
  });

  it('does not open the confirmation nor delete', async () => {
    renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    await screen.findByRole('dialog', { name: /cannot be deleted/i });
    expect(screen.queryByRole('dialog', { name: /^delete centre$/i })).not.toBeInTheDocument();
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled();
  });

  it('«Got it» closes the guard and leaves the edit modal open', async () => {
    const { onClose } = renderEdit();
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    const dialog = await screen.findByRole('dialog', { name: /cannot be deleted/i });
    fireEvent.click(within(dialog).getByRole('button', { name: /got it/i }));
    expect(screen.queryByRole('dialog', { name: /cannot be deleted/i })).not.toBeInTheDocument();
    expect(modal(/edit centre/i)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('names «this centre» when the centre has no name', async () => {
    renderEdit({ initialData: { ...CENTRO, nombre: '' } });
    fireEvent.click(screen.getByRole('button', { name: /delete centre/i }));
    expect(await screen.findByRole('dialog', { name: /cannot be deleted/i })).toHaveTextContent(
      'this centre has 3 active appointment(s)',
    );
  });
});
