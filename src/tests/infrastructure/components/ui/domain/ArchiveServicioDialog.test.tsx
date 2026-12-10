/**
 * ArchiveServicioDialog.test.tsx — «Eliminar servicio» confirmation (Fase 4).
 *
 * «Eliminar» is a recoverable soft-delete (estado → 'archivado'): the copy must
 * say the service can be restored from «Archivados» and never «cannot be
 * undone». Confirm calls `useArchivarServicio().mutateAsync(id)`; success
 * toasts + calls onArchived and onClose; failure shows an inline alert.
 *
 * [TESTABILITY GAP] user-event is not installed — fireEvent is used.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configure, render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import enRituales from '@infra/i18n/locales/en/rituales.json';
import enCommon from '@infra/i18n/locales/en/common.json';
import { TIPOS, makeServicio } from '../../../../fixtures/rituales.fixtures';

// ── Mocks ─────────────────────────────────────────────────────────────────────

const mockMutateAsync = vi.fn();
const mockReset = vi.fn();
const mockToastSuccess = vi.fn();
let archivarState = { isPending: false, isError: false };

vi.mock('@infra/hooks/useServicioEstado', () => ({
  useArchivarServicio: (): unknown => ({
    mutateAsync: mockMutateAsync,
    reset: mockReset,
    ...archivarState,
  }),
}));
vi.mock('@infra/hooks/useTipoServicios', () => ({
  useTipoServicios: (): unknown => ({ tipoServicios: TIPOS, isLoading: false, isError: false }),
}));
vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: (): unknown => ({ success: mockToastSuccess, error: vi.fn() }),
}));

import { ArchiveServicioDialog } from '@infra/components/ui/domain/ArchiveServicioDialog';
import type { IArchiveServicioDialogProps } from '@infra/components/ui/domain/ArchiveServicioDialog';

// ── i18n + wrapper ────────────────────────────────────────────────────────────

// Async UI settles slower when the whole related suite runs in parallel threads.
configure({ asyncUtilTimeout: 5000 });

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  ns: ['rituales', 'common'],
  defaultNS: 'rituales',
  resources: { en: { rituales: enRituales, common: enCommon } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

const SERVICIO = makeServicio({
  id: 3,
  nombre: 'Masaje de Pies',
  duracionMinutos: 45,
  precioBase: 40,
  tieneDescuento: true,
  porcentajeDescuento: 10,
});

const renderDialog = (overrides: Partial<IArchiveServicioDialogProps> = {}) => {
  const props: IArchiveServicioDialogProps = {
    open: true,
    servicio: SERVICIO,
    onClose: vi.fn(),
    onArchived: vi.fn(),
    ...overrides,
  };
  return { ...render(<ArchiveServicioDialog {...props} />, { wrapper: Wrapper }), props };
};

const dialog = (): HTMLElement => screen.getByRole('dialog', { name: 'Delete service' });

beforeEach(() => {
  vi.clearAllMocks();
  archivarState = { isPending: false, isError: false };
  mockMutateAsync.mockResolvedValue(SERVICIO);
});

describe('ArchiveServicioDialog — content', () => {
  it('renders a dialog named «Delete service» with the service question', () => {
    renderDialog();
    expect(
      within(dialog()).getByText('Are you sure you want to remove “Masaje de Pies” from the menu?'),
    ).toBeInTheDocument();
  });

  it('says the service is recoverable from «Archived» (never «cannot be undone»)', () => {
    renderDialog();
    expect(within(dialog()).getByText(/You can restore it from “Archived”/)).toBeInTheDocument();
    expect(within(dialog()).queryByText(/cannot be undone/i)).not.toBeInTheDocument();
  });

  it('summarises code · duration · FINAL price', () => {
    renderDialog();
    expect(within(dialog()).getByText('MA · 03 · 45 min · €36.00')).toBeInTheDocument();
  });

  it('falls back to a generic question when the name is blank', () => {
    renderDialog({ servicio: makeServicio({ nombre: '   ' }) });
    expect(
      within(dialog()).getByText('Are you sure you want to remove this service from the menu?'),
    ).toBeInTheDocument();
  });

  it('without a servicio the confirm button is disabled', () => {
    renderDialog({ servicio: null });
    expect(within(dialog()).getByRole('button', { name: 'Delete service' })).toBeDisabled();
  });

  it('renders nothing when closed', () => {
    renderDialog({ open: false });
    expect(screen.queryByRole('dialog', { name: 'Delete service' })).not.toBeInTheDocument();
  });
});

describe('ArchiveServicioDialog — confirm', () => {
  it('confirm archives the servicio, toasts, then calls onArchived and onClose', async () => {
    const { props } = renderDialog();
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Delete service' }));

    await waitFor(() => {
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });
    expect(mockMutateAsync).toHaveBeenCalledWith(3);
    expect(mockToastSuccess).toHaveBeenCalledWith('Service deleted');
    expect(props.onArchived).toHaveBeenCalledTimes(1);
  });

  it('a failure keeps the dialog open and does not toast', async () => {
    mockMutateAsync.mockRejectedValue(new Error('denied'));
    const { props } = renderDialog();
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Delete service' }));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled();
    });
    expect(props.onClose).not.toHaveBeenCalled();
    expect(props.onArchived).not.toHaveBeenCalled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it('shows an inline alert when the mutation is in error', () => {
    archivarState = { isPending: false, isError: true };
    renderDialog();
    expect(within(dialog()).getByRole('alert')).toHaveTextContent(
      'The service could not be deleted. Please try again.',
    );
  });

  it('while pending: confirm shows «Deleting…» and Cancel is disabled', () => {
    archivarState = { isPending: true, isError: false };
    renderDialog();
    expect(within(dialog()).getByRole('button', { name: /Deleting…/ })).toBeDisabled();
    expect(within(dialog()).getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});

describe('ArchiveServicioDialog — dismissal', () => {
  it('Cancel resets the mutation and closes', () => {
    const { props } = renderDialog();
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(mockReset).toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('Escape closes when idle', () => {
    const { props } = renderDialog();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape does nothing while the request is running', () => {
    archivarState = { isPending: true, isError: false };
    const { props } = renderDialog();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.onClose).not.toHaveBeenCalled();
  });
});
