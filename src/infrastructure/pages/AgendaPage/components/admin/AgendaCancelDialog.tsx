/**
 * AgendaCancelDialog — cancel-with-motivo confirmation (redesign Fase 2,
 * `modal-movil-dialogos.png`: "Cancelar cita" + "No se puede cancelar").
 *
 * Composes the shared `ActionDialog` (Modal-based: focus trap + return, named by
 * its title). Two modes:
 *  - destructive: message + optional motivo Textarea + "Volver" / "Sí, cancelar".
 *  - blocked (cita already completada/cancelada): explanation + a single
 *    "Entendido" — a terminal safety net even though the detail popover hides
 *    "Cancelar" for those.
 *
 * Cancellation is NOT a delete, so this is not a DeleteGuardDialog. Public API
 * unchanged.
 */

import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Textarea } from '@infra/components/ui/common/Textarea';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import {
  StyledCancelField,
  StyledCancelLabelRow,
  StyledCancelLabel,
  StyledCancelOptional,
  StyledDialogError,
} from './AgendaCancelDialog.styles';

export type TCancelBlockedReason = 'completed' | 'cancelled' | null;

interface IAgendaCancelDialogProps {
  readonly open: boolean;
  readonly clienteName: string;
  readonly fecha: string;
  readonly hora: string;
  readonly motivo: string;
  readonly onMotivoChange: (value: string) => void;
  readonly submitting: boolean;
  readonly errorMessage?: string;
  /** Non-null → render the informational blocked variant instead of the confirm. */
  readonly blockedReason: TCancelBlockedReason;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}

const IconAlert = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconX = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export const AgendaCancelDialog = ({
  open,
  clienteName,
  fecha,
  hora,
  motivo,
  onMotivoChange,
  submitting,
  errorMessage,
  blockedReason,
  onConfirm,
  onClose,
}: IAgendaCancelDialogProps): React.ReactElement => {
  const { t } = useTranslation('agenda');
  const motivoId = useId();

  if (blockedReason !== null) {
    return (
      <ActionDialog
        open={open}
        onClose={onClose}
        tone="neutral"
        icon={<IconX />}
        title={t('cancel.blockedTitle')}
        description={
          blockedReason === 'completed'
            ? t('cancel.blockedCompleted')
            : t('cancel.blockedCancelled')
        }
      >
        <ActionDialog.Actions>
          <ActionDialog.Button tone="primary" onClick={onClose}>
            {t('cancel.blockedAck')}
          </ActionDialog.Button>
        </ActionDialog.Actions>
      </ActionDialog>
    );
  }

  return (
    <ActionDialog
      open={open}
      onClose={onClose}
      tone="danger"
      icon={<IconAlert />}
      title={t('cancel.title')}
      description={t('cancel.message', { cliente: clienteName, fecha, hora })}
    >
      <StyledCancelField>
        <StyledCancelLabelRow>
          <StyledCancelLabel htmlFor={motivoId}>{t('cancel.motivoLabel')}</StyledCancelLabel>
          <StyledCancelOptional>{t('cancel.motivoOptionalShort')}</StyledCancelOptional>
        </StyledCancelLabelRow>
        <Textarea
          id={motivoId}
          value={motivo}
          onChange={(e) => {
            onMotivoChange(e.target.value);
          }}
          placeholder={t('cancel.motivoPlaceholder')}
          disabled={submitting}
          rows={3}
        />
      </StyledCancelField>
      {errorMessage !== undefined && (
        <StyledDialogError role="alert">{errorMessage}</StyledDialogError>
      )}
      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={onClose} disabled={submitting}>
          {t('cancel.cancel')}
        </ActionDialog.Button>
        <ActionDialog.Button tone="danger" onClick={onConfirm} loading={submitting}>
          {t('cancel.confirm')}
        </ActionDialog.Button>
      </ActionDialog.Actions>
    </ActionDialog>
  );
};
