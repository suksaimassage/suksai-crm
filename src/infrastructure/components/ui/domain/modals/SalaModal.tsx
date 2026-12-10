/**
 * SalaModal — create / edit a sala (redesign Fase 6, `modal-sala.png`).
 *
 * - Header: door icon (soft square on create, gold on edit), eyebrow
 *   («Salas del estudio» / «SA · 01» when `salaCode` is given), serif title,
 *   subtitle, round ✕.
 * - Body: «CENTRO  <nombre>» band, Nombre de la sala*, Capacidad (person icon,
 *   numeric ≥ 1) + Descripción; edit adds the «Sala activa» switch card.
 * - Footer: Cancelar + «Crear sala» / «Guardar cambios»; edit adds
 *   «Eliminar sala» (outlined error) on the left.
 * - ≤ md: bottom sheet, one column, wide buttons.
 *
 * «Eliminar» is a soft delete (activa = false) guarded by `useSalaDeletion`:
 * active citas in the next 30 days → «No se puede eliminar»; otherwise the
 * confirmation. A failed check falls through to the confirmation.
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
import { useCreateSala } from '@infra/hooks/useCreateSala';
import { useUpdateSala } from '@infra/hooks/useUpdateSala';
import { useSalaDeletion } from '@infra/hooks/useSalaDeletion';
import { salaCreateSchema, salaUpdateSchema } from '@app/schemas/sala.schema';
import type { TSalaId, TCentroId } from '@domain/types';
import type { ISala } from '@domain/models';
import { IcoPencil } from './ServicioModal.parts';
import {
  EntityDeleteBlockedDialog,
  EntityDeleteConfirmDialog,
  IcoClose,
  IcoDoor,
  IcoPerson,
  IcoPin,
} from './CentroSalaModal.parts';
import * as S from './CentroSalaModal.styles';

// ── Types ─────────────────────────────────────────────────────────────────────

type TModalAction = 'created' | 'updated' | 'deleted';

export interface ISalaModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onSuccess: (action: TModalAction) => void;
  readonly mode: 'create' | 'edit';
  readonly centroId: TCentroId;
  readonly centroNombre: string;
  readonly salaId?: TSalaId;
  readonly initialData?: ISala;
  /** Edit mode: 2-digit sala code shown as «SA · 01». Omitted → no eyebrow. */
  readonly salaCode?: string;
}

type TFieldName = 'nombre' | 'capacidad';
type TFieldErrors = Partial<Record<TFieldName, string>>;

type TFormState =
  | { readonly status: 'success'; readonly action: 'created' | 'updated' }
  | { readonly status: 'error'; readonly message?: string; readonly fieldErrors?: TFieldErrors }
  | null;

const MODAL_ID = 'sala-modal';

const FIELD_ERROR_KEYS: Record<TFieldName, string> = {
  nombre: 'salas.validation.nombre.required',
  capacidad: 'salas.validation.capacidad.min',
};

