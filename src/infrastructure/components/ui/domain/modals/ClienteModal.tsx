/**
 * ClienteModal — create / edit a client (redesign Fase 3 «Clientes», `modales.png`).
 *
 * - Header: gold eyebrow + display title + round ✕ (eyebrow hidden on the sheet).
 * - Body: Nombre* / Apellidos* (two columns ≥ md), Email, Teléfono (digits-only
 *   hint), Observaciones (≤ 1000, counter).
 * - Footer: create → "* Campos obligatorios" on the left; edit → optional
 *   "Eliminar cliente" (only when `onRequestDelete` is provided).
 * - ≤ md: bottom sheet with grabber, single-column fields, full-width actions.
 *
 * House CRUD convention: no Escape / backdrop dismissal — only ✕ or Cancelar,
 * and both ask for confirmation (ActionDialog) when the form has unsaved input
 * (same guard as AgendaCalendarOverlay).
 *
 * A11y: labels via FormField; aria-invalid + aria-describedby → error text;
 * focus lands on the first field on open and on the first invalid field after
 * a failed submit.
 */
import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@infra/components/ui/common/Modal';
import { Button } from '@infra/components/ui/common/Button';
import { FormField } from '@infra/components/ui/common/FormField';
import { Input } from '@infra/components/ui/common/Input';
import { Textarea } from '@infra/components/ui/common/Textarea';
import { Spinner } from '@infra/components/ui/common/Spinner';
import { useToast } from '@infra/components/ui/common/Toast';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { useCreateCliente } from '@infra/hooks/useCreateCliente';
import { useUpdateCliente } from '@infra/hooks/useUpdateCliente';
import { useClienteById } from '@infra/hooks/useClienteById';
import {
  CLIENTE_OBSERVACIONES_MAX,
  clienteCreateSchema,
  clienteUpdateSchema,
} from '@app/schemas/cliente.schema';
import type { ICliente } from '@domain/models';
import type { TClienteId } from '@domain/types';
import * as S from './ClienteModal.styles';

// ── Types ─────────────────────────────────────────────────────────────────────

type TModalAction = 'created' | 'updated';

export interface IClienteModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** `cliente` is the saved row — present on create so a host can select it. */
  readonly onSuccess: (action: TModalAction, cliente?: ICliente) => void;
  readonly mode: 'create' | 'edit';
  readonly clienteId?: TClienteId;
  /**
   * Edit mode only. When provided, the footer shows "Eliminar cliente"; clicking
   * it calls this callback and nothing else — the modal does NOT close itself
   * nor open the delete dialog. The page decides (expected: close this modal and
   * open `DeactivateClienteDialog` for the same client). Unsaved edits are not
   * guarded here: deleting the client supersedes them.
   */
  readonly onRequestDelete?: () => void;
  /**
   * Create mode only. Pre-fills the form (e.g. with the text typed in the
   * CitaModal client search). Edit mode always uses the loaded client.
   */
  readonly initialValues?: IClienteModalInitialValues;
}

export interface IClienteModalInitialValues {
  readonly nombre?: string;
  readonly apellidos?: string;
  readonly telefono?: string;
}

type TFieldName = 'nombre' | 'apellidos' | 'email' | 'telefono' | 'observaciones';

type TFieldErrors = Partial<Record<TFieldName, string>>;

type TFormState =
  | { readonly status: 'success'; readonly action: TModalAction; readonly cliente?: ICliente }
  | { readonly status: 'error'; readonly message?: string; readonly fieldErrors?: TFieldErrors }
  | null;

const MODAL_ID = 'cliente-modal';
const FORM_ID = 'cliente-form';
const FIELD_NAMES: readonly TFieldName[] = [
  'nombre',
  'apellidos',
  'email',
  'telefono',
  'observaciones',
];

const fieldId = (field: TFieldName): string => `cliente-${field}`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function isFieldName(value: unknown): value is TFieldName {
  return typeof value === 'string' && (FIELD_NAMES as readonly string[]).includes(value);
}

/** First issue per field; messages are i18n keys (see cliente.schema.ts). */
function buildFieldErrors(error: {
  readonly issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[];
}): TFieldErrors {
  const fieldErrors: Partial<Record<TFieldName, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path.at(0);
    if (!isFieldName(field) || field in fieldErrors) continue;
    fieldErrors[field] = issue.message;
  }
  return fieldErrors;
}

