import React, { memo, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  IAgendaWeekDay,
  IAgendaAppointment,
  TTherapistColorMap,
  IAgendaTherapist,
} from '@domain/models/agenda.models';
import type { TAgendaTherapistColor, TCitaId, TEstadoCita, TUserId } from '@domain/types';
import { isTerminalEstado } from '@domain/index';
import { AgendaCitaDetailPopover } from './AgendaCitaDetailPopover';
import { AgendaCitaClusterPopover } from './AgendaCitaClusterPopover';
import { useAgendaCompactViewport } from './useAgendaCompactViewport';
import {
  StyledWeekCal,
  StyledWeekScrollArea,
  StyledWeekHead,
  StyledWeekCorner,
  StyledWeekDayCol,
  StyledWeekDayLabel,
  StyledWeekDayNumber,
  StyledWeekDayCount,
  StyledWeekBody,
  StyledWeekHourCol,
  StyledWeekHourLbl,
  StyledWeekNowPill,
  StyledWeekTrack,
  StyledWeekTrackInner,
  StyledWeekNowLine,
  StyledWeekEvt,
  StyledWeekEvtTime,
  StyledWeekEvtClient,
  StyledWeekEvtService,
  StyledWeekEvtLock,
  StyledWeekCluster,
  StyledWeekClusterStackEdge,
  StyledWeekClusterGlyph,
  StyledWeekClusterCount,
  StyledWeekClusterLabel,
  StyledWeekLegend,
  StyledWeekLegendItem,
  StyledWeekGhost,
  StyledWeekGhostGlyph,
  StyledWeekGhostChip,
  StyledWeekStrip,
  StyledWeekStripDay,
  StyledWeekStripLetter,
  StyledWeekStripNumber,
  StyledWeekList,
  StyledWeekListGroup,
  StyledWeekListHeading,
  StyledWeekListCount,
  StyledWeekListEmpty,
  StyledWeekListRow,
  StyledWeekListTime,
  StyledWeekListClient,
  StyledWeekListService,
} from './AgendaWeekGrid.styles';
import {
  AGENDA_GRID_SLOT_PX,
  AGENDA_GRID_TRACK_PX,
  AGENDA_SLOT_MIN,
  AGENDA_DAY_START_HOUR,
  AGENDA_DAY_END_HOUR,
  isHourLabelUnderNowPill,
} from '../../agenda.constants';
import { timeToTopOffset, durationToHeight, topOffsetToTime } from '@infra/utils/agenda.utils';
import { minutesToTime, timeToMinutes } from '@infra/utils/agenda.dayGrid';
import {
  clusterDayAppointments,
  type TAgendaDaySlot,
  type IAgendaClusterSlot,
} from '@infra/utils/agenda.cluster';
import { useWeekCitaDnD, type IWeekRescheduleDrop } from './useWeekCitaDnD';

interface IAgendaWeekGridProps {
  readonly weekDays: readonly IAgendaWeekDay[];
  readonly colorMap: TTherapistColorMap;
  readonly therapists: readonly IAgendaTherapist[];
  /** Cita whose detail popover is open (selection ring). */
  readonly selectedId: TCitaId | null;
  /** Cluster whose list popup is open (`dateStr#earliestStartMin`), or null. */
  readonly openClusterKey: string | null;
  /** Cita being optimistically mutated (dimmed). */
  readonly optimisticId: TCitaId | null;
  /** True if the current user may mutate citas (superadmin/recepcionista). */
  readonly canManage: boolean;
  /** A mutation is in flight → disable popover actions. */
  readonly actionPending: boolean;
  /**
   * A reschedule is pending confirmation or its mutation is in flight. While
   * true no new drag may begin (Analyst E-A7) — singleton blocks render
   * `not-allowed` and ignore pointerdown.
   */
  readonly rescheduleBusy: boolean;
  readonly centroName?: string;
  readonly onActivate: (id: TCitaId) => void;
  readonly onDetailOpenChange: (open: boolean) => void;
  /** Toggle a cluster's list popup open/closed by key (null = close any). */
  readonly onClusterOpenChange: (key: string | null) => void;
  readonly onConfirm: (id: TCitaId) => void;
  readonly onChangeEstado: (id: TCitaId, estado: TEstadoCita) => void;
  readonly onEdit: (id: TCitaId) => void;
  readonly onCancel: (id: TCitaId) => void;
  /** Net-change drop → parent opens the confirm Dialog (Surface A). */
  readonly onRescheduleDrop: (drop: IWeekRescheduleDrop) => void;
  /** Double-click on an empty slot → parent opens the create modal prefilled. */
  readonly onCreateAtSlot: (params: { dateStr: string; horaInicio: string }) => void;
  /** Click on a day-header column → parent switches to Day view for that date. */
  readonly onDayHeaderClick: (dateStr: string) => void;
}

