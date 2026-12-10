/**
 * ShiftDetail.tsx — «TURNO» detail popover (redesign Fase 5).
 *
 * Shown when a shift that cannot be edited here is pressed: a recurrente
 * occurrence («Recurrente · no editable») or any shift for a read-only role.
 * Editable especifico shifts open «Editar turno» directly instead.
 *
 * The open state travels through a context so the memoized views (Week matrix,
 * Day rows, phone list) do NOT re-render when a popover opens/closes — only the
 * tiny `ShiftDetailAnchor` consumers do. Only the pressed block is wrapped in the
 * common Popover (anchoring, Escape, click-outside, focus return), the same
 * pattern as the Agenda detail popover.
 */

import { createContext, useContext } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Popover } from '@infra/components/ui/common/Popover';
import { CloseIcon, RecurIcon } from './WorkScheduleCalendar.icons';
import {
  dateFromKey,
  formatLongDay,
  formatTimeRange24,
  shiftMinutes,
} from './WorkScheduleCalendar.utils';
import * as R from './WorkScheduleCalendar.redesign.styles';
import type { Employee, Shift } from './WorkScheduleCalendar.types';

export interface IShiftDetailContextValue {
  /** Id of the shift whose popover is open (null = none). */
  readonly openShiftId: string | null;
  readonly close: () => void;
  readonly employeesById: ReadonlyMap<string, Employee>;
  readonly isShiftReadOnly: (shift: Shift) => boolean;
  readonly locale: string;
}

const ShiftDetailContext = createContext<IShiftDetailContextValue | null>(null);

export const ShiftDetailProvider = ShiftDetailContext.Provider;

/** Formats a minute count as «10 h», «7 h 30 min» or «45 min». */
export const useDurationLabel = (): ((minutes: number) => string) => {
  const { t } = useTranslation('terapeutas');
  return (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return t('workSchedule.duration.minutes', { minutes: rest });
    if (rest === 0) return t('workSchedule.duration.hours', { hours });
    return t('workSchedule.duration.hoursMinutes', { hours, minutes: rest });
  };
};

interface IShiftDetailContentProps {
  readonly shift: Shift;
  readonly employee: Employee | undefined;
  readonly readOnly: boolean;
  readonly locale: string;
  readonly onClose: () => void;
}

const ShiftDetailContent = ({
  shift,
  employee,
  readOnly,
  locale,
  onClose,
}: IShiftDetailContentProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const durationLabel = useDurationLabel();
  const minutes = shiftMinutes(shift.startTime, shift.endTime);

  return (
    <R.StyledDetail>
      <R.StyledDetailHead>
        <div>
          <R.StyledDetailEyebrow>
            {t('workSchedule.detailPanel.shiftFallback')}
          </R.StyledDetailEyebrow>
          <R.StyledDetailTitle>
            {formatLongDay(dateFromKey(shift.date), locale)}
          </R.StyledDetailTitle>
        </div>
        <R.StyledRoundClose
          type="button"
          onClick={onClose}
          aria-label={t('workSchedule.closePanelAriaLabel')}
        >
          <CloseIcon />
        </R.StyledRoundClose>
      </R.StyledDetailHead>

      <R.StyledDetailRows>
        <dt>{t('workSchedule.detailPanel.employee')}</dt>
        <dd>{employee?.name ?? '—'}</dd>
        <dt>{t('workSchedule.detailPanel.time')}</dt>
        <dd>{formatTimeRange24(shift.startTime, shift.endTime)}</dd>
        <dt>{t('workSchedule.detailPanel.duration')}</dt>
        <dd>{durationLabel(minutes)}</dd>
        {!readOnly && shift.label !== undefined && shift.label !== '' && (
          <>
            <dt>{t('workSchedule.editModal.label')}</dt>
            <dd>{shift.label}</dd>
          </>
        )}
        {shift.note !== undefined && shift.note !== '' && (
          <>
            <dt>{t('workSchedule.detailPanel.notes')}</dt>
            <dd>{shift.note}</dd>
          </>
        )}
      </R.StyledDetailRows>

      {readOnly && (
        <R.StyledDetailBadge>
          <RecurIcon />
          {t('workSchedule.popover.readOnly')}
        </R.StyledDetailBadge>
      )}
    </R.StyledDetail>
  );
};

interface IShiftDetailAnchorProps {
  readonly shift: Shift;
  /** The pressable block; must accept a ref (styled button). */
  readonly children: ReactElement;
}

/**
 * Wraps `children` in the detail Popover while this shift's popover is open;
 * otherwise renders `children` untouched.
 */
export const ShiftDetailAnchor = ({ shift, children }: IShiftDetailAnchorProps): ReactNode => {
  const ctx = useContext(ShiftDetailContext);
  const { t } = useTranslation('terapeutas');
  if (ctx?.openShiftId !== shift.id) return children;

  const employee = ctx.employeesById.get(shift.employeeId);
  return (
    <Popover
      open
      trigger="manual"
      onOpenChange={(next) => {
        if (!next) ctx.close();
      }}
      role="dialog"
      ariaLabel={t('workSchedule.detailPanel.shiftAriaLabel', { name: employee?.name ?? '' })}
      placement="bottom-start"
      closeOnEscape
      closeOnClickOutside
      arrow={false}
      width={300}
      maxWidth="calc(100vw - 32px)"
      content={
        <ShiftDetailContent
          shift={shift}
          employee={employee}
          readOnly={ctx.isShiftReadOnly(shift)}
          locale={ctx.locale}
          onClose={ctx.close}
        />
      }
    >
      {children}
    </Popover>
  );
};
