/**
 * PhoneDayView.tsx — Day view on phones (< md), redesign Fase 5.
 *
 * A strip of the seven days of the selected week (the selected one dark) and a
 * list of therapists: avatar, name, role and, on the right, the pill with the
 * day's shift («↻ 10:00 – 20:00» when recurrente) or «+ Añadir turno».
 * No drag & drop on phones — moving a shift goes through «Editar turno».
 *
 * `memo`ized; the owner passes stable props (React Compiler is NOT active).
 */

import { memo } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatLongDay,
  formatTimeRange24,
  getInitials,
  getShiftsForEmployee,
  getWeekdayShort,
  isSameDay,
  toDateKey,
} from './WorkScheduleCalendar.utils';
import { PlusIcon, RecurIcon } from './WorkScheduleCalendar.icons';
import { ShiftDetailAnchor } from './ShiftDetail';
import * as R from './WorkScheduleCalendar.redesign.styles';
import type { Employee, EmployeeTone, Shift } from './WorkScheduleCalendar.types';

interface IPhoneDayViewProps {
  readonly weekDays: readonly Date[];
  readonly selectedDate: Date;
  readonly employees: readonly Employee[];
  readonly shiftIndex: Map<string, Shift[]>;
  readonly toneById: ReadonlyMap<string, EmployeeTone>;
  readonly selectedShiftId: string | null;
  readonly readOnlyHint: string;
  readonly locale: string;
  readonly canCreate: boolean;
  readonly onSelectDay: (date: Date) => void;
  readonly onShiftPress: (shift: Shift) => void;
  readonly onAddForEmployee: (employeeId: string) => void;
  readonly isShiftReadOnly: (shift: Shift) => boolean;
}

const PhoneDayViewImpl = ({
  weekDays,
  selectedDate,
  employees,
  shiftIndex,
  toneById,
  selectedShiftId,
  readOnlyHint,
  locale,
  canCreate,
  onSelectDay,
  onShiftPress,
  onAddForEmployee,
  isShiftReadOnly,
}: IPhoneDayViewProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const dateKey = toDateKey(selectedDate);
  const dateLabel = formatLongDay(selectedDate, locale);

  return (
    <>
      <R.StyledDayStrip role="group" aria-label={t('workSchedule.phone.dayStripAriaLabel')}>
        {weekDays.map((day) => {
          const selected = isSameDay(day, selectedDate);
          return (
            <R.StyledDayChip
              key={toDateKey(day)}
              type="button"
              $selected={selected}
              aria-pressed={selected}
              aria-label={formatLongDay(day, locale)}
              onClick={() => {
                onSelectDay(day);
              }}
            >
              <R.StyledDayChipLabel $selected={selected} aria-hidden="true">
                {getWeekdayShort(day, locale).replace('.', '')}
              </R.StyledDayChipLabel>
              <R.StyledDayChipNumber aria-hidden="true">{day.getDate()}</R.StyledDayChipNumber>
            </R.StyledDayChip>
          );
        })}
      </R.StyledDayStrip>

      <R.StyledViewCard>
        {employees.length === 0 ? (
          <R.StyledViewEmpty>{t('workSchedule.noEmployees')}</R.StyledViewEmpty>
        ) : (
          <R.StyledPhoneList aria-label={t('workSchedule.dailyScheduleAriaLabel')}>
            {employees.map((emp) => {
              const shifts = getShiftsForEmployee(emp.id, dateKey, shiftIndex);
              const tone = toneById.get(emp.id) ?? 'e';
              return (
                <R.StyledPhoneRow key={emp.id}>
                  <R.StyledEmployeeHead>
                    <R.StyledToneAvatar $tone={tone} aria-hidden="true">
                      {getInitials(emp.name)}
                    </R.StyledToneAvatar>
                    <R.StyledEmployeeText>
                      <R.StyledEmployeeName>{emp.name}</R.StyledEmployeeName>
                      {emp.role !== undefined && emp.role !== '' && (
                        <R.StyledEmployeeMeta>{emp.role}</R.StyledEmployeeMeta>
                      )}
                    </R.StyledEmployeeText>
                  </R.StyledEmployeeHead>

                  <R.StyledPhoneShifts>
                    {shifts.length === 0 ? (
                      canCreate ? (
                        <R.StyledAddPill
                          type="button"
                          onClick={() => {
                            onAddForEmployee(emp.id);
                          }}
                          aria-label={t('workSchedule.addShiftForAriaLabel', { name: emp.name })}
                        >
                          <PlusIcon />
                          {t('workSchedule.addShiftShort')}
                        </R.StyledAddPill>
                      ) : (
                        <R.StyledNoShift>{t('workSchedule.phone.noShift')}</R.StyledNoShift>
                      )
                    ) : (
                      shifts.map((shift) => {
                        const readOnly = isShiftReadOnly(shift);
                        const time = formatTimeRange24(shift.startTime, shift.endTime);
                        const baseLabel = t('workSchedule.matrix.shiftAriaLabel', {
                          name: emp.name,
                          date: dateLabel,
                          time,
                        });
                        return (
                          <ShiftDetailAnchor key={shift.id} shift={shift}>
                            <R.StyledShiftPill
                              type="button"
                              $paint={shift.color ?? tone}
                              $isSelected={selectedShiftId === shift.id}
                              onClick={() => {
                                onShiftPress(shift);
                              }}
                              aria-label={readOnly ? `${baseLabel} ${readOnlyHint}` : baseLabel}
                            >
                              {readOnly && <RecurIcon />}
                              {time}
                            </R.StyledShiftPill>
                          </ShiftDetailAnchor>
                        );
                      })
                    )}
                  </R.StyledPhoneShifts>
                </R.StyledPhoneRow>
              );
            })}
          </R.StyledPhoneList>
        )}
      </R.StyledViewCard>
    </>
  );
};

export const PhoneDayView = memo(PhoneDayViewImpl);
PhoneDayView.displayName = 'PhoneDayView';
