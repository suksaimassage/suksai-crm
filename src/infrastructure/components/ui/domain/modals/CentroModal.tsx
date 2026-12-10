/**
 * CentroModal — create / edit a centro (redesign Fase 6, `modal-centro.png`).
 *
 * - Header: location icon (soft square on create, gold on edit), eyebrow
 *   («Red Suksai · N estudios» / the studio name), serif title, subtitle, ✕.
 * - Body: Nombre del centro*, Dirección (pin), Ciudad* + Código postal,
 *   Teléfono (phone) + Email (mail); edit adds the «Centro activo» switch card.
 * - Footer: Cancelar + «Crear centro» / «Guardar cambios»; edit adds
 *   «Eliminar centro» (outlined error) on the left.
 * - ≤ md: bottom sheet, one column (Ciudad + CP keep two), wide buttons.
 *
 * «Eliminar» is a soft delete (activo = false), reactivable from this modal.
 * It first checks the centro's active citas in the next 30 days
 * (`useCentroDeletion`): with citas → «No se puede eliminar»; without → the
 * confirmation. A failed check falls through to the confirmation (same as sala).
 *
 * House CRUD convention: Escape / backdrop never close it; ✕ and Cancelar ask
 * to discard when the form has unsaved input.
 */
import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@infra/components/ui/common/Modal';
import { Button } from '@infra/components/ui/common/Button';
import { FormField } from '@infra/components/ui/common/FormField';
import { Input } from '@infra/components/ui/common/Input';
import { Switch } from '@infra/components/ui/common/Switch';
import { useToast } from '@infra/components/ui/common/Toast';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { useCreateCentro } from '@infra/hooks/useCreateCentro';
import { useUpdateCentro } from '@infra/hooks/useUpdateCentro';
import { useCentroDeletion } from '@infra/hooks/useCentroDeletion';
import { centroCreateSchema, centroUpdateSchema } from '@app/schemas/centro.schema';
import type { TCentroId } from '@domain/types';
import type { ICentro } from '@domain/models';
import { IcoPencil } from './ServicioModal.parts';
import {
  EntityDeleteBlockedDialog,
  EntityDeleteConfirmDialog,
  IcoClose,
  IcoMail,
  IcoPhone,
  IcoPin,
} from './CentroSalaModal.parts';
import * as S from './CentroSalaModal.styles';

// ── Types ─────────────────────────────────────────────────────────────────────

type TModalAction = 'created' | 'updated' | 'deleted';

export interface ICentroModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onSuccess: (action: TModalAction) => void;
  readonly mode: 'create' | 'edit';
  readonly centroId?: TCentroId;
  readonly initialData?: ICentro;
  /**
   * Create mode: number of studios in the network, for the eyebrow
   * «Red Suksai · N estudios». Omitted → «Red Suksai».
   */
  readonly totalCentros?: number;
}

type TFieldName = 'nombre' | 'ciudad' | 'email';
type TFieldErrors = Partial<Record<TFieldName, string>>;

type TFormState =
  | { readonly status: 'success'; readonly action: 'created' | 'updated' }
  | { readonly status: 'error'; readonly message?: string; readonly fieldErrors?: TFieldErrors }
  | null;

const MODAL_ID = 'centro-modal';

/** i18n key per invalid field (the schema's own messages are not localised). */
const FIELD_ERROR_KEYS: Record<TFieldName, string> = {
  nombre: 'centros.validation.nombre.required',
  ciudad: 'centros.validation.ciudad.required',
  email: 'centros.validation.email.pattern',
};

const fieldId = (field: string): string => `${MODAL_ID}-${field}`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function isFieldName(value: unknown): value is TFieldName {
  return value === 'nombre' || value === 'ciudad' || value === 'email';
}

function buildFieldErrors(error: { issues: readonly { path: readonly PropertyKey[] }[] }) {
  const errors: TFieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (isFieldName(field) && errors[field] === undefined) {
      errors[field] = FIELD_ERROR_KEYS[field];
    }
  }
  return errors;
}

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function toOptional(value: string): string | undefined {
  return value !== '' ? value : undefined;
}

// ── Component ─────────────────────────────────────────────────────────────────

