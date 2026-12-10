/**
 * WorkScheduleCalendar.tsx  —  v3 (redesign Fase 5 «Terapeutas · Horarios»)
 *
 * Layout: toolbar (‹ › + serif range · Hoy · Día/Semana/Mes · «Añadir horario»)
 * above a card holding the current view, plus the «↻ Horario recurrente · solo
 * lectura» legend below.
 *   - Week  → therapist × day MATRIX (WeekMatrixView), HTML5 drag between cells
 *             (another day and/or therapist) behind the «¿Mover este turno?»
 *             confirm dialog.
 *   - Day   → desktop/tablet: the pointer time-grid (move + resize + cross-row
 *             reassignment); phones (< md): day strip + therapist list.
 *   - Month → month grid with avatars per day.
 * Pressing a shift: editable especifico → «Editar turno»; otherwise the «TURNO»
 * detail popover («Recurrente · no editable» for recurrente occurrences).
 *
 * SRP: UI orchestration only — state lives in hooks. React Compiler is NOT
 * enabled: views are memo()ized and receive stable Maps/handlers (60 fps drag).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from 'styled-components';
import {
  useDayDnD,
  useIsNarrowViewport,
  useWorkScheduleCalendar,
} from './WorkScheduleCalendar.hooks';
import {
  buildMonthGrid,
  buildToneIndex,
  computeShiftPosition,
  DEFAULT_SLOT_WIDTH,
  DEFAULT_VISIBLE_RANGE,
  DENSITY_CONFIG,
  formatTimeRange24,
  getGridWidth,
  getRangeTitle,
  getShiftsForEmployee,
  getVisibleHours,
  getWeekdayShort,
  isSameDay,
  minutesToTimeStr,
  toDateKey,
} from './WorkScheduleCalendar.utils';
import type {
  Employee,
  EmployeeTone,
  PendingReschedule,
  ScheduleDensity,
  ScheduleView,
  Shift,
  ShiftDraft,
  TRescheduleShape,
  VisibleHourRange,
  WorkScheduleCalendarProps,
} from './WorkScheduleCalendar.types';
import * as S from './WorkScheduleCalendar.styles';
import * as R from './WorkScheduleCalendar.redesign.styles';
import {
  ChevLeftIcon,
  ChevRightIcon,
  ClockIcon,
  PlusIcon,
  RecurIcon,
} from './WorkScheduleCalendar.icons';
import { ShiftDetailAnchor, ShiftDetailProvider } from './ShiftDetail';
import type { IShiftDetailContextValue } from './ShiftDetail';
import { WeekMatrixView } from './WeekMatrixView';
import { PhoneDayView } from './PhoneDayView';
import { CreateShiftModal, EditShiftModal } from './ShiftModals';
import { Avatar, AvatarGroup } from '@infra/components/ui/common/Avatar';
import { Button } from '@infra/components/ui/common/Button';
import { Typography } from '@infra/components/ui/core/Typography';
import { ActionDialog } from '@infra/components/ui/shared/ActionDialog';

// ─── Constants ────────────────────────────────────────────────────────────────

const TINY_THRESHOLD_PX = 48;
const DEFAULT_DENSITY: ScheduleDensity = 'md';
const DEFAULT_SHIFT_MINUTES = 8 * 60;
const VIEWS: readonly ScheduleView[] = ['day', 'week', 'month'];

const hourLabel = (hour: number): string => `${String(hour).padStart(2, '0')}:00`;

// ─── ViewSwitcher ─────────────────────────────────────────────────────────────

const ViewSwitcher: React.FC<{
  current: ScheduleView;
  onChange: (v: ScheduleView) => void;
}> = React.memo(({ current, onChange }) => {
  const { t } = useTranslation('terapeutas');
  const viewLabels: Record<ScheduleView, string> = {
    day: t('workSchedule.viewDay'),
    week: t('workSchedule.viewWeek'),
    month: t('workSchedule.viewMonth'),
  };
  return (
    <R.StyledSegment role="group" aria-label={t('workSchedule.calendarViewAriaLabel')}>
      {VIEWS.map((v) => (
        <R.StyledSegmentBtn
          key={v}
          type="button"
          $active={current === v}
          onClick={() => {
            onChange(v);
          }}
          aria-pressed={current === v}
        >
          {viewLabels[v]}
        </R.StyledSegmentBtn>
      ))}
    </R.StyledSegment>
  );
});
ViewSwitcher.displayName = 'ViewSwitcher';

// ─── Month View ───────────────────────────────────────────────────────────────

// Reference dates for the 7 weekdays (Sun=0 … Sat=6) — used to generate locale-aware labels.
const WEEKDAY_SEED_DATES = Array.from({ length: 7 }, (_, i) => new Date(2025, 0, 5 + i));

const MonthView: React.FC<{
  selectedDate: Date;
  today: Date;
  employees: Employee[];
  dateEmployeeIndex: Map<string, Set<string>>;
  onDayClick: (date: Date) => void;
  locale: string;
}> = React.memo(({ selectedDate, today, employees, dateEmployeeIndex, onDayClick, locale }) => {
  const { t } = useTranslation('terapeutas');
  const grid = useMemo(
    () =>
      buildMonthGrid(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        today,
        employees,
        dateEmployeeIndex,
      ),
    [selectedDate, today, employees, dateEmployeeIndex],
  );
  const weekdayLabels = useMemo(
    () => WEEKDAY_SEED_DATES.map((d) => getWeekdayShort(d, locale).replace('.', '')),
    [locale],
  );

  return (
    <S.StyledMonthWrapper role="grid" aria-label={t('workSchedule.monthlyScheduleAriaLabel')}>
      <S.StyledMonthWeekdayRow role="row">
        {weekdayLabels.map((label) => (
          <S.StyledMonthWeekdayLabel key={label} role="columnheader">
            {label}
          </S.StyledMonthWeekdayLabel>
        ))}
      </S.StyledMonthWeekdayRow>

      <S.StyledMonthGrid>
        {grid.flatMap((week) =>
          week.days.map((day) => {
            const key = toDateKey(day.date);
            return (
              <S.StyledMonthDayCell
                key={key}
                role="gridcell"
                aria-label={t('workSchedule.monthDayCellAriaLabel', {
                  date: day.date.toLocaleDateString(locale),
                  count: day.employees.length,
                })}
                $isCurrentMonth={day.isCurrentMonth}
                $isToday={day.isToday}
                onClick={() => {
                  onDayClick(day.date);
                }}
              >
                <S.StyledMonthDayNumber $isToday={day.isToday}>
                  {day.dayNumber}
                </S.StyledMonthDayNumber>

                {day.employees.length > 0 && (
                  <S.StyledMonthAvatarArea>
                    <AvatarGroup max={3} size="xs" spacing="tight" bordered>
                      {day.employees.map((emp) => (
                        <Avatar key={emp.id} name={emp.name} src={emp.avatarSrc} size="xs" />
                      ))}
                    </AvatarGroup>
                  </S.StyledMonthAvatarArea>
                )}
              </S.StyledMonthDayCell>
            );
          }),
        )}
      </S.StyledMonthGrid>
    </S.StyledMonthWrapper>
  );
});
MonthView.displayName = 'MonthView';

// ─── EmployeeRow (Day View) ───────────────────────────────────────────────────
//
// Isolated memoized component so hover state is LOCAL.
// This prevents the parent DayView from re-rendering on every
// mouseenter/mouseleave — fixing the hover freeze bug.

interface EmployeeRowProps {
  employee: Employee;
  empIndex: number;
  tone: EmployeeTone;
  shifts: Shift[];
  density: ScheduleDensity;
  dateKey: string;
  visibleRange: VisibleHourRange;
  slotWidth: number;
  gridWidth: number;
  selectedShiftId: string | null;
  draggingId: string | null;
  /** True while a Day drag hovers THIS row as a reassignment target (≠ origin). */
  isReassignTarget: boolean;
  containerElRef: React.RefObject<HTMLDivElement | null>;
  rulerHeight: number;
  allEmployees: Employee[];
  readOnlyHint: string;
  canCreate: boolean;
  canMove: boolean;
  onShiftClick: (shift: Shift) => void;
  onAddShift: (draft: ShiftDraft) => void;
  isShiftReadOnly: (shift: Shift) => boolean;
  beginDragIntent: ReturnType<typeof useDayDnD>['beginDragIntent'];
}

