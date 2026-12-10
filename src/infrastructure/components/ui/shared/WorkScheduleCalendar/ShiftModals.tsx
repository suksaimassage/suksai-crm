/**
 * ShiftModals.tsx — «Añadir horario» and «Editar turno» (redesign Fase 5).
 *
 * Both compose the common Modal (focus trap, focus return, scroll lock,
 * role="dialog" + aria-modal + aria-labelledby) re-skinned by StyledShiftModal:
 * centred card on desktop, bottom sheet ≤ md. CRUD convention: they close ONLY
 * through ✕ or Cancelar — never Escape or a backdrop click.
 *
 * A rejected write (TShiftWriteOutcome 'overlap' | 'invalid') keeps the modal
 * open and shows the inline «Horario solapado» warning (the consumer must NOT
 * also toast the overlap). Only active therapists are offered in the selector.
 * Editing any field clears the warning.
 */

import { memo, useEffect, useId, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { HORARIO_ETIQUETA_MAX_LENGTH } from '@domain/index';
import { Modal } from '@infra/components/ui/common/Modal';
import { Button } from '@infra/components/ui/common/Button';
import {
  AlertIcon,
  CalendarIcon,
  ClockIcon,
  CloseIcon,
  PlusIcon,
} from './WorkScheduleCalendar.icons';
import {
  SHIFT_COLORS,
  dateFromKey,
  formatShortDay,
  getInitials,
  shiftMinutes,
} from './WorkScheduleCalendar.utils';
import { useDurationLabel } from './ShiftDetail';
import * as R from './WorkScheduleCalendar.redesign.styles';
import type {
  Employee,
  EmployeeTone,
  Shift,
  ShiftColor,
  ShiftDraft,
  ShiftDraftTipo,
  TShiftWriteOutcome,
} from './WorkScheduleCalendar.types';

/** Domain limit mirroring the DB CHECK check_horario_etiqueta_len (≤ 60 chars). */
const LABEL_MAX_LENGTH = HORARIO_ETIQUETA_MAX_LENGTH;

// Day-of-week values follow the DB convention (1=Monday … 7=Sunday). Labels are
// resolved at render time via t('workSchedule.weekdays.<n>').
const DIA_SEMANA_VALUES: readonly number[] = [1, 2, 3, 4, 5, 6, 7];

const COLOR_LABEL_KEY: Record<ShiftColor, string> = {
  primary: 'workSchedule.editModal.colorPrimary',
  secondary: 'workSchedule.editModal.colorSecondary',
  success: 'workSchedule.editModal.colorSuccess',
  warning: 'workSchedule.editModal.colorWarning',
  error: 'workSchedule.editModal.colorError',
};

type TRejection = Exclude<TShiftWriteOutcome, 'accepted'>;

// ─── Shared parts ─────────────────────────────────────────────────────────────

interface IModalHeadProps {
  readonly titleId: string;
  readonly icon: ReactElement;
  readonly accentIcon: boolean;
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly onClose: () => void;
}

/**
 * Header CONTENT only. `Modal` requires `Modal.Header` as a DIRECT child (it
 * checks `displayName`), so callers wrap this in `<Modal.Header>` themselves.
 */
const ModalHead = ({
  titleId,
  icon,
  accentIcon,
  eyebrow,
  title,
  subtitle,
  onClose,
}: IModalHeadProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  return (
    <>
      <R.StyledSheetGrabber aria-hidden="true" />
      <R.StyledModalHeadRow>
        <R.StyledModalIcon $accent={accentIcon} aria-hidden="true">
          {icon}
        </R.StyledModalIcon>
        <R.StyledModalHeadMain>
          <R.StyledModalEyebrow>{eyebrow}</R.StyledModalEyebrow>
          <R.StyledModalTitle id={titleId}>{title}</R.StyledModalTitle>
          <R.StyledModalSubtitle>{subtitle}</R.StyledModalSubtitle>
        </R.StyledModalHeadMain>
        <R.StyledRoundClose
          type="button"
          onClick={onClose}
          aria-label={t('workSchedule.closeAriaLabel')}
        >
          <CloseIcon />
        </R.StyledRoundClose>
      </R.StyledModalHeadRow>
    </>
  );
};

const RejectionAlert = ({
  rejection,
  onDismiss,
}: {
  readonly rejection: TRejection;
  readonly onDismiss: () => void;
}): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const prefix = rejection === 'overlap' ? 'overlap' : 'invalidRange';
  return (
    <R.StyledInlineAlert role="alert">
      <AlertIcon />
      <R.StyledInlineAlertText>
        <strong>{t(`workSchedule.errors.${prefix}Title`)}</strong>
        <span>{t(`workSchedule.errors.${prefix}Description`)}</span>
      </R.StyledInlineAlertText>
      <R.StyledAlertDismiss
        type="button"
        onClick={onDismiss}
        aria-label={t('workSchedule.errors.dismiss')}
      >
        <CloseIcon />
      </R.StyledAlertDismiss>
    </R.StyledInlineAlert>
  );
};

