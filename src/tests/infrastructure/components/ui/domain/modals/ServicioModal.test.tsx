/**
 * ServicioModal.test.tsx — create / edit a servicio (Fase 4 redesign «Masajes»).
 *
 * Covers: dismissal contract (Escape / backdrop never close; ✕ / Cancelar ask
 * to discard when dirty), focus on «Nombre», duration chips, live final price
 * with discount, bono sessions (minimum 2, stepper), centro picker
 * (seleccionar / quitar todos), validation summary, the create and update
 * payloads, and «Eliminar servicio» opening the archive dialog.
 *
 * The real Modal / ActionDialog / ArchiveServicioDialog render (portal into
 * document.body). Query / mutation hooks and the toast are mocked at the module
 * boundary.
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
import type { ICentro, IServicio } from '@domain/models';
import { CENTROS, TIPOS, makeServicio } from '../../../../../fixtures/rituales.fixtures';

// ── Hook + toast mocks ────────────────────────────────────────────────────────

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockArchivar = vi.fn();
const mockToastSuccess = vi.fn();
let centrosResult: { data: readonly ICentro[]; isLoading: boolean; isError: boolean } = {
  data: CENTROS,
  isLoading: false,
  isError: false,
};
let storedCentroIds: readonly number[] = [];

vi.mock('@infra/hooks/useTipoServicios', () => ({
  useTipoServicios: (): unknown => ({ tipoServicios: TIPOS, isLoading: false, isError: false }),
}));
vi.mock('@infra/hooks/useCentrosActivos', () => ({
  useCentrosActivos: (): unknown => centrosResult,
}));
vi.mock('@infra/hooks/useServicioCentros', () => ({
  useServicioCentros: (id: number | undefined): unknown => ({
    data: id === undefined ? undefined : storedCentroIds,
    isLoading: false,
  }),
}));
vi.mock('@infra/hooks/useCreateServicio', () => ({
  useCreateServicio: (): unknown => ({ mutateAsync: mockCreate, isPending: false }),
}));
vi.mock('@infra/hooks/useUpdateServicio', () => ({
  useUpdateServicio: (): unknown => ({ mutateAsync: mockUpdate, isPending: false }),
}));
vi.mock('@infra/hooks/useServicioEstado', () => ({
  useArchivarServicio: (): unknown => ({
    mutateAsync: mockArchivar,
    isPending: false,
    isError: false,
    reset: vi.fn(),
  }),
}));
vi.mock('@infra/components/ui/common/Toast', () => ({
  useToast: (): unknown => ({ success: mockToastSuccess, error: vi.fn() }),
}));

import { ServicioModal } from '@infra/components/ui/domain/modals/ServicioModal';
import type { IServicioModalProps } from '@infra/components/ui/domain/modals/ServicioModal';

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

// ── Fixtures / helpers ────────────────────────────────────────────────────────

const EDIT_SERVICIO: IServicio = makeServicio({
  id: 3,
  nombre: 'Masaje Thai',
  descripcion: 'Clásico',
  duracionMinutos: 60,
  precioBase: 50,
  tipoServicioId: 1,
});

const renderModal = (overrides: Partial<IServicioModalProps> = {}) => {
  const props: IServicioModalProps = {
    open: true,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    mode: 'create',
    ...overrides,
  };
  return { ...render(<ServicioModal {...props} />, { wrapper: Wrapper }), props };
};

const renderEdit = (overrides: Partial<IServicioModalProps> = {}) =>
  renderModal({
    mode: 'edit',
    servicioId: EDIT_SERVICIO.id,
    initialData: EDIT_SERVICIO,
    ...overrides,
  });

const change = (el: HTMLElement, value: string): void => {
  fireEvent.change(el, { target: { value } });
};

const nombre = (): HTMLElement => screen.getByLabelText(/^Service name/);
const categoria = (): HTMLElement => screen.getByLabelText(/^Category/);
const duracion = (): HTMLElement => screen.getByLabelText(/^Duration \(min\)/);
const precio = (): HTMLElement => screen.getByLabelText(/^Price \(€\)/);

/** Fills every required field of the create form with valid values. */
const fillRequired = (): void => {
  change(nombre(), 'Masaje Lanna');
  change(categoria(), '2');
  change(duracion(), '90');
  change(precio(), '55,50');
};

const click = (name: string | RegExp): void => {
  fireEvent.click(screen.getByRole('button', { name }));
};

