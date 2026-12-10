/**
 * ActionDialog — confirmation dialog of the agenda redesign (icon bubble +
 * display title + description + full-width pill actions).
 *
 * Component audit (Step 0): the common `Dialog` covers the behaviour but its
 * layout is fixed (centred icon in the body, small body-font title in a divided
 * header, ghost/solid buttons) and `common/` is read-only — so this composes the
 * common `Modal` directly (focus trap + focus return, scroll lock, Escape,
 * `role="dialog"` + `aria-modal` + `aria-labelledby`) and only owns the layout.
 *
 * @example
 * <ActionDialog open onClose={close} tone="danger" icon={<IcoAlert />} title="Cancelar cita">
 *   <ActionDialog.Actions>
 *     <ActionDialog.Button tone="secondary" onClick={close}>Volver</ActionDialog.Button>
 *     <ActionDialog.Button tone="danger" onClick={confirm}>Sí, cancelar</ActionDialog.Button>
 *   </ActionDialog.Actions>
 * </ActionDialog>
 */

import { Children, useId } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@infra/components/ui/common/Modal';
import { Spinner } from '@infra/components/ui/common/Spinner';
import * as S from './ActionDialog.styles';
import type { TActionButtonTone, TActionDialogTone } from './ActionDialog.styles';

export type { TActionButtonTone, TActionDialogTone };

export interface IActionDialogProps {
  readonly open: boolean;
  /** Any dismissal: ✕, Escape, backdrop (when enabled). */
  readonly onClose: () => void;
  readonly title: string;
  readonly description?: ReactNode;
  readonly icon: ReactNode;
  readonly tone?: TActionDialogTone;
  readonly closeOnEscape?: boolean;
  readonly closeOnBackdropClick?: boolean;
  readonly id?: string;
  readonly children?: ReactNode;
}

const ActionDialogRoot = ({
  open,
  onClose,
  title,
  description,
  icon,
  tone = 'neutral',
  closeOnEscape = true,
  closeOnBackdropClick = true,
  id,
  children,
}: IActionDialogProps): React.ReactElement => {
  const generatedId = useId();
  const dialogId = id ?? `action-dialog-${generatedId.replace(/:/g, '')}`;

  return (
    <S.StyledActionModal
      open={open}
      onClose={() => {
        onClose();
      }}
      size="sm"
      position="center"
      id={dialogId}
      closeOnEscape={closeOnEscape}
      closeOnBackdropClick={closeOnBackdropClick}
    >
      <Modal.Header showCloseButton onClose={onClose}>
        <S.StyledActionHead>
          <S.StyledActionIcon $tone={tone} aria-hidden="true">
            {icon}
          </S.StyledActionIcon>
          <S.StyledActionTitle id={`${dialogId}-title`}>{title}</S.StyledActionTitle>
        </S.StyledActionHead>
      </Modal.Header>
      <S.StyledActionBody>
        {description !== undefined && (
          <S.StyledActionDescription>{description}</S.StyledActionDescription>
        )}
        {children}
      </S.StyledActionBody>
    </S.StyledActionModal>
  );
};

interface IActionDialogActionsProps {
  readonly children: ReactNode;
}

/** Footer row: two actions split the width; a lone action sits on the right. */
const ActionDialogActions = ({ children }: IActionDialogActionsProps): React.ReactElement => {
  const count = Children.toArray(children).length;
  return <S.StyledActionFooter $single={count <= 1}>{children}</S.StyledActionFooter>;
};

interface IActionDialogButtonProps {
  readonly tone: TActionButtonTone;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  /** Shows a decorative spinner + `loadingText` (defaults to `common:loading`). */
  readonly loading?: boolean;
  readonly loadingText?: string;
  readonly children: ReactNode;
}

const ActionDialogButton = ({
  tone,
  onClick,
  disabled = false,
  loading = false,
  loadingText,
  children,
}: IActionDialogButtonProps): React.ReactElement => {
  const { t } = useTranslation('common');
  return (
    <S.StyledActionButton
      type="button"
      $tone={tone}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <>
          <span aria-hidden="true">
            <Spinner size="xs" tone="inherit" />
          </span>
          {loadingText ?? t('loading')}
        </>
      ) : (
        children
      )}
    </S.StyledActionButton>
  );
};

export const ActionDialog = Object.assign(ActionDialogRoot, {
  Actions: ActionDialogActions,
  Button: ActionDialogButton,
});