/**
 * Therapists offered in the modal selector: active ones only. `keepId` stays
 * listed even when inactive so «Editar turno» of an inactive owner's shift
 * keeps a valid selected value.
 */
const selectableEmployees = (
  employees: readonly Employee[],
  keepId?: string,
): readonly Employee[] => employees.filter((e) => e.isActive !== false || e.id === keepId);

interface IEmployeeSelectProps {
  readonly id: string;
  readonly value: string;
  readonly employees: readonly Employee[];
  readonly toneById: ReadonlyMap<string, EmployeeTone>;
  readonly onChange: (employeeId: string) => void;
}

/** Native select (keyboard/AT friendly) with the chosen therapist's avatar. */
const EmployeeSelect = ({
  id,
  value,
  employees,
  toneById,
  onChange,
}: IEmployeeSelectProps): ReactElement => {
  const selected = employees.find((e) => e.id === value);
  return (
    <R.StyledControl>
      {selected !== undefined && (
        <span data-lead aria-hidden="true">
          <R.StyledToneAvatar $tone={toneById.get(selected.id) ?? 'e'} $size="sm">
            {getInitials(selected.name)}
          </R.StyledToneAvatar>
        </span>
      )}
      <R.StyledSelect
        id={id}
        $hasLead={selected !== undefined}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      >
        {employees.map((emp) => (
          <option key={emp.id} value={emp.id}>
            {emp.name}
          </option>
        ))}
      </R.StyledSelect>
    </R.StyledControl>
  );
};

interface ITimeFieldsProps {
  readonly idPrefix: string;
  readonly start: string;
  readonly end: string;
  readonly startLabel: string;
  readonly endLabel: string;
  readonly onStart: (value: string) => void;
  readonly onEnd: (value: string) => void;
}

const TimeFields = ({
  idPrefix,
  start,
  end,
  startLabel,
  endLabel,
  onStart,
  onEnd,
}: ITimeFieldsProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const durationLabel = useDurationLabel();
  const minutes = shiftMinutes(start, end);
  return (
    <R.StyledField>
      <R.StyledFieldRow>
        <R.StyledField>
          <R.StyledFieldLabel htmlFor={`${idPrefix}-start`}>{startLabel}</R.StyledFieldLabel>
          <R.StyledControl>
            <span data-lead aria-hidden="true">
              <ClockIcon />
            </span>
            <R.StyledInput
              id={`${idPrefix}-start`}
              type="time"
              $hasLead
              value={start}
              onChange={(e) => {
                onStart(e.target.value);
              }}
            />
          </R.StyledControl>
        </R.StyledField>
        <R.StyledField>
          <R.StyledFieldLabel htmlFor={`${idPrefix}-end`}>{endLabel}</R.StyledFieldLabel>
          <R.StyledControl>
            <span data-lead aria-hidden="true">
              <ClockIcon />
            </span>
            <R.StyledInput
              id={`${idPrefix}-end`}
              type="time"
              $hasLead
              value={end}
              onChange={(e) => {
                onEnd(e.target.value);
              }}
            />
          </R.StyledControl>
        </R.StyledField>
      </R.StyledFieldRow>
      {minutes > 0 && (
        <R.StyledDuration aria-live="polite">
          {t('workSchedule.durationSummary', { value: durationLabel(minutes) })}
        </R.StyledDuration>
      )}
    </R.StyledField>
  );
};

// ─── «Añadir horario» ─────────────────────────────────────────────────────────

interface ICreateShiftModalProps {
  readonly draft: ShiftDraft | null;
  readonly open: boolean;
  readonly employees: readonly Employee[];
  readonly toneById: ReadonlyMap<string, EmployeeTone>;
  readonly contextLabel: string | undefined;
  readonly onClose: () => void;
  readonly onCreate: (draft: ShiftDraft) => TShiftWriteOutcome;
}

