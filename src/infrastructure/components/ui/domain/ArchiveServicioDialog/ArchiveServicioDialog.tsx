/**
 * ArchiveServicioDialog — «Eliminar servicio» (redesign «Masajes», `modales.png`).
 *
 * Composes the shared `ActionDialog` (danger tone: clay icon bubble, display
 * title, pill actions, bottom sheet on phones). «Eliminar» is a recoverable
 * soft-delete: `useArchivarServicio` sets estado = 'archivado', so the copy says
 * the service leaves the carta and can be restored from «Archivados» — never
 * «no se puede deshacer».
 *
 * Used from `ServicioModal` (edit footer) and from the catalogue card «…» menu.
 *
 * Dismissal: ✕, Cancelar or Escape (not while the request is running); backdrop
 * clicks never close it (house CRUD convention). On success it shows a toast,
 * calls `onArchived` and then `onClose`.
 */
import { useTranslation } from 'react-i18next';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { useToast } from '@infra/components/ui/common/Toast';
import { useArchivarServicio } from '@infra/hooks/useServicioEstado';
import { useTipoServicios } from '@infra/hooks/useTipoServicios';
import { deriveServicioCode, precioFinalServicio } from '@infra/utils/rituales.stats';
import {
  formatEuros,
  servicioCategoryTone,
} from '@infra/components/ui/domain/modals/servicio.presentation';
import { IcoServicio, IcoWarning } from '@infra/components/ui/domain/modals/ServicioModal.parts';
import type { IServicio } from '@domain/models';
import * as S from './ArchiveServicioDialog.styles';

export interface IArchiveServicioDialogProps {
  readonly open: boolean;
  readonly servicio: IServicio | null;
  readonly onClose: () => void;
  readonly onArchived?: () => void;
}

export const ArchiveServicioDialog = ({
  open,
  servicio,
  onClose,
  onArchived,
}: IArchiveServicioDialogProps): React.ReactElement => {
  const { t, i18n } = useTranslation('rituales');
  const { success: toastSuccess } = useToast();
  const { tipoServicios } = useTipoServicios();
  const archivar = useArchivarServicio();
  const isPending = archivar.isPending;

  // ── Derived ─────────────────────────────────────────────────────────────────

  const tipo =
    servicio !== null
      ? (tipoServicios.find((candidate) => candidate.id === servicio.tipoServicioId) ?? null)
      : null;
  const tone = servicioCategoryTone(servicio?.tipoServicioId ?? null, tipoServicios);
  const nombre = servicio?.nombre.trim() ?? '';
  const question =
    nombre !== '' ? t('archive.question', { nombre }) : t('archive.questionFallback');
  const summary =
    servicio !== null
      ? t('archive.summary', {
          code: deriveServicioCode(tipo?.nombre ?? '', servicio.id),
          min: servicio.duracionMinutos,
          precio: formatEuros(precioFinalServicio(servicio), i18n.language),
        })
      : null;

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleClose = () => {
    if (isPending) return;
    archivar.reset();
    onClose();
  };

  const handleConfirm = () => {
    if (servicio === null) return;
    archivar
      .mutateAsync(servicio.id)
      .then(() => {
        toastSuccess(t('toast.deleted'));
        archivar.reset();
        onArchived?.();
        onClose();
      })
      .catch(() => {
        // surfaced through `archivar.isError` in the body banner
      });
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <ActionDialog
      open={open}
      onClose={handleClose}
      tone="danger"
      icon={<IcoWarning />}
      title={t('archive.title')}
      description={question}
      closeOnEscape={!isPending}
      closeOnBackdropClick={false}
    >
      {servicio !== null && (
        <S.StyledServicioCard>
          <S.StyledGlyph $tone={tone} aria-hidden="true">
            <IcoServicio />
          </S.StyledGlyph>
          <S.StyledCardText>
            <S.StyledCardName>{servicio.nombre}</S.StyledCardName>
            {summary !== null && <S.StyledCardMeta>{summary}</S.StyledCardMeta>}
          </S.StyledCardText>
        </S.StyledServicioCard>
      )}

      <S.StyledHint>{t('archive.hint')}</S.StyledHint>

      {archivar.isError && (
        <S.StyledErrorBanner role="alert">{t('archive.error')}</S.StyledErrorBanner>
      )}

      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={handleClose} disabled={isPending}>
          {t('archive.cancel')}
        </ActionDialog.Button>
        <ActionDialog.Button
          tone="danger"
          onClick={handleConfirm}
          disabled={servicio === null}
          loading={isPending}
          loadingText={t('archive.confirming')}
        >
          {t('archive.confirm')}
        </ActionDialog.Button>
      </ActionDialog.Actions>
    </ActionDialog>
  );
};
