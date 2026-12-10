/**
 * ServicioModal — create / edit a servicio (redesign «Masajes», superadmin only;
 * `modales.png` + `modales-tablet.png`).
 *
 * - Header: category-tinted icon, eyebrow («Carta de masajes» / «MA · 01 ·
 *   Masaje tailandés»), display title, subtitle, round ✕.
 * - Body: error summary (role="alert") → Datos del servicio (Nombre*,
 *   Categoría* with colour dot, Duración* input + 30/45/60/90/120 chips,
 *   Precio*, read-only Precio final, optional Descripción) → Opciones (bono →
 *   sesiones stepper; descuento → %) → Disponible en centros (card checkboxes,
 *   «N de M · Seleccionar / Quitar todos»).
 * - ≥ xl: «Vista previa» aside (card replica + Resumen). < xl: «Precio final»
 *   bar with a one-line summary. ≤ md: bottom sheet.
 * - Footer: create → «* Campos obligatorios»; edit → «Eliminar servicio»
 *   (opens `ArchiveServicioDialog`) + «● Cambios sin guardar» when dirty.
 *
 * The form is fully controlled (the preview mirrors it live), so «dirty» is a
 * real comparison against the initial values. House CRUD convention: Escape /
 * backdrop never close it; ✕ and Cancelar ask to discard when dirty.
 *
 * Validation: `servicioFormSchema` (messages are i18n keys). Every field error
 * is wired through `FormField` (aria-invalid + aria-describedby); focus moves to
 * the first invalid control after a failed submit.
 */
import { startTransition, useActionState, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@infra/components/ui/common/Modal';
import { Button } from '@infra/components/ui/common/Button';
import { FormField } from '@infra/components/ui/common/FormField';
import { Input } from '@infra/components/ui/common/Input';
import { Textarea } from '@infra/components/ui/common/Textarea';
import { Switch } from '@infra/components/ui/common/Switch';
import { useToast } from '@infra/components/ui/common/Toast';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';
import { ArchiveServicioDialog } from '@infra/components/ui/domain/ArchiveServicioDialog';
import { useTipoServicios } from '@infra/hooks/useTipoServicios';
import { useCentrosActivos } from '@infra/hooks/useCentrosActivos';
import { useServicioCentros } from '@infra/hooks/useServicioCentros';
import { useCreateServicio } from '@infra/hooks/useCreateServicio';
import { useUpdateServicio } from '@infra/hooks/useUpdateServicio';
import { calcularPrecioFinal, deriveServicioCode } from '@infra/utils/rituales.stats';
import {
  SERVICIO_DESCRIPCION_MAX,
  SERVICIO_DESCUENTO_MAX,
  SERVICIO_DESCUENTO_MIN,
  SERVICIO_SESIONES_MIN,
  servicioFormSchema,
  tryParseEntero,
  tryParsePrecio,
} from '@app/schemas/servicio.schema';
import type { TServicioFormInput } from '@app/schemas/servicio.schema';
import type { TServicioId, TCentroId } from '@domain/types';
import type { IServicio } from '@domain/models';
import { formatEuros, servicioCategoryTone } from './servicio.presentation';
import {
  IcoChevronDown,
  IcoClock,
  IcoClose,
  IcoMinus,
  IcoPencil,
  IcoPlus,
  IcoServicio,
  IcoWarning,
  ServicioCentroPicker,
  ServicioPreview,
  ServicioPriceBar,
  ServicioSummary,
} from './ServicioModal.parts';
import type { IServicioDraftView } from './ServicioModal.parts';
import * as S from './ServicioModal.styles';

// ── Types ─────────────────────────────────────────────────────────────────────

type TModalAction = 'created' | 'updated' | 'deleted';

export interface IServicioModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** Optional notification hook — cache invalidation is owned by the mutations. */
  readonly onSuccess?: (action: TModalAction) => void;
  readonly mode: 'create' | 'edit';
  readonly servicioId?: TServicioId;
  /** Edit mode: the servicio being edited (read once, on mount). */
  readonly initialData?: IServicio;
}

interface IFormValues {
  readonly nombre: string;
  readonly tipoServicioId: string;
  readonly duracion: string;
  readonly precio: string;
  readonly descripcion: string;
  readonly esBono: boolean;
  readonly sesiones: string;
  readonly tieneDescuento: boolean;
  readonly descuento: string;
}

