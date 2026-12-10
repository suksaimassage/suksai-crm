/**
 * WeekMatrixView.tsx — Week view as a therapist × day MATRIX (redesign Fase 5).
 *
 * Semantic <table>: a «TERAPEUTAS» column (avatar, name, «Rol · N h»), seven day
 * columns (today in a dark circle) and one cell per therapist/day holding its
 * shift blocks («10:00 – 20:00» + «↻ Recurrente» or the shift label). A therapist
 * with no shift this week gets a single «Sin horario esta semana» row with
 * «+ Añadir turno». The footer row totals the hours per day.
 *
 * Drag & drop (HTML5, especifico only): a block can be dropped on any other
 * cell → another day and/or therapist. The drop is reported through `onCommit`
 * (the owner opens the confirm dialog). While dragging, empty rows expand into
 * seven droppable cells.
 *
 * React Compiler is NOT active: this view is `memo`ized and every prop the
 * owner passes is referentially stable (Maps from useMemo, handlers from
 * useCallback) so unrelated owner renders skip it.
 */

import { memo, useMemo } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useWeekDnD } from './WorkScheduleCalendar.hooks';
import {
  formatHours,
  formatLongDay,
  formatTimeRange24,
  getInitials,
  getShiftsForEmployee,
  getWeekdayShort,
  isSameDay,
  shiftMinutes,
  toDateKey,
} from './WorkScheduleCalendar.utils';
import { PlusIcon, RecurIcon } from './WorkScheduleCalendar.icons';
import { ShiftDetailAnchor } from './ShiftDetail';
import * as R from './WorkScheduleCalendar.redesign.styles';
import type { Employee, EmployeeTone, Shift } from './WorkScheduleCalendar.types';

interface IWeekMatrixViewProps {
  readonly weekDays: readonly Date[];
  readonly today: Date;
  /** Rows to render (already filtered by `visibleEmployeeIds`). */
  readonly employees: readonly Employee[];
  readonly shiftIndex: Map<string, Shift[]>;
  readonly toneById: ReadonlyMap<string, EmployeeTone>;
  readonly selectedShiftId: string | null;
  readonly readOnlyHint: string;
  readonly locale: string;
  /** Write affordances (add / drag) only when the consumer can create/move. */
  readonly canCreate: boolean;
  readonly canMove: boolean;
  readonly onDayClick: (date: Date) => void;
  readonly onShiftPress: (shift: Shift) => void;
  readonly onAddForEmployee: (employeeId: string) => void;
  readonly onCommit: (proposed: Shift, origin: Shift) => void;
  readonly isShiftReadOnly: (shift: Shift) => boolean;
}