const EmployeeRow: React.FC<EmployeeRowProps> = React.memo(
  ({
    employee,
    empIndex,
    tone,
    shifts,
    density,
    dateKey,
    visibleRange,
    slotWidth,
    gridWidth,
    selectedShiftId,
    draggingId,
    isReassignTarget,
    containerElRef,
    rulerHeight,
    allEmployees,
    readOnlyHint,
    canCreate,
    canMove,
    onShiftClick,
    onAddShift,
    isShiftReadOnly,
    beginDragIntent,
  }) => {
    const { t } = useTranslation('terapeutas');
    const [isHovered, setIsHovered] = useState(false);

    const config = DENSITY_CONFIG[density];
    const hasShifts = shifts.length > 0;

    const handleAddClick = useCallback(() => {
      onAddShift({
        employeeId: employee.id,
        date: dateKey,
        startTime: minutesToTimeStr(visibleRange.startHour * 60),
        endTime: minutesToTimeStr(
          Math.min(visibleRange.startHour * 60 + DEFAULT_SHIFT_MINUTES, visibleRange.endHour * 60),
        ),
      });
    }, [employee.id, dateKey, visibleRange, onAddShift]);

    return (
      <S.StyledEmployeeRow
        role="row"
        $isReassignTarget={isReassignTarget}
        onMouseEnter={() => {
          setIsHovered(true);
        }}
        onMouseLeave={() => {
          setIsHovered(false);
        }}
      >
        {/* Employee label — sticky left */}
        <S.StyledEmployeeLabel
          $rowHeight={config.rowHeight}
          $labelWidth={config.labelWidth}
          role="rowheader"
        >
          {config.showAvatar && (
            <R.StyledToneAvatar $tone={tone} aria-hidden="true">
              {employee.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w.charAt(0))
                .join('')
                .toUpperCase()}
            </R.StyledToneAvatar>
          )}
          <S.StyledEmployeeInfo>
            <S.StyledEmployeeName>{employee.name}</S.StyledEmployeeName>
            {config.showRole && employee.role && (
              <S.StyledEmployeeRole>{employee.role}</S.StyledEmployeeRole>
            )}
          </S.StyledEmployeeInfo>
        </S.StyledEmployeeLabel>

        {/* Shift area — overflow: hidden (key bug fix) */}
        <S.StyledShiftArea $rowHeight={config.rowHeight} $gridWidth={gridWidth} role="gridcell">
          {/* Grid lines — sole renderer, no bg on StyledShiftArea */}
          <S.StyledGridLine $slotWidth={slotWidth} aria-hidden="true" />

          {/* Shift blocks */}
          {shifts.map((shift) => {
            const { left, width, visible } = computeShiftPosition(shift, visibleRange, slotWidth);
            if (!visible) return null;

            const isTiny = width < TINY_THRESHOLD_PX;
            const isSelected = selectedShiftId === shift.id;
            const isDragging = draggingId === shift.id;
            const label = shift.label ?? employee.name;
            // Read-only (recurrente): non-draggable + non-resizable + ↻ cue.
            // The accessible name gets the read-only hint (non-colour SR cue).
            const readOnly = isShiftReadOnly(shift);
            const draggable = canMove && !readOnly;
            const baseAriaLabel = `${label}: ${formatTimeRange24(shift.startTime, shift.endTime)}`;

            return (
              <ShiftDetailAnchor key={shift.id} shift={shift}>
                <S.StyledShiftBlock
                  type="button"
                  $left={`${left}px`}
                  $width={`${width}px`}
                  $color={shift.color ?? tone}
                  $isSelected={isSelected}
                  $isDragging={isDragging}
                  $isTiny={isTiny}
                  $readOnly={!draggable}
                  aria-label={readOnly ? `${baseAriaLabel} ${readOnlyHint}` : baseAriaLabel}
                  aria-pressed={isSelected}
                  onPointerDown={
                    !draggable
                      ? undefined
                      : (e) => {
                          if (!containerElRef.current) return;
                          // Compute cursor offset within the block for natural grab
                          const rect = e.currentTarget.getBoundingClientRect();
                          const pointerOffsetX = e.clientX - rect.left;
                          beginDragIntent('move', shift, empIndex, e, {
                            employees: allEmployees,
                            containerEl: containerElRef.current,
                            rulerHeight,
                            labelWidth: config.labelWidth,
                            slotWidth,
                            rowHeight: config.rowHeight,
                            visibleRange,
                            pointerOffsetX,
                          });
                        }
                  }
                  onClick={(e) => {
                    // Only fire click if this was NOT a drag session
                    e.stopPropagation();
                    onShiftClick(shift);
                  }}
                >
                  {readOnly && (
                    <S.StyledShiftLockGlyph>
                      <RecurIcon />
                    </S.StyledShiftLockGlyph>
                  )}
                  <S.StyledShiftBlockLabel $isTiny={isTiny}>{label}</S.StyledShiftBlockLabel>
                  <S.StyledShiftBlockTime $isTiny={isTiny}>
                    {formatTimeRange24(shift.startTime, shift.endTime)}
                  </S.StyledShiftBlockTime>

                  {/* Resize handle — right edge drag. Not rendered for read-only
                      shifts (recurrente cannot be resized). */}
                  {draggable && (
                    <S.StyledResizeHandle
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (!containerElRef.current) return;
                        beginDragIntent('resize', shift, empIndex, e, {
                          employees: allEmployees,
                          containerEl: containerElRef.current,
                          rulerHeight,
                          labelWidth: config.labelWidth,
                          slotWidth,
                          rowHeight: config.rowHeight,
                          visibleRange,
                        });
                      }}
                      aria-label={t('workSchedule.resizeShiftAriaLabel')}
                    />
                  )}
                </S.StyledShiftBlock>
              </ShiftDetailAnchor>
            );
          })}

          {/*
          "Add shift" button — conditionally rendered (NOT CSS display: none).
          Only mounts when the row is hovered AND has no shifts.
          This avoids layout reflows caused by display:none→flex toggling.
        */}
          {canCreate && !hasShifts && isHovered && (
            <S.StyledAddShiftBtn
              type="button"
              onClick={handleAddClick}
              aria-label={t('workSchedule.addShiftForAriaLabel', { name: employee.name })}
            >
              <PlusIcon />
              {t('workSchedule.addShiftShort')}
            </S.StyledAddShiftBtn>
          )}
        </S.StyledShiftArea>
      </S.StyledEmployeeRow>
    );
  },
);
EmployeeRow.displayName = 'EmployeeRow';