const DEFAULT_COLOR: TAgendaTherapistColor = 'a';
/** Below this folder height the start label is hidden. */
const CLUSTER_LABEL_MIN_HEIGHT = 34;
/** Below this folder height the back-card rims are suppressed (avoids a smear). */
const CLUSTER_STACK_MIN_HEIGHT = 24;
const DAY_START_MIN = AGENDA_DAY_START_HOUR * 60;
const DAY_END_MIN = AGENDA_DAY_END_HOUR * 60;
const HOURS = Array.from(
  { length: AGENDA_DAY_END_HOUR - AGENDA_DAY_START_HOUR },
  (_, i) => AGENDA_DAY_START_HOUR + i,
);

function colorFor(
  therapistId: TUserId | null,
  colorMap: TTherapistColorMap,
): TAgendaTherapistColor {
  return (
    (therapistId !== null
      ? (colorMap as Record<number, TAgendaTherapistColor>)[therapistId]
      : undefined) ?? DEFAULT_COLOR
  );
}

function isPendingLike(estado: TEstadoCita): boolean {
  return estado === 'pendiente' || estado === 'sin_asignar';
}

/**
 * Resolve a cluster's therapist color: homogeneous (all members share one
 * therapistId) → that color; otherwise heterogeneous. Callers only pass clusters,
 * which always have ≥2 members, so `appointments[0]` is present.
 */
function resolveClusterVariant(
  appointments: readonly IAgendaAppointment[],
  colorMap: TTherapistColorMap,
): { variant: 'homogeneous' | 'heterogeneous'; color: TAgendaTherapistColor } {
  const firstTherapist = appointments[0].therapistId;
  const allSame =
    firstTherapist !== null && appointments.every((a) => a.therapistId === firstTherapist);
  if (!allSame) {
    return { variant: 'heterogeneous', color: DEFAULT_COLOR };
  }
  return { variant: 'homogeneous', color: colorFor(firstTherapist, colorMap) };
}

/** The latest-ending member supplies the union range's end time for labels. */
function clusterRangeEnd(appointments: readonly IAgendaAppointment[]): string {
  let endTime = appointments[0].endTime;
  let maxEnd = -Infinity;
  for (const a of appointments) {
    const end = timeToMinutes(a.startTime) + a.durationMin;
    if (end > maxEnd) {
      maxEnd = end;
      endTime = a.endTime;
    }
  }
  return endTime;
}

/** Localized calendar parts of a `YYYY-MM-DD` (parsed as a LOCAL date). */
function dayParts(
  dateStr: string,
  locale: string,
): { weekday: string; narrow: string; day: number; month: string; monthShort: string } {
  const d = new Date(`${dateStr}T00:00:00`);
  const fmt = (opts: Intl.DateTimeFormatOptions): string =>
    new Intl.DateTimeFormat(locale, opts).format(d);
  return {
    weekday: fmt({ weekday: 'long' }),
    narrow: fmt({ weekday: 'narrow' }),
    day: d.getDate(),
    month: fmt({ month: 'long' }),
    monthShort: fmt({ month: 'short' }),
  };
}