type TFieldName =
  | 'nombre'
  | 'tipoServicioId'
  | 'duracionMinutos'
  | 'precioBase'
  | 'descripcion'
  | 'sesionesTotales'
  | 'porcentajeDescuento';

type TFieldErrors = Partial<Record<TFieldName, string>>;

type TFormState =
  | { readonly status: 'success'; readonly action: 'created' | 'updated' }
  | { readonly status: 'error'; readonly message?: string; readonly fieldErrors?: TFieldErrors }
  | null;

/** DOM order — drives the error summary and the "first invalid" focus. */
const FIELD_ORDER: readonly TFieldName[] = [
  'nombre',
  'tipoServicioId',
  'duracionMinutos',
  'precioBase',
  'descripcion',
  'sesionesTotales',
  'porcentajeDescuento',
];

const DURACION_CHIPS: readonly number[] = [30, 45, 60, 90, 120];
const DEFAULT_DURACION = 60;

const MODAL_ID = 'servicio-modal';
const FORM_ID = 'servicio-form';

const fieldId = (field: TFieldName): string => `servicio-${field}`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function isFieldName(value: unknown): value is TFieldName {
  return typeof value === 'string' && (FIELD_ORDER as readonly string[]).includes(value);
}

/** First issue per field; messages are i18n keys (see servicio.schema.ts). */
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

/** Euros → input text in the active locale («55,00» / «55.00»), no grouping. */
function precioToInput(precio: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(precio);
}

function buildInitialValues(initialData: IServicio | undefined, locale: string): IFormValues {
  if (initialData === undefined) {
    return {
      nombre: '',
      tipoServicioId: '',
      duracion: String(DEFAULT_DURACION),
      precio: '',
      descripcion: '',
      esBono: false,
      sesiones: String(SERVICIO_SESIONES_MIN),
      tieneDescuento: false,
      descuento: '',
    };
  }
  const tieneDescuento = initialData.tieneDescuento && initialData.porcentajeDescuento > 0;
  return {
    nombre: initialData.nombre,
    tipoServicioId: String(initialData.tipoServicioId),
    duracion: String(initialData.duracionMinutos),
    precio: precioToInput(initialData.precioBase, locale),
    descripcion: initialData.descripcion ?? '',
    esBono: initialData.esBono,
    sesiones: String(initialData.sesionesTotales ?? SERVICIO_SESIONES_MIN),
    tieneDescuento,
    descuento: tieneDescuento ? String(initialData.porcentajeDescuento) : '',
  };
}

function sameValues(a: IFormValues, b: IFormValues): boolean {
  return (Object.keys(a) as (keyof IFormValues)[]).every((key) => a[key] === b[key]);
}

function sameIdSet(a: readonly TCentroId[], b: readonly TCentroId[]): boolean {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((id) => right.has(id));
}

// ── Component ─────────────────────────────────────────────────────────────────