const fieldId = (field: string): string => `${MODAL_ID}-${field}`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function isFieldName(value: unknown): value is TFieldName {
  return value === 'nombre' || value === 'capacidad';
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

// ── Component ─────────────────────────────────────────────────────────────────

export const SalaModal = ({
  open,
  onClose,
  onSuccess,
  mode,
  centroId,
  centroNombre,
  salaId,
  initialData,
  salaCode,
}: ISalaModalProps): React.ReactElement => {
  const { t } = useTranslation('dashboard');
  const { success: toastSuccess, error: toastError } = useToast();

  const isCreate = mode === 'create';
  const editId = salaId ?? initialData?.id;

  const [activaChecked, setActivaChecked] = useState(initialData?.activa ?? true);
  const [isDirty, setIsDirty] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  const nombreRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const createMutation = useCreateSala(centroId);
  const updateMutation = useUpdateSala(centroId);
  const deletion = useSalaDeletion(centroId);

  // ── Submit ──────────────────────────────────────────────────────────────────

  const formAction = async (_prev: TFormState, formData: FormData): Promise<TFormState> => {
    const descripcion = readText(formData, 'descripcion');
    const raw = {
      nombre: readText(formData, 'nombre'),
      capacidad: readText(formData, 'capacidad'),
      descripcion: descripcion !== '' ? descripcion : undefined,
    };

    try {
      if (isCreate) {
        const parsed = salaCreateSchema.safeParse(raw);
        if (!parsed.success)
          return { status: 'error', fieldErrors: buildFieldErrors(parsed.error) };
        await createMutation.mutateAsync({
          centroId,
          nombre: parsed.data.nombre,
          capacidad: parsed.data.capacidad,
          descripcion: parsed.data.descripcion !== '' ? parsed.data.descripcion : undefined,
        });
        return { status: 'success', action: 'created' };
      }

      if (editId === undefined) return { status: 'error', message: t('salas.modal.genericError') };
      const parsed = salaUpdateSchema.safeParse({ ...raw, activa: activaChecked });
      if (!parsed.success) return { status: 'error', fieldErrors: buildFieldErrors(parsed.error) };
      await updateMutation.mutateAsync({
        id: editId,
        dto: {
          nombre: parsed.data.nombre,
          capacidad: parsed.data.capacidad,
          descripcion: parsed.data.descripcion !== '' ? parsed.data.descripcion : undefined,
          activa: parsed.data.activa,
        },
      });
      return { status: 'success', action: 'updated' };
    } catch (err) {
      return {
        status: 'error',
        message:
          err instanceof Error && err.message !== '' ? err.message : t('salas.modal.genericError'),
      };
    }
  };

  const [state, dispatch, isPending] = useActionState<TFormState, FormData>(formAction, null);

  useEffect(() => {
    if (state?.status === 'success') {
      toastSuccess(t(state.action === 'created' ? 'salas.toast.created' : 'salas.toast.updated'));
      onSuccess(state.action);
      onClose();
    }
  }, [state, onSuccess, onClose, toastSuccess, t]);

  useEffect(() => {
    if (open) nombreRef.current?.focus();
  }, [open]);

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

  const nombreSala = initialData?.nombre.trim() ?? '';
  const code = salaCode?.trim() ?? '';
  const eyebrow = isCreate
    ? t('salas.modal.create.eyebrow')
    : code !== ''
      ? t('salas.modal.edit.eyebrow', { code })
      : null;
  const title = isCreate ? t('salas.modal.create.title') : t('salas.modal.edit.title');
  const subtitle = isCreate ? t('salas.modal.create.subtitle') : t('salas.modal.edit.subtitle');
  const submitLabel = isCreate ? t('salas.modal.submit.create') : t('salas.modal.submit.edit');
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

  // `onSubmit` + `startTransition`: React 19 resets uncontrolled fields after a
  // `<form action>`, which would wipe invalid input.
  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => {
      dispatch(formData);
    });
  };

  const handleActivaChange = (checked: boolean) => {
    setActivaChecked(checked);
    markDirty();
  };

  const handleDeleteClick = () => {
    if (editId === undefined) return;
    void deletion.requestDelete(editId);
  };

  const handleConfirmDelete = async () => {
    const ok = await deletion.confirmDelete();
    if (ok) {
      toastSuccess(t('salas.toast.deleted'));
      onSuccess('deleted');
      deletion.reset();
      onClose();
    } else {
      toastError(t('salas.toast.errorDelete'));
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <S.StyledEntityModal
        open={open}
        onClose={requestClose}
        id={MODAL_ID}
        size="sm"
        position="center"
        closeOnBackdropClick={false}
        closeOnEscape={false}
      >
        <Modal.Header showCloseButton={false}>
          <S.StyledSheetGrabber aria-hidden="true" />
          <S.StyledHeaderRow>
            <S.StyledHeaderIcon $variant={isCreate ? 'soft' : 'gold'} aria-hidden="true">
              <IcoDoor />
            </S.StyledHeaderIcon>
            <S.StyledHeaderMain>
              {eyebrow !== null && <S.StyledEyebrow>{eyebrow}</S.StyledEyebrow>}
              <S.StyledTitle id={`${MODAL_ID}-title`}>{title}</S.StyledTitle>
              <S.StyledSubtitle>{subtitle}</S.StyledSubtitle>
            </S.StyledHeaderMain>
            <S.StyledRoundClose
              type="button"
              onClick={requestClose}
              disabled={busy}
              aria-label={t('salas.modal.close.ariaLabel')}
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

            <S.StyledContextBand role="group" aria-label={t('salas.form.centro.ariaLabel')}>
              <IcoPin />
              <S.StyledContextLabel>{t('salas.form.centro.label')}</S.StyledContextLabel>
              <S.StyledContextValue title={centroNombre}>{centroNombre}</S.StyledContextValue>
            </S.StyledContextBand>

            <FormField
              id={fieldId('nombre')}
              label={t('salas.form.nombre.label')}
              required
              requiredAriaSuffix={t('salas.modal.required')}
              errorText={errorText('nombre')}
            >
              {(ctrl) => (
                <Input
                  {...ctrl}
                  ref={nombreRef}
                  name="nombre"
                  autoComplete="off"
                  placeholder={t('salas.form.nombre.placeholder')}
                  defaultValue={initialData?.nombre ?? ''}
                  disabled={isPending}
                  hasError={fieldErrors.nombre !== undefined}
                />
              )}
            </FormField>

            <S.StyledFormRow $narrowFirst>
              <FormField
                id={fieldId('capacidad')}
                label={t('salas.form.capacidad.label')}
                errorText={errorText('capacidad')}
              >
                {(ctrl) => (
                  <Input
                    {...ctrl}
                    name="capacidad"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    leadingSlot={
                      <S.StyledFieldIcon>
                        <IcoPerson />
                      </S.StyledFieldIcon>
                    }
                    placeholder={t('salas.form.capacidad.placeholder')}
                    defaultValue={initialData?.capacidad ?? 1}
                    disabled={isPending}
                    hasError={fieldErrors.capacidad !== undefined}
                  />
                )}
              </FormField>
              <FormField id={fieldId('descripcion')} label={t('salas.form.descripcion.label')}>
                {(ctrl) => (
                  <Input
                    {...ctrl}
                    name="descripcion"
                    autoComplete="off"
                    placeholder={t('salas.form.descripcion.placeholder')}
                    defaultValue={initialData?.descripcion ?? ''}
                    disabled={isPending}
                  />
                )}
              </FormField>
            </S.StyledFormRow>

            {!isCreate && (
              <S.StyledActiveCard>
                <Switch
                  label={t('salas.form.activa.label')}
                  description={t('salas.form.activa.helperText')}
                  checked={activaChecked}
                  onChange={handleActivaChange}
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
                {t('salas.modal.delete.label')}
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
              {t('salas.modal.cancel')}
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
          title={t('salas.modal.discard.title')}
          description={t('salas.modal.discard.message')}
          closeOnBackdropClick={false}
        >
          <ActionDialog.Actions>
            <ActionDialog.Button
              tone="secondary"
              onClick={() => {
                setIsDiscardOpen(false);
              }}
            >
              {t('salas.modal.discard.keep')}
            </ActionDialog.Button>
            <ActionDialog.Button tone="danger" onClick={confirmDiscard}>
              {t('salas.modal.discard.confirm')}
            </ActionDialog.Button>
          </ActionDialog.Actions>
        </ActionDialog>
      )}

      {!isCreate && (
        <>
          <EntityDeleteConfirmDialog
            open={deletion.confirmOpen}
            title={t('salas.deleteDialog.title')}
            message={
              nombreSala !== ''
                ? t('salas.deleteDialog.messageNamed', { nombre: nombreSala })
                : t('salas.deleteDialog.message')
            }
            cancelLabel={t('salas.deleteDialog.cancel')}
            confirmLabel={t('salas.deleteDialog.confirm')}
            confirmingLabel={t('salas.deleteDialog.confirming')}
            isDeleting={deletion.isDeleting}
            onCancel={deletion.cancelConfirm}
            onConfirm={() => {
              void handleConfirmDelete();
            }}
          />
          <EntityDeleteBlockedDialog
            open={deletion.guardOpen}
            title={t('salas.guard.title')}
            message={
              nombreSala !== ''
                ? t('salas.guard.messageNamed', { nombre: nombreSala, count: deletion.guardCount })
                : t('salas.guard.description', { count: deletion.guardCount })
            }
            okLabel={t('salas.guard.ok')}
            onClose={deletion.closeGuard}
          />
        </>
      )}
    </>
  );
};
