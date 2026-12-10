/**
 * DeactivateClienteDialog — "Eliminar cliente" (redesign Fase 3, `modales.png`).
 *
 * Composes the shared `ActionDialog` (danger tone: clay icon bubble, display
 * title, pill actions, bottom sheet on phones). Logic is unchanged: the future
 * citas are counted with `countFutureCitas` and the soft-delete runs
 * `deactivateWithCancellation` (both through `useDeactivateCliente`).
 *
 * The first upcoming cita line ("Hoy 11:30 · Masaje …") is read from
 * `useClienteDetalle` (same query key the detail panel already caches —
 * `findEnrichedByCliente(…, { onlyFuture: true, limit: 1 })`). That read only
 * covers `pendiente | confirmada | sin_asignar`, while the count also includes `en_curso`;
 * when no such cita comes back the line is simply omitted.
 *
 * Dismissal: ✕, Cancelar or Escape (not while the delete is running);
 * backdrop clicks never close it (house CRUD convention).
 */
import { useTranslation } from 'react-i18next';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { useToast } from '@infra/components/ui/common/Toast';
import { useDeactivateCliente } from '@infra/hooks/useDeactivateCliente';
import { useClienteDetalle } from '@infra/hooks/useClienteDetalle';
import type { TClienteId } from '@domain/types';
import * as S from './DeactivateClienteDialog.styles';

export interface IDeactivateClienteDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly clienteId: TClienteId | null;
  readonly clienteName: string;
  readonly onSuccess: () => void;
}

const IcoWarning = (): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export const DeactivateClienteDialog = ({
  open,
  onClose,
  clienteId,
  clienteName,
  onSuccess,
}: IDeactivateClienteDialogProps): React.ReactElement => {
  const { t, i18n } = useTranslation('clientes');
  const { warning: toastWarning } = useToast();
  const {
    futureCitasCount,
    isCountLoading,
    isCountError,
    deactivate,
    isPending,
    isError,
    error,
    reset,
  } = useDeactivateCliente(open ? clienteId : null);
  const { detalle } = useClienteDetalle(open ? clienteId : null);

  // ── Derived ─────────────────────────────────────────────────────────────────

  const count = futureCitasCount ?? 0;
  const hasWarning = count > 0;
  const isReady = !isCountLoading && !isCountError && futureCitasCount !== null;
  const question =
    clienteName.trim() !== ''
      ? t('delete.question', { name: clienteName })
      : t('delete.questionFallback');

  const nextCita = hasWarning ? (detalle?.proximaCita ?? null) : null;
  const nextCitaLabel = (() => {
    if (nextCita === null) return null;
    const start = nextCita.fechaHoraInicio;
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const day = isSameLocalDay(start, now)
      ? t('delete.today')
      : isSameLocalDay(start, tomorrow)
        ? t('delete.tomorrow')
        : new Intl.DateTimeFormat(i18n.language, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          }).format(start);
    const time = new Intl.DateTimeFormat(i18n.language, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(start);
    return t('delete.nextCita', { day, time, servicio: nextCita.servicioNombre });
  })();

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleClose = () => {
    if (isPending) return;
    reset();
    onClose();
  };

  const handleConfirm = () => {
    deactivate()
      .then(() => {
        toastWarning(t('toast.deleted'));
        onSuccess();
        reset();
        onClose();
      })
      .catch(() => {
        // surfaced through `isError` / `error` in the body banner
      });
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <ActionDialog
      open={open}
      onClose={handleClose}
      tone="danger"
      icon={<IcoWarning />}
      title={t('delete.title')}
      description={question}
      closeOnEscape={!isPending}
      closeOnBackdropClick={false}
    >
      <div aria-live="polite" aria-atomic="true">
        {isCountLoading && (
          <S.StyledLoadingRow>
            <VisuallyHidden>{t('delete.loading')}</VisuallyHidden>
            <S.StyledSkeletonBlock aria-hidden="true" />
            <S.StyledSkeletonBlock aria-hidden="true" $w="60%" />
          </S.StyledLoadingRow>
        )}

        {isCountError && !isCountLoading && (
          <S.StyledErrorBanner role="alert">{t('delete.countError')}</S.StyledErrorBanner>
        )}

        {isReady && hasWarning && (
          <S.StyledCitasWarning>
            <IcoWarning />
            <S.StyledCitasWarningText>
              {t('delete.citasWarning', { count })}
            </S.StyledCitasWarningText>
            {nextCitaLabel !== null && <S.StyledNextCita>{nextCitaLabel}</S.StyledNextCita>}
          </S.StyledCitasWarning>
        )}
      </div>

      {isReady && <S.StyledHint>{t('delete.reactivateHint')}</S.StyledHint>}

      {isError && error !== null && (
        <S.StyledErrorBanner role="alert">{error.message}</S.StyledErrorBanner>
      )}

      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={handleClose} disabled={isPending}>
          {t('delete.cancel')}
        </ActionDialog.Button>
        {isReady && (
          <ActionDialog.Button
            tone="danger"
            onClick={handleConfirm}
            loading={isPending}
            loadingText={t('delete.confirming')}
          >
            {t('delete.confirm')}
          </ActionDialog.Button>
        )}
      </ActionDialog.Actions>
    </ActionDialog>
  );
};