const CreateShiftModalImpl = ({
  draft,
  open,
  employees,
  toneById,
  contextLabel,
  onClose,
  onCreate,
}: ICreateShiftModalProps): ReactElement | null => {
  const { t } = useTranslation('terapeutas');
  const uid = useId().replace(/:/g, '');
  const modalId = `ws-create-${uid}`;
  const [local, setLocal] = useState<ShiftDraft | null>(null);
  const [rejection, setRejection] = useState<TRejection | null>(null);

  useEffect(() => {
    if (!draft) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync the incoming draft prop into a local editable copy (documented prop→state exception)
    setLocal({ ...draft, tipo: draft.tipo ?? 'especifico', diaSemana: draft.diaSemana ?? 1 });
  }, [draft]);

  if (!local) return null;

  // A stale warning must not survive a close/reopen.
  const handleClose = (): void => {
    setRejection(null);
    onClose();
  };

  const update = <K extends keyof ShiftDraft>(key: K, value: ShiftDraft[K]): void => {
    setRejection(null);
    setLocal((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const activeTipo: ShiftDraftTipo = local.tipo ?? 'especifico';
  const tipos: readonly ShiftDraftTipo[] = ['especifico', 'recurrente'];

  const handleTipoKey = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next: ShiftDraftTipo = activeTipo === 'especifico' ? 'recurrente' : 'especifico';
    update('tipo', next);
    const group = e.currentTarget.parentElement;
    group?.querySelector<HTMLButtonElement>(`[data-tipo="${next}"]`)?.focus();
  };

  // Only active therapists are selectable; a draft preselecting an inactive one
  // (e.g. «+» on its row) falls back to the first active therapist.
  const selectable = selectableEmployees(employees);
  const employeeId = selectable.some((e) => e.id === local.employeeId)
    ? local.employeeId
    : (selectable.at(0)?.id ?? local.employeeId);

  const handleSubmit = (): void => {
    const outcome = onCreate({ ...local, employeeId });
    if (outcome !== 'accepted') setRejection(outcome);
  };

  const eyebrow =
    contextLabel !== undefined && contextLabel !== ''
      ? t('workSchedule.addModal.eyebrow', { centro: contextLabel })
      : t('workSchedule.addModal.eyebrowNoContext');

  return (
    <R.StyledShiftModal
      open={open}
      onClose={handleClose}
      id={modalId}
      size="md"
      position="center"
      closeOnBackdropClick={false}
      closeOnEscape={false}
    >
      <Modal.Header showCloseButton={false}>
        <ModalHead
          titleId={`${modalId}-title`}
          icon={<CalendarIcon />}
          accentIcon={false}
          eyebrow={eyebrow}
          title={t('workSchedule.addShiftTitle')}
          subtitle={t('workSchedule.addModal.subtitle')}
          onClose={handleClose}
        />
      </Modal.Header>

      <Modal.Body padding="md" scrollable>
        <R.StyledForm>
          {rejection !== null && (
            <RejectionAlert
              rejection={rejection}
              onDismiss={() => {
                setRejection(null);
              }}
            />
          )}

          <R.StyledField>
            <R.StyledFieldLabel htmlFor={`${modalId}-emp`}>
              {t('workSchedule.terapeutaLabel')}
            </R.StyledFieldLabel>
            <EmployeeSelect
              id={`${modalId}-emp`}
              value={employeeId}
              employees={selectable}
              toneById={toneById}
              onChange={(v) => {
                update('employeeId', v);
              }}
            />
          </R.StyledField>

          <R.StyledField>
            <R.StyledFieldLabel as="span" id={`${modalId}-tipo`}>
              {t('workSchedule.tipoHorarioLabel')}
            </R.StyledFieldLabel>
            <R.StyledSegment role="radiogroup" aria-labelledby={`${modalId}-tipo`}>
              {tipos.map((tipo) => {
                const checked = activeTipo === tipo;
                return (
                  <R.StyledSegmentBtn
                    key={tipo}
                    type="button"
                    role="radio"
                    data-tipo={tipo}
                    aria-checked={checked}
                    tabIndex={checked ? 0 : -1}
                    $active={checked}
                    onKeyDown={handleTipoKey}
                    onClick={() => {
                      update('tipo', tipo);
                    }}
                  >
                    {tipo === 'especifico'
                      ? t('workSchedule.tipoEspecifico')
                      : t('workSchedule.tipoRecurrente')}
                  </R.StyledSegmentBtn>
                );
              })}
            </R.StyledSegment>
          </R.StyledField>

          {activeTipo === 'especifico' ? (
            <R.StyledField>
              <R.StyledFieldLabel htmlFor={`${modalId}-date`}>
                {t('workSchedule.fechaLabel')}
              </R.StyledFieldLabel>
              <R.StyledControl>
                <span data-lead aria-hidden="true">
                  <CalendarIcon />
                </span>
                <R.StyledInput
                  id={`${modalId}-date`}
                  type="date"
                  $hasLead
                  value={local.date}
                  onChange={(e) => {
                    update('date', e.target.value);
                  }}
                />
              </R.StyledControl>
            </R.StyledField>
          ) : (
            <R.StyledField>
              <R.StyledFieldLabel htmlFor={`${modalId}-dia`}>
                {t('workSchedule.diaSemanaLabel')}
              </R.StyledFieldLabel>
              <R.StyledControl>
                <span data-lead aria-hidden="true">
                  <CalendarIcon />
                </span>
                <R.StyledSelect
                  id={`${modalId}-dia`}
                  $hasLead
                  value={local.diaSemana ?? 1}
                  onChange={(e) => {
                    update('diaSemana', Number(e.target.value));
                  }}
                >
                  {DIA_SEMANA_VALUES.map((d) => (
                    <option key={d} value={d}>
                      {t(`workSchedule.weekdays.${String(d)}`)}
                    </option>
                  ))}
                </R.StyledSelect>
              </R.StyledControl>
            </R.StyledField>
          )}

          <TimeFields
            idPrefix={modalId}
            start={local.startTime}
            end={local.endTime}
            startLabel={t('workSchedule.horaInicioLabel')}
            endLabel={t('workSchedule.horaFinLabel')}
            onStart={(v) => {
              update('startTime', v);
            }}
            onEnd={(v) => {
              update('endTime', v);
            }}
          />
        </R.StyledForm>
      </Modal.Body>

      <Modal.Footer align="right">
        <R.StyledFooterGroup>
          <Button
            type="button"
            variant="outlined"
            color="neutral"
            shape="pill"
            onClick={handleClose}
          >
            {t('workSchedule.cancelar')}
          </Button>
          <Button
            type="button"
            variant="solid"
            color="primary"
            shape="pill"
            iconStart={<PlusIcon />}
            onClick={handleSubmit}
          >
            {t('workSchedule.añadir')}
          </Button>
        </R.StyledFooterGroup>
      </Modal.Footer>
    </R.StyledShiftModal>
  );
};

export const CreateShiftModal = memo(CreateShiftModalImpl);
CreateShiftModal.displayName = 'CreateShiftModal';

// ─── «Editar turno» ───────────────────────────────────────────────────────────

interface IEditShiftModalProps {
  readonly shift: Shift | null;
  readonly open: boolean;
  readonly employees: readonly Employee[];
  readonly toneById: ReadonlyMap<string, EmployeeTone>;
  readonly locale: string;
  readonly canDelete: boolean;
  readonly onClose: () => void;
  readonly onSave: (shift: Shift) => TShiftWriteOutcome;
  readonly onDelete: (id: string) => void;
}

const EditShiftModalImpl = ({
  shift,
  open,
  employees,
  toneById,
  locale,
  canDelete,
  onClose,
  onSave,
  onDelete,
}: IEditShiftModalProps): ReactElement | null => {
  const { t } = useTranslation('terapeutas');
  const uid = useId().replace(/:/g, '');
  const modalId = `ws-edit-${uid}`;
  const [local, setLocal] = useState<Shift | null>(null);
  const [rejection, setRejection] = useState<TRejection | null>(null);

  useEffect(() => {
    if (!shift) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync the incoming shift prop into a local editable copy (documented prop→state exception)
    setLocal({ ...shift });
  }, [shift]);

  if (!local) return null;

  // A stale warning must not survive a close/reopen.
  const handleClose = (): void => {
    setRejection(null);
    onClose();
  };

  const update = <K extends keyof Shift>(key: K, value: Shift[K]): void => {
    setRejection(null);
    setLocal((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleSave = (): void => {
    const outcome = onSave(local);
    if (outcome !== 'accepted') setRejection(outcome);
  };

  const employeeName = employees.find((e) => e.id === local.employeeId)?.name ?? '';
  const eyebrow = t('workSchedule.editModal.eyebrow', {
    name: employeeName,
    date: local.date !== '' ? formatShortDay(dateFromKey(local.date), locale) : '',
  });

  return (
    <R.StyledShiftModal
      open={open}
      onClose={handleClose}
      id={modalId}
      size="md"
      position="center"
      closeOnBackdropClick={false}
      closeOnEscape={false}
    >
      <Modal.Header showCloseButton={false}>
        <ModalHead
          titleId={`${modalId}-title`}
          icon={<ClockIcon />}
          accentIcon
          eyebrow={eyebrow}
          title={t('workSchedule.editModal.title')}
          subtitle={t('workSchedule.editModal.subtitle')}
          onClose={handleClose}
        />
      </Modal.Header>

      <Modal.Body padding="md" scrollable>
        <R.StyledForm>
          {rejection !== null && (
            <RejectionAlert
              rejection={rejection}
              onDismiss={() => {
                setRejection(null);
              }}
            />
          )}

          <R.StyledField>
            <R.StyledFieldLabel htmlFor={`${modalId}-emp`}>
              {t('workSchedule.editModal.employee')}
            </R.StyledFieldLabel>
            <EmployeeSelect
              id={`${modalId}-emp`}
              value={local.employeeId}
              employees={selectableEmployees(employees, shift?.employeeId)}
              toneById={toneById}
              onChange={(v) => {
                update('employeeId', v);
              }}
            />
          </R.StyledField>

          <R.StyledField>
            <R.StyledFieldLabel htmlFor={`${modalId}-date`}>
              {t('workSchedule.editModal.date')}
            </R.StyledFieldLabel>
            <R.StyledControl>
              <span data-lead aria-hidden="true">
                <CalendarIcon />
              </span>
              <R.StyledInput
                id={`${modalId}-date`}
                type="date"
                $hasLead
                value={local.date}
                onChange={(e) => {
                  update('date', e.target.value);
                }}
              />
            </R.StyledControl>
          </R.StyledField>

          <TimeFields
            idPrefix={modalId}
            start={local.startTime}
            end={local.endTime}
            startLabel={t('workSchedule.editModal.start')}
            endLabel={t('workSchedule.editModal.end')}
            onStart={(v) => {
              update('startTime', v);
            }}
            onEnd={(v) => {
              update('endTime', v);
            }}
          />

          <R.StyledField>
            <R.StyledFieldLabel htmlFor={`${modalId}-label`}>
              {t('workSchedule.editModal.label')}
            </R.StyledFieldLabel>
            <R.StyledInput
              id={`${modalId}-label`}
              type="text"
              maxLength={LABEL_MAX_LENGTH}
              placeholder={t('workSchedule.editModal.labelPlaceholder')}
              value={local.label ?? ''}
              onChange={(e) => {
                update('label', e.target.value === '' ? undefined : e.target.value);
              }}
            />
          </R.StyledField>

          <R.StyledField>
            <R.StyledFieldLabel as="span" id={`${modalId}-color`}>
              {t('workSchedule.editModal.color')}
            </R.StyledFieldLabel>
            <R.StyledColorChips role="group" aria-labelledby={`${modalId}-color`}>
              {SHIFT_COLORS.map((color) => {
                const selected = local.color === color;
                return (
                  <R.StyledColorChip
                    key={color}
                    type="button"
                    $paint={color}
                    $selected={selected}
                    aria-pressed={selected}
                    onClick={() => {
                      // Pressing the chosen colour again returns the shift to
                      // the therapist's own tone (color = undefined → null).
                      update('color', selected ? undefined : color);
                    }}
                  >
                    {t(COLOR_LABEL_KEY[color])}
                  </R.StyledColorChip>
                );
              })}
            </R.StyledColorChips>
          </R.StyledField>

          <R.StyledField>
            <R.StyledFieldLabel htmlFor={`${modalId}-note`}>
              {t('workSchedule.editModal.notes')}
            </R.StyledFieldLabel>
            <R.StyledTextarea
              id={`${modalId}-note`}
              placeholder={t('workSchedule.editModal.notesPlaceholder')}
              value={local.note ?? ''}
              onChange={(e) => {
                update('note', e.target.value === '' ? undefined : e.target.value);
              }}
            />
          </R.StyledField>
        </R.StyledForm>
      </Modal.Body>

      <Modal.Footer align="between">
        <R.StyledFooterSplit>
          {canDelete && (
            <Button
              type="button"
              variant="outlined"
              color="error"
              shape="pill"
              onClick={() => {
                onDelete(local.id);
              }}
            >
              {t('workSchedule.editModal.delete')}
            </Button>
          )}
          <R.StyledFooterGroup>
            <Button
              type="button"
              variant="outlined"
              color="neutral"
              shape="pill"
              onClick={handleClose}
            >
              {t('workSchedule.editModal.cancel')}
            </Button>
            <Button type="button" variant="solid" color="primary" shape="pill" onClick={handleSave}>
              {t('workSchedule.editModal.save')}
            </Button>
          </R.StyledFooterGroup>
        </R.StyledFooterSplit>
      </Modal.Footer>
    </R.StyledShiftModal>
  );
};

export const EditShiftModal = memo(EditShiftModalImpl);
EditShiftModal.displayName = 'EditShiftModal';