const AgendaWeekGridInner = ({
  weekDays,
  colorMap,
  therapists,
  selectedId,
  openClusterKey,
  optimisticId,
  canManage,
  actionPending,
  rescheduleBusy,
  centroName,
  onActivate,
  onDetailOpenChange,
  onClusterOpenChange,
  onConfirm,
  onChangeEstado,
  onEdit,
  onCancel,
  onRescheduleDrop,
  onCreateAtSlot,
  onDayHeaderClick,
}: IAgendaWeekGridProps): React.ReactElement => {
  const { t, i18n } = useTranslation('agenda');
  const locale = i18n.language;
  const isCompact = useAgendaCompactViewport();
  const groupRefs = useRef(new Map<string, HTMLElement>());

  // Pointer drag & drop (Surface A). The hook never moves the real block; on a
  // net-change drop it calls onRescheduleDrop with a self-contained snapshot.
  const { draggingId, preview, dropTargetDateStr, registerTrack, beginDrag } = useWeekCitaDnD({
    weekDays,
    onDrop: onRescheduleDrop,
  });

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nowTop = ((nowMin - DAY_START_MIN) / AGENDA_SLOT_MIN) * AGENDA_GRID_SLOT_PX;
  const isNowInRange = nowMin >= DAY_START_MIN && nowMin <= DAY_END_MIN;
  const weekHasToday = weekDays.some((d) => d.isToday);

  // Derive end date — last available day in the range
  const weekEndDateStr = weekDays.at(-1)?.dateStr ?? '';

  // Per-column grouping (singleton | cluster). Memoized so it doesn't recompute
  // when unrelated state flips (selection/optimisticId) — the React Compiler is
  // NOT enabled, so this memoization is functional (project_react_compiler_not_active).
  const daySlots = useMemo<readonly { day: IAgendaWeekDay; slots: readonly TAgendaDaySlot[] }[]>(
    () =>
      weekDays.map((day) => ({
        day,
        slots: clusterDayAppointments(day.appointments, day.dateStr, AGENDA_DAY_START_HOUR),
      })),
    [weekDays],
  );

  // Stable folder toggle: re-activating the open folder closes it.
  const handleClusterActivate = useCallback(
    (key: string) => {
      onClusterOpenChange(openClusterKey === key ? null : key);
    },
    [onClusterOpenChange, openClusterKey],
  );

  const therapistNameById = new Map<TUserId, string>(
    therapists.map((th) => [th.id, th.apellidos ? `${th.nombre} ${th.apellidos}` : th.nombre]),
  );

  /** Wrap the selected cita's trigger in the detail popover (anchors + focus-return). */
  const withDetail = (appt: IAgendaAppointment, trigger: React.ReactElement): React.ReactNode =>
    selectedId === appt.id ? (
      <AgendaCitaDetailPopover
        key={appt.id}
        open
        onOpenChange={onDetailOpenChange}
        appointment={appt}
        centroName={centroName}
        therapistName={
          appt.therapistId !== null ? therapistNameById.get(appt.therapistId) : undefined
        }
        canManage={canManage}
        actionPending={actionPending}
        onConfirm={onConfirm}
        onChangeEstado={onChangeEstado}
        onEdit={onEdit}
        onCancel={onCancel}
      >
        {trigger}
      </AgendaCitaDetailPopover>
    ) : (
      <React.Fragment key={appt.id}>{trigger}</React.Fragment>
    );

  const activateKeys = (id: TCitaId) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onActivate(id);
    }
  };

  const weekTitle = t('week.title', { start: weekDays[0]?.dateStr ?? '', end: weekEndDateStr });

  // ── Compact (phone): 7-day strip + list grouped by day ──────────────────────
  if (isCompact) {
    const scrollToDay = (dateStr: string): void => {
      const el = groupRefs.current.get(dateStr);
      if (el === undefined) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    };

    return (
      <StyledWeekCal aria-label={weekTitle}>
        <StyledWeekStrip role="group" aria-label={t('week.mobileStripAria')}>
          {weekDays.map((day) => {
            const parts = dayParts(day.dateStr, locale);
            return (
              <StyledWeekStripDay
                key={day.dateStr}
                type="button"
                $isToday={day.isToday}
                aria-current={day.isToday ? 'date' : undefined}
                aria-label={t('week.mobileDayJump', {
                  day: `${parts.weekday} ${parts.day}`,
                  count: day.citaCount,
                })}
                onClick={() => {
                  scrollToDay(day.dateStr);
                }}
              >
                <StyledWeekStripLetter $isToday={day.isToday} aria-hidden="true">
                  {parts.narrow}
                </StyledWeekStripLetter>
                <StyledWeekStripNumber aria-hidden="true">{day.dateNumber}</StyledWeekStripNumber>
              </StyledWeekStripDay>
            );
          })}
        </StyledWeekStrip>

        <StyledWeekList>
          {weekDays.map((day) => {
            const parts = dayParts(day.dateStr, locale);
            const heading = t('week.mobileDayHeading', {
              weekday: parts.weekday,
              day: parts.day,
              month: parts.month,
            });
            const sorted = [...day.appointments].sort(
              (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime),
            );
            return (
              <StyledWeekListGroup
                key={day.dateStr}
                ref={(el: HTMLElement | null) => {
                  if (el === null) groupRefs.current.delete(day.dateStr);
                  else groupRefs.current.set(day.dateStr, el);
                }}
                aria-label={heading}
              >
                <StyledWeekListHeading $isToday={day.isToday}>
                  <span>{day.isToday ? t('week.mobileTodayHeading', { heading }) : heading}</span>
                  <StyledWeekListCount>
                    {t('week.dayCitaCount', { count: day.citaCount })}
                  </StyledWeekListCount>
                </StyledWeekListHeading>
                {sorted.length === 0 ? (
                  <StyledWeekListEmpty>{t('week.noAppointments')}</StyledWeekListEmpty>
                ) : (
                  sorted.map((appt) => {
                    const isTerminal = isTerminalEstado(appt.estado);
                    const label = `${appt.clientName ?? '—'} · ${appt.startTime}–${appt.endTime} · ${appt.serviceName}${
                      isTerminal ? ` ${t('a11y.lockedHint')}` : ''
                    }`;
                    return withDetail(
                      appt,
                      <StyledWeekListRow
                        $color={colorFor(appt.therapistId, colorMap)}
                        $selected={selectedId === appt.id}
                        $optimistic={optimisticId === appt.id}
                        role="button"
                        tabIndex={0}
                        aria-haspopup="dialog"
                        aria-expanded={selectedId === appt.id}
                        aria-label={label}
                        onClick={() => {
                          onActivate(appt.id);
                        }}
                        onKeyDown={activateKeys(appt.id)}
                      >
                        <StyledWeekListTime>{appt.startTime}</StyledWeekListTime>
                        <StyledWeekListClient>{appt.clientName ?? '—'}</StyledWeekListClient>
                        <StyledWeekListService>{appt.serviceName}</StyledWeekListService>
                      </StyledWeekListRow>,
                    );
                  })
                )}
              </StyledWeekListGroup>
            );
          })}
        </StyledWeekList>
      </StyledWeekCal>
    );
  }

  // ── Grid (≥ md) ──────────────────────────────────────────────────────────────
  return (
    <StyledWeekCal aria-label={weekTitle}>
      {/* Header + body share one horizontal-scroll ancestor so the day-header row
          and the appointment columns scroll in lock-step. */}
      <StyledWeekScrollArea>
        <StyledWeekHead>
          <StyledWeekCorner />
          {weekDays.map((day) => (
            <StyledWeekDayCol
              key={day.dateStr}
              $isToday={day.isToday}
              role="button"
              tabIndex={0}
              aria-current={day.isToday ? 'date' : undefined}
              aria-label={t('week.viewDayAriaLabel', { day: `${day.label} ${day.dateNumber}` })}
              onClick={() => {
                onDayHeaderClick(day.dateStr);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onDayHeaderClick(day.dateStr);
                }
              }}
            >
              <StyledWeekDayLabel $isToday={day.isToday}>{day.label}</StyledWeekDayLabel>
              <StyledWeekDayNumber $isToday={day.isToday}>{day.dateNumber}</StyledWeekDayNumber>
              <StyledWeekDayCount>
                {day.citaCount > 0 ? t('week.dayCitaCount', { count: day.citaCount }) : ' '}
              </StyledWeekDayCount>
            </StyledWeekDayCol>
          ))}
        </StyledWeekHead>

        <StyledWeekBody>
          <StyledWeekHourCol aria-hidden="true">
            {HOURS.map((hour) => (
              <StyledWeekHourLbl
                key={hour}
                $hidden={weekHasToday && isNowInRange && isHourLabelUnderNowPill(hour, nowMin)}
              >
                {minutesToTime(hour * 60)}
              </StyledWeekHourLbl>
            ))}
            {weekHasToday && isNowInRange && (
              <StyledWeekNowPill $top={nowTop}>{minutesToTime(nowMin)}</StyledWeekNowPill>
            )}
          </StyledWeekHourCol>

          {daySlots.map(({ day, slots: columnSlots }) => {
            const dateParts = dayParts(day.dateStr, locale);
            const dateLabel = t('week.cluster.dateLabel', {
              weekday: dateParts.weekday,
              day: dateParts.day,
              month: dateParts.monthShort,
            });
            return (
              <StyledWeekTrack
                key={day.dateStr}
                ref={(el) => {
                  registerTrack(day.dateStr, el);
                }}
                $isToday={day.isToday}
                $dropTarget={dropTargetDateStr === day.dateStr}
              >
                <StyledWeekTrackInner
                  $height={AGENDA_GRID_TRACK_PX}
                  onDoubleClick={
                    canManage
                      ? (e) => {
                          if ((e.target as HTMLElement).closest('[data-agenda-occupied]')) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          const horaInicio = topOffsetToTime(
                            e.clientY - rect.top,
                            AGENDA_DAY_START_HOUR,
                            AGENDA_GRID_SLOT_PX,
                            AGENDA_SLOT_MIN,
                            AGENDA_DAY_END_HOUR,
                            0,
                          );
                          onCreateAtSlot({ dateStr: day.dateStr, horaInicio });
                        }
                      : undefined
                  }
                >
                  {day.isToday && isNowInRange && (
                    <StyledWeekNowLine $top={nowTop} aria-hidden="true" />
                  )}

                  {/* Preview ghost — snapped landing slot for the dragged cita
                    (pessimistic commit; the real block never moves). */}
                  {preview !== null && preview.dateStr === day.dateStr && (
                    <StyledWeekGhost
                      $top={preview.topPx}
                      $height={preview.heightPx}
                      $overlap={preview.overlap}
                      aria-hidden="true"
                    >
                      <StyledWeekGhostGlyph>↳</StyledWeekGhostGlyph>
                      <StyledWeekGhostChip>
                        {preview.startTime}–{preview.endTime}
                      </StyledWeekGhostChip>
                    </StyledWeekGhost>
                  )}

                  {columnSlots.map((slot) => {
                    if (slot.kind === 'singleton') {
                      const appt = slot.appointment;
                      const top = timeToTopOffset(
                        appt.startTime,
                        AGENDA_DAY_START_HOUR,
                        AGENDA_GRID_SLOT_PX,
                      );
                      const height = durationToHeight(appt.durationMin, AGENDA_GRID_SLOT_PX);
                      const isSelected = selectedId === appt.id;

                      // Drag eligibility: authorised users only; terminal-estado
                      // citas are blocked at the source (read affordance kept).
                      const isTerminal = isTerminalEstado(appt.estado);
                      const isDraggable = canManage && !isTerminal;
                      const isDragging = draggingId === appt.id;
                      const ariaLabel = `${appt.clientName ?? '—'} · ${appt.startTime}–${appt.endTime} · ${appt.serviceName}${
                        isTerminal ? ` ${t('a11y.lockedHint')}` : ''
                      }`;
                      const timeRange = t('grid.timeRange', {
                        start: appt.startTime,
                        end: appt.endTime,
                      });

                      return withDetail(
                        appt,
                        <StyledWeekEvt
                          $color={colorFor(appt.therapistId, colorMap)}
                          $top={top}
                          $height={height}
                          $selected={isSelected}
                          $optimistic={optimisticId === appt.id}
                          $draggable={isDraggable}
                          $lifted={isDragging}
                          $dragging={isDragging}
                          $dragDisabled={isDraggable && rescheduleBusy}
                          $pending={isPendingLike(appt.estado)}
                          tabIndex={0}
                          role="button"
                          aria-haspopup="dialog"
                          aria-expanded={isSelected}
                          aria-label={ariaLabel}
                          data-agenda-occupied="true"
                          onPointerDown={
                            isDraggable && !rescheduleBusy
                              ? (e) => {
                                  beginDrag(appt, day.dateStr, e);
                                }
                              : undefined
                          }
                          onClick={() => {
                            onActivate(appt.id);
                          }}
                          onKeyDown={activateKeys(appt.id)}
                        >
                          {isTerminal && (
                            <StyledWeekEvtLock aria-hidden="true">🔒</StyledWeekEvtLock>
                          )}
                          {height >= 80 && <StyledWeekEvtTime>{timeRange}</StyledWeekEvtTime>}
                          <StyledWeekEvtClient>{appt.clientName ?? '—'}</StyledWeekEvtClient>
                          {height >= 80 && (
                            <StyledWeekEvtService>{appt.serviceName}</StyledWeekEvtService>
                          )}
                          {height >= 40 && height < 80 && (
                            <StyledWeekEvtTime>{timeRange}</StyledWeekEvtTime>
                          )}
                        </StyledWeekEvt>,
                      );
                    }

                    // ── Cluster ("folder") ────────────────────────────────────────
                    const cluster: IAgendaClusterSlot = slot;
                    const top = (cluster.startMin / AGENDA_SLOT_MIN) * AGENDA_GRID_SLOT_PX;
                    const height = (cluster.spanMin / AGENDA_SLOT_MIN) * AGENDA_GRID_SLOT_PX;
                    const renderedHeight = Math.max(height - 4, 20);
                    const { variant, color } = resolveClusterVariant(
                      cluster.appointments,
                      colorMap,
                    );
                    const isOpen = openClusterKey === cluster.key;
                    const hasOptimisticMember =
                      optimisticId !== null &&
                      cluster.appointments.some((a) => a.id === optimisticId);
                    const rangeStart = cluster.appointments[0]?.startTime ?? '';
                    const rangeEnd = clusterRangeEnd(cluster.appointments);
                    const triggerLabel = t('week.cluster.triggerLabel', {
                      count: cluster.appointments.length,
                      start: rangeStart,
                      end: rangeEnd,
                    });

                    // The folder CARD is the focusable popover trigger; the two
                    // back-card rims are TRACK-level SIBLINGS (Bug 1 fix) so their
                    // geometry resolves against StyledWeekTrackInner.
                    const stackEdges = renderedHeight >= CLUSTER_STACK_MIN_HEIGHT && (
                      <>
                        <StyledWeekClusterStackEdge
                          aria-hidden="true"
                          $top={top}
                          $height={height}
                          $variant={variant}
                          $color={color}
                          $depth={2}
                        />
                        <StyledWeekClusterStackEdge
                          aria-hidden="true"
                          $top={top}
                          $height={height}
                          $variant={variant}
                          $color={color}
                          $depth={1}
                        />
                      </>
                    );

                    const folderCard = (
                      <StyledWeekCluster
                        $variant={variant}
                        $color={color}
                        $top={top}
                        $height={height}
                        $open={isOpen}
                        $optimistic={hasOptimisticMember}
                        tabIndex={0}
                        role="button"
                        aria-haspopup="dialog"
                        aria-expanded={isOpen}
                        aria-label={triggerLabel}
                        data-agenda-occupied="true"
                        onClick={() => {
                          handleClusterActivate(cluster.key);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleClusterActivate(cluster.key);
                          }
                        }}
                      >
                        <StyledWeekClusterGlyph $variant={variant} aria-hidden="true">
                          ⧉
                        </StyledWeekClusterGlyph>
                        <StyledWeekClusterCount $variant={variant}>
                          {cluster.appointments.length}
                        </StyledWeekClusterCount>
                        {renderedHeight >= CLUSTER_LABEL_MIN_HEIGHT && (
                          <StyledWeekClusterLabel>{rangeStart}</StyledWeekClusterLabel>
                        )}
                      </StyledWeekCluster>
                    );

                    // Wrap only the OPEN cluster's CARD in its list popup so
                    // focus-return on close lands on the trigger. Rims stay siblings.
                    return (
                      <React.Fragment key={cluster.key}>
                        {stackEdges}
                        {isOpen ? (
                          <AgendaCitaClusterPopover
                            open
                            onOpenChange={(next) => {
                              onClusterOpenChange(next ? cluster.key : null);
                            }}
                            appointments={cluster.appointments}
                            colorMap={colorMap}
                            optimisticId={optimisticId}
                            rangeStart={rangeStart}
                            rangeEnd={rangeEnd}
                            dateLabel={dateLabel}
                            onEdit={onEdit}
                          >
                            {folderCard}
                          </AgendaCitaClusterPopover>
                        ) : (
                          folderCard
                        )}
                      </React.Fragment>
                    );
                  })}
                </StyledWeekTrackInner>
              </StyledWeekTrack>
            );
          })}
        </StyledWeekBody>
      </StyledWeekScrollArea>

      {/* Therapist color legend — the bar colour identifies the therapist. */}
      {therapists.length > 0 && (
        <StyledWeekLegend aria-label={t('week.legend')}>
          {therapists.map((th) => (
            <StyledWeekLegendItem key={th.id} $color={colorFor(th.id, colorMap)}>
              {therapistNameById.get(th.id)}
            </StyledWeekLegendItem>
          ))}
        </StyledWeekLegend>
      )}
    </StyledWeekCal>
  );
};

/**
 * memo(): the week grid renders 7 columns × N appointment blocks per column.
 * It already has useMemo (daySlots) and useCallback (handleClusterActivate)
 * internally. Wrapping prevents re-renders when only selection/modal/cancel state
 * flips in AdminAgendaView; the stable callbacks and memoized arrays from the
 * parent complete the optimization chain. Compiler is NOT enabled —
 * see project_react_compiler_not_active.
 */
export const AgendaWeekGrid = memo(AgendaWeekGridInner);
