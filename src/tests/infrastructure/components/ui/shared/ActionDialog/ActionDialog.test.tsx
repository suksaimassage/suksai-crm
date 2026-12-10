/**
 * ActionDialog.test.tsx
 *
 * The agenda-redesign confirmation dialog (shared/ActionDialog): composes the
 * common Modal (role="dialog" + aria-modal + aria-labelledby, focus trap, Escape,
 * backdrop) and owns only the layout — icon bubble + h2 title + description +
 * the compound `ActionDialog.Actions` / `ActionDialog.Button` footer.
 *
 * Real Modal + real i18n (`common` namespace for the ✕ label and the loading
 * text) + theme. fireEvent (user-event is not a project dependency).
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esCommon from '@infra/i18n/locales/es/common.json';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['common'],
  defaultNS: 'common',
  resources: { es: { common: esCommon } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

const Icon = () => <svg data-testid="action-icon" />;

/** The Modal's role="presentation" container that wraps the dialog (backdrop target). */
function backdropContainer(): HTMLElement {
  const container = screen.getByRole('dialog').parentElement;
  if (container === null) throw new Error('dialog has no container');
  return container;
}

function renderDialog(
  overrides: Partial<React.ComponentProps<typeof ActionDialog>> = {},
  children: ReactNode = null,
): { onClose: ReturnType<typeof vi.fn> } {
  const onClose = vi.fn();
  render(
    <ActionDialog
      open
      onClose={onClose}
      title="Cancelar cita"
      description="La cita de Lucía quedará cancelada."
      icon={<Icon />}
      {...overrides}
    >
      {children}
    </ActionDialog>,
    { wrapper: Wrapper },
  );
  return { onClose };
}

// ── Structure & a11y ────────────────────────────────────────────────────────────

describe('ActionDialog — structure & a11y', () => {
  it('renders a modal dialog named by its h2 title', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog', { name: 'Cancelar cita' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { level: 2, name: 'Cancelar cita' })).toBeInTheDocument();
  });

  it('a custom id drives the dialog id and its title id', () => {
    renderDialog({ id: 'cancel-dlg' });
    const dialog = screen.getByRole('dialog', { name: 'Cancelar cita' });
    expect(dialog).toHaveAttribute('id', 'cancel-dlg');
    expect(dialog).toHaveAttribute('aria-labelledby', 'cancel-dlg-title');
  });

  it('renders the description when given', () => {
    renderDialog();
    expect(screen.getByText('La cita de Lucía quedará cancelada.')).toBeInTheDocument();
  });

  it('no description → only the title and body children render', () => {
    renderDialog({ description: undefined }, <p>Contenido extra</p>);
    expect(screen.queryByText('La cita de Lucía quedará cancelada.')).not.toBeInTheDocument();
    expect(screen.getByText('Contenido extra')).toBeInTheDocument();
  });

  it('the icon bubble is decorative (aria-hidden)', () => {
    renderDialog();
    expect(screen.getByTestId('action-icon').parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders nothing interactive when closed', () => {
    renderDialog({ open: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

// ── Dismissal ───────────────────────────────────────────────────────────────────

describe('ActionDialog — dismissal', () => {
  it('the ✕ close button calls onClose', () => {
    const { onClose } = renderDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape calls onClose by default', () => {
    const { onClose } = renderDialog();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closeOnEscape=false ignores Escape', () => {
    const { onClose } = renderDialog({ closeOnEscape: false });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('a click on the backdrop container calls onClose by default', () => {
    const { onClose } = renderDialog();
    fireEvent.click(backdropContainer());
    expect(onClose).toHaveBeenCalled();
  });

  it('closeOnBackdropClick=false ignores backdrop clicks', () => {
    const { onClose } = renderDialog({ closeOnBackdropClick: false });
    fireEvent.click(backdropContainer());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('a click inside the dialog content does not close it', () => {
    const { onClose } = renderDialog();
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
  });
});

// ── Compound actions ────────────────────────────────────────────────────────────

describe('ActionDialog.Actions / ActionDialog.Button', () => {
  it('each Button is a native type="button" that fires its own onClick', () => {
    const onBack = vi.fn();
    const onConfirm = vi.fn();
    renderDialog(
      {},
      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={onBack}>
          Volver
        </ActionDialog.Button>
        <ActionDialog.Button tone="danger" onClick={onConfirm}>
          Sí, cancelar
        </ActionDialog.Button>
      </ActionDialog.Actions>,
    );
    const confirm = screen.getByRole('button', { name: 'Sí, cancelar' });
    expect(confirm).toHaveAttribute('type', 'button');
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('disabled → the button is disabled and does not fire', () => {
    const onConfirm = vi.fn();
    renderDialog(
      {},
      <ActionDialog.Actions>
        <ActionDialog.Button tone="primary" onClick={onConfirm} disabled>
          Guardar
        </ActionDialog.Button>
      </ActionDialog.Actions>,
    );
    const btn = screen.getByRole('button', { name: 'Guardar' });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('loading → disabled, aria-busy and the default "Cargando…" text', () => {
    renderDialog(
      {},
      <ActionDialog.Actions>
        <ActionDialog.Button tone="danger" onClick={vi.fn()} loading>
          Sí, cancelar
        </ActionDialog.Button>
      </ActionDialog.Actions>,
    );
    const btn = screen.getByRole('button', { name: /Cargando…/ });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Sí, cancelar')).not.toBeInTheDocument();
  });

  it('loading with loadingText shows that text instead of the default', () => {
    renderDialog(
      {},
      <ActionDialog.Actions>
        <ActionDialog.Button tone="danger" onClick={vi.fn()} loading loadingText="Cancelando…">
          Sí, cancelar
        </ActionDialog.Button>
      </ActionDialog.Actions>,
    );
    expect(screen.getByRole('button', { name: /Cancelando…/ })).toBeDisabled();
  });

  it('a non-loading button carries no aria-busy attribute', () => {
    renderDialog(
      {},
      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={vi.fn()}>
          Volver
        </ActionDialog.Button>
      </ActionDialog.Actions>,
    );
    expect(screen.getByRole('button', { name: 'Volver' })).not.toHaveAttribute('aria-busy');
  });
});
