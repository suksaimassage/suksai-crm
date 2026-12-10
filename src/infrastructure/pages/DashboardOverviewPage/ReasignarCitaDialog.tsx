/**
 * ReasignarCitaDialog.tsx
 *
 * Picks another masajista of the centre for a pending cita and calls
 * `useReassignCita`. The therapist list comes from `useCentroMasajistas` (the
 * same source the agenda's CitaModal picker uses). The full domain rule set
 * runs on reschedule, so a rule violation surfaces its message in the toast.
 */

import { useId, useState } from 'react';
import type { ReactElement } from 'react';
import type { TCentroId, TUserId } from '@domain/types';
import type { IDashboardCitaView } from '@infra/hooks/useDashboardData';
import { useCentroMasajistas } from '@infra/hooks/useCentroMasajistas';
import { useReassignCita } from '@infra/hooks/useReassignCita';
import { Modal } from '@infra/components/ui/common/Modal';
import { Button } from '@infra/components/ui/common/Button';
import { RadioGroup } from '@infra/components/ui/common/Radio';
import { Spinner } from '@infra/components/ui/common/Spinner';
import { useToast } from '@infra/components/ui/common/Toast';
import { DashboardPanel } from './DashboardPanel';
import { useOverviewFormat } from './useOverviewFormat';
import { StyledDialogIntro } from './PorConfirmarPanel.styles';

interface IReasignarCitaDialogProps {
  /** Cita being reassigned; null keeps the dialog closed. */
  readonly cita: IDashboardCitaView | null;
  readonly whenLabel: string;
  readonly centroId: TCentroId;
  readonly onClose: () => void;
}

export const ReasignarCitaDialog = ({
  cita,
  whenLabel,
  centroId,
  onClose,
}: IReasignarCitaDialogProps): ReactElement => {
  const { t } = useOverviewFormat();
  const dialogId = useId();
  const { success: toastSuccess, error: toastError } = useToast();
  const { masajistas, isLoading, isError } = useCentroMasajistas(cita === null ? null : centroId);
  const reassign = useReassignCita();
  // `null` = the user has not picked yet → the current therapist stays checked.
  const [picked, setPicked] = useState<TUserId | null>(null);

  const selected = picked ?? cita?.usuarioId ?? null;
  const canSubmit = cita !== null && selected !== null && selected !== cita.usuarioId;

  const close = (): void => {
    setPicked(null);
    reassign.reset();
    onClose();
  };

  const handleSubmit = (): void => {
    if (cita === null || selected === null) return;
    reassign.mutate(
      { citaId: cita.id, usuarioId: selected },
      {
        onSuccess: () => {
          toastSuccess(t('overview.pending.toast.reassigned'));
          close();
        },
        onError: (err) => {
          toastError(t('overview.pending.toast.reassignError'), {
            description: err.message,
          });
        },
      },
    );
  };

  const options = masajistas.map((m) => ({
    value: String(m.id),
    label: `${m.nombre} ${m.apellidos}`.trim(),
    description: m.id === cita?.usuarioId ? t('overview.pending.dialog.current') : undefined,
  }));

  const renderBody = (): ReactElement => {
    if (isError) {
      return <DashboardPanel.Message kind="error" title={t('overview.pending.dialog.error')} />;
    }
    if (isLoading) {
      return <Spinner size="sm" label={t('overview.pending.dialog.loading')} />;
    }
    if (options.length === 0) {
      return <DashboardPanel.Message kind="empty" title={t('overview.pending.dialog.empty')} />;
    }
    return (
      <RadioGroup
        name={`${dialogId}-therapist`}
        label={t('overview.pending.dialog.therapistsLabel')}
        options={options}
        value={selected !== null ? String(selected) : undefined}
        onChange={(value) => {
          setPicked(Number(value));
        }}
        variant="card"
        orientation="vertical"
        disabled={reassign.isPending}
      />
    );
  };

  const requestClose = (): void => {
    if (!reassign.isPending) close();
  };

  return (
    <Modal
      open={cita !== null}
      onClose={requestClose}
      id={dialogId}
      size="sm"
      position="center"
      // House standard for CRUD modals: only explicit buttons close them.
      closeOnBackdropClick={false}
      closeOnEscape={false}
    >
      <Modal.Header title={t('overview.pending.dialog.title')} onClose={requestClose} />
      <Modal.Body padding="lg">
        {cita !== null && (
          <StyledDialogIntro>
            {t('overview.pending.dialog.description', {
              cliente: cita.clienteNombre ?? t('overview.unknownCliente'),
              when: whenLabel,
            })}
          </StyledDialogIntro>
        )}
        {renderBody()}
      </Modal.Body>
      <Modal.Footer align="right">
        <Button variant="ghost" onClick={close} disabled={reassign.isPending}>
          {t('overview.pending.dialog.cancel')}
        </Button>
        <Button
          variant="solid"
          onClick={handleSubmit}
          disabled={!canSubmit || reassign.isPending}
          loading={reassign.isPending}
          loadingText={t('overview.pending.dialog.submitting')}
        >
          {t('overview.pending.dialog.submit')}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