function readField(formData: FormData, name: TFieldName): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

// ── Icons (decorative) ────────────────────────────────────────────────────────

const IcoClose = (): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const IcoMail = (): React.ReactElement => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M3.5 6.5l8.5 6 8.5-6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

const IcoPhone = (): React.ReactElement => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 4h3.5l1.5 4-2 1.5a11 11 0 005.5 5.5l1.5-2 4 1.5V18a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

const IcoPencil = (): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// ── Component ─────────────────────────────────────────────────────────────────

export const ClienteModal = ({
  open,
  onClose,
  onSuccess,
  mode,
  clienteId,
  onRequestDelete,
  initialValues,
}: IClienteModalProps): React.ReactElement => {
  const { t } = useTranslation('clientes');
  const { success: toastSuccess } = useToast();

  const createMutation = useCreateCliente();
  const updateMutation = useUpdateCliente();

  const { data: initialData, isLoading: isLoadingData } = useClienteById(
    mode === 'edit' ? clienteId : undefined,
  );

  const formRef = useRef<HTMLFormElement>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  // Uncontrolled inputs read `defaultValue` only on mount, so in edit mode the
  // fields render once the client has loaded (never with empty defaults).
  const isFormReady = mode === 'create' || initialData !== null;

  const formAction = async (_prev: TFormState, formData: FormData): Promise<TFormState> => {
    const raw = {
      nombre: readField(formData, 'nombre'),
      apellidos: readField(formData, 'apellidos'),
      email: readField(formData, 'email'),
      telefono: readField(formData, 'telefono'),
      observaciones: readField(formData, 'observaciones'),
    };

    try {
      if (mode === 'create') {
        const parsed = clienteCreateSchema.safeParse(raw);
        if (!parsed.success)
          return { status: 'error', fieldErrors: buildFieldErrors(parsed.error) };
        const created = await createMutation.mutateAsync({
          nombre: parsed.data.nombre,
          apellidos: parsed.data.apellidos,
          email: parsed.data.email === '' ? undefined : parsed.data.email,
          telefono: parsed.data.telefono ?? '',
          observaciones: parsed.data.observaciones === '' ? undefined : parsed.data.observaciones,
        });
        return { status: 'success', action: 'created', cliente: created };
      }

      if (clienteId === undefined) return { status: 'error', message: t('modal.genericError') };
      const parsed = clienteUpdateSchema.safeParse(raw);
      if (!parsed.success) return { status: 'error', fieldErrors: buildFieldErrors(parsed.error) };
      // Empty strings are sent on purpose so clearing an optional field persists
      // (the adapter maps telefono '' → null).
      await updateMutation.mutateAsync({
        id: clienteId,
        dto: {
          nombre: parsed.data.nombre,
          apellidos: parsed.data.apellidos,
          email: parsed.data.email ?? '',
          telefono: parsed.data.telefono ?? '',
          observaciones: parsed.data.observaciones ?? '',
        },
      });
      return { status: 'success', action: 'updated' };
    } catch (err) {
      return {
        status: 'error',
        message: err instanceof Error && err.message !== '' ? err.message : t('modal.genericError'),
      };
    }
  };

  const [state, dispatch, isPending] = useActionState<TFormState, FormData>(formAction, null);

  // Success — toast, notify parent, close.
  useEffect(() => {
    if (state?.status === 'success') {
      toastSuccess(t(state.action === 'created' ? 'toast.created' : 'toast.updated'));
      onClose();
      onSuccess(state.action, state.cliente);
    }
  }, [state, onSuccess, onClose, toastSuccess, t]);

  // Focus the first field once the form is mounted. This effect runs after the
  // Modal's focus trap (child effects first), so it overrides its "first
  // focusable" (= ✕) default.
  useEffect(() => {
    if (!open || !isFormReady) return;
    document.getElementById(fieldId('nombre'))?.focus();
  }, [open, isFormReady]);

  // After a failed submit, move focus to the first invalid field (DOM order).
  useEffect(() => {
    if (state?.status !== 'error' || state.fieldErrors === undefined) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const requestClose = () => {
    if (isPending) return;
    if (isDirty) {
      setIsDiscardOpen(true);
      return;
    }
    onClose();
  };

  const confirmDiscard = () => {
    setIsDiscardOpen(false);
    onClose();
  };

  const keepEditing = () => {
    setIsDiscardOpen(false);
  };

  // `onSubmit` + `startTransition` instead of `<form action>`: React 19 resets
  // uncontrolled fields after a form action completes, which would wipe the
  // user's input whenever validation fails.
  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => {
      dispatch(formData);
    });
  };

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  // ── Derived ─────────────────────────────────────────────────────────────────

  const fieldErrors: TFieldErrors = state?.status === 'error' ? (state.fieldErrors ?? {}) : {};
  const errorText = (field: TFieldName): string | undefined => {
    const key = fieldErrors[field];
    return key === undefined ? undefined : t(key);
  };
  const formMessage = state?.status === 'error' ? state.message : undefined;

  const isCreate = mode === 'create';
  const title = isCreate ? t('modal.create.title') : t('modal.edit.title');
  const eyebrow = isCreate ? t('modal.eyebrow.create') : t('modal.eyebrow.edit');
  const submitLabel = isCreate ? t('modal.submit.create') : t('modal.submit.edit');
  const fieldsDisabled = isPending;
  const optionalLabel = (label: string): React.ReactElement => (
    <>
      {label}
      <S.StyledOptionalHint>{t('modal.optional')}</S.StyledOptionalHint>
    </>
  );

  // ── Body ────────────────────────────────────────────────────────────────────

  const renderBody = (): React.ReactElement => {
    if (mode === 'edit' && isLoadingData) {
      return (
        <S.StyledLoading role="status" aria-live="polite">
          <span aria-hidden="true">
            <Spinner size="sm" />
          </span>
          {t('modal.loading')}
        </S.StyledLoading>
      );
    }

    // Load failed (isError) or the client no longer exists (data === null).
    if (!isFormReady) {
      return <S.StyledFormBanner role="alert">{t('modal.loadError')}</S.StyledFormBanner>;
    }

    return (
      <form
        id={FORM_ID}
        ref={formRef}
        onSubmit={handleSubmit}
        aria-busy={isPending}
        noValidate
        onChange={markDirty}
      >
        <S.StyledFormGrid>
          {formMessage !== undefined && (
            <S.StyledFormBanner role="alert">{formMessage}</S.StyledFormBanner>
          )}

          <S.StyledFormRow>
            <FormField
              id={fieldId('nombre')}
              label={t('form.nombre.label')}
              required
              requiredAriaSuffix={t('modal.required')}
              errorText={errorText('nombre')}
            >
              {(ctrl) => (
                <Input
                  {...ctrl}
                  name="nombre"
                  autoComplete="given-name"
                  placeholder={t('form.nombre.placeholder')}
                  defaultValue={initialData?.nombre ?? initialValues?.nombre ?? ''}
                  disabled={fieldsDisabled}
                  hasError={fieldErrors.nombre !== undefined}
                />
              )}
            </FormField>

            <FormField
              id={fieldId('apellidos')}
              label={t('form.apellidos.label')}
              required
              requiredAriaSuffix={t('modal.required')}
              errorText={errorText('apellidos')}
            >
              {(ctrl) => (
                <Input
                  {...ctrl}
                  name="apellidos"
                  autoComplete="family-name"
                  placeholder={t('form.apellidos.placeholder')}
                  defaultValue={initialData?.apellidos ?? initialValues?.apellidos ?? ''}
                  disabled={fieldsDisabled}
                  hasError={fieldErrors.apellidos !== undefined}
                />
              )}
            </FormField>
          </S.StyledFormRow>

          <FormField
            id={fieldId('email')}
            label={optionalLabel(t('form.email.label'))}
            errorText={errorText('email')}
          >
            {(ctrl) => (
              <Input
                {...ctrl}
                name="email"
                type="email"
                autoComplete="email"
                leadingSlot={<IcoMail />}
                placeholder={t('form.email.placeholder')}
                defaultValue={initialData?.email ?? ''}
                disabled={fieldsDisabled}
                hasError={fieldErrors.email !== undefined}
              />
            )}
          </FormField>

          <FormField
            id={fieldId('telefono')}
            label={optionalLabel(t('form.telefono.label'))}
            helperText={t('modal.telefonoHint')}
            errorText={errorText('telefono')}
          >
            {(ctrl) => (
              <Input
                {...ctrl}
                name="telefono"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                leadingSlot={<IcoPhone />}
                placeholder={t('form.telefono.placeholder')}
                defaultValue={initialData?.telefono ?? initialValues?.telefono ?? ''}
                disabled={fieldsDisabled}
                hasError={fieldErrors.telefono !== undefined}
              />
            )}
          </FormField>

          <FormField
            id={fieldId('observaciones')}
            label={optionalLabel(t('form.observaciones.label'))}
            errorText={errorText('observaciones')}
          >
            {(ctrl) => (
              <Textarea
                {...ctrl}
                // The Textarea's own counter id is overridden by the spread
                // above, so both references are composed here.
                aria-describedby={[ctrl['aria-describedby'], `${fieldId('observaciones')}-counter`]
                  .filter(Boolean)
                  .join(' ')}
                name="observaciones"
                placeholder={t('form.observaciones.placeholder')}
                defaultValue={initialData?.observaciones ?? ''}
                disabled={fieldsDisabled}
                hasError={fieldErrors.observaciones !== undefined}
                maxLength={CLIENTE_OBSERVACIONES_MAX}
                showCounter
                rows={4}
              />
            )}
          </FormField>
        </S.StyledFormGrid>
      </form>
    );
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <S.StyledClienteModal
        open={open}
        onClose={requestClose}
        id={MODAL_ID}
        size="md"
        position="center"
        closeOnBackdropClick={false}
        closeOnEscape={false}
      >
        <Modal.Header showCloseButton={false}>
          <S.StyledSheetGrabber aria-hidden="true" />
          <S.StyledHeaderRow>
            <S.StyledHeaderMain>
              <S.StyledEyebrow>{eyebrow}</S.StyledEyebrow>
              <S.StyledTitle id={`${MODAL_ID}-title`}>{title}</S.StyledTitle>
            </S.StyledHeaderMain>
            <S.StyledRoundClose
              type="button"
              onClick={requestClose}
              disabled={isPending}
              aria-label={t('modal.close')}
            >
              <IcoClose />
            </S.StyledRoundClose>
          </S.StyledHeaderRow>
        </Modal.Header>

        <Modal.Body padding="md" scrollable>
          {renderBody()}
        </Modal.Body>

        <Modal.Footer align="between">
          <S.StyledFooterLeft>
            {isCreate && (
              <S.StyledRequiredNote>
                <S.StyledRequiredMark aria-hidden="true">*</S.StyledRequiredMark>
                {t('modal.requiredNote')}
              </S.StyledRequiredNote>
            )}
            {!isCreate && onRequestDelete !== undefined && isFormReady && (
              <Button
                variant="outlined"
                color="error"
                shape="pill"
                type="button"
                disabled={isPending}
                onClick={onRequestDelete}
              >
                {t('modal.delete.label')}
              </Button>
            )}
          </S.StyledFooterLeft>
          <S.StyledFooterRight>
            <Button
              variant="outlined"
              color="neutral"
              shape="pill"
              type="button"
              disabled={isPending}
              onClick={requestClose}
            >
              {t('modal.cancel')}
            </Button>
            <Button
              variant="solid"
              color="primary"
              shape="pill"
              type="submit"
              form={FORM_ID}
              loading={isPending}
              disabled={isPending || !isFormReady}
            >
              {submitLabel}
            </Button>
          </S.StyledFooterRight>
        </Modal.Footer>
      </S.StyledClienteModal>

      {isDiscardOpen && (
        <ActionDialog
          open
          onClose={keepEditing}
          tone="edit"
          icon={<IcoPencil />}
          title={t('modal.discard.title')}
          description={t('modal.discard.message')}
          closeOnBackdropClick={false}
        >
          <ActionDialog.Actions>
            <ActionDialog.Button tone="secondary" onClick={keepEditing}>
              {t('modal.discard.keep')}
            </ActionDialog.Button>
            <ActionDialog.Button tone="danger" onClick={confirmDiscard}>
              {t('modal.discard.confirm')}
            </ActionDialog.Button>
          </ActionDialog.Actions>
        </ActionDialog>
      )}
    </>
  );
};