// ─── Day View (desktop / tablet time grid) ───────────────────────────────────

interface DayViewProps {
  date: Date;
  employees: Employee[];
  toneById: ReadonlyMap<string, EmployeeTone>;
  shiftIndex: Map<string, Shift[]>;
  visibleRange: VisibleHourRange;
  slotWidth: number;
  density: ScheduleDensity;
  selectedShiftId: string | null;
  readOnlyHint: string;
  canCreate: boolean;
  canMove: boolean;
  onShiftClick: (shift: Shift) => void;
  onAddShift: (draft: ShiftDraft) => void;
  onCommit: (proposed: Shift, origin: Shift) => void;
  isShiftReadOnly: (shift: Shift) => boolean;
}

const DayView: React.FC<DayViewProps> = React.memo(
  ({
    date,
    employees,
    toneById,
    shiftIndex,
    visibleRange,
    slotWidth,
    density,
    selectedShiftId,
    readOnlyHint,
    canCreate,
    canMove,
    onShiftClick,
    onAddShift,
    onCommit,
    isShiftReadOnly,
  }) => {
    const { t } = useTranslation('terapeutas');
    const dateKey = toDateKey(date);
    const config = DENSITY_CONFIG[density];

    const visibleHours = useMemo(() => getVisibleHours(visibleRange), [visibleRange]);
    const gridWidth = useMemo(
      () => getGridWidth(visibleRange, slotWidth),
      [visibleRange, slotWidth],
    );
    const minWidth = config.labelWidth + gridWidth;

    // Reference to the scrollable container — needed by useDayDnD for coordinate math
    const containerElRef = useRef<HTMLDivElement>(null);
    // Height of the sticky ruler row — measured after first render
    const rulerRef = useRef<HTMLDivElement>(null);
    const [rulerHeight, setRulerHeight] = useState(40);

    useEffect(() => {
      if (rulerRef.current) setRulerHeight(rulerRef.current.offsetHeight);
    }, []);

    const { draggingId, dragPreview, beginDragIntent } = useDayDnD(onCommit);

    // Row index currently receiving a cross-row reassignment drag (for the
    // target-row wash). null unless the ghost is over a DIFFERENT row than the
    // dragged shift's origin. Passed as a per-row boolean so only the affected
    // rows re-render (preserves the memoized-row 60fps chain).
    const reassignTargetIndex =
      dragPreview?.isReassignment === true ? dragPreview.previewEmployeeIndex : null;

    if (employees.length === 0) {
      return (
        <S.StyledDayEmptyState>
          <Typography variant="body" color="disabled">
            {t('workSchedule.noEmployees')}
          </Typography>
        </S.StyledDayEmptyState>
      );
    }

    return (
      <S.StyledDayWrapper
        ref={containerElRef}
        role="grid"
        // Keyboard-reachable horizontal-scroll region (WCAG 2.1.1): focusable so
        // arrow keys can pan the Day grid when it overflows its column. NOT
        // autofocused — focus only lands here on an explicit Tab from the user.
        tabIndex={0}
        aria-label={t('workSchedule.dailyScheduleAriaLabel')}
      >
        <S.StyledDayInner $minWidth={minWidth}>
          {/* ── Sticky time ruler ── */}
          <S.StyledTimeRulerRow ref={rulerRef} role="row">
            <S.StyledCornerCell $labelWidth={config.labelWidth} aria-hidden="true">
              <Typography variant="caption2" color="tertiary">
                {t('workSchedule.employeesColumn')}
              </Typography>
            </S.StyledCornerCell>
            <S.StyledTimeRuler $gridWidth={gridWidth} aria-hidden="true">
              {visibleHours.map((hour) => (
                <S.StyledHourTick key={hour} $slotWidth={slotWidth}>
                  <S.StyledHourTickLabel>{hourLabel(hour)}</S.StyledHourTickLabel>
                </S.StyledHourTick>
              ))}
            </S.StyledTimeRuler>
          </S.StyledTimeRulerRow>

          {/* ── Employee rows ── */}
          <S.StyledEmployeeListBody>
            {employees.map((emp, idx) => {
              const empShifts = getShiftsForEmployee(emp.id, dateKey, shiftIndex);
              return (
                <EmployeeRow
                  key={emp.id}
                  employee={emp}
                  empIndex={idx}
                  tone={toneById.get(emp.id) ?? 'e'}
                  shifts={empShifts}
                  density={density}
                  dateKey={dateKey}
                  visibleRange={visibleRange}
                  slotWidth={slotWidth}
                  gridWidth={gridWidth}
                  selectedShiftId={selectedShiftId}
                  draggingId={draggingId}
                  isReassignTarget={reassignTargetIndex === idx}
                  containerElRef={containerElRef}
                  rulerHeight={rulerHeight}
                  allEmployees={employees}
                  readOnlyHint={readOnlyHint}
                  canCreate={canCreate}
                  canMove={canMove}
                  onShiftClick={onShiftClick}
                  onAddShift={onAddShift}
                  isShiftReadOnly={isShiftReadOnly}
                  beginDragIntent={beginDragIntent}
                />
              );
            })}
          </S.StyledEmployeeListBody>

          {/* ── Drag ghost (snapped to grid, inside scroll container) ── */}
          {dragPreview && (
            <S.StyledDragGhost
              $left={dragPreview.left}
              $top={dragPreview.top}
              $width={dragPreview.width}
              $height={dragPreview.height}
              $color={dragPreview.color}
              aria-hidden="true"
            >
              <S.StyledDragGhostLabel>{dragPreview.employeeName}</S.StyledDragGhostLabel>
              <S.StyledDragGhostTime>
                {formatTimeRange24(dragPreview.previewStartTime, dragPreview.previewEndTime)}
              </S.StyledDragGhostTime>
              {/* Cross-row reassignment: name the new therapist (non-colour cue). */}
              {dragPreview.isReassignment && (
                <S.StyledDragGhostReassignChip>
                  → {dragPreview.employeeName}
                </S.StyledDragGhostReassignChip>
              )}
            </S.StyledDragGhost>
          )}
        </S.StyledDayInner>
      </S.StyledDayWrapper>
    );
  },
);
DayView.displayName = 'DayView';

