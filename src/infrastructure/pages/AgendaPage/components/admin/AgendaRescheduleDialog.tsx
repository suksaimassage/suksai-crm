/**
 * AgendaRescheduleDialog — confirm-before-persist gate for drag & drop reschedule
 * (redesign Fase 2, `modal-movil-dialogos.png` "Mover cita").
 *
 * Composes the shared `ActionDialog`: summary line (cliente · servicio), a
 * "De → A" pair of cards (destination emphasised with the gold border), an
 * optional therapist-reassignment row, the advisory overlap hint and a
 * `role="alert"` domain-error block. On a domain failure after Confirm the dialog
 * stays OPEN with the (already-localized) `errorMessage` (Analyst OQ-A10 / E-A4).
 *
 * Each card shows date and time on two visual lines (aria-hidden) and exposes a
 * single "fecha · hora" phrase to assistive tech, so the reading stays one unit.
 *
 * All display strings are passed pre-formatted by the parent so the summary is a
 * self-contained snapshot (Analyst §3 / E-A8). Public API unchanged.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import {
  StyledRescheduleMove,
  StyledRescheduleSlots,
  StyledRescheduleSlot,
  StyledRescheduleSlotLabel,
  StyledRescheduleSlotDate,
  StyledRescheduleSlotTime,
  StyledRescheduleArrow,
  StyledRescheduleReassign,
  StyledRescheduleLabel,
  StyledRescheduleReassignValue,
  StyledRescheduleReassignBadge,
  StyledRescheduleHint,
  StyledRescheduleError,
} from './AgendaRescheduleDialog.styles';

export interface IAgendaRescheduleDialogProps {
  readonly open: boolean;
  /** Client display name (may be '—'). */
  readonly clientName: string;
  /** Service display name. */
  readonly serviceName: string;
  /** Origin day label (e.g. "Lun 12") — captured at drop time. */
  readonly fromDate: string;
  readonly fromTime: string;
  /** Destination day label + snapped start time. */
  readonly toDate: string;
  readonly toTime: string;
  /**
   * Origin therapist display name. Day view only — when both `fromTherapist` and
   * `toTherapist` are present AND differ, a reassignment row is shown below the
   * From/To cards. Absent (week view) → no therapist row.
   */
  readonly fromTherapist?: string;
  /** Destination therapist display name (see `fromTherapist`). */
  readonly toTherapist?: string;
  /** Advisory only: a client-detected visual overlap in the target column. */
  readonly showOverlapHint: boolean;
  readonly submitting: boolean;
  /** Localized domain-error message shown in `role="alert"`; undefined = none. */
  readonly errorMessage?: string;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}

const IconArrowRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

export const AgendaRescheduleDialog = ({
  open,
  clientName,
  serviceName,
  fromDate,
  fromTime,
  toDate,
  toTime,
  fromTherapist,
  toTherapist,
  showOverlapHint,
  submitting,
  errorMessage,
  onConfirm,
  onClose,
}: IAgendaRescheduleDialogProps): React.ReactElement => {
  const { t } = useTranslation('agenda');

  // Show the reassignment fact only when the drag actually crossed therapist
  // columns. Both names must be present and different (week view passes neither).
  const isReassignment =
    fromTherapist !== undefined && toTherapist !== undefined && fromTherapist !== toTherapist;

  return (
    <ActionDialog
      open={open}
      onClose={onClose}
      tone="move"
      icon={<IconArrowRight />}
      title={t('reschedule.title')}
      description={t('reschedule.summary', { cliente: clientName, servicio: serviceName })}
    >
      <StyledRescheduleMove>
        <StyledRescheduleSlots>
          <StyledRescheduleSlot $target={false}>
            <StyledRescheduleSlotLabel>{t('reschedule.fromLabel')}</StyledRescheduleSlotLabel>
            <StyledRescheduleSlotDate aria-hidden="true">{fromDate}</StyledRescheduleSlotDate>
            <StyledRescheduleSlotTime aria-hidden="true">{fromTime}</StyledRescheduleSlotTime>
            <VisuallyHidden>
              {t('reschedule.fromValue', { fecha: fromDate, hora: fromTime })}
            </VisuallyHidden>
          </StyledRescheduleSlot>

          <StyledRescheduleArrow aria-hidden="true">
            <IconArrowRight />
          </StyledRescheduleArrow>

          <StyledRescheduleSlot $target>
            <StyledRescheduleSlotLabel>{t('reschedule.toLabel')}</StyledRescheduleSlotLabel>
            <StyledRescheduleSlotDate aria-hidden="true">{toDate}</StyledRescheduleSlotDate>
            <StyledRescheduleSlotTime aria-hidden="true">{toTime}</StyledRescheduleSlotTime>
            <VisuallyHidden>
              {t('reschedule.toValue', { fecha: toDate, hora: toTime })}
            </VisuallyHidden>
          </StyledRescheduleSlot>
        </StyledRescheduleSlots>

        {isReassignment && (
          <StyledRescheduleReassign>
            <StyledRescheduleLabel>{t('reschedule.therapistLabel')}</StyledRescheduleLabel>
            <StyledRescheduleReassignValue>
              {fromTherapist} → {toTherapist}
            </StyledRescheduleReassignValue>
            <StyledRescheduleReassignBadge>
              {t('reschedule.reassignBadge')}
            </StyledRescheduleReassignBadge>
          </StyledRescheduleReassign>
        )}
      </StyledRescheduleMove>

      {showOverlapHint && (
        <StyledRescheduleHint>{t('reschedule.overlapHint')}</StyledRescheduleHint>
      )}

      {errorMessage !== undefined && (
        <StyledRescheduleError role="alert">{errorMessage}</StyledRescheduleError>
      )}

      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={onClose} disabled={submitting}>
          {t('reschedule.cancel')}
        </ActionDialog.Button>
        <ActionDialog.Button tone="primary" onClick={onConfirm} loading={submitting}>
          {t('reschedule.confirm')}
        </ActionDialog.Button>
      </ActionDialog.Actions>
    </ActionDialog>
  );
};
