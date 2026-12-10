/**
 * TerapeutaModal — create / edit a terapeuta (redesign Fase 5 «Terapeutas»,
 * `modal-terapeuta.png`).
 *
 * - Header: create → person glyph in a soft square + «Equipo · Terapeutas»;
 *   edit → initials avatar + «<rol> · <centro principal>». Display title,
 *   subtitle and a round ✕.
 * - Body: «Datos personales» (Nombre* + Apellidos, Email* with icon — read-only
 *   in edit, Teléfono with icon, Rol*) → «Centros asignados» card picker with
 *   «N de M» and the single «Centro principal» radio.
 * - Footer: create → «* Campos obligatorios»; edit → «Desactivar» /
 *   «Reactivar terapeuta». Cancelar + submit on the right.
 * - ≤ md: bottom sheet with grabber, one-column fields, wide footer buttons.
 *
 * House CRUD convention: Escape / backdrop never close it; ✕ and Cancelar ask
 * to discard when there are unsaved changes. The save / deactivate /
 * reactivate logic is unchanged from the previous version.
 */
import { useState, useEffect, useActionState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@infra/components/ui/common/Button';
import { FormField } from '@infra/components/ui/common/FormField';
import { Input } from '@infra/components/ui/common/Input';
import { Select } from '@infra/components/ui/common/Select';
import { CentroCheckboxList } from '@infra/components/ui/common/CentroCheckboxList';
import { Modal } from '@infra/components/ui/common/Modal';
import { getInitials } from '@infra/components/ui/common/Avatar';
import { useToast } from '@infra/components/ui/common/Toast';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { useCentrosActivos } from '@infra/hooks/useCentrosActivos';
import { useCreateTerapeuta } from '@infra/hooks/useCreateTerapeuta';
import { useUpdateTerapeuta } from '@infra/hooks/useUpdateTerapeuta';
import { useActiveCitasByTerapeuta } from '@infra/hooks/useActiveCitasByTerapeuta';
import { useUsuarioCentroAssignments } from '@infra/hooks/useUsuarioCentroAssignments';
import { useRoles } from '@infra/hooks/useRoles';
import { terapeutaCreateSchema, terapeutaUpdateSchema } from '@app/schemas/terapeuta.schema';
import type { TUserId, TCentroId } from '@domain/types';
import type { IUsuario } from '@domain/models';
import { IcoClose, IcoPencil } from './ServicioModal.parts';
import {
  IcoMail,
  IcoPerson,
  IcoPhone,
  TerapeutaGuardDialog,
  TerapeutaStatusDialog,
} from './TerapeutaModal.parts';
import * as S from './TerapeutaModal.styles';

// ── Types ─────────────────────────────────────────────────────────────────────

type TModalAction = 'created' | 'updated' | 'deleted' | 'reactivated';

export interface ITerapeutaModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onSuccess: (action: TModalAction) => void;
  readonly mode: 'create' | 'edit';
  readonly usuarioId?: TUserId;
  readonly initialData?: IUsuario;
  readonly initialRol?: string;
}

type TFormState =
  | { status: 'success'; action: TModalAction }
  | { status: 'error'; message: string; field?: string }
  | null;

const FORM_ID = 'terapeuta-form';
const MODAL_ID = 'terapeuta-modal';
const SECTION_DATOS_ID = `${MODAL_ID}-datos`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function firstIssueMessage(error: { issues: { message: string }[] }, fallback: string): string {
  return error.issues[0]?.message ?? fallback;
}

function toOptional(s: string): string | undefined {
  return s !== '' ? s : undefined;
}

function sameIdSet(a: readonly TCentroId[], b: readonly TCentroId[]): boolean {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((id) => right.has(id));
}

// ── Component ─────────────────────────────────────────────────────────────────