// ─── Reschedule confirm body («¿Mover este turno?») ──────────────────────────

// Dialog title key by change shape (Designer §4.4).
const rescheduleDialogTitleKey = (shape: TRescheduleShape): string => {
  switch (shape) {
    case 'time':
      return 'workSchedule.confirmReschedule.titleTime';
    case 'employee':
      return 'workSchedule.confirmReschedule.titleEmployee';
    case 'both':
      return 'workSchedule.confirmReschedule.titleBoth';
  }
};

// "YYYY-MM-DD" → locale day. Local-date safe (local midnight, no UTC off-by-one).
const formatShiftDate = (
  date: string,
  locale: string,
  weekday: 'long' | 'short',
  month: 'long' | 'short',
): string =>
  new Date(`${date}T00:00:00`).toLocaleDateString(locale, { weekday, day: 'numeric', month });

/**
 * De / A rows of the move dialog — three shapes (time / employee / both). A
 * day change adds the date to the values; a reassignment adds the text badge
 * (non-colour cue).
 */
const RescheduleRows: React.FC<{
  pending: PendingReschedule;
  locale: string;
  employeeNameById: (id: string) => string;
}> = ({ pending, locale, employeeNameById }) => {
  const { t } = useTranslation('terapeutas');
  const { origin, proposed, shape } = pending;
  const dateChanged = origin.date !== proposed.date;
  const fromEmployee = employeeNameById(origin.employeeId);
  const toEmployee = employeeNameById(proposed.employeeId);

  const valueFor = (shift: Shift, therapist: string): string => {
    const fecha = formatShiftDate(shift.date, locale, 'short', 'short');
    const times = { horaInicio: shift.startTime, horaFin: shift.endTime };
    if (shape === 'employee') return therapist;
    if (shape === 'time') {
      return dateChanged
        ? t('workSchedule.confirmReschedule.dateTimeValue', { fecha, ...times })
        : t('workSchedule.confirmReschedule.timeValue', times);
    }
    return dateChanged
      ? t('workSchedule.confirmReschedule.employeeDateTimeValue', { therapist, fecha, ...times })
      : t('workSchedule.confirmReschedule.employeeAndTimeValue', { therapist, ...times });
  };

  return (
    <R.StyledMoveRows>
      <R.StyledMoveRow $to={false}>
        <R.StyledMoveLabel>{t('workSchedule.confirmReschedule.fromLabel')}</R.StyledMoveLabel>
        <R.StyledMoveValue $to={false}>{valueFor(origin, fromEmployee)}</R.StyledMoveValue>
      </R.StyledMoveRow>
      <R.StyledMoveRow $to>
        <R.StyledMoveLabel>{t('workSchedule.confirmReschedule.toLabel')}</R.StyledMoveLabel>
        <R.StyledMoveValue $to>{valueFor(proposed, toEmployee)}</R.StyledMoveValue>
      </R.StyledMoveRow>
      {shape !== 'time' && (
        <R.StyledMoveBadge>{t('workSchedule.confirmReschedule.reassignBadge')}</R.StyledMoveBadge>
      )}
    </R.StyledMoveRows>
  );
};
RescheduleRows.displayName = 'RescheduleRows';

