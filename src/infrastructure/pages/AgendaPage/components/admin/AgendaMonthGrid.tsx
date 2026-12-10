import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IAgendaMonthCell, IAgendaMonthFooterKpis } from '@domain/models/agenda.models';
import { isTerminalEstado } from '@domain/index';
import {
  StyledMonth,
  StyledMonthDowRow,
  StyledMonthDowCell,
  StyledMonthGrid,
  StyledMonthCell,
  StyledMonthCellDateRow,
  StyledMonthCellDate,
  StyledMonthCitaCountBadge,
  StyledMonthChipList,
  StyledMonthChip,
  StyledMonthChipDot,
  StyledMonthChipTime,
  StyledMonthChipClient,
  StyledMonthOverflow,
  StyledMonthFooter,
  StyledMonthFooterKpi,
  StyledMonthFooterTotal,
  StyledMonthFooterValue,
  StyledMonthFooterSep,
  StyledMonthMobileGrid,
  StyledMonthMobileDay,
  StyledMonthMobileNumber,
  StyledMonthMobileDots,
  StyledMonthMobileDot,
  StyledMonthDayPanel,
  StyledMonthDayHeader,
  StyledMonthDayTitle,
  StyledMonthDayCount,
  StyledMonthDayList,
  StyledMonthDayItem,
  StyledMonthDayRow,
  StyledMonthDayTime,
  StyledMonthDayBar,
  StyledMonthDayClient,
  StyledMonthDayService,
  StyledMonthDayEmpty,
  StyledMonthDayMore,
} from './AgendaMonthGrid.styles';
import { useMonthCitaDnD, type IMonthRescheduleDrop } from './useMonthCitaDnD';
import { useAgendaIsMobile } from './useAgendaIsMobile';
import { formatDayHeading, formatMonthLong, formatWeekdayLong } from './agendaMonthList.utils';

/** Monday-first column indexes → `month.dow.{i}` / `month.dowNarrow.{i}` keys. */
const DOW_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const;

/** Mobile grid: one dot per cita, capped (design: "1 punto por cita hasta 4"). */
const MAX_MOBILE_DOTS = 4;

interface IAgendaMonthGridProps {
  readonly cells: readonly IAgendaMonthCell[];
  readonly footerKpis: IAgendaMonthFooterKpis;
  /**
   * Desktop: click on a day cell (or a cita chip) → parent switches to Day view
   * for that date. Mobile: tapping a day only selects it inside the month; this
   * fires from the selected-day list ("Ver el día completo" / a cita row).
   */
  readonly onDayClick: (dateStr: string) => void;
  /**
   * True if the current user may mutate citas (superadmin/recepcionista). Gates
   * whether cita chips can be picked up and dragged to another day. Defaults to
   * false so read-only consumers (and existing tests) get click-only chips.
   */
  readonly canManage?: boolean;
  /**
   * A reschedule is pending confirmation or in flight → no new drag may begin
   * (mirrors the day/week grids). Draggable chips render `not-allowed`.
   */
  readonly rescheduleBusy?: boolean;
  /**
   * Press-and-drag a chip onto a DIFFERENT day cell → parent opens the confirm
   * Dialog and persists via useRescheduleCita (the time-of-day is preserved).
   */
  readonly onRescheduleDrop?: (drop: IMonthRescheduleDrop) => void;
}

/** Fallback selection for mobile: today when visible, else the 1st day of the month. */
function defaultSelectedDate(cells: readonly IAgendaMonthCell[]): string | null {
  const today = cells.find((c) => c.isToday);
  if (today) return today.dateStr;
  const first = cells.find((c) => c.isCurrentMonth);
  if (first) return first.dateStr;
  return cells.length > 0 ? cells[0].dateStr : null;
}

