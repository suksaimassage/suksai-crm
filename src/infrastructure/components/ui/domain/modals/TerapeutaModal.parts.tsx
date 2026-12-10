/**
 * TerapeutaModal.parts — presentational pieces of `TerapeutaModal`
 * (redesign Fase 5 «Terapeutas», `modal-terapeuta.png`):
 *
 *   - decorative icons (person, mail, phone, calendar)
 *   - TerapeutaStatusDialog  «Desactivar» / «Reactivar terapeuta» confirmation
 *   - TerapeutaGuardDialog   «Tiene citas activas» (+ «Ver en agenda»)
 *
 * Component audit (Step 0): the common `Dialog` / `DeleteGuardDialog` have a
 * fixed layout (centred icon, ghost buttons, no avatar row) and `common/` is
 * read-only, so both dialogs compose `shared/ActionDialog` — the confirmation
 * surface already used by the Agenda and Masajes redesigns.
 */
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { IcoWarning } from './ServicioModal.parts';
import * as S from './TerapeutaModal.styles';

// ── Icons (decorative) ────────────────────────────────────────────────────────

export const IcoPerson = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M5.5 19.5c.9-3.2 3.4-5 6.5-5s5.6 1.8 6.5 5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const IcoMail = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3.5" y="5.5" width="17" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

export const IcoPhone = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M6.6 4h2.6l1.4 3.6-1.8 1.2a10.5 10.5 0 006.4 6.4l1.2-1.8 3.6 1.4v2.6a1.6 1.6 0 01-1.7 1.6A15.5 15.5 0 015 5.7 1.6 1.6 0 016.6 4z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

const IcoCalendar = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="4" y="5.5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M4 10h16M8.5 3.5v4M15.5 3.5v4"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

// ── Desactivar / Reactivar ────────────────────────────────────────────────────

interface ITerapeutaStatusDialogProps {
  readonly open: boolean;
  readonly kind: 'deactivate' | 'reactivate';
  readonly nombre: string;
  readonly loading: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
}

export const TerapeutaStatusDialog = ({
  open,
  kind,
  nombre,
  loading,
  onClose,
  onConfirm,
}: ITerapeutaStatusDialogProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const keyBase = kind === 'deactivate' ? 'modal.delete' : 'modal.reactivate';

  return (
    <ActionDialog
      open={open}
      // Every dismissal is a cancel — never change the status on close.
      onClose={onClose}
      tone={kind === 'deactivate' ? 'danger' : 'edit'}
      icon={<IcoWarning />}
      title={t(`${keyBase}.confirmTitle`)}
      description={t(`${keyBase}.confirmMessage`, { nombre })}
      closeOnBackdropClick={false}
    >
      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={onClose} disabled={loading}>
          {t('modal.cancel')}
        </ActionDialog.Button>
        <ActionDialog.Button
          tone={kind === 'deactivate' ? 'danger' : 'primary'}
          onClick={onConfirm}
          loading={loading}
        >
          {t(`${keyBase}.confirmCta`)}
        </ActionDialog.Button>
      </ActionDialog.Actions>
    </ActionDialog>
  );
};

// ── Aviso · citas activas ─────────────────────────────────────────────────────

interface ITerapeutaGuardDialogProps {
  readonly open: boolean;
  readonly count: number;
  readonly nombreCompleto: string;
  readonly initials: string;
  readonly onClose: () => void;
  readonly onViewAgenda: () => void;
}

export const TerapeutaGuardDialog = ({
  open,
  count,
  nombreCompleto,
  initials,
  onClose,
  onViewAgenda,
}: ITerapeutaGuardDialogProps): ReactElement => {
  const { t } = useTranslation('terapeutas');

  return (
    <ActionDialog
      open={open}
      onClose={onClose}
      tone="edit"
      icon={<IcoCalendar />}
      title={t('guard.title')}
      description={t('guard.description', { count })}
      closeOnBackdropClick={false}
    >
      <S.StyledGuardRow>
        <S.StyledInitials $size="sm" aria-hidden="true">
          {initials}
        </S.StyledInitials>
        <S.StyledGuardName>{nombreCompleto}</S.StyledGuardName>
        <S.StyledGuardCount>{t('guard.citasCount', { count })}</S.StyledGuardCount>
      </S.StyledGuardRow>
      <ActionDialog.Actions>
        <ActionDialog.Button tone="secondary" onClick={onClose}>
          {t('modal.cancel')}
        </ActionDialog.Button>
        <ActionDialog.Button tone="primary" onClick={onViewAgenda}>
          {t('guard.viewAgenda')}
        </ActionDialog.Button>
      </ActionDialog.Actions>
    </ActionDialog>
  );
};