export const CentroModal = ({
  open,
  onClose,
  onSuccess,
  mode,
  centroId,
  initialData,
  totalCentros,
}: ICentroModalProps): React.ReactElement => {
  const { t } = useTranslation('dashboard');
  const { success: toastSuccess, error: toastError } = useToast();

  const isCreate = mode === 'create';
  const editId = centroId ?? initialData?.id;

  const [activoChecked, setActivoChecked] = useState(initialData?.activo ?? true);
  const [isDirty, setIsDirty] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  const nombreRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const createMutation = useCreateCentro();
  const updateMutation = useUpdateCentro();
  const deletion = useCentroDeletion();

  // ── Submit ──────────────────────────────────────────────────────────────────

  const formAction = async (_prev: TFormState, formData: FormData): Promise<TFormState> => {
    const raw = {
      nombre: readText(formData, 'nombre'),
      direccion: toOptional(readText(formData, 'direccion')),
      ciudad: readText(formData, 'ciudad'),
      codigoPostal: toOptional(readText(formData, 'codigoPostal')),
      telefono: toOptional(readText(formData, 'telefono')),
      email: toOptional(readText(formData, 'email')),
    };

    try {
      if (isCreate) {
        const parsed = centroCreateSchema.safeParse(raw);
        if (!parsed.success)
          return { status: 'error', fieldErrors: buildFieldErrors(parsed.error) };
        await createMutation.mutateAsync({
          nombre: parsed.data.nombre,
          direccion: parsed.data.direccion ?? '',
          ciudad: parsed.data.ciudad,
          codigoPostal: parsed.data.codigoPostal ?? '',
          telefono: parsed.data.telefono,
          email: parsed.data.email,
        });
        return { status: 'success', action: 'created' };
      }

      if (editId === undefined)
        return { status: 'error', message: t('centros.modal.genericError') };
      const parsed = centroUpdateSchema.safeParse({ ...raw, activo: activoChecked });
      if (!parsed.success) return { status: 'error', fieldErrors: buildFieldErrors(parsed.error) };
      await updateMutation.mutateAsync({
        id: editId,
        dto: {
          nombre: parsed.data.nombre,
          direccion: parsed.data.direccion,
          ciudad: parsed.data.ciudad,
          codigoPostal: parsed.data.codigoPostal,
          telefono: parsed.data.telefono,
          email: parsed.data.email,
          activo: parsed.data.activo,
        },
      });
      return { status: 'success', action: 'updated' };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error && err.message !== ''
            ? err.message
            : t('centros.modal.genericError'),
      };
    }
  };

  const [state, dispatch, isPending] = useActionState<TFormState, FormData>(formAction, null);

  useEffect(() => {
    if (state?.status === 'success') {
      toastSuccess(
        t(state.action === 'created' ? 'centros.toast.created' : 'centros.toast.updated'),
      );
      onSuccess(state.action);
      onClose();
    }
  }, [state, onSuccess, onClose, toastSuccess, t]);

  // Focus «Nombre» on open (overrides the Modal's "first focusable" = ✕).
  useEffect(() => {
    if (open) nombreRef.current?.focus();
  }, [open]);

  // After a failed validation, focus the first invalid control.
  useEffect(() => {
    if (state?.status !== 'error' || state.fieldErrors === undefined) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  // ── Derived ─────────────────────────────────────────────────────────────────

  const fieldErrors: TFieldErrors = state?.status === 'error' ? (state.fieldErrors ?? {}) : {};
  const errorText = (field: TFieldName): string | undefined => {
    const key = fieldErrors[field];
    return key === undefined ? undefined : t(key);
  };
  const formMessage = state?.status === 'error' ? state.message : undefined;

  const nombreCentro = initialData?.nombre.trim() ?? '';
  const eyebrow = isCreate
    ? totalCentros !== undefined
      ? t('centros.modal.create.eyebrow', { count: totalCentros })
      : t('centros.modal.create.eyebrowFallback')
    : nombreCentro !== ''
      ? nombreCentro
      : t('centros.modal.edit.eyebrowFallback');
  const title = isCreate ? t('centros.modal.create.title') : t('centros.modal.edit.title');
  const subtitle = isCreate ? t('centros.modal.create.subtitle') : t('centros.modal.edit.subtitle');
  const submitLabel = isCreate ? t('centros.modal.submit.create') : t('centros.modal.submit.edit');
  const busy = isPending || deletion.isChecking || deletion.isDeleting;

  // ── Handlers ────────────────────────────────────────────────────────────────

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const requestClose = () => {
    if (busy) return;
    if (isDirty) {
      setIsDiscardOpen(true);
      return;
    }
    deletion.reset();
    onClose();
  };

  const confirmDiscard = () => {
    setIsDiscardOpen(false);
    deletion.reset();
    onClose();
  };

  // `onSubmit` + `startTransition` instead of `<form action>`: React 19 resets
  // uncontrolled fields after a form action, which would wipe invalid input.
  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => {
      dispatch(formData);
    });
  };

  const handleActivoChange = (checked: boolean) => {
    setActivoChecked(checked);
    markDirty();
  };

  const handleDeleteClick = () => {
    if (editId === undefined) return;
    void deletion.requestDelete(editId);
  };

  const handleConfirmDelete = async () => {
    const ok = await deletion.confirmDelete();
    if (ok) {
      toastSuccess(t('centros.toast.deleted'));
      onSuccess('deleted');
      deletion.reset();
      onClose();
    } else {
      toastError(t('centros.toast.errorDelete'));
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <S.StyledEntityModal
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
            <S.StyledHeaderIcon $variant={isCreate ? 'soft' : 'gold'} aria-hidden="true">
              <IcoPin />
            </S.StyledHeaderIcon>
            <S.StyledHeaderMain>
              <S.StyledEyebrow>{eyebrow}</S.StyledEyebrow>
              <S.StyledTitle id={`${MODAL_ID}-title`}>{title}</S.StyledTitle>
              <S.StyledSubtitle>{subtitle}</S.StyledSubtitle>
            </S.StyledHeaderMain>
            <S.StyledRoundClose
              type="button"
              onClick={requestClose}
              disabled={busy}
              aria-label={t('centros.modal.close.ariaLabel')}
            >
              <IcoClose />
            </S.StyledRoundClose>
          </S.StyledHeaderRow>
        </Modal.Header>

        <S.StyledBody padding="none">
          <S.StyledForm
            id={`${MODAL_ID}-form`}
            ref={formRef}
            noValidate
            onSubmit={handleSubmit}
            onChange={markDirty}
            aria-labelledby={`${MODAL_ID}-title`}
          >
            {formMessage !== undefined && (
              <S.StyledFormBanner role="alert">{formMessage}</S.StyledFormBanner>
            )}

            <FormField
              id={fieldId('nombre')}
              label={t('centros.form.nombre.label')}
              required
              requiredAriaSuffix={t('centros.modal.required')}
              errorText={errorText('nombre')}
            >
              {(ctrl) => (
                <Input
                  {...ctrl}
                  ref={nombreRef}
                  name="nombre"
                  autoComplete="organization"
                  placeholder={t('centros.form.nombre.placeholder')}
                  defaultValue={initialData?.nombre ?? ''}
                  disabled={isPending}
                  hasError={fieldErrors.nombre !== undefined}
                />
              )}
            </FormField>

            <FormField id={fieldId('direccion')} label={t('centros.form.direccion.label')}>
              {(ctrl) => (
                <Input
                  {...ctrl}
                  name="direccion"
                  autoComplete="street-address"
                  leadingSlot={
                    <S.StyledFieldIcon>
                      <IcoPin />
                    </S.StyledFieldIcon>
                  }
                  placeholder={t('centros.form.direccion.placeholder')}
                  defaultValue={initialData?.direccion ?? ''}
                  disabled={isPending}
                />
              )}
            </FormField>

            <S.StyledFormRow $keepOnPhone>
              <FormField
                id={fieldId('ciudad')}
                label={t('centros.form.ciudad.label')}
                required
                requiredAriaSuffix={t('centros.modal.required')}
                errorText={errorText('ciudad')}
              >
                {(ctrl) => (
                  <Input
                    {...ctrl}
                    name="ciudad"
                    autoComplete="address-level2"
                    placeholder={t('centros.form.ciudad.placeholder')}
                    defaultValue={initialData?.ciudad ?? ''}
                    disabled={isPending}
                    hasError={fieldErrors.ciudad !== undefined}
                  />
                )}
              </FormField>
              <FormField id={fieldId('codigoPostal')} label={t('centros.form.codigoPostal.label')}>
                {(ctrl) => (
                  <Input
                    {...ctrl}
                    name="codigoPostal"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder={t('centros.form.codigoPostal.placeholder')}
                    defaultValue={initialData?.codigoPostal ?? ''}
                    disabled={isPending}
                  />
                )}
              </FormField>
            </S.StyledFormRow>

            <S.StyledFormRow>
              <FormField id={fieldId('telefono')} label={t('centros.form.telefono.label')}>
                {(ctrl) => (
                  <Input
                    {...ctrl}
                    name="telefono"
                    type="tel"
                    autoComplete="tel"
                    leadingSlot={
                      <S.StyledFieldIcon>
                        <IcoPhone />
                      </S.StyledFieldIcon>
                    }
                    placeholder={t('centros.form.telefono.placeholder')}
                    defaultValue={initialData?.telefono ?? ''}
                    disabled={isPending}
                  />
                )}
              </FormField>
              <FormField
                id={fieldId('email')}
                label={t('centros.form.email.label')}
                errorText={errorText('email')}
              >
                {(ctrl) => (
                  <Input
                    {...ctrl}
                    name="email"
                    type="email"
                    autoComplete="email"
                    leadingSlot={
                      <S.StyledFieldIcon>
                        <IcoMail />
                      </S.StyledFieldIcon>
                    }
                    placeholder={t('centros.form.email.placeholder')}
                    defaultValue={initialData?.email ?? ''}
                    disabled={isPending}
                    hasError={fieldErrors.email !== undefined}
                  />
                )}
              </FormField>
            </S.StyledFormRow>

            {!isCreate && (
              <S.StyledActiveCard>
                <Switch
                  label={t('centros.form.activo.label')}
                  description={t('centros.form.activo.helperText')}
                  checked={activoChecked}
                  onChange={handleActivoChange}
                  disabled={isPending}
                />
              </S.StyledActiveCard>
            )}
          </S.StyledForm>
        </S.StyledBody>

        <S.StyledFooter align="between">
          <S.StyledFooterLeft>
            {!isCreate && (
              <Button
                variant="outlined"
                color="error"
                shape="pill"
                type="button"
                loading={deletion.isChecking}
                disabled={busy}
                onClick={handleDeleteClick}
              >
                {t('centros.modal.delete.label')}
              </Button>
            )}
          </S.StyledFooterLeft>
          <S.StyledFooterRight>
            <Button
              variant="outlined"
              color="neutral"
              shape="pill"
              type="button"
              disabled={busy}
              onClick={requestClose}
            >
              {t('centros.modal.cancel')}
            </Button>
            <Button
              variant="solid"
              color="primary"
              shape="pill"
              type="submit"
              form={`${MODAL_ID}-form`}
              loading={isPending}
              disabled={busy}
            >
              {submitLabel}
            </Button>
          </S.StyledFooterRight>
        </S.StyledFooter>
      </S.StyledEntityModal>

      {isDiscardOpen && (
        <ActionDialog
          open
          onClose={() => {
            setIsDiscardOpen(false);
          }}
          tone="edit"
          icon={<IcoPencil />}
          title={t('centros.modal.discard.title')}
          description={t('centros.modal.discard.message')}
          closeOnBackdropClick={false}
        >
          <ActionDialog.Actions>
            <ActionDialog.Button
              tone="secondary"
              onClick={() => {
                setIsDiscardOpen(false);
              }}
            >
              {t('centros.modal.discard.keep')}
            </ActionDialog.Button>
            <ActionDialog.Button tone="danger" onClick={confirmDiscard}>
              {t('centros.modal.discard.confirm')}
            </ActionDialog.Button>
          </ActionDialog.Actions>
        </ActionDialog>
      )}

      {!isCreate && (
        <>
          <EntityDeleteConfirmDialog
            open={deletion.confirmOpen}
            title={t('centros.modal.deleteDialog.title')}
            message={
              nombreCentro !== ''
                ? t('centros.modal.deleteDialog.messageNamed', { nombre: nombreCentro })
                : t('centros.modal.deleteDialog.message')
            }
            cancelLabel={t('centros.modal.deleteDialog.cancel')}
            confirmLabel={t('centros.modal.deleteDialog.confirm')}
            confirmingLabel={t('centros.modal.deleteDialog.confirming')}
            isDeleting={deletion.isDeleting}
            onCancel={deletion.cancelConfirm}
            onConfirm={() => {
              void handleConfirmDelete();
            }}
          />
          <EntityDeleteBlockedDialog
            open={deletion.guardOpen}
            title={t('centros.modal.guard.title')}
            message={t('centros.modal.guard.message', {
              nombre: nombreCentro !== '' ? nombreCentro : t('centros.modal.delete.entityLabel'),
              count: deletion.guardCount,
            })}
            okLabel={t('centros.modal.guard.ok')}
            onClose={deletion.closeGuard}
          />
        </>
      )}
    </>
  );
};