export const AgendaMonthGrid = ({
  cells,
  footerKpis,
  onDayClick,
  canManage = false,
  rescheduleBusy = false,
  onRescheduleDrop,
}: IAgendaMonthGridProps): React.ReactElement => {
  const { t, i18n } = useTranslation('agenda');
  const isMobile = useAgendaIsMobile();
  // Mobile-only: the day whose citas are listed under the grid. Null = default.
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const dayHeadingId = useId();

  // Pointer drag & drop (Surface A). The hook never moves the chip; on a
  // different-day drop it calls onRescheduleDrop with a self-contained snapshot.
  const { draggingId, dropTargetDateStr, registerCell, beginDrag } = useMonthCitaDnD({
    onDrop: onRescheduleDrop ?? (() => undefined),
  });

  // ── Derived values ──────────────────────────────────────────────────────────
  const locale = i18n.language;
  const todayIndex = cells.findIndex((c) => c.isToday);
  const todayColumn = todayIndex >= 0 ? todayIndex % 7 : -1;

  // A stale pick (month changed) falls back to the default instead of an
  // effect-driven reset.
  const selectedDate =
    pickedDate !== null && cells.some((c) => c.dateStr === pickedDate)
      ? pickedDate
      : defaultSelectedDate(cells);
  const selectedCell = cells.find((c) => c.dateStr === selectedDate) ?? null;

  const firstMonthCell = cells.find((c) => c.isCurrentMonth);
  const monthName = firstMonthCell
    ? formatMonthLong(firstMonthCell.dateStr, locale)
    : footerKpis.monthLabel.toLocaleLowerCase(locale);

  const peakCells = footerKpis.peakDays.map((day) => ({
    day,
    cell: cells.find((c) => c.isCurrentMonth && c.dateNumber === day) ?? null,
  }));
  const peakCount = peakCells.find((p) => p.cell !== null)?.cell?.citaCount ?? null;

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleDateKeyDown = (e: React.KeyboardEvent, dateStr: string): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onDayClick(dateStr);
    }
  };

  const cellLabel = (cell: IAgendaMonthCell): string =>
    cell.isToday
      ? t('month.cellSummaryToday', { day: cell.dateNumber, count: cell.citaCount })
      : t('month.cellSummary', { day: cell.dateNumber, count: cell.citaCount });

  // ── Footer (shared by both layouts) ─────────────────────────────────────────
  const footer = (
    <StyledMonthFooter>
      <StyledMonthFooterTotal>
        <StyledMonthFooterValue>{footerKpis.totalCitas}</StyledMonthFooterValue>
        <span>
          {t('month.footerTotalSuffix', { count: footerKpis.totalCitas, month: monthName })}
        </span>
      </StyledMonthFooterTotal>

      {footerKpis.ocupacionPct !== null && (
        <StyledMonthFooterKpi>
          <span>{t('month.footerOcupacionLabel')}</span>
          <StyledMonthFooterValue>{footerKpis.ocupacionPct}%</StyledMonthFooterValue>
        </StyledMonthFooterKpi>
      )}

      {peakCells.length > 0 && (
        <StyledMonthFooterKpi>
          <span>{t('month.footerPeak', { count: peakCells.length })}</span>
          {peakCells.map(({ day, cell }) => (
            <React.Fragment key={day}>
              <StyledMonthFooterSep />
              <span>
                {cell ? `${formatWeekdayLong(cell.dateStr, locale)} ` : ''}
                <StyledMonthFooterValue>{day}</StyledMonthFooterValue>
              </span>
            </React.Fragment>
          ))}
          {peakCount !== null && (
            <>
              <StyledMonthFooterSep />
              <span>{t('month.footerPeakCitas', { count: peakCount })}</span>
            </>
          )}
        </StyledMonthFooterKpi>
      )}
    </StyledMonthFooter>
  );

  const monthAriaLabel = t('month.title', { month: footerKpis.monthLabel, year: '' });

  // ── Mobile layout: number grid with dots + selected-day list ────────────────
  if (isMobile) {
    return (
      <StyledMonth aria-label={monthAriaLabel}>
        <StyledMonthDowRow aria-hidden="true">
          {DOW_INDEXES.map((i) => (
            <StyledMonthDowCell key={i} $isTodayColumn={i === todayColumn}>
              {t(`month.dowNarrow.${String(i)}`)}
            </StyledMonthDowCell>
          ))}
        </StyledMonthDowRow>

        <StyledMonthMobileGrid>
          {cells.map((cell) => {
            const isSelected = cell.dateStr === selectedDate;
            const dots = Math.min(cell.citaCount, MAX_MOBILE_DOTS);
            return (
              <StyledMonthMobileDay
                key={cell.dateStr}
                type="button"
                $isCurrentMonth={cell.isCurrentMonth}
                $isToday={cell.isToday}
                $isSelected={isSelected}
                aria-pressed={isSelected}
                aria-label={cellLabel(cell)}
                onClick={() => {
                  setPickedDate(cell.dateStr);
                }}
              >
                <StyledMonthMobileNumber $isToday={cell.isToday}>
                  {cell.dateNumber}
                </StyledMonthMobileNumber>
                <StyledMonthMobileDots aria-hidden="true">
                  {Array.from({ length: dots }, (_, i) => (
                    <StyledMonthMobileDot key={i} $isToday={cell.isToday} />
                  ))}
                </StyledMonthMobileDots>
              </StyledMonthMobileDay>
            );
          })}
        </StyledMonthMobileGrid>

        {selectedCell && (
          <StyledMonthDayPanel aria-labelledby={dayHeadingId}>
            <StyledMonthDayHeader aria-live="polite" aria-atomic="true">
              <StyledMonthDayTitle id={dayHeadingId}>
                {formatDayHeading(selectedCell.dateStr, selectedCell.dateNumber, locale)}
              </StyledMonthDayTitle>
              <StyledMonthDayCount>
                {t('month.dayCount', { count: selectedCell.citaCount })}
              </StyledMonthDayCount>
            </StyledMonthDayHeader>

            {selectedCell.chips.length === 0 ? (
              <StyledMonthDayEmpty>{t('month.dayEmpty')}</StyledMonthDayEmpty>
            ) : (
              <StyledMonthDayList>
                {selectedCell.chips.map((chip) => (
                  <StyledMonthDayItem key={chip.id}>
                    <StyledMonthDayRow
                      type="button"
                      aria-label={`${chip.startTime} · ${chip.clientName ?? '—'} · ${chip.serviceName}`}
                      onClick={() => {
                        onDayClick(selectedCell.dateStr);
                      }}
                    >
                      <StyledMonthDayTime>{chip.startTime}</StyledMonthDayTime>
                      <StyledMonthDayBar $estado={chip.estado} aria-hidden="true" />
                      <StyledMonthDayClient>{chip.clientName ?? '—'}</StyledMonthDayClient>
                      <StyledMonthDayService>{chip.serviceName}</StyledMonthDayService>
                    </StyledMonthDayRow>
                  </StyledMonthDayItem>
                ))}
              </StyledMonthDayList>
            )}

            {selectedCell.citaCount > 0 && (
              <StyledMonthDayMore
                type="button"
                onClick={() => {
                  onDayClick(selectedCell.dateStr);
                }}
              >
                {selectedCell.overflowCount > 0
                  ? `${t('month.overflow', { n: selectedCell.overflowCount })} · ${t('month.openDay')}`
                  : t('month.openDay')}
              </StyledMonthDayMore>
            )}
          </StyledMonthDayPanel>
        )}

        {footer}
      </StyledMonth>
    );
  }

  // ── Desktop layout (≥ md): full month grid with chips + DnD ─────────────────
  return (
    <StyledMonth aria-label={monthAriaLabel}>
      {/* Weekday header */}
      <StyledMonthDowRow aria-hidden="true">
        {DOW_INDEXES.map((i) => (
          <StyledMonthDowCell key={i} $isTodayColumn={i === todayColumn}>
            {t(`month.dow.${String(i)}`)}
          </StyledMonthDowCell>
        ))}
      </StyledMonthDowRow>

      {/* Calendar grid */}
      <StyledMonthGrid>
        {cells.map((cell) => (
          <StyledMonthCell
            key={cell.dateStr}
            ref={(el) => {
              registerCell(cell.dateStr, el);
            }}
            $isCurrentMonth={cell.isCurrentMonth}
            $isToday={cell.isToday}
            $isDropTarget={dropTargetDateStr === cell.dateStr && draggingId !== null}
            aria-label={cellLabel(cell)}
            onClick={() => {
              onDayClick(cell.dateStr);
            }}
          >
            <StyledMonthCellDateRow>
              <StyledMonthCellDate
                $isToday={cell.isToday}
                $isCurrentMonth={cell.isCurrentMonth}
                role="button"
                tabIndex={0}
                aria-label={t('month.viewDayAriaLabel', { day: cell.dateNumber })}
                onClick={(e) => {
                  e.stopPropagation();
                  onDayClick(cell.dateStr);
                }}
                onKeyDown={(e) => {
                  handleDateKeyDown(e, cell.dateStr);
                }}
              >
                {cell.dateNumber}
              </StyledMonthCellDate>
              {cell.citaCount > 0 && (
                <StyledMonthCitaCountBadge
                  $level={cell.densityLevel}
                  $isToday={cell.isToday}
                  aria-hidden="true"
                >
                  {cell.citaCount}
                </StyledMonthCitaCountBadge>
              )}
            </StyledMonthCellDateRow>

            {cell.chips.length > 0 && (
              <StyledMonthChipList>
                {cell.chips.map((chip) => {
                  // Drag eligibility mirrors the day/week grids: only authorised
                  // users may pick up a chip, terminal-estado citas stay put, and a
                  // pending/in-flight reschedule blocks a new gesture.
                  const isDraggable =
                    canManage && !rescheduleBusy && !isTerminalEstado(chip.estado);
                  return (
                    <StyledMonthChip
                      key={chip.id}
                      tabIndex={0}
                      role="button"
                      $draggable={isDraggable}
                      $dragging={draggingId === chip.id}
                      $isToday={cell.isToday}
                      aria-label={`${chip.clientName ?? '—'} · ${chip.startTime}`}
                      onPointerDown={
                        isDraggable
                          ? (e) => {
                              beginDrag(chip, cell.dateStr, e);
                            }
                          : undefined
                      }
                      onClick={(e) => {
                        // A pure click (no drag crossed the threshold) opens Day view.
                        // stopPropagation so it doesn't ALSO bubble to the cell handler.
                        e.stopPropagation();
                        onDayClick(cell.dateStr);
                      }}
                      onKeyDown={(e) => {
                        handleDateKeyDown(e, cell.dateStr);
                      }}
                    >
                      <StyledMonthChipDot $estado={chip.estado} aria-hidden="true" />
                      <StyledMonthChipTime>{chip.startTime}</StyledMonthChipTime>
                      <StyledMonthChipClient>{chip.clientName ?? '—'}</StyledMonthChipClient>
                    </StyledMonthChip>
                  );
                })}
                {cell.overflowCount > 0 && (
                  <StyledMonthOverflow $isToday={cell.isToday}>
                    {t('month.overflow', { n: cell.overflowCount })}
                  </StyledMonthOverflow>
                )}
              </StyledMonthChipList>
            )}
          </StyledMonthCell>
        ))}
      </StyledMonthGrid>

      {footer}
    </StyledMonth>
  );
};