/** The read-only «Final price» `<output>` next to the price field (role status). */
const precioFinal = (): HTMLElement => screen.getByRole('status', { name: 'Final price' });

/**
 * The ≥ xl «Preview» `<aside aria-label>`. It sits inside the modal body, and
 * dom-accessibility-api maps a scoped <aside> to no landmark role, so it is
 * located by its aria-label instead of getByRole('complementary').
 */
const previewAside = (): HTMLElement => screen.getByLabelText('Preview');

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue(EDIT_SERVICIO);
  mockUpdate.mockResolvedValue(EDIT_SERVICIO);
  mockArchivar.mockResolvedValue(EDIT_SERVICIO);
  centrosResult = { data: CENTROS, isLoading: false, isError: false };
  storedCentroIds = [];
});

// ── Dismissal contract ────────────────────────────────────────────────────────

describe('ServicioModal — dismissal', () => {
  it('renders a dialog labelled «New service» in create mode', () => {
    renderModal();
    expect(screen.getByRole('dialog', { name: 'New service' })).toBeInTheDocument();
  });

  it('renders «Edit service» in edit mode', () => {
    renderEdit();
    expect(screen.getByRole('dialog', { name: 'Edit service' })).toBeInTheDocument();
  });

  it('Escape does NOT close the modal', () => {
    const { props } = renderModal();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'New service' })).toBeInTheDocument();
  });

  it('Cancel on a pristine form closes immediately', () => {
    const { props } = renderModal();
    click(/^cancel$/i);
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Unsaved changes' })).not.toBeInTheDocument();
  });

  it('✕ on a pristine form closes immediately', () => {
    const { props } = renderModal();
    click('Close');
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('Cancel with changes asks to discard; «Keep editing» keeps the modal open', () => {
    const { props } = renderModal();
    change(nombre(), 'Algo');
    click(/^cancel$/i);

    expect(screen.getByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
    click('Keep editing');

    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Unsaved changes' })).not.toBeInTheDocument();
    expect(nombre()).toHaveValue('Algo');
  });

  it('«Discard changes» closes the modal', () => {
    const { props } = renderModal();
    change(nombre(), 'Algo');
    click('Close');
    click('Discard changes');
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('reverting a change makes the form pristine again (no discard prompt)', () => {
    const { props } = renderModal();
    change(nombre(), 'Algo');
    change(nombre(), '');
    click(/^cancel$/i);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('changing only the centro selection also counts as dirty', () => {
    const { props } = renderModal();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Suksai Norte' }));
    click(/^cancel$/i);
    expect(props.onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument();
  });

  it('edit mode shows «Unsaved changes» in the footer only when dirty', () => {
    renderEdit();
    const dialog = screen.getByRole('dialog', { name: 'Edit service' });
    expect(within(dialog).queryByText('Unsaved changes')).not.toBeInTheDocument();
    change(nombre(), 'Masaje Thai 2');
    expect(within(dialog).getByText('Unsaved changes')).toBeInTheDocument();
  });
});

// ── Initial state ─────────────────────────────────────────────────────────────

describe('ServicioModal — initial state', () => {
  it('focuses «Service name» on open', async () => {
    renderModal();
    await waitFor(() => {
      expect(nombre()).toHaveFocus();
    });
  });

  it('create defaults: empty name, 60 min, no category, switches off', () => {
    renderModal();
    expect(nombre()).toHaveValue('');
    expect(duracion()).toHaveValue('60');
    expect(categoria()).toHaveValue('');
    expect(screen.getByRole('switch', { name: 'Session package' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Includes a discount' })).not.toBeChecked();
    expect(screen.getByText('Required fields')).toBeInTheDocument();
  });

  it('edit pre-fills the stored values and the stored centros', () => {
    storedCentroIds = [20];
    renderEdit({
      initialData: makeServicio({
        ...EDIT_SERVICIO,
        esBono: true,
        sesionesTotales: 4,
        tieneDescuento: true,
        porcentajeDescuento: 15,
      }),
    });
    expect(nombre()).toHaveValue('Masaje Thai');
    expect(categoria()).toHaveValue('1');
    expect(precio()).toHaveValue('50.00');
    expect(screen.getByLabelText(/^Number of sessions/)).toHaveValue('4');
    expect(screen.getByLabelText(/^Discount \(%\)/)).toHaveValue('15');
    expect(screen.getByRole('checkbox', { name: 'Suksai Norte' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Suksai Centro' })).not.toBeChecked();
  });

  it('edit eyebrow shows the service code and category', () => {
    renderEdit();
    expect(screen.getByText('MA · 03 · Masaje tailandés')).toBeInTheDocument();
  });

  it('edit without initialData shows the missing-data banner and disables submit', () => {
    renderModal({ mode: 'edit', servicioId: 3, initialData: undefined });
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be found/i);
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });
});

// ── Duration chips ────────────────────────────────────────────────────────────

describe('ServicioModal — duration chips', () => {
  it('renders the 30/45/60/90/120 chips with 60 pressed by default', () => {
    renderModal();
    const group = screen.getByRole('group', { name: 'Common durations' });
    const chips = within(group).getAllByRole('button');
    expect(chips.map((c) => c.textContent)).toEqual(['30', '45', '60', '90', '120']);
    expect(within(group).getByRole('button', { name: '60 minutes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('clicking a chip writes its minutes into the field and presses it', () => {
    renderModal();
    click('90 minutes');
    expect(duracion()).toHaveValue('90');
    expect(screen.getByRole('button', { name: '90 minutes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '60 minutes' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('typing a non-chip duration leaves every chip unpressed', () => {
    renderModal();
    change(duracion(), '75');
    const group = screen.getByRole('group', { name: 'Common durations' });
    for (const chip of within(group).getAllByRole('button')) {
      expect(chip).toHaveAttribute('aria-pressed', 'false');
    }
  });
});

// ── Final price ───────────────────────────────────────────────────────────────

describe('ServicioModal — final price', () => {
  it('shows «—» while the price is empty', () => {
    renderModal();
    expect(precioFinal()).toHaveTextContent('—');
  });

  it('final price equals the base price without discount', () => {
    renderModal();
    change(precio(), '50');
    expect(precioFinal()).toHaveTextContent('€50.00');
  });

  it('an invalid price keeps «—»', () => {
    renderModal();
    change(precio(), '50,999');
    expect(precioFinal()).toHaveTextContent('—');
  });

  it('applies the discount and shows the «base − pct» detail', () => {
    renderModal();
    change(precio(), '50');
    fireEvent.click(screen.getByRole('switch', { name: 'Includes a discount' }));
    change(screen.getByLabelText(/^Discount \(%\)/), '10');

    expect(precioFinal()).toHaveTextContent('€45.00');
    expect(within(precioFinal()).getByText('€50.00 − 10 %')).toBeInTheDocument();
  });

  it('rounds half-up to cents (55,55 € − 10 % = 50,00 €)', () => {
    renderModal();
    change(precio(), '55,55');
    fireEvent.click(screen.getByRole('switch', { name: 'Includes a discount' }));
    change(screen.getByLabelText(/^Discount \(%\)/), '10');
    expect(precioFinal()).toHaveTextContent(/^€50\.00/);
  });

  it('an out-of-range discount is ignored by the live price', () => {
    renderModal();
    change(precio(), '50');
    fireEvent.click(screen.getByRole('switch', { name: 'Includes a discount' }));
    change(screen.getByLabelText(/^Discount \(%\)/), '150');
    expect(precioFinal()).toHaveTextContent('€50.00');
    expect(screen.queryByText(/− 150 %/)).not.toBeInTheDocument();
    expect(within(previewAside()).getByText('No discount')).toBeInTheDocument();
  });

  it('the summary aside mirrors the draft (duration, discount, sessions, centros)', () => {
    renderModal();
    change(precio(), '40');
    fireEvent.click(screen.getByRole('switch', { name: 'Session package' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Includes a discount' }));
    change(screen.getByLabelText(/^Discount \(%\)/), '25');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Suksai Centro' }));

    const aside = previewAside();
    expect(within(aside).getAllByText('60 min').length).toBeGreaterThan(0);
    expect(within(aside).getByText('−25 %')).toBeInTheDocument();
    expect(within(aside).getByText('2 sessions')).toBeInTheDocument();
    expect(within(aside).getAllByText('€30.00').length).toBeGreaterThan(0);
  });
});

// ── Bono ──────────────────────────────────────────────────────────────────────

describe('ServicioModal — bono', () => {
  it('the sessions field only appears with the switch on, starting at 2', () => {
    renderModal();
    expect(screen.queryByLabelText(/^Number of sessions/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Session package' }));
    expect(screen.getByLabelText(/^Number of sessions/)).toHaveValue('2');
  });

  it('the stepper cannot go below 2 and increments by one', () => {
    renderModal();
    fireEvent.click(screen.getByRole('switch', { name: 'Session package' }));
    expect(screen.getByRole('button', { name: 'Remove one session' })).toBeDisabled();
    click('Add one session');
    expect(screen.getByLabelText(/^Number of sessions/)).toHaveValue('3');
    click('Remove one session');
    expect(screen.getByLabelText(/^Number of sessions/)).toHaveValue('2');
  });

  it('1 session fails validation with «at least 2 sessions»', async () => {
    renderModal();
    fillRequired();
    fireEvent.click(screen.getByRole('switch', { name: 'Session package' }));
    change(screen.getByLabelText(/^Number of sessions/), '1');
    click('Create service');

    expect(await screen.findByText('Packages need at least 2 sessions')).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
  });
});

// ── Centro picker ─────────────────────────────────────────────────────────────

describe('ServicioModal — centros', () => {
  it('shows «N of M» and «Select all» selects every listed centro', () => {
    renderModal();
    expect(screen.getByText('0 of 2')).toBeInTheDocument();
    click('Select all');
    expect(screen.getByText('2 of 2')).toBeInTheDocument();
    for (const cb of screen.getAllByRole('checkbox')) expect(cb).toBeChecked();
  });

  it('when all are selected the action becomes «Clear all» and unselects them', () => {
    renderModal();
    click('Select all');
    click('Clear all');
    expect(screen.getByText('0 of 2')).toBeInTheDocument();
    for (const cb of screen.getAllByRole('checkbox')) expect(cb).not.toBeChecked();
  });

  it('toggling one centro updates the count', () => {
    renderModal();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Suksai Centro' }));
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
  });

  it('shows the loading and error states of the centros list', () => {
    centrosResult = { data: [], isLoading: false, isError: true };
    renderModal();
    expect(screen.getByText('The centres could not be loaded.')).toBeInTheDocument();
  });

  it('shows the empty state when there are no active centros', () => {
    centrosResult = { data: [], isLoading: false, isError: false };
    renderModal();
    expect(screen.getByText('There are no active centres.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Select all' })).not.toBeInTheDocument();
  });
});

// ── Validation ────────────────────────────────────────────────────────────────

describe('ServicioModal — validation', () => {
  it('empty submit shows the error summary and marks the required fields invalid', async () => {
    renderModal();
    change(duracion(), '');
    click('Create service');

    const summary = await screen.findByText(/Check 4 fields before saving/);
    expect(summary).toHaveTextContent('Service name, Category, Duration (min), Price (€)');
    expect(nombre()).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('The name is required')).toBeInTheDocument();
    // (the placeholder <option> carries the same text)
    expect(screen.getByText('Select a category', { selector: ':not(option)' })).toBeInTheDocument();
    expect(screen.getByText('The duration is required')).toBeInTheDocument();
    expect(screen.getByText('The price is required')).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('moves focus to the first invalid field after a failed submit', async () => {
    renderModal();
    change(nombre(), 'Ok');
    click('Create service');
    await waitFor(() => {
      expect(categoria()).toHaveFocus();
    });
  });

  it('error message is wired to the field via aria-describedby', async () => {
    renderModal();
    click('Create service');
    await screen.findByText('The name is required');
    const describedBy = nombre().getAttribute('aria-describedby') ?? '';
    const ids = describedBy.split(' ').filter(Boolean);
    const texts = ids.map((id) => document.getElementById(id)?.textContent ?? '');
    expect(texts.join(' ')).toContain('The name is required');
  });

  it('discount switch on without a percentage → «Enter the discount percentage»', async () => {
    renderModal();
    fillRequired();
    fireEvent.click(screen.getByRole('switch', { name: 'Includes a discount' }));
    click('Create service');
    expect(await screen.findByText('Enter the discount percentage')).toBeInTheDocument();
  });

  it('duration out of range → range message', async () => {
    renderModal();
    fillRequired();
    change(duracion(), '10');
    click('Create service');
    expect(
      await screen.findByText('The duration must be between 15 and 480 minutes'),
    ).toBeInTheDocument();
  });
});

// ── Create payload ────────────────────────────────────────────────────────────

describe('ServicioModal — create', () => {
  it('sends the parsed DTO and the selected centros, then toasts and closes', async () => {
    const { props } = renderModal();
    fillRequired();
    change(screen.getByLabelText(/^Description/), 'Estiramientos');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Suksai Norte' }));
    click('Create service');

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });
    expect(mockCreate).toHaveBeenCalledWith({
      dto: {
        nombre: 'Masaje Lanna',
        tipoServicioId: 2,
        duracionMinutos: 90,
        precioBase: 55.5,
        esBono: false,
        sesionesTotales: undefined,
        tieneDescuento: false,
        porcentajeDescuento: undefined,
        descripcion: 'Estiramientos',
      },
      centroIds: [20],
    });
    await waitFor(() => {
      expect(props.onClose).toHaveBeenCalled();
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Service created successfully');
    expect(props.onSuccess).toHaveBeenCalledWith('created');
  });

  it('bono + discount are sent; an empty description is sent as undefined', async () => {
    renderModal();
    fillRequired();
    fireEvent.click(screen.getByRole('switch', { name: 'Session package' }));
    click('Add one session'); // 3
    fireEvent.click(screen.getByRole('switch', { name: 'Includes a discount' }));
    change(screen.getByLabelText(/^Discount \(%\)/), '20');
    click('Create service');

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });
    expect(mockCreate).toHaveBeenCalledWith({
      dto: expect.objectContaining({
        esBono: true,
        sesionesTotales: 3,
        tieneDescuento: true,
        porcentajeDescuento: 20,
        descripcion: undefined,
      }),
      centroIds: [],
    });
  });

  it('a mutation error is shown in a banner and the modal stays open', async () => {
    mockCreate.mockRejectedValue(new Error('duplicate key'));
    const { props } = renderModal();
    fillRequired();
    click('Create service');

    expect(await screen.findByText('duplicate key')).toBeInTheDocument();
    expect(props.onClose).not.toHaveBeenCalled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });
});

// ── Edit payload ──────────────────────────────────────────────────────────────

describe('ServicioModal — edit', () => {
  it('sends explicit «quitar» values and leaves centros untouched when not changed', async () => {
    storedCentroIds = [10];
    const { props } = renderEdit({
      initialData: makeServicio({
        ...EDIT_SERVICIO,
        esBono: true,
        sesionesTotales: 4,
        tieneDescuento: true,
        porcentajeDescuento: 15,
      }),
    });
    fireEvent.click(screen.getByRole('switch', { name: 'Session package' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Includes a discount' }));
    change(screen.getByLabelText(/^Description/), '');
    click('Save changes');

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledTimes(1);
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      id: 3,
      dto: {
        nombre: 'Masaje Thai',
        tipoServicioId: 1,
        duracionMinutos: 60,
        precioBase: 50,
        esBono: false,
        sesionesTotales: undefined,
        tieneDescuento: false,
        porcentajeDescuento: undefined,
        descripcion: null,
      },
      centroIds: undefined,
    });
    await waitFor(() => {
      expect(props.onSuccess).toHaveBeenCalledWith('updated');
    });
    expect(mockToastSuccess).toHaveBeenCalledWith('Service updated');
  });

  it('sends the full desired centro list when the user changed it', async () => {
    storedCentroIds = [10];
    renderEdit();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Suksai Norte' }));
    click('Save changes');

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledTimes(1);
    });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 3, centroIds: [10, 20] }),
    );
  });

  it('changing the category is sent as tipoServicioId', async () => {
    renderEdit();
    change(categoria(), '3');
    click('Save changes');
    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ dto: expect.objectContaining({ tipoServicioId: 3 }) }),
      );
    });
  });

  it('«Delete service» opens the archive dialog for this servicio', () => {
    renderEdit();
    click('Delete service');
    const dialog = screen.getByRole('dialog', { name: 'Delete service' });
    expect(within(dialog).getByText(/remove “Masaje Thai” from the menu/)).toBeInTheDocument();
  });

  it('confirming the archive closes the modal and reports «deleted»', async () => {
    const { props } = renderEdit();
    click('Delete service');
    const dialog = screen.getByRole('dialog', { name: 'Delete service' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete service' }));

    await waitFor(() => {
      expect(props.onSuccess).toHaveBeenCalledWith('deleted');
    });
    expect(mockArchivar).toHaveBeenCalledWith(3);
    expect(props.onClose).toHaveBeenCalled();
  });

  it('create mode has no «Delete service» action', () => {
    renderModal();
    expect(screen.queryByRole('button', { name: 'Delete service' })).not.toBeInTheDocument();
  });
});
