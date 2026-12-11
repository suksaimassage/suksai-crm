/**
 * ClienteModal.test.tsx — create / edit client modal (Fase 3 redesign).
 *
 * Covers: no Escape / backdrop dismissal (only ✕ / Cancel), discard-changes
 * confirmation when the form is dirty, field validation (teléfono rules from
 * cliente.schema), the create / update payloads, the optional
 * `onRequestDelete` footer action, and the edit-mode loading / load-error states.
 *
 * The real Modal + ActionDialog are rendered (portal into document.body) so the
 * dismissal contract is exercised end-to-end. Mutation / query hooks and the
 * toast are mocked at the module boundary.
 *
 * [TESTABILITY GAP] user-event is not installed — fireEvent is used.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enClientes from '@infra/i18n/locales/en/clientes.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import type { ICliente } from '@domain/models';

// ── Hook + toast mocks ────────────────────────────────────────────────────────

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockToastSuccess = vi.fn();
let clienteByIdResult: { data: ICliente | null; isLoading: boolean; isError: boolean } = {
  data: null,
  isLoading: false,
  isError: false,
};

vi.mock('@infra/hooks/useCreateCliente', () => ({
  useCreateCliente: (): unknown => ({ mutateAsync: mockCreate, isPending: false }),
}));
vi.mock('@infra/hooks/useUpdateCliente', () => ({
  useUpdateCliente: (): unknown => ({ mutateAsync: mockUpdate, isPending: false }),
}));
vi.mock('@infra/hooks/useClienteById', () => ({
  useClienteById: (): unknown => clienteByIdResult,
}));
vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: (): unknown => ({ success: mockToastSuccess, error: vi.fn() }),
}));

import { ClienteModal } from '@infra/components/ui/domain/modals/ClienteModal';
import type { IClienteModalProps } from '@infra/components/ui/domain/modals/ClienteModal';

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

// ── Fixtures / helpers ────────────────────────────────────────────────────────

const CLIENTE: ICliente = {
  id: 7,
  nombre: 'Lucía',
  apellidos: 'Ramos',
  email: 'lucia@example.com',
  telefono: '+34 611 234 567',
  fechaNacimiento: null,
  observaciones: 'Presión media',
  activo: true,
  createdAt: new Date(2024, 0, 1),
  updatedAt: new Date(2024, 0, 1),
};

const renderModal = (overrides: Partial<IClienteModalProps> = {}) => {
  const props: IClienteModalProps = {
    open: true,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    mode: 'create',
    ...overrides,
  };
  return { ...render(<ClienteModal {...props} />, { wrapper: Wrapper }), props };
};

const field = (label: RegExp): HTMLElement => screen.getByLabelText(label);

const type = (label: RegExp, value: string): void => {
  const input = field(label);
  fireEvent.change(input, { target: { value } });
};

const submit = (name: RegExp): void => {
  fireEvent.click(screen.getByRole('button', { name }));
};

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue(CLIENTE);
  mockUpdate.mockResolvedValue(CLIENTE);
  clienteByIdResult = { data: null, isLoading: false, isError: false };
});

// ── Dismissal contract ────────────────────────────────────────────────────────

describe('ClienteModal — dismissal', () => {
  it('renders a dialog labelled by its title', () => {
    renderModal();
    expect(screen.getByRole('dialog', { name: 'New client' })).toBeInTheDocument();
  });

  it('Escape does NOT close the modal', () => {
    const { props } = renderModal();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'New client' })).toBeInTheDocument();
  });

  it('Cancel on a pristine form closes immediately (no confirmation)', () => {
    const { props } = renderModal();
    submit(/^cancel$/i);
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Unsaved changes' })).not.toBeInTheDocument();
  });

  it('✕ on a pristine form closes immediately', () => {
    const { props } = renderModal();
    submit(/^close$/i);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('Cancel with unsaved input asks for confirmation instead of closing', () => {
    const { props } = renderModal();
    type(/first name/i, 'Ana');
    submit(/^cancel$/i);

    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
  });

  it('✕ with unsaved input also asks for confirmation', () => {
    const { props } = renderModal();
    type(/first name/i, 'Ana');
    submit(/^close$/i);

    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
  });

  it('«Keep editing» dismisses the confirmation and keeps the input', () => {
    const { props } = renderModal();
    type(/first name/i, 'Ana');
    submit(/^cancel$/i);
    submit(/keep editing/i);

    expect(screen.queryByRole('dialog', { name: 'Unsaved changes' })).not.toBeInTheDocument();
    expect(props.onClose).not.toHaveBeenCalled();
    expect(field(/first name/i)).toHaveValue('Ana');
  });

  it('«Discard changes» closes the modal', () => {
    const { props } = renderModal();
    type(/first name/i, 'Ana');
    submit(/^cancel$/i);
    submit(/discard changes/i);

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});

// ── Create ────────────────────────────────────────────────────────────────────

describe('ClienteModal — create', () => {
  it('focuses the first field on open', () => {
    renderModal();
    expect(field(/first name/i)).toHaveFocus();
  });

  it('shows the required-fields note', () => {
    renderModal();
    expect(screen.getByText('Required fields')).toBeInTheDocument();
  });

  it('empty submit shows required errors, focuses the first invalid field and does not call the API', async () => {
    renderModal();
    submit(/create client/i);

    expect(await screen.findByText('First name is required')).toBeInTheDocument();
    expect(screen.getByText('Last name is required')).toBeInTheDocument();
    expect(field(/first name/i)).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => {
      expect(field(/first name/i)).toHaveFocus();
    });
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('error text is associated with the field via aria-describedby', async () => {
    renderModal();
    submit(/create client/i);
    await screen.findByText('First name is required');

    const describedBy = field(/first name/i).getAttribute('aria-describedby') ?? '';
    const texts = describedBy
      .split(' ')
      .filter((id) => id !== '')
      .map((id) => document.getElementById(id)?.textContent ?? '');
    expect(texts.some((text) => text.includes('First name is required'))).toBe(true);
  });

  it.each([
    ['611-234-567', 'Digits only (optional + prefix)'],
    ['abc123456', 'Digits only (optional + prefix)'],
    ['12345', 'Enter between 6 and 14 digits'],
    ['123456789012345', 'Enter between 6 and 14 digits'],
  ])('rejects phone %j with «%s»', async (telefono, message) => {
    renderModal();
    type(/first name/i, 'Ana');
    type(/last name/i, 'Ruiz');
    type(/phone/i, telefono);
    submit(/create client/i);

    await waitFor(() => {
      expect(field(/phone/i)).toHaveAttribute('aria-invalid', 'true');
    });
    // The format message equals the helper hint, so it can appear twice.
    expect(screen.getAllByText(message).length).toBeGreaterThanOrEqual(1);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('invalid email is rejected', async () => {
    renderModal();
    type(/first name/i, 'Ana');
    type(/last name/i, 'Ruiz');
    type(/email/i, 'no-es-email');
    submit(/create client/i);

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('valid submit sends a normalised payload (phone without spaces, empty optionals omitted)', async () => {
    const { props } = renderModal();
    type(/first name/i, '  Ana ');
    type(/last name/i, 'Ruiz');
    type(/phone/i, '+34 611 234 567');
    submit(/create client/i);

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith({
        nombre: 'Ana',
        apellidos: 'Ruiz',
        email: undefined,
        telefono: '+34611234567',
        observaciones: undefined,
      });
    });
    await waitFor(() => {
      expect(props.onSuccess).toHaveBeenCalledWith('created', expect.objectContaining({ id: 7 }));
    });
    expect(props.onClose).toHaveBeenCalled();
    expect(mockToastSuccess).toHaveBeenCalledWith('Client created successfully');
  });

  it('an empty phone is valid', async () => {
    renderModal();
    type(/first name/i, 'Ana');
    type(/last name/i, 'Ruiz');
    submit(/create client/i);

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ telefono: '' }));
    });
  });

  it('an API error shows a form-level alert and keeps the modal open', async () => {
    mockCreate.mockRejectedValue(new Error('duplicate key'));
    const { props } = renderModal();
    type(/first name/i, 'Ana');
    type(/last name/i, 'Ruiz');
    submit(/create client/i);

    expect(await screen.findByRole('alert')).toHaveTextContent('duplicate key');
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('does not render «Delete client» in create mode', () => {
    renderModal({ onRequestDelete: vi.fn() });
    expect(screen.queryByRole('button', { name: 'Delete client' })).not.toBeInTheDocument();
  });
});

// ── Edit ──────────────────────────────────────────────────────────────────────

describe('ClienteModal — edit', () => {
  it('shows a loading status while the client loads', () => {
    clienteByIdResult = { data: null, isLoading: true, isError: false };
    renderModal({ mode: 'edit', clienteId: 7 });
    expect(screen.getByRole('status')).toHaveTextContent('Loading client…');
    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
  });

  it('shows a load-error alert when the client cannot be loaded', () => {
    clienteByIdResult = { data: null, isLoading: false, isError: true };
    renderModal({ mode: 'edit', clienteId: 7 });
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the client');
  });

  it('pre-fills the fields with the loaded client', () => {
    clienteByIdResult = { data: CLIENTE, isLoading: false, isError: false };
    renderModal({ mode: 'edit', clienteId: 7 });

    expect(screen.getByRole('dialog', { name: 'Edit client' })).toBeInTheDocument();
    expect(field(/first name/i)).toHaveValue('Lucía');
    expect(field(/phone/i)).toHaveValue('+34 611 234 567');
  });

  it('a stored phone with spaces re-validates and is saved without spaces', async () => {
    clienteByIdResult = { data: CLIENTE, isLoading: false, isError: false };
    const { props } = renderModal({ mode: 'edit', clienteId: 7 });
    submit(/save changes/i);

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith({
        id: 7,
        dto: {
          nombre: 'Lucía',
          apellidos: 'Ramos',
          email: 'lucia@example.com',
          telefono: '+34611234567',
          observaciones: 'Presión media',
        },
      });
    });
    await waitFor(() => {
      expect(props.onSuccess).toHaveBeenCalledWith('updated', undefined);
    });
  });

  it('clearing optional fields sends empty strings so the change persists', async () => {
    clienteByIdResult = { data: CLIENTE, isLoading: false, isError: false };
    renderModal({ mode: 'edit', clienteId: 7 });
    type(/email/i, '');
    type(/phone/i, '');
    type(/notes/i, '');
    submit(/save changes/i);

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith({
        id: 7,
        dto: expect.objectContaining({ email: '', telefono: '', observaciones: '' }) as unknown,
      });
    });
  });

  it('«Delete client» calls onRequestDelete only (the modal does not close itself)', () => {
    clienteByIdResult = { data: CLIENTE, isLoading: false, isError: false };
    const onRequestDelete = vi.fn();
    const { props } = renderModal({ mode: 'edit', clienteId: 7, onRequestDelete });

    submit(/^delete client$/i);

    expect(onRequestDelete).toHaveBeenCalledTimes(1);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('no «Delete client» button when onRequestDelete is not provided', () => {
    clienteByIdResult = { data: CLIENTE, isLoading: false, isError: false };
    renderModal({ mode: 'edit', clienteId: 7 });
    expect(screen.queryByRole('button', { name: /^delete client$/i })).not.toBeInTheDocument();
  });
});