const WeekMatrixViewImpl = ({
  weekDays,
  today,
  employees,
  shiftIndex,
  toneById,
  selectedShiftId,
  readOnlyHint,
  locale,
  canCreate,
  canMove,
  onDayClick,
  onShiftPress,
  onAddForEmployee,
  onCommit,
  isShiftReadOnly,
}: IWeekMatrixViewProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const {
    draggingShiftId,
    isDragging,
    getDragOverState,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleDragEnd,
  } = useWeekDnD(shiftIndex, onCommit);

  const dayKeys = useMemo(() => weekDays.map((d) => toDateKey(d)), [weekDays]);

  // Minutes per therapist (row meta «N h») and per day (footer) for the shown
  // week. Memoized: only recomputed when shifts, week or visible rows change.
  const totals = useMemo(() => {
    const byEmployee = new Map<string, number>();
    const byDay = dayKeys.map(() => 0);
    for (const emp of employees) {
      let sum = 0;
      dayKeys.forEach((key, i) => {
        for (const s of getShiftsForEmployee(emp.id, key, shiftIndex)) {
          const m = shiftMinutes(s.startTime, s.endTime);
          sum += m;
          byDay[i] += m;
        }
      });
      byEmployee.set(emp.id, sum);
    }
    const week = byDay.reduce((a, b) => a + b, 0);
    return { byEmployee, byDay, week };
  }, [employees, dayKeys, shiftIndex]);

  if (employees.length === 0) {
    return <R.StyledViewEmpty>{t('workSchedule.noEmployees')}</R.StyledViewEmpty>;
  }

  const renderShift = (shift: Shift, emp: Employee, dateLabel: string): ReactElement => {
    const readOnly = isShiftReadOnly(shift);
    const draggable = canMove && !readOnly;
    const time = formatTimeRange24(shift.startTime, shift.endTime);
    const baseLabel = t('workSchedule.matrix.shiftAriaLabel', {
      name: emp.name,
      date: dateLabel,
      time,
    });
    const hasLabel = shift.label !== undefined && shift.label !== '';
    return (
      <ShiftDetailAnchor key={shift.id} shift={shift}>
        <R.StyledMatrixShift
          type="button"
          draggable={draggable}
          $paint={shift.color ?? toneById.get(emp.id) ?? 'e'}
          $isDragging={draggingShiftId === shift.id}
          $readOnly={readOnly}
          $isSelected={selectedShiftId === shift.id}
          onDragStart={
            draggable
              ? (e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  handleDragStart(shift);
                }
              : undefined
          }
          onDragEnd={draggable ? handleDragEnd : undefined}
          onClick={() => {
            onShiftPress(shift);
          }}
          aria-label={readOnly ? `${baseLabel} ${readOnlyHint}` : baseLabel}
        >
          <R.StyledShiftTime>{time}</R.StyledShiftTime>
          {(readOnly || hasLabel) && (
            <R.StyledShiftSub>
              {readOnly && <RecurIcon />}
              {hasLabel ? shift.label : null}
            </R.StyledShiftSub>
          )}
        </R.StyledMatrixShift>
      </ShiftDetailAnchor>
    );
  };

  return (
    <R.StyledMatrixScroll
      tabIndex={0}
      role="region"
      aria-label={t('workSchedule.weeklyScheduleAriaLabel')}
    >
      <R.StyledMatrixTable>
        <colgroup>
          <R.StyledFirstCol />
          {dayKeys.map((key) => (
            <col key={key} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <R.StyledCornerHead scope="col">{t('workSchedule.employeesColumn')}</R.StyledCornerHead>
            {weekDays.map((day, i) => {
              const isToday = isSameDay(day, today);
              return (
                <R.StyledDayHead key={dayKeys[i]} scope="col" $isToday={isToday}>
                  <R.StyledDayHeadBtn
                    type="button"
                    onClick={() => {
                      onDayClick(day);
                    }}
                    aria-label={t('workSchedule.weekDayToDayViewAriaLabel', {
                      date: formatLongDay(day, locale),
                    })}
                    aria-current={isToday ? 'date' : undefined}
                  >
                    <R.StyledDayHeadLabel>
                      {getWeekdayShort(day, locale).replace('.', '')}
                    </R.StyledDayHeadLabel>
                    <R.StyledDayHeadNumber $isToday={isToday}>
                      {day.getDate()}
                    </R.StyledDayHeadNumber>
                  </R.StyledDayHeadBtn>
                </R.StyledDayHead>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {employees.map((emp) => {
            const minutes = totals.byEmployee.get(emp.id) ?? 0;
            const hours = formatHours(minutes, locale);
            const meta =
              emp.role !== undefined && emp.role !== ''
                ? t('workSchedule.matrix.roleHours', { role: emp.role, hours })
                : t('workSchedule.matrix.hours', { hours });
            const tone = toneById.get(emp.id) ?? 'e';

            const rowHead = (
              <R.StyledRowHead scope="row">
                <R.StyledEmployeeHead>
                  <R.StyledToneAvatar $tone={tone} aria-hidden="true">
                    {getInitials(emp.name)}
                  </R.StyledToneAvatar>
                  <R.StyledEmployeeText>
                    <R.StyledEmployeeName>{emp.name}</R.StyledEmployeeName>
                    <R.StyledEmployeeMeta>{meta}</R.StyledEmployeeMeta>
                  </R.StyledEmployeeText>
                </R.StyledEmployeeHead>
              </R.StyledRowHead>
            );

            // Empty week → one spanning row, unless a drag is in progress (then
            // the seven cells must exist as drop targets).
            if (minutes === 0 && !isDragging && !hasAnyShift(emp.id, dayKeys, shiftIndex)) {
              return (
                <tr key={emp.id}>
                  {rowHead}
                  <R.StyledEmptyWeekCell colSpan={7}>
                    <R.StyledEmptyWeek>
                      <span>{t('workSchedule.matrix.emptyWeek')}</span>
                      {canCreate && (
                        <R.StyledAddInlineBtn
                          type="button"
                          onClick={() => {
                            onAddForEmployee(emp.id);
                          }}
                          aria-label={t('workSchedule.addShiftForAriaLabel', { name: emp.name })}
                        >
                          <PlusIcon />
                          {t('workSchedule.addShiftShort')}
                        </R.StyledAddInlineBtn>
                      )}
                    </R.StyledEmptyWeek>
                  </R.StyledEmptyWeekCell>
                </tr>
              );
            }

            return (
              <tr key={emp.id}>
                {rowHead}
                {weekDays.map((day, i) => {
                  const dateKey = dayKeys[i];
                  const { isDragOver, isValidDrop } = getDragOverState(dateKey, emp.id);
                  const cellShifts = getShiftsForEmployee(emp.id, dateKey, shiftIndex);
                  const dateLabel = formatLongDay(day, locale);
                  return (
                    <R.StyledMatrixCell
                      key={dateKey}
                      $isToday={isSameDay(day, today)}
                      $isDragOver={isDragOver}
                      $isValidDrop={isValidDrop}
                      onDragOver={
                        canMove
                          ? (e) => {
                              handleDragOver(e, dateKey, emp.id);
                            }
                          : undefined
                      }
                      onDragLeave={canMove ? handleDragLeave : undefined}
                      onDrop={
                        canMove
                          ? (e) => {
                              e.preventDefault();
                              handleDrop(dateKey, emp.id);
                            }
                          : undefined
                      }
                    >
                      <R.StyledCellStack>
                        {cellShifts.map((shift) => renderShift(shift, emp, dateLabel))}
                      </R.StyledCellStack>
                    </R.StyledMatrixCell>
                  );
                })}
              </tr>
            );
          })}
        </tbody>

        <tfoot>
          <tr>
            <R.StyledTotalHead scope="row">
              {t('workSchedule.matrix.totalWeek', { hours: formatHours(totals.week, locale) })}
            </R.StyledTotalHead>
            {totals.byDay.map((m, i) => (
              <R.StyledTotalCell key={dayKeys[i]}>
                {t('workSchedule.matrix.hours', { hours: formatHours(m, locale) })}
              </R.StyledTotalCell>
            ))}
          </tr>
        </tfoot>
      </R.StyledMatrixTable>
    </R.StyledMatrixScroll>
  );
};

/** True when the employee has at least one shift on any of the given days. */
function hasAnyShift(
  employeeId: string,
  dayKeys: readonly string[],
  shiftIndex: Map<string, Shift[]>,
): boolean {
  return dayKeys.some((key) => getShiftsForEmployee(employeeId, key, shiftIndex).length > 0);
}

export const WeekMatrixView = memo(WeekMatrixViewImpl);
WeekMatrixView.displayName = 'WeekMatrixView';