// ─── WorkScheduleCalendar ─────────────────────────────────────────────────────

const NO_OP_READ_ONLY = (): boolean => false;

export const WorkScheduleCalendar: React.FC<WorkScheduleCalendarProps> = ({
  employees,
  shifts: shiftsProp = [],
  initialDate,
  initialView = 'week',
  visibleRange = DEFAULT_VISIBLE_RANGE,
  slotWidth = DEFAULT_SLOT_WIDTH,
  density = DEFAULT_DENSITY,
  onShiftClick,
  onShiftCreate,
  onShiftUpdate,
  onShiftDelete,
  onShiftReschedule,
  isShiftReadOnly = NO_OP_READ_ONLY,
  rescheduleSubmitting = false,
  onVisibleRangeChange,
  visibleEmployeeIds,
  contextLabel,
  locale = 'en',
  className,
}) => {
  const { t } = useTranslation('terapeutas');
  const theme = useTheme();
  const isNarrow = useIsNarrowViewport(theme.breakpoint.md);
  const init = useMemo(() => initialDate ?? new Date(), [initialDate]);

  const {
    currentView,
    setView,
    selectedDate,
    today,
    weekDays,
    goToDay,
    goToPrev,
    goToNext,
    goToToday,
    shiftIndex,
    dateEmployeeIndex,
    selectedShift,
    panelOpen,
    openPanel,
    closePanel,
    editingShift,
    editModalOpen,
    openEditModal,
    closeEditModal,
    draftShift,
    createModalOpen,
    openCreateModal,
    closeCreateModal,
    createShift,
    updateShift,
    applyShiftLocal,
    deleteShift,
  } = useWorkScheduleCalendar(
    shiftsProp,
    init,
    // Phones open on the Day list (design); read once, at mount.
    isNarrow ? 'day' : initialView,
    employees,
    onShiftCreate,
    onShiftUpdate,
    onShiftDelete,
    onVisibleRangeChange,
  );

  const canCreate = onShiftCreate !== undefined;
  const canEdit = onShiftUpdate !== undefined;
  const canMove = onShiftReschedule !== undefined || canEdit;

  // ── Stable derived data for the memoized views ─────────────────────────────
  const toneById = useMemo(() => buildToneIndex(employees), [employees]);
  const employeesById = useMemo(
    () => new Map<string, Employee>(employees.map((e) => [e.id, e])),
    [employees],
  );
  const visibleEmployees = useMemo(
    () =>
      visibleEmployeeIds === undefined
        ? employees
        : employees.filter((e) => visibleEmployeeIds.has(e.id)),
    [employees, visibleEmployeeIds],
  );

  // ── Drag-reschedule confirmation (calendar-internal) ───────────────────────
  // Pessimistic commit: a drop captures the proposed+origin shift here and opens
  // a confirm dialog; the optimistic move is DEFERRED to Confirm (so the card
  // never jumps before the user agrees). When `onShiftReschedule` is not wired,
  // a drop persists immediately as before (backwards compatible).
  const [pendingReschedule, setPendingReschedule] = useState<PendingReschedule | null>(null);
  // Polite live-region text (proposed change / success / revert). Designer §5.
  const [rescheduleAnnouncement, setRescheduleAnnouncement] = useState('');

  const employeeNameById = useCallback(
    (id: string): string => employeesById.get(id)?.name ?? '',
    [employeesById],
  );

  // Commit channel fed by BOTH Day and Week DnD. FOLLOW-UP (Analyst OQ-B12):
  // the keyboard path for moving a shift is «Editar turno» (date/time/therapist
  // → Guardar), so WCAG 2.1.1 is met without a keyboard-drag.
  const requestReschedule = useCallback(
    (proposed: Shift, origin: Shift) => {
      // No reschedule channel → legacy immediate-apply (optimistic + persist).
      if (!onShiftReschedule) {
        updateShift(proposed);
        return;
      }
      const timeChanged =
        proposed.startTime !== origin.startTime ||
        proposed.endTime !== origin.endTime ||
        proposed.date !== origin.date;
      const employeeChanged = proposed.employeeId !== origin.employeeId;
      // Defensive: a no-net-change drop never reaches here (the hooks' `changed`
      // guard short-circuits), but guard anyway so the dialog stays meaningful.
      if (!timeChanged && !employeeChanged) return;
      const shape: TRescheduleShape = employeeChanged
        ? timeChanged
          ? 'both'
          : 'employee'
        : 'time';

      setPendingReschedule({ origin, proposed, shape });

      const toEmployee = employeeNameById(proposed.employeeId);
      const announcement =
        shape === 'time'
          ? t('workSchedule.a11y.rescheduleProposedTime', {
              horaInicio: proposed.startTime,
              horaFin: proposed.endTime,
            })
          : shape === 'employee'
            ? t('workSchedule.a11y.rescheduleProposedEmployee', { therapist: toEmployee })
            : t('workSchedule.a11y.rescheduleProposedBoth', {
                therapist: toEmployee,
                horaInicio: proposed.startTime,
                horaFin: proposed.endTime,
              });
      setRescheduleAnnouncement(announcement);
    },
    [onShiftReschedule, updateShift, employeeNameById, t],
  );

  const handleConfirmReschedule = useCallback(() => {
    if (!pendingReschedule || !onShiftReschedule) return;
    const { proposed } = pendingReschedule;
    // The consumer validates (range/overlap against the target therapist) and
    // either dispatches the mutation (accepted) or rejects with a Toast.
    const accepted = onShiftReschedule(proposed);
    if (accepted === false) {
      // Rejected — keep the card at its origin, close without a false success.
      setPendingReschedule(null);
      setRescheduleAnnouncement('');
      return;
    }
    // Accepted → optimistic move now (deferred from the drop) + announce success.
    applyShiftLocal(proposed);
    setRescheduleAnnouncement(t('workSchedule.a11y.rescheduledAnnounce'));
    setPendingReschedule(null);
  }, [pendingReschedule, onShiftReschedule, applyShiftLocal, t]);

  const handleCancelReschedule = useCallback(() => {
    // Pessimistic: the card never moved, so there is nothing to revert.
    setPendingReschedule(null);
    setRescheduleAnnouncement(t('workSchedule.a11y.rescheduleCancelledAnnounce'));
  }, [t]);

  // Close-on-vanish (E-B10): if a refetch removed the shift being rescheduled
  // while the dialog is open, discard the pending change. Compared by id against
  // the canonical server list (shiftsProp), not the optimistic state.
  useEffect(() => {
    if (!pendingReschedule) return;
    const stillExists = shiftsProp.some((s) => s.id === pendingReschedule.origin.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reconcile internal dialog state to an external change (server list lost the dragged row); closing on vanish is a sync-to-external-system, not a render cascade
    if (!stillExists) setPendingReschedule(null);
  }, [shiftsProp, pendingReschedule]);

  // ── Shift press: edit (especifico + write role) or detail popover ──────────
  const handleShiftPress = useCallback(
    (shift: Shift) => {
      onShiftClick?.(shift);
      if (canEdit && !isShiftReadOnly(shift)) {
        closePanel();
        openEditModal(shift);
        return;
      }
      openPanel(shift);
    },
    [onShiftClick, canEdit, isShiftReadOnly, closePanel, openEditModal, openPanel],
  );

  const openShiftId = panelOpen && selectedShift ? selectedShift.id : null;

  const detailContext = useMemo<IShiftDetailContextValue>(
    () => ({ openShiftId, close: closePanel, employeesById, isShiftReadOnly, locale }),
    [openShiftId, closePanel, employeesById, isShiftReadOnly, locale],
  );

  // ── «Añadir horario» drafts ────────────────────────────────────────────────
  // Default day: today when it is on screen, else the selected/first shown day.
  const defaultDraftDate = useMemo(() => {
    if (currentView === 'day') return toDateKey(selectedDate);
    const todayShown = weekDays.find((d) => isSameDay(d, today));
    if (currentView === 'week') return toDateKey(todayShown ?? weekDays[0]);
    return toDateKey(selectedDate);
  }, [currentView, selectedDate, weekDays, today]);

  const buildDraft = useCallback(
    (employeeId: string): ShiftDraft => {
      const start = visibleRange.startHour * 60;
      return {
        employeeId,
        date: defaultDraftDate,
        startTime: minutesToTimeStr(start),
        endTime: minutesToTimeStr(
          Math.min(start + DEFAULT_SHIFT_MINUTES, visibleRange.endHour * 60),
        ),
      };
    },
    [defaultDraftDate, visibleRange],
  );

  const handleAddForEmployee = useCallback(
    (employeeId: string) => {
      openCreateModal(buildDraft(employeeId));
    },
    [openCreateModal, buildDraft],
  );

  const handleToolbarAdd = (): void => {
    const first = visibleEmployees.at(0) ?? employees.at(0);
    if (first === undefined) return;
    openCreateModal(buildDraft(first.id));
  };

  const rangeTitle = getRangeTitle(currentView, selectedDate, weekDays, locale, isNarrow);
  const readOnlyHint = t('workSchedule.a11y.readOnlyHint');
  const selectedShiftId = openShiftId;

  const prevLabel =
    currentView === 'day'
      ? t('workSchedule.prevDay')
      : currentView === 'week'
        ? t('workSchedule.prevWeek')
        : t('workSchedule.prevMonth');
  const nextLabel =
    currentView === 'day'
      ? t('workSchedule.nextDay')
      : currentView === 'week'
        ? t('workSchedule.nextWeek')
        : t('workSchedule.nextMonth');

  const showLegend = currentView !== 'month';

  const pendingDescription = pendingReschedule
    ? t('workSchedule.confirmReschedule.contextDay', {
        therapist: employeeNameById(pendingReschedule.origin.employeeId),
        fecha: formatShiftDate(pendingReschedule.origin.date, locale, 'long', 'long'),
      })
    : undefined;

  return (
    <ShiftDetailProvider value={detailContext}>
      <S.StyledWSCRoot className={className}>
        {/* ── Toolbar ── */}
        <R.StyledToolbar>
          <R.StyledToolbarNav>
            <R.StyledRoundNavBtn type="button" onClick={goToPrev} aria-label={prevLabel}>
              <ChevLeftIcon />
            </R.StyledRoundNavBtn>
            <R.StyledRoundNavBtn type="button" onClick={goToNext} aria-label={nextLabel}>
              <ChevRightIcon />
            </R.StyledRoundNavBtn>
            <R.StyledRangeTitle aria-live="polite" aria-atomic="true">
              {rangeTitle}
            </R.StyledRangeTitle>
          </R.StyledToolbarNav>

          <Button
            type="button"
            variant="outlined"
            color="neutral"
            shape="pill"
            onClick={goToToday}
            aria-label={t('workSchedule.goToTodayAriaLabel')}
          >
            {t('workSchedule.today')}
          </Button>

          <R.StyledSegmentRow>
            <ViewSwitcher current={currentView} onChange={setView} />
          </R.StyledSegmentRow>

          {canCreate && (
            <R.StyledToolbarAdd>
              <R.StyledAddPillBtn type="button" onClick={handleToolbarAdd}>
                <PlusIcon />
                {t('workSchedule.addShiftTitle')}
              </R.StyledAddPillBtn>
            </R.StyledToolbarAdd>
          )}
        </R.StyledToolbar>

        {/* ── Views ── */}
        {currentView === 'month' && (
          <R.StyledViewCard>
            <MonthView
              selectedDate={selectedDate}
              today={today}
              employees={visibleEmployees}
              dateEmployeeIndex={dateEmployeeIndex}
              onDayClick={goToDay}
              locale={locale}
            />
          </R.StyledViewCard>
        )}

        {currentView === 'week' && (
          <R.StyledViewCard>
            <WeekMatrixView
              weekDays={weekDays}
              today={today}
              employees={visibleEmployees}
              shiftIndex={shiftIndex}
              toneById={toneById}
              selectedShiftId={selectedShiftId}
              readOnlyHint={readOnlyHint}
              locale={locale}
              canCreate={canCreate}
              canMove={canMove}
              onDayClick={goToDay}
              onShiftPress={handleShiftPress}
              onAddForEmployee={handleAddForEmployee}
              onCommit={requestReschedule}
              isShiftReadOnly={isShiftReadOnly}
            />
          </R.StyledViewCard>
        )}

        {currentView === 'day' &&
          (isNarrow ? (
            <PhoneDayView
              weekDays={weekDays}
              selectedDate={selectedDate}
              employees={visibleEmployees}
              shiftIndex={shiftIndex}
              toneById={toneById}
              selectedShiftId={selectedShiftId}
              readOnlyHint={readOnlyHint}
              locale={locale}
              canCreate={canCreate}
              onSelectDay={goToDay}
              onShiftPress={handleShiftPress}
              onAddForEmployee={handleAddForEmployee}
              isShiftReadOnly={isShiftReadOnly}
            />
          ) : (
            <R.StyledViewCard>
              <DayView
                date={selectedDate}
                employees={visibleEmployees}
                toneById={toneById}
                shiftIndex={shiftIndex}
                visibleRange={visibleRange}
                slotWidth={slotWidth}
                density={density}
                selectedShiftId={selectedShiftId}
                readOnlyHint={readOnlyHint}
                canCreate={canCreate}
                canMove={canMove}
                onShiftClick={handleShiftPress}
                onAddShift={openCreateModal}
                onCommit={requestReschedule}
                isShiftReadOnly={isShiftReadOnly}
              />
            </R.StyledViewCard>
          ))}

        {showLegend && (
          <R.StyledLegend>
            <RecurIcon />
            {t('workSchedule.legendReadOnly')}
          </R.StyledLegend>
        )}

        {canCreate && (
          <R.StyledMobileAddBar>
            <R.StyledAddPillBtn type="button" onClick={handleToolbarAdd}>
              <PlusIcon />
              {t('workSchedule.addShiftTitle')}
            </R.StyledAddPillBtn>
          </R.StyledMobileAddBar>
        )}

        {/* ── Overlays ── */}
        <EditShiftModal
          shift={editingShift}
          open={editModalOpen}
          employees={employees}
          toneById={toneById}
          locale={locale}
          canDelete={onShiftDelete !== undefined}
          onClose={closeEditModal}
          onSave={updateShift}
          onDelete={deleteShift}
        />

        <CreateShiftModal
          draft={draftShift}
          open={createModalOpen}
          employees={employees}
          toneById={toneById}
          contextLabel={contextLabel}
          onClose={closeCreateModal}
          onCreate={createShift}
        />

        {/* Polite live region: proposed change on dialog open, success on
            confirm, revert on cancel (Designer §5). */}
        <S.StyledRescheduleLiveRegion role="status" aria-live="polite" aria-atomic="true">
          {rescheduleAnnouncement}
        </S.StyledRescheduleLiveRegion>

        {/* «¿Mover este turno?» — the shared ActionDialog (common Modal inside:
            focus trap, focus return to the dragged block, Escape = cancel). */}
        <ActionDialog
          open={pendingReschedule !== null}
          onClose={handleCancelReschedule}
          tone="move"
          icon={<ClockIcon />}
          title={
            pendingReschedule
              ? t(rescheduleDialogTitleKey(pendingReschedule.shape))
              : t('workSchedule.confirmReschedule.titleTime')
          }
          description={pendingDescription}
          closeOnBackdropClick={false}
        >
          {pendingReschedule && (
            <RescheduleRows
              pending={pendingReschedule}
              locale={locale}
              employeeNameById={employeeNameById}
            />
          )}
          <ActionDialog.Actions>
            <ActionDialog.Button tone="secondary" onClick={handleCancelReschedule}>
              {t('workSchedule.confirmReschedule.cancel')}
            </ActionDialog.Button>
            <ActionDialog.Button
              tone="primary"
              onClick={handleConfirmReschedule}
              loading={rescheduleSubmitting}
            >
              {t('workSchedule.confirmReschedule.confirm')}
            </ActionDialog.Button>
          </ActionDialog.Actions>
        </ActionDialog>
      </S.StyledWSCRoot>
    </ShiftDetailProvider>
  );
};
