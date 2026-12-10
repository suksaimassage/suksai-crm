/**
 * CentroSalaModal.parts — icons and delete dialogs shared by `CentroModal` and
 * `SalaModal` (redesign Fase 6, `modal-centro.png` / `modal-sala.png`).
 *
 * Component audit (Step 0): the common `Dialog` / `DeleteGuardDialog` have the
 * old layout (centred icon, divided header, ghost buttons) and `common/` is
 * read-only. The board's dialogs (icon bubble + serif title + pill actions) are
 * exactly `shared/ActionDialog`, so both dialogs below only compose it:
 *
 *   - EntityDeleteConfirmDialog  trash bubble · «Eliminar centro/sala» · Cancelar + Eliminar
 *   - EntityDeleteBlockedDialog  warning bubble · «No se puede eliminar» · Entendido
 *
 * They are presentational (copy comes from the caller) so the Centros page can
 * reuse them for the sala-card «…» menu as well.
 */
import type { ReactElement } from 'react';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { IcoClose, IcoPin, IcoWarning } from './ServicioModal.parts';
import { StyledWideActions } from './CentroSalaModal.styles';

export { IcoClose, IcoPin, IcoWarning };

// ── Icons (decorative) ────────────────────────────────────────────────────────

export const IcoPhone = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 4h3.5l1.5 4-2 1.5a11 11 0 005.5 5.5l1.5-2 4 1.5V18a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const IcoMail = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M3.5 6.5l8.5 6 8.5-6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const IcoPerson = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M5 20a7 7 0 0114 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Sala glyph (door of the board). */
export const IcoDoor = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M7 20V5a1 1 0 011-1h8a1 1 0 011 1v15M5 20h14"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M13.5 12.5h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const IcoTrash = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ── Delete dialogs ────────────────────────────────────────────────────────────

export interface IEntityDeleteConfirmDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly message: string;
  readonly cancelLabel: string;
  readonly confirmLabel: string;
  readonly confirmingLabel: string;
  readonly isDeleting: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

/** «Eliminar …» confirmation (soft delete — the caller's copy must say so). */
export const EntityDeleteConfirmDialog = ({
  open,
  title,
  message,
  cancelLabel,
  confirmLabel,
  confirmingLabel,
  isDeleting,
  onCancel,
  onConfirm,
}: IEntityDeleteConfirmDialogProps): ReactElement | null => {
  if (!open) return null;

  const handleClose = () => {
    if (!isDeleting) onCancel();
  };

  return (
    <ActionDialog
      open
      onClose={handleClose}
      tone="danger"
      icon={<IcoTrash />}
      title={title}
      description={message}
      closeOnEscape={!isDeleting}
      closeOnBackdropClick={false}
    >
      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={handleClose} disabled={isDeleting}>
          {cancelLabel}
        </ActionDialog.Button>
        <ActionDialog.Button
          tone="danger"
          onClick={onConfirm}
          loading={isDeleting}
          loadingText={confirmingLabel}
        >
          {confirmLabel}
        </ActionDialog.Button>
      </ActionDialog.Actions>
    </ActionDialog>
  );
};

export interface IEntityDeleteBlockedDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly message: string;
  readonly okLabel: string;
  readonly onClose: () => void;
}

/** «No se puede eliminar» — the entity still has active citas. */
export const EntityDeleteBlockedDialog = ({
  open,
  title,
  message,
  okLabel,
  onClose,
}: IEntityDeleteBlockedDialogProps): ReactElement | null => {
  if (!open) return null;

  return (
    <ActionDialog
      open
      onClose={onClose}
      tone="edit"
      icon={<IcoWarning />}
      title={title}
      description={message}
      closeOnBackdropClick={false}
    >
      <StyledWideActions>
        <ActionDialog.Actions>
          <ActionDialog.Button tone="primary" onClick={onClose}>
            {okLabel}
          </ActionDialog.Button>
        </ActionDialog.Actions>
      </StyledWideActions>
    </ActionDialog>
  );
};