export const TerapeutaModal = ({
  open,
  onClose,
  onSuccess,
  mode,
  usuarioId,
  initialData,
  initialRol,
}: ITerapeutaModalProps) => {
  const { t } = useTranslation('terapeutas');
  const navigate = useNavigate();
  const { success: toastSuccess, warning: toastWarning, error: toastError } = useToast();

  const { data: centros = [], isLoading: centrosLoading } = useCentrosActivos();
  const [selectedCentroIds, setSelectedCentroIds] = useState<readonly TCentroId[]>([]);
  const [previousCentroIds, setPreviousCentroIds] = useState<readonly TCentroId[]>([]);
  const [principalCentroId, setPrincipalCentroId] = useState<TCentroId | null>(null);
  const [initialPrincipalId, setInitialPrincipalId] = useState<TCentroId | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [guardOpen, setGuardOpen] = useState(false);
  const [isReactivateDialogOpen, setIsReactivateDialogOpen] = useState(false);
  const [guardCount, setGuardCount] = useState(0);
  const [isCheckingGuard, setIsCheckingGuard] = useState(false);
  const [selectedRolNombre, setSelectedRolNombre] = useState('');
  const [rolErrorCleared, setRolErrorCleared] = useState(false);
  const [isFieldsDirty, setIsFieldsDirty] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  const nombreRef = useRef<HTMLInputElement>(null);

  const createMutation = useCreateTerapeuta();
  const updateMutation = useUpdateTerapeuta();
  const { check: checkCitas } = useActiveCitasByTerapeuta();
  const { data: roles = [], isLoading: rolesLoading, isError: rolesError } = useRoles();

  const rolOptions = roles.map((r) => ({
    value: r.nombre,
    label: t(`roles.${r.nombre}`, { defaultValue: r.nombre }),
  }));

  const resetState = () => {
    setConfirmDeleteOpen(false);
    setGuardOpen(false);
    setGuardCount(0);
    setIsReactivateDialogOpen(false);
    setSelectedCentroIds([]);
    setPreviousCentroIds([]);
    setPrincipalCentroId(null);
    setInitialPrincipalId(null);
    setSelectedRolNombre('');
    setRolErrorCleared(false);
    setIsFieldsDirty(false);
    setIsDiscardOpen(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const { centroIds: fetchedCentroIds, principalCentroId: fetchedPrincipalId } =
    useUsuarioCentroAssignments(usuarioId, mode === 'edit' && open);

  // Syncing server-fetched centro assignments into local form state when the edit modal
  // opens. The double-render is acceptable (modal-open only) and refactoring to a
  // key-based remount would discard transition animations.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (mode !== 'edit' || !open) return;
    setSelectedCentroIds(fetchedCentroIds);
    setPreviousCentroIds(fetchedCentroIds);
    const firstCentro = fetchedCentroIds.length > 0 ? fetchedCentroIds[0] : null;
    setPrincipalCentroId(fetchedPrincipalId ?? firstCentro);
    setInitialPrincipalId(fetchedPrincipalId ?? firstCentro);
  }, [fetchedCentroIds, fetchedPrincipalId, mode, open]);

  useEffect(() => {
    if (mode !== 'edit' || !open) return;
    setSelectedRolNombre(initialRol ?? '');
  }, [initialRol, mode, open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Focus «Nombre» on open. Runs after the Modal's focus trap (child effects
  // first), so it overrides its "first focusable" (= ✕) default.
  useEffect(() => {
    if (!open) return;
    nombreRef.current?.focus();
  }, [open]);

  // Centro selection handler — recomputes the principal in the SAME update so
  // principalCentroId never points at an unchecked centro at submit time:
  //  • 0→1 selection auto-defaults the new centro as principal
  //  • unchecking the principal auto-reassigns to the first remaining (or null)
  const handleCentroChange = (ids: readonly TCentroId[]) => {
    setSelectedCentroIds(ids);
    setPrincipalCentroId((prev) => {
      const first = ids.length > 0 ? ids[0] : null;
      if (ids.length === 0) return null;
      if (prev === null) return ids.length === 1 ? first : null;
      if (!ids.includes(prev)) return first;
      return prev;
    });
  };

  const handlePrincipalChange = (id: TCentroId) => {
    setPrincipalCentroId(id);
  };

  const handleDeleteClick = async () => {
    if (usuarioId === undefined) return;
    setIsCheckingGuard(true);
    try {
      const count = await checkCitas(usuarioId);
      if (count > 0) {
        setGuardCount(count);
        setGuardOpen(true);
      } else {
        setConfirmDeleteOpen(true);
      }
    } catch {
      toastError(t('guard.check_error'));
    } finally {
      setIsCheckingGuard(false);
    }
  };

  const handleDelete = async () => {
    if (usuarioId === undefined) return;
    try {
      await updateMutation.mutateAsync({
        id: usuarioId,
        dto: { activo: false },
        centroIds: selectedCentroIds,
        previousCentroIds,
        principalCentroId,
      });
      toastWarning(t('toast.deleted'));
      setConfirmDeleteOpen(false);
      onSuccess('deleted');
      handleClose();
    } catch (err) {
      toastError(
        err instanceof Error && err.message !== '' ? err.message : t('modal.genericError'),
      );
    }
  };

  const handleReactivate = async () => {
    if (usuarioId === undefined) return;
    try {
      await updateMutation.mutateAsync({
        id: usuarioId,
        dto: { activo: true },
        centroIds: selectedCentroIds,
        previousCentroIds,
        principalCentroId,
      });
      toastSuccess(t('toast.reactivated'));
      onSuccess('reactivated');
      handleClose();
    } catch (err) {
      toastError(
        err instanceof Error && err.message !== '' ? err.message : t('modal.genericError'),
      );
    }
  };

  const formAction = async (_prev: TFormState, formData: FormData): Promise<TFormState> => {
    const raw = {
      nombre: formData.get('nombre') as string,
      apellidos: toOptional(formData.get('apellidos') as string),
      email: formData.get('email') as string,
      telefono: toOptional(formData.get('telefono') as string),
      centroIds: [...selectedCentroIds],
      principalCentroId,
      // rol only applies to create mode; omit when empty so the update schema's
      // optional rolNombre stays undefined (an empty string would fail .min(1)).
      rolNombre: toOptional(selectedRolNombre),
    };

    try {
      if (mode === 'create') {
        // Early field guard for role selection — avoids Zod parse with empty rol
        if (selectedRolNombre === '') {
          return { status: 'error', message: t('form.rol.error_required'), field: 'rolNombre' };
        }

        const parsed = terapeutaCreateSchema.safeParse(raw);
        if (!parsed.success) {
          return {
            status: 'error',
            message: firstIssueMessage(parsed.error, t('modal.validationError')),
          };
        }
        await createMutation.mutateAsync({
          nombre: parsed.data.nombre,
          apellidos: parsed.data.apellidos,
          email: parsed.data.email,
          telefono: parsed.data.telefono,
          centroIds: parsed.data.centroIds,
          principalCentroId: parsed.data.principalCentroId,
          rolNombre: selectedRolNombre,
        });
        toastSuccess(t('toast.created'));
        return { status: 'success', action: 'created' };
      } else {
        if (usuarioId === undefined) return { status: 'error', message: t('modal.missingId') };
        const parsed = terapeutaUpdateSchema.safeParse(raw);
        if (!parsed.success) {
          return {
            status: 'error',
            message: firstIssueMessage(parsed.error, t('modal.validationError')),
          };
        }
        const rolCambiado =
          selectedRolNombre !== '' && selectedRolNombre !== initialRol
            ? selectedRolNombre
            : undefined;
        await updateMutation.mutateAsync({
          id: usuarioId,
          dto: {
            nombre: parsed.data.nombre,
            apellidos: parsed.data.apellidos,
            telefono: parsed.data.telefono,
          },
          centroIds: selectedCentroIds,
          previousCentroIds,
          principalCentroId,
          rolNombre: rolCambiado,
        });
        toastSuccess(t('toast.updated'));
        return { status: 'success', action: 'updated' };
      }
    } catch (err) {
      return {
        status: 'error',
        message: err instanceof Error && err.message !== '' ? err.message : t('modal.genericError'),
      };
    }
  };

  const [state, dispatch, isPending] = useActionState<TFormState, FormData>(formAction, null);

  useEffect(() => {
    if (state?.status === 'success') {
      onSuccess(state.action);
      onClose();
    }
  }, [state, onSuccess, onClose]);

  // ── Derived ─────────────────────────────────────────────────────────────────

  const isCreate = mode === 'create';
  const isBusy = isPending || updateMutation.isPending;

  // Derive rol field error from action state; cleared once user makes a selection.
  const rolDisplayError =
    rolErrorCleared || !(state?.status === 'error' && state.field === 'rolNombre')
      ? undefined
      : state.message;

  const initialRolValue = isCreate ? '' : (initialRol ?? '');
  const isDirty =
    isFieldsDirty ||
    selectedRolNombre !== initialRolValue ||
    !sameIdSet(selectedCentroIds, previousCentroIds) ||
    principalCentroId !== initialPrincipalId;

  const nombreCompleto = [initialData?.nombre ?? '', initialData?.apellidos ?? ''].join(' ').trim();
  const displayName = nombreCompleto !== '' ? nombreCompleto : t('modal.delete.entityLabel');
  const initials = getInitials(nombreCompleto);

  const principalCentroNombre =
    centros.find((centro) => centro.id === (fetchedPrincipalId ?? initialPrincipalId))?.nombre ??
    null;
  const rolLabel =
    initialRol !== undefined && initialRol !== ''
      ? t(`roles.${initialRol}`, { defaultValue: initialRol })
      : null;
  const editEyebrowParts = [rolLabel, principalCentroNombre].filter(
    (part): part is string => part !== null,
  );
  const eyebrow =
    isCreate || editEyebrowParts.length === 0
      ? t('modal.createEyebrow')
      : editEyebrowParts.join(' · ');

  const selectedListedCount = centros.filter((centro) =>
    selectedCentroIds.includes(centro.id),
  ).length;

  const title = isCreate ? t('modal.create.title') : t('modal.edit.title');
  const submitLabel = isCreate ? t('modal.submit.create') : t('modal.submit.edit');

  // ── Handlers ────────────────────────────────────────────────────────────────

  const requestClose = () => {
    if (isBusy) return;
    if (isDirty) {
      setIsDiscardOpen(true);
      return;
    }
    handleClose();
  };

  const keepEditing = () => {
    setIsDiscardOpen(false);
  };

  const markDirty = () => {
    if (!isFieldsDirty) setIsFieldsDirty(true);
  };

  const handleViewAgenda = () => {
    handleClose();
    void navigate({ to: '/dashboard/agenda' });
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <S.StyledTerapeutaModal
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
            {isCreate ? (
              <S.StyledHeaderIcon aria-hidden="true">
                <IcoPerson />
              </S.StyledHeaderIcon>
            ) : (
              <S.StyledInitials $size="lg" aria-hidden="true">
                {initials}
              </S.StyledInitials>
            )}
            <S.StyledHeaderMain>
              <S.StyledEyebrow>{eyebrow}</S.StyledEyebrow>
              <S.StyledTitle id={`${MODAL_ID}-title`}>{title}</S.StyledTitle>
              <S.StyledSubtitle>{t('modal.subtitle')}</S.StyledSubtitle>
            </S.StyledHeaderMain>
            <S.StyledRoundClose
              type="button"
              onClick={requestClose}
              disabled={isBusy}
              aria-label={t('modal.close')}
            >
              <IcoClose />
            </S.StyledRoundClose>
          </S.StyledHeaderRow>
        </Modal.Header>

        <S.StyledBody padding="none">
          <S.StyledForm id={FORM_ID} action={dispatch} onChange={markDirty} aria-busy={isPending}>
            {state?.status === 'error' && state.field === undefined && (
              <S.StyledFormBanner role="alert">{state.message}</S.StyledFormBanner>
            )}

            <S.StyledSection aria-labelledby={SECTION_DATOS_ID}>
              <S.StyledSectionTitle id={SECTION_DATOS_ID}>
                {t('modal.sectionDatos')}
              </S.StyledSectionTitle>

              <S.StyledFields>
                <S.StyledFormRow>
                  <FormField
                    id="nombre"
                    label={t('form.nombre.label')}
                    required
                    requiredAriaSuffix={t('modal.required')}
                  >
                    {(ctrl) => (
                      <Input
                        {...ctrl}
                        ref={nombreRef}
                        name="nombre"
                        autoComplete="off"
                        placeholder={t('form.nombre.placeholder')}
                        defaultValue={initialData?.nombre ?? ''}
                        disabled={isPending}
                      />
                    )}
                  </FormField>

                  <FormField id="apellidos" label={t('form.apellidos.label')}>
                    {(ctrl) => (
                      <Input
                        {...ctrl}
                        name="apellidos"
                        autoComplete="off"
                        placeholder={t('form.apellidos.placeholder')}
                        defaultValue={initialData?.apellidos ?? ''}
                        disabled={isPending}
                      />
                    )}
                  </FormField>
                </S.StyledFormRow>

                <FormField
                  id="email"
                  label={t('form.email.label')}
                  required={isCreate}
                  requiredAriaSuffix={t('modal.required')}
                  helperText={isCreate ? undefined : t('form.email.readonly_hint')}
                >
                  {(ctrl) => (
                    <Input
                      {...ctrl}
                      name="email"
                      type="email"
                      autoComplete="off"
                      leadingSlot={
                        <S.StyledFieldIcon>
                          <IcoMail />
                        </S.StyledFieldIcon>
                      }
                      placeholder={t('form.email.placeholder')}
                      defaultValue={initialData?.email ?? ''}
                      disabled={isPending && isCreate}
                      readOnly={!isCreate}
                    />
                  )}
                </FormField>

                <S.StyledFormRow>
                  <FormField id="telefono" label={t('form.telefono.label')}>
                    {(ctrl) => (
                      <Input
                        {...ctrl}
                        name="telefono"
                        type="tel"
                        autoComplete="off"
                        leadingSlot={
                          <S.StyledFieldIcon>
                            <IcoPhone />
                          </S.StyledFieldIcon>
                        }
                        placeholder={t('form.telefono.placeholder')}
                        defaultValue={initialData?.telefono ?? ''}
                        disabled={isPending}
                      />
                    )}
                  </FormField>

                  <FormField
                    id="rol"
                    label={t('form.rol.label')}
                    required={isCreate}
                    requiredAriaSuffix={t('modal.required')}
                    errorText={rolDisplayError}
                  >
                    {(ctrl) => (
                      <Select
                        id={ctrl.id}
                        value={selectedRolNombre}
                        onChange={(val) => {
                          setSelectedRolNombre(val);
                          setRolErrorCleared(true);
                        }}
                        options={rolOptions}
                        placeholder={
                          rolesError ? t('form.rol.error_load') : t('form.rol.placeholder')
                        }
                        required={isCreate}
                        disabled={rolesLoading || rolesError}
                        error={rolDisplayError}
                      />
                    )}
                  </FormField>
                </S.StyledFormRow>
              </S.StyledFields>
            </S.StyledSection>

            <CentroCheckboxList
              centros={centros}
              selected={selectedCentroIds}
              onChange={handleCentroChange}
              isLoading={centrosLoading}
              label={t('form.centros.label')}
              countLabel={t('form.centros.count', {
                selected: selectedListedCount,
                total: centros.length,
              })}
              emptyText={t('form.centros.empty')}
              principalId={principalCentroId}
              onPrincipalChange={handlePrincipalChange}
              principalLabel={t('form.principal.label')}
              principalBadge={t('form.principal.badge')}
              principalHelp={t('form.principal.help')}
              principalRadioAriaLabel={(centro) => t('form.principal.radioAriaLabel', { centro })}
            />
          </S.StyledForm>
        </S.StyledBody>

        <S.StyledFooter align="between">
          <S.StyledFooterLeft>
            {isCreate && (
              <S.StyledRequiredNote>
                <S.StyledRequiredMark aria-hidden="true">*</S.StyledRequiredMark>
                {t('modal.requiredNote')}
              </S.StyledRequiredNote>
            )}
            {!isCreate && initialData?.activo !== false && (
              <Button
                variant="outlined"
                color="error"
                shape="pill"
                type="button"
                loading={isCheckingGuard}
                disabled={isBusy || isCheckingGuard}
                onClick={() => {
                  void handleDeleteClick();
                }}
              >
                {t('modal.delete.label')}
              </Button>
            )}
            {!isCreate && initialData?.activo === false && (
              <Button
                variant="outlined"
                color="success"
                shape="pill"
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setIsReactivateDialogOpen(true);
                }}
              >
                {t('modal.reactivate.label')}
              </Button>
            )}
          </S.StyledFooterLeft>
          <S.StyledFooterRight>
            <Button
              variant="outlined"
              color="neutral"
              shape="pill"
              type="button"
              disabled={isBusy}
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
              disabled={isBusy}
            >
              {submitLabel}
            </Button>
          </S.StyledFooterRight>
        </S.StyledFooter>
      </S.StyledTerapeutaModal>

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
            <ActionDialog.Button tone="danger" onClick={handleClose}>
              {t('modal.discard.confirm')}
            </ActionDialog.Button>
          </ActionDialog.Actions>
        </ActionDialog>
      )}

      {!isCreate && (
        <TerapeutaGuardDialog
          open={guardOpen}
          count={guardCount}
          nombreCompleto={displayName}
          initials={initials}
          onClose={() => {
            setGuardOpen(false);
          }}
          onViewAgenda={handleViewAgenda}
        />
      )}

      {!isCreate && (
        <TerapeutaStatusDialog
          open={confirmDeleteOpen}
          kind="deactivate"
          nombre={initialData?.nombre ?? t('modal.delete.entityLabel')}
          loading={updateMutation.isPending}
          // All close reasons (Esc / X / Cancel) are treated as cancel — never
          // deactivate on close. The edit modal stays open underneath.
          onClose={() => {
            setConfirmDeleteOpen(false);
          }}
          onConfirm={() => {
            void handleDelete();
          }}
        />
      )}

      {!isCreate && initialData?.activo === false && (
        <TerapeutaStatusDialog
          open={isReactivateDialogOpen}
          kind="reactivate"
          nombre={initialData.nombre}
          loading={updateMutation.isPending}
          onClose={() => {
            setIsReactivateDialogOpen(false);
          }}
          onConfirm={() => {
            void handleReactivate();
          }}
        />
      )}
    </>
  );
};