export const ServicioModal = ({
  open,
  onClose,
  onSuccess,
  mode,
  servicioId,
  initialData,
}: IServicioModalProps): React.ReactElement => {
  const { t, i18n } = useTranslation('rituales');
  const locale = i18n.language;
  const { success: toastSuccess } = useToast();
  const uid = useId().replace(/:/g, '');

  const isCreate = mode === 'create';
  const editId = servicioId ?? initialData?.id;
  // Edit needs the servicio row: the page passes it as `initialData`.
  const isFormReady = isCreate || (initialData !== undefined && editId !== undefined);

  const { tipoServicios, isLoading: tiposLoading, isError: tiposError } = useTipoServicios();
  const {
    data: centros = [],
    isLoading: centrosLoading,
    isError: centrosError,
  } = useCentrosActivos();
  const { data: existingCentroIds = [], isLoading: existingCentrosLoading } = useServicioCentros(
    isCreate ? undefined : editId,
  );

  const createMutation = useCreateServicio();
  const updateMutation = useUpdateServicio();

  const [initialValues] = useState<IFormValues>(() => buildInitialValues(initialData, locale));
  const [values, setValues] = useState<IFormValues>(initialValues);
  // Until the user touches the picker, the selection mirrors what is stored.
  const [userCentroIds, setUserCentroIds] = useState<readonly TCentroId[] | null>(null);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const nombreRef = useRef<HTMLInputElement>(null);

  const selectedCentroIds = userCentroIds ?? existingCentroIds;

  // ── Submit ──────────────────────────────────────────────────────────────────

  const formAction = async (_prev: TFormState, submitted: IFormValues): Promise<TFormState> => {
    const sesiones = tryParseEntero(submitted.sesiones);
    const raw: TServicioFormInput = {
      nombre: submitted.nombre,
      tipoServicioId: submitted.tipoServicioId,
      duracionMinutos: submitted.duracion,
      precioBase: submitted.precio,
      esBono: submitted.esBono,
      sesionesTotales: sesiones ?? undefined,
      tieneDescuento: submitted.tieneDescuento,
      porcentajeDescuento: submitted.descuento,
      descripcion: submitted.descripcion,
      centroIds: [...selectedCentroIds],
    };

    const parsed = servicioFormSchema.safeParse(raw);
    if (!parsed.success) return { status: 'error', fieldErrors: buildFieldErrors(parsed.error) };
    const data = parsed.data;

    try {
      if (isCreate) {
        await createMutation.mutateAsync({
          dto: {
            nombre: data.nombre,
            tipoServicioId: data.tipoServicioId,
            duracionMinutos: data.duracionMinutos,
            precioBase: data.precioBase,
            esBono: data.esBono,
            sesionesTotales: data.sesionesTotales,
            tieneDescuento: data.tieneDescuento,
            porcentajeDescuento: data.porcentajeDescuento,
            descripcion: data.descripcion === '' ? undefined : data.descripcion,
          },
          centroIds: data.centroIds,
        });
        return { status: 'success', action: 'created' };
      }

      if (editId === undefined) return { status: 'error', message: t('modal.missingData') };
      await updateMutation.mutateAsync({
        id: editId,
        dto: {
          nombre: data.nombre,
          tipoServicioId: data.tipoServicioId,
          duracionMinutos: data.duracionMinutos,
          precioBase: data.precioBase,
          // Explicit booleans: `false` means «quitar» (adapter writes
          // permite_bono=false + sesiones_totales=null / descuento=0).
          esBono: data.esBono,
          sesionesTotales: data.sesionesTotales,
          tieneDescuento: data.tieneDescuento,
          porcentajeDescuento: data.porcentajeDescuento,
          // '' clears the stored description.
          descripcion: data.descripcion === '' ? null : data.descripcion,
        },
        // Only touch assignments when the user changed them; the hook diffs
        // against the stored rows.
        centroIds: userCentroIds === null ? undefined : data.centroIds,
      });
      return { status: 'success', action: 'updated' };
    } catch (err) {
      return {
        status: 'error',
        message: err instanceof Error && err.message !== '' ? err.message : t('modal.genericError'),
      };
    }
  };

  const [state, dispatch, isPending] = useActionState<TFormState, IFormValues>(formAction, null);

  // Success — toast, close, notify the parent.
  useEffect(() => {
    if (state?.status === 'success') {
      toastSuccess(t(state.action === 'created' ? 'toast.created' : 'toast.updated'));
      onClose();
      onSuccess?.(state.action);
    }
  }, [state, onSuccess, onClose, toastSuccess, t]);

  // Focus «Nombre» on open. Runs after the Modal's focus trap (child effects
  // first), so it overrides its "first focusable" (= ✕) default.
  useEffect(() => {
    if (!open || !isFormReady) return;
    nombreRef.current?.focus();
  }, [open, isFormReady]);

  // After a failed validation, move focus to the first invalid control.
  useEffect(() => {
    if (state?.status !== 'error' || state.fieldErrors === undefined) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  // ── Derived ─────────────────────────────────────────────────────────────────

  const centrosDirty = userCentroIds !== null && !sameIdSet(userCentroIds, existingCentroIds);
  const isDirty = !sameValues(values, initialValues) || centrosDirty;

  const fieldErrors: TFieldErrors = state?.status === 'error' ? (state.fieldErrors ?? {}) : {};
  const errorText = (field: TFieldName): string | undefined => {
    const key = fieldErrors[field];
    return key === undefined ? undefined : t(key);
  };
  const formMessage = state?.status === 'error' ? state.message : undefined;

  const fieldLabels: Record<TFieldName, string> = {
    nombre: t('form.nombre.label'),
    tipoServicioId: t('form.tipoServicio.label'),
    duracionMinutos: t('form.duracion.label'),
    precioBase: t('form.precio.label'),
    descripcion: t('modal.fields.descripcion'),
    sesionesTotales: t('form.sesionesTotales.label'),
    porcentajeDescuento: t('form.porcentajeDescuento.label'),
  };
  const invalidFields = FIELD_ORDER.filter((field) => fieldErrors[field] !== undefined);

  const selectedTipoId = tryParseEntero(values.tipoServicioId);
  const selectedTipo =
    selectedTipoId !== null
      ? (tipoServicios.find((tipo) => tipo.id === selectedTipoId) ?? null)
      : null;
  const tone = servicioCategoryTone(selectedTipo?.id ?? null, tipoServicios);

  const storedTipo =
    initialData !== undefined
      ? (tipoServicios.find((tipo) => tipo.id === initialData.tipoServicioId) ?? null)
      : null;
  const headerTone = isCreate
    ? 'neutral'
    : servicioCategoryTone(initialData?.tipoServicioId ?? null, tipoServicios);

  const eyebrow =
    !isCreate && editId !== undefined && storedTipo !== null
      ? `${deriveServicioCode(storedTipo.nombre, editId)} · ${storedTipo.nombre}`
      : t('modal.create.eyebrow');

  const duracion = tryParseEntero(values.duracion);
  const precioBase = tryParsePrecio(values.precio);
  const descuentoRaw = tryParseEntero(values.descuento);
  const descuento =
    values.tieneDescuento &&
    descuentoRaw !== null &&
    descuentoRaw >= SERVICIO_DESCUENTO_MIN &&
    descuentoRaw <= SERVICIO_DESCUENTO_MAX
      ? descuentoRaw
      : null;
  const sesionesValue = tryParseEntero(values.sesiones);
  const precioFinal = precioBase !== null ? calcularPrecioFinal(precioBase, descuento ?? 0) : null;

  const draft: IServicioDraftView = {
    code:
      isCreate || editId === undefined
        ? t('modal.preview.codeNew')
        : deriveServicioCode(selectedTipo?.nombre ?? storedTipo?.nombre ?? '', editId),
    categoria: selectedTipo?.nombre ?? null,
    tone,
    estado: initialData?.estado ?? 'activo',
    nombre: values.nombre,
    descripcion: values.descripcion,
    duracion,
    precioBase,
    descuento,
    sesiones: values.esBono ? (sesionesValue ?? 0) : null,
    centrosCount: new Set(selectedCentroIds).size,
    precioFinal,
  };

  const title = isCreate ? t('modal.create.title') : t('modal.edit.title');
  const submitLabel = isCreate ? t('modal.submit.create') : t('modal.submit.edit');
  const disabled = isPending;

  // ── Handlers ────────────────────────────────────────────────────────────────

  const setField = <K extends keyof IFormValues>(key: K, value: IFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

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

  // `onSubmit` + `startTransition` (precedent: ClienteModal) — the action gets
  // the controlled values instead of FormData.
  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isFormReady) return;
    const submitted = values;
    startTransition(() => {
      dispatch(submitted);
    });
  };

  const stepSesiones = (delta: number) => {
    const current = sesionesValue ?? SERVICIO_SESIONES_MIN;
    setField('sesiones', String(Math.max(SERVICIO_SESIONES_MIN, current + delta)));
  };

  const handleArchived = () => {
    setIsArchiveOpen(false);
    onClose();
    onSuccess?.('deleted');
  };

  // ── Body ────────────────────────────────────────────────────────────────────

  const sectionId = (name: string): string => `${MODAL_ID}-${uid}-${name}`;

  const renderForm = (): React.ReactElement => (
    <S.StyledForm
      id={FORM_ID}
      ref={formRef}
      onSubmit={handleSubmit}
      aria-busy={isPending}
      noValidate
    >
      {invalidFields.length > 0 && (
        <S.StyledErrorSummary role="alert">
          <IcoWarning />
          <span>
            {t('modal.errorSummary', {
              count: invalidFields.length,
              fields: invalidFields.map((field) => fieldLabels[field]).join(', '),
            })}
          </span>
        </S.StyledErrorSummary>
      )}
      {formMessage !== undefined && (
        <S.StyledFormBanner role="alert">{formMessage}</S.StyledFormBanner>
      )}

      {/* ── Datos del servicio ── */}
      <S.StyledSection aria-labelledby={sectionId('datos')}>
        <S.StyledSectionTitle id={sectionId('datos')}>
          {t('modal.sections.datos')}
        </S.StyledSectionTitle>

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
              ref={nombreRef}
              name="nombre"
              autoComplete="off"
              placeholder={t('form.nombre.placeholder')}
              value={values.nombre}
              onChange={(event) => {
                setField('nombre', event.currentTarget.value);
              }}
              disabled={disabled}
              hasError={fieldErrors.nombre !== undefined}
            />
          )}
        </FormField>

        <S.StyledFormRow>
          <FormField
            id={fieldId('tipoServicioId')}
            label={t('form.tipoServicio.label')}
            required
            requiredAriaSuffix={t('modal.required')}
            errorText={errorText('tipoServicioId')}
            helperText={
              tiposLoading
                ? t('modal.categorias.loading')
                : tiposError
                  ? t('modal.categorias.error')
                  : undefined
            }
          >
            {(ctrl) => (
              <S.StyledSelectWrap>
                {selectedTipo !== null && <S.StyledSelectDot $tone={tone} aria-hidden="true" />}
                <S.StyledSelect
                  id={ctrl.id}
                  name="tipoServicioId"
                  value={values.tipoServicioId}
                  onChange={(event) => {
                    setField('tipoServicioId', event.currentTarget.value);
                  }}
                  disabled={disabled || tiposLoading}
                  aria-required={ctrl['aria-required']}
                  aria-invalid={ctrl['aria-invalid']}
                  aria-describedby={ctrl['aria-describedby']}
                  data-empty={values.tipoServicioId === ''}
                  $hasError={fieldErrors.tipoServicioId !== undefined}
                  $hasDot={selectedTipo !== null}
                >
                  <option value="" disabled>
                    {t('form.tipoServicio.placeholder')}
                  </option>
                  {tipoServicios.map((tipo) => (
                    <option key={tipo.id} value={String(tipo.id)}>
                      {tipo.nombre}
                    </option>
                  ))}
                </S.StyledSelect>
                <S.StyledSelectChevron aria-hidden="true">
                  <IcoChevronDown />
                </S.StyledSelectChevron>
              </S.StyledSelectWrap>
            )}
          </FormField>

          <FormField
            id={fieldId('duracionMinutos')}
            label={t('form.duracion.label')}
            required
            requiredAriaSuffix={t('modal.required')}
            errorText={errorText('duracionMinutos')}
          >
            {(ctrl) => (
              <div>
                <Input
                  {...ctrl}
                  name="duracionMinutos"
                  inputMode="numeric"
                  autoComplete="off"
                  leadingSlot={<IcoClock />}
                  trailingSlot={
                    <S.StyledUnit aria-hidden="true">{t('modal.fields.minUnit')}</S.StyledUnit>
                  }
                  value={values.duracion}
                  onChange={(event) => {
                    setField('duracion', event.currentTarget.value);
                  }}
                  disabled={disabled}
                  hasError={fieldErrors.duracionMinutos !== undefined}
                />
                <S.StyledChipRow role="group" aria-label={t('modal.fields.duracionChips')}>
                  {DURACION_CHIPS.map((minutes) => (
                    <S.StyledChip
                      key={minutes}
                      type="button"
                      aria-pressed={duracion === minutes}
                      aria-label={t('modal.fields.duracionChip', { min: minutes })}
                      disabled={disabled}
                      onClick={() => {
                        setField('duracion', String(minutes));
                      }}
                    >
                      {minutes}
                    </S.StyledChip>
                  ))}
                </S.StyledChipRow>
              </div>
            )}
          </FormField>
        </S.StyledFormRow>

        <S.StyledFormRow>
          <FormField
            id={fieldId('precioBase')}
            label={t('form.precio.label')}
            required
            requiredAriaSuffix={t('modal.required')}
            errorText={errorText('precioBase')}
          >
            {(ctrl) => (
              <Input
                {...ctrl}
                name="precioBase"
                inputMode="decimal"
                autoComplete="off"
                placeholder={precioToInput(0, locale)}
                trailingSlot={<S.StyledUnit aria-hidden="true">€</S.StyledUnit>}
                value={values.precio}
                onChange={(event) => {
                  setField('precio', event.currentTarget.value);
                }}
                disabled={disabled}
                hasError={fieldErrors.precioBase !== undefined}
              />
            )}
          </FormField>

          <div>
            <S.StyledFieldLabel htmlFor={`${MODAL_ID}-precio-final`}>
              {t('modal.fields.precioFinal')}
            </S.StyledFieldLabel>
            <S.StyledPriceOutput
              id={`${MODAL_ID}-precio-final`}
              aria-live="off"
              $highlight={precioFinal !== null && descuento !== null}
            >
              <S.StyledPriceValue $empty={precioFinal === null}>
                {precioFinal !== null
                  ? formatEuros(precioFinal, locale)
                  : t('modal.precioFinal.empty')}
              </S.StyledPriceValue>
              {precioBase !== null && descuento !== null && (
                <S.StyledPriceDetail>
                  {t('modal.precioFinal.discountDetail', {
                    base: formatEuros(precioBase, locale),
                    pct: descuento,
                  })}
                </S.StyledPriceDetail>
              )}
            </S.StyledPriceOutput>
          </div>
        </S.StyledFormRow>

        <FormField
          id={fieldId('descripcion')}
          label={
            <>
              {t('modal.fields.descripcion')}
              <S.StyledOptionalHint>{t('modal.optional')}</S.StyledOptionalHint>
            </>
          }
          errorText={errorText('descripcion')}
        >
          {(ctrl) => (
            <Textarea
              {...ctrl}
              // The Textarea's own counter id is overridden by the spread
              // above, so both references are composed here.
              aria-describedby={[ctrl['aria-describedby'], `${fieldId('descripcion')}-counter`]
                .filter(Boolean)
                .join(' ')}
              name="descripcion"
              placeholder={t('modal.fields.descripcionPlaceholder')}
              value={values.descripcion}
              onChange={(event) => {
                setField('descripcion', event.currentTarget.value);
              }}
              disabled={disabled}
              hasError={fieldErrors.descripcion !== undefined}
              maxLength={SERVICIO_DESCRIPCION_MAX}
              showCounter
              rows={2}
            />
          )}
        </FormField>
      </S.StyledSection>

      {/* ── Opciones ── */}
      <S.StyledSection aria-labelledby={sectionId('opciones')}>
        <S.StyledSectionTitle id={sectionId('opciones')}>
          {t('modal.sections.opciones')}
        </S.StyledSectionTitle>
        <S.StyledOptionsRow>
          <S.StyledOptionCard $active={values.esBono}>
            <Switch
              size="sm"
              label={t('form.esBono.label')}
              checked={values.esBono}
              onChange={(checked) => {
                setField('esBono', checked);
              }}
              disabled={disabled}
            />
            {values.esBono && (
              <FormField
                id={fieldId('sesionesTotales')}
                label={t('form.sesionesTotales.label')}
                required
                requiredAriaSuffix={t('modal.required')}
                errorText={errorText('sesionesTotales')}
              >
                {(ctrl) => (
                  <S.StyledStepper $hasError={fieldErrors.sesionesTotales !== undefined}>
                    <S.StyledStepperButton
                      type="button"
                      aria-label={t('modal.fields.sesionesDecrease')}
                      aria-controls={ctrl.id}
                      disabled={disabled || (sesionesValue ?? 0) <= SERVICIO_SESIONES_MIN}
                      onClick={() => {
                        stepSesiones(-1);
                      }}
                    >
                      <IcoMinus />
                    </S.StyledStepperButton>
                    <S.StyledStepperInput
                      {...ctrl}
                      name="sesionesTotales"
                      inputMode="numeric"
                      autoComplete="off"
                      value={values.sesiones}
                      onChange={(event) => {
                        setField('sesiones', event.currentTarget.value);
                      }}
                      disabled={disabled}
                    />
                    <S.StyledStepperButton
                      type="button"
                      aria-label={t('modal.fields.sesionesIncrease')}
                      aria-controls={ctrl.id}
                      disabled={disabled}
                      onClick={() => {
                        stepSesiones(1);
                      }}
                    >
                      <IcoPlus />
                    </S.StyledStepperButton>
                  </S.StyledStepper>
                )}
              </FormField>
            )}
          </S.StyledOptionCard>

          <S.StyledOptionCard $active={values.tieneDescuento}>
            <Switch
              size="sm"
              label={t('form.tieneDescuento.label')}
              checked={values.tieneDescuento}
              onChange={(checked) => {
                setField('tieneDescuento', checked);
              }}
              disabled={disabled}
            />
            {values.tieneDescuento && (
              <FormField
                id={fieldId('porcentajeDescuento')}
                label={t('form.porcentajeDescuento.label')}
                required
                requiredAriaSuffix={t('modal.required')}
                errorText={errorText('porcentajeDescuento')}
              >
                {(ctrl) => (
                  <Input
                    {...ctrl}
                    name="porcentajeDescuento"
                    inputMode="numeric"
                    autoComplete="off"
                    trailingSlot={<S.StyledUnit aria-hidden="true">%</S.StyledUnit>}
                    value={values.descuento}
                    onChange={(event) => {
                      setField('descuento', event.currentTarget.value);
                    }}
                    disabled={disabled}
                    hasError={fieldErrors.porcentajeDescuento !== undefined}
                  />
                )}
              </FormField>
            )}
          </S.StyledOptionCard>
        </S.StyledOptionsRow>
      </S.StyledSection>

      {/* ── Disponible en centros ── */}
      <ServicioCentroPicker
        centros={centros}
        selected={selectedCentroIds}
        onChange={setUserCentroIds}
        isLoading={centrosLoading || (!isCreate && existingCentrosLoading)}
        isError={centrosError}
        disabled={disabled}
        titleId={sectionId('centros')}
      />
    </S.StyledForm>
  );

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <S.StyledServicioModal
        open={open}
        onClose={requestClose}
        id={MODAL_ID}
        size="xl"
        position="center"
        closeOnBackdropClick={false}
        closeOnEscape={false}
      >
        <Modal.Header showCloseButton={false}>
          <S.StyledSheetGrabber aria-hidden="true" />
          <S.StyledHeaderRow>
            <S.StyledHeaderIcon $tone={headerTone} aria-hidden="true">
              {isCreate ? <IcoPlus /> : <IcoServicio />}
            </S.StyledHeaderIcon>
            <S.StyledHeaderMain>
              <S.StyledEyebrow>{eyebrow}</S.StyledEyebrow>
              <S.StyledTitle id={`${MODAL_ID}-title`}>{title}</S.StyledTitle>
              <S.StyledSubtitle>{t('modal.subtitle')}</S.StyledSubtitle>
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

        <S.StyledBody padding="none">
          <S.StyledFormScroll>
            {isFormReady ? (
              renderForm()
            ) : (
              <S.StyledFormBanner role="alert">{t('modal.missingData')}</S.StyledFormBanner>
            )}
          </S.StyledFormScroll>

          {isFormReady && (
            <S.StyledAside aria-label={t('modal.sections.preview')}>
              <div>
                <S.StyledAsideTitle as="p" aria-hidden="true">
                  {t('modal.sections.preview')}
                </S.StyledAsideTitle>
                <ServicioPreview draft={draft} locale={locale} />
              </div>
              <ServicioSummary draft={draft} locale={locale} titleId={sectionId('summary')} />
            </S.StyledAside>
          )}
        </S.StyledBody>

        {isFormReady && <ServicioPriceBar draft={draft} locale={locale} />}

        <S.StyledFooter align="between">
          <S.StyledFooterLeft>
            {isCreate && (
              <S.StyledRequiredNote>
                <S.StyledRequiredMark aria-hidden="true">*</S.StyledRequiredMark>
                {t('modal.requiredNote')}
              </S.StyledRequiredNote>
            )}
            {!isCreate && isFormReady && (
              <Button
                variant="outlined"
                color="error"
                shape="pill"
                type="button"
                disabled={isPending}
                onClick={() => {
                  setIsArchiveOpen(true);
                }}
              >
                {t('modal.delete.label')}
              </Button>
            )}
            {!isCreate && (
              <span aria-live="polite">
                {isDirty && <S.StyledUnsaved>{t('modal.unsaved')}</S.StyledUnsaved>}
              </span>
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
        </S.StyledFooter>
      </S.StyledServicioModal>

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

      {!isCreate && (
        <ArchiveServicioDialog
          open={isArchiveOpen}
          servicio={initialData ?? null}
          onClose={() => {
            setIsArchiveOpen(false);
          }}
          onArchived={handleArchived}
        />
      )}
    </>
  );
};
