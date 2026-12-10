import React, { memo, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { IAgendaTherapist, IAgendaAppointment } from '@domain/models/agenda.models';
import type { TCitaId, TEstadoCita, TUserId } from '@domain/types';
import type { IWorkingWindow } from '@domain/index';
import { isTerminalEstado } from '@domain/index';
import { Empty } from '@infra/components/ui/common/Empty';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import {
  StyledCal,
  StyledMobileChips,
  StyledMobileChip,
  StyledCalHead,
  StyledCalCorner,
  StyledTherapistColHeader,
  StyledTherapistAvatar,
  StyledTherapistColMeta,
  StyledTherapistColName,
  StyledTherapistColSub,
  StyledOccupancyPct,
  StyledOccupancyBar,
  StyledUnassignedColHeader,
  StyledUnassignedColBadge,
  StyledUnassignedColMeta,
  StyledUnassignedColTitle,
  StyledUnassignedColCount,
  StyledCalEmptyState,
  StyledCalBody,
  StyledHourColWrapper,
  StyledHourLbl,
  StyledNowPill,
  StyledTrack,
  StyledTrackInner,
  StyledNowLine,
  StyledEvt,
  StyledEvtRow,
  StyledEvtTime,
  StyledEvtClient,
  StyledEvtMeta,
  StyledEvtStatus,
  StyledEvtGlyph,
  StyledEvtLock,
  StyledEvtCentro,
  StyledBlock,
  StyledBlockLabel,
  StyledDayGhost,
  StyledDayGhostGlyph,
  StyledDayGhostChip,
} from './AgendaCalendarGrid.styles';
import { StyledEstadoPill } from './agendaGrid.shared.styles';
import {
  useDayCitaDnD,
  UNASSIGNED_COLUMN,
  type IDayRescheduleDrop,
  type TDayColumnId,
} from './useDayCitaDnD';
import { useAgendaCompactViewport } from './useAgendaCompactViewport';
import { AgendaAddSlot } from './AgendaAddSlot';
import { AgendaCitaDetailPopover } from './AgendaCitaDetailPopover';
import { ESTADO_GLYPH } from '../shared/agendaEstado';
import {
  AGENDA_GRID_SLOT_PX,
  AGENDA_GRID_TRACK_PX,
  AGENDA_SLOT_MIN,
  AGENDA_DAY_START_HOUR,
  AGENDA_DAY_END_HOUR,
  isHourLabelUnderNowPill,
} from '../../agenda.constants';
import {
  timeToTopOffset,
  durationToHeight,
  getTodayKey,
  topOffsetToTime,
} from '@infra/utils/agenda.utils';
import {
  appointmentRange,
  assignOverlapLanes,
  computeOccupancyPct,
  deriveBreakGaps,
  findFreeSlotStarts,
  isNonBookableBlock,
  minutesToTime,
  timeToMinutes,
  type IAgendaBreakGap,
  type IAgendaLane,
  type IMinuteRange,
} from '@infra/utils/agenda.dayGrid';

interface IAgendaCalendarGridProps {
  readonly therapists: readonly IAgendaTherapist[];
  readonly appointments: readonly IAgendaAppointment[];
  /**
   * Citas with no therapist assigned yet (estado 'sin_asignar'). When non-empty a
   * leading "Sin asignar" column is rendered before the therapist columns. Its
   * blocks are a drag SOURCE: dropping one onto a therapist column assigns that
   * therapist.
   */
  readonly unassignedAppointments?: readonly IAgendaAppointment[];
  /**
   * OPTIONAL — each therapist's working windows for `activeDate` (resolved with
   * `resolveWorkingWindowsForDate` semantics: especifico replaces recurrente).
   * Drives the header occupancy (% + bar), the "Descanso" blocks between split
   * shifts, and restricts the "+ Añadir cita" affordance to scheduled slots.
   * Absent → occupancy is hidden, no breaks are drawn, every empty slot is
   * offered. Pass a STABLE Map (memoized) — the grid is memo()'d.
   */
  readonly workingWindowsByTherapist?: ReadonlyMap<TUserId, readonly IWorkingWindow[]>;
  readonly activeDate: string;
  /** Cita whose detail popover is open (selection ring). */
  readonly selectedId: TCitaId | null;
  /** Cita being optimistically mutated (dimmed). */
  readonly optimisticId: TCitaId | null;
  readonly canManage: boolean;
  readonly actionPending: boolean;
  /**
   * A reschedule is pending confirmation or its mutation is in flight. While true
   * no new drag may begin (Analyst E-A7) — draggable blocks render `not-allowed`
   * and ignore pointerdown.
   */
  readonly rescheduleBusy: boolean;
  readonly centroName?: string;
  readonly onActivate: (id: TCitaId) => void;
  readonly onDetailOpenChange: (open: boolean) => void;
  readonly onConfirm: (id: TCitaId) => void;
  readonly onChangeEstado: (id: TCitaId, estado: TEstadoCita) => void;
  readonly onEdit: (id: TCitaId) => void;
  readonly onCancel: (id: TCitaId) => void;
  /** Net-change drop (hour and/or therapist column, incl. assign-from-unassigned) → parent opens the confirm Dialog. */
  readonly onRescheduleDrop: (drop: IDayRescheduleDrop) => void;
  /**
   * Double-click on an empty slot (or the "+ Añadir cita" affordance) → parent
   * opens the create modal prefilled. `therapistId` is null for the "Sin asignar"
   * column (the cita is created without a therapist — sin_asignar).
   */
  readonly onCreateAtSlot: (params: { therapistId: TUserId | null; horaInicio: string }) => void;
}

/** Compact (phone) column selector: everyone, the unassigned column, or one therapist. */
type TCompactColumn = 'all' | TDayColumnId;

/** Everything one rendered track needs. */
interface ITrackModel {
  readonly key: string;
  /** DnD column identity; null = the compact "Todos" merged track (no DnD). */
  readonly columnId: TDayColumnId | null;
  readonly appts: readonly IAgendaAppointment[];
  readonly breaks: readonly IAgendaBreakGap[];
  readonly windows: readonly IWorkingWindow[];
  readonly unassigned: boolean;
  /** Lane placement for overlapping citas (merged compact track only). */
  readonly lanes: ReadonlyMap<TCitaId, IAgendaLane> | null;
  /** Display name used in the create affordance's accessible name. */
  readonly columnName: string;
}

const EMPTY_WINDOWS: readonly IWorkingWindow[] = [];
const DAY_START_MIN = AGENDA_DAY_START_HOUR * 60;
const DAY_END_MIN = AGENDA_DAY_END_HOUR * 60;
const HOURS = Array.from(
  { length: AGENDA_DAY_END_HOUR - AGENDA_DAY_START_HOUR },
  (_, i) => AGENDA_DAY_START_HOUR + i,
);

function therapistDisplayName(th: Pick<IAgendaTherapist, 'nombre' | 'apellidos'>): string {
  return th.apellidos ? `${th.nombre} ${th.apellidos}` : th.nombre;
}

/** Minutes → px offset inside a track. */
function minutesToTop(totalMin: number): number {
  return ((totalMin - DAY_START_MIN) / AGENDA_SLOT_MIN) * AGENDA_GRID_SLOT_PX;
}

const AgendaCalendarGridInner = ({
  therapists,
  appointments,
  unassignedAppointments = [],
  workingWindowsByTherapist,
  activeDate,
  selectedId,
  optimisticId,
  canManage,
  actionPending,
  rescheduleBusy,
  centroName,
  onActivate,
  onDetailOpenChange,
  onConfirm,
  onChangeEstado,
  onEdit,
  onCancel,
  onRescheduleDrop,
  onCreateAtSlot,
}: IAgendaCalendarGridProps): React.ReactElement => {
  const { t } = useTranslation('agenda');
  const isCompact = useAgendaCompactViewport();
  const [compactColumn, setCompactColumn] = useState<TCompactColumn>('all');

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isToday = activeDate === getTodayKey();
  const showNow = isToday && nowMin >= DAY_START_MIN && nowMin <= DAY_END_MIN;
  const nowTop = minutesToTop(nowMin);

  const hasUnassigned = unassignedAppointments.length > 0;

  // Group the citas by therapist once per data change (O(citas)). useMemo: the
  // Map is passed to useDayCitaDnD whose effect has it as a dep — a stable
  // reference avoids an extra effect run whenever only selection flips. The
  // React Compiler is NOT enabled (project_react_compiler_not_active).
  const apptsByTherapist = useMemo<ReadonlyMap<number, IAgendaAppointment[]>>(() => {
    const map = new Map<number, IAgendaAppointment[]>();
    for (const appt of appointments) {
      // therapistId is null on 'sin_asignar' citas: they live in their own column.
      if (appt.therapistId === null) continue;
      const bucket = map.get(appt.therapistId);
      if (bucket) {
        bucket.push(appt);
      } else {
        map.set(appt.therapistId, [appt]);
      }
    }
    return map;
  }, [appointments]);

  // Pointer drag & drop (Surface A). The hook never moves the real block; on a
  // net-change drop it calls onRescheduleDrop with a self-contained snapshot.
  const { draggingId, preview, dropTargetColumnId, registerTrack, beginDrag } = useDayCitaDnD({
    therapists,
    apptsByTherapist,
    activeDate,
    onDrop: onRescheduleDrop,
    unassignedName: t('grid.unassignedColumn'),
  });

  if (therapists.length === 0 && !hasUnassigned) {
    return (
      <StyledCal aria-label={t('grid.calendarAriaLabel')}>
        <StyledCalEmptyState role="status" aria-live="polite">
          <Empty
            preset="no-results"
            title={t('grid.emptyTitle')}
            description={t('grid.emptyDescription')}
          />
        </StyledCalEmptyState>
      </StyledCal>
    );
  }

  const unassignedTitle = t('grid.unassignedTitle');
  const therapistNameById = new Map<TUserId, string>(
    therapists.map((th) => [th.id, therapistDisplayName(th)]),
  );
  const windowsFor = (id: TUserId): readonly IWorkingWindow[] =>
    workingWindowsByTherapist?.get(id) ?? EMPTY_WINDOWS;

  const therapistTrack = (th: IAgendaTherapist): ITrackModel => {
    const windows = windowsFor(th.id);
    return {
      key: String(th.id),
      columnId: th.id,
      appts: apptsByTherapist.get(th.id) ?? [],
      breaks: deriveBreakGaps(windows),
      windows,
      unassigned: false,
      lanes: null,
      columnName: therapistDisplayName(th),
    };
  };

  const unassignedTrack: ITrackModel = {
    key: 'unassigned-track',
    columnId: UNASSIGNED_COLUMN,
    appts: unassignedAppointments,
    breaks: [],
    windows: EMPTY_WINDOWS,
    unassigned: true,
    lanes: null,
    columnName: unassignedTitle,
  };

  // Resolve the compact selection against the current data (a therapist that
  // disappeared, or an emptied unassigned column, falls back to "Todos").
  const effectiveCompact: TCompactColumn =
    compactColumn === UNASSIGNED_COLUMN
      ? hasUnassigned
        ? UNASSIGNED_COLUMN
        : 'all'
      : compactColumn === 'all' || therapists.some((th) => th.id === compactColumn)
        ? compactColumn
        : 'all';

  let tracks: readonly ITrackModel[];
  if (!isCompact) {
    tracks = [...(hasUnassigned ? [unassignedTrack] : []), ...therapists.map(therapistTrack)];
  } else if (effectiveCompact === 'all') {
    const merged = [
      ...unassignedAppointments,
      ...appointments.filter((a) => a.therapistId !== null),
    ];
    tracks = [
      {
        key: 'compact-all',
        columnId: null,
        appts: merged,
        breaks: [],
        windows: EMPTY_WINDOWS,
        unassigned: false,
        lanes: assignOverlapLanes(merged),
        columnName: t('grid.mobileAll'),
      },
    ];
  } else if (effectiveCompact === UNASSIGNED_COLUMN) {
    tracks = [unassignedTrack];
  } else {
    const th = therapists.find((x) => x.id === effectiveCompact);
    tracks = th !== undefined ? [therapistTrack(th)] : [];
  }

  /**
   * Double-click on an empty slot → create a cita prefilled with that slot's
   * time. Returns undefined when the user can't manage citas or the column has no
   * single identity (compact "Todos").
   */
  const slotDoubleClickHandler = (
    track: ITrackModel,
  ): ((e: React.MouseEvent<HTMLElement>) => void) | undefined => {
    if (!canManage || track.columnId === null) return undefined;
    const therapistId: TUserId | null =
      track.columnId === UNASSIGNED_COLUMN ? null : track.columnId;
    return (e) => {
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
      onCreateAtSlot({ therapistId, horaInicio });
    };
  };

  /** Ghost preview for the column it currently hovers (pessimistic). */
  const renderGhost = (columnId: TDayColumnId | null): React.ReactNode =>
    preview !== null && columnId !== null && preview.columnId === columnId ? (
      <StyledDayGhost
        $top={preview.topPx}
        $height={preview.heightPx}
        $overlap={preview.overlap}
        aria-hidden="true"
      >
        <StyledDayGhostGlyph>↳</StyledDayGhostGlyph>
        <StyledDayGhostChip>
          {preview.startTime}–{preview.endTime}
        </StyledDayGhostChip>
      </StyledDayGhost>
    ) : null;

  /** One appointment card (or non-bookable block) in a track. */
  const renderApptBlock = (appt: IAgendaAppointment, track: ITrackModel): React.ReactNode => {
    const top = timeToTopOffset(appt.startTime, AGENDA_DAY_START_HOUR, AGENDA_GRID_SLOT_PX);
    const height = durationToHeight(appt.durationMin, AGENDA_GRID_SLOT_PX);

    // Non-bookable block — decorative, not interactive and NOT draggable.
    if (isNonBookableBlock(appt)) {
      return (
        <StyledBlock
          key={appt.id}
          $top={top}
          $height={height}
          role="note"
          data-agenda-occupied="true"
          aria-label={`${t('a11y.blockLabel', { label: appt.serviceName })} ${t('a11y.lockedHint')}`}
        >
          <StyledBlockLabel>{appt.serviceName}</StyledBlockLabel>
          <StyledEvtLock aria-hidden="true">🔒</StyledEvtLock>
        </StyledBlock>
      );
    }

    const isSelected = selectedId === appt.id;
    const { columnId } = track;
    // Drag eligibility: authorised + non-terminal + a real column identity (the
    // merged compact track has none — and touch-action:none would block scroll).
    const isTerminal = isTerminalEstado(appt.estado);
    const isDraggable = canManage && !isTerminal && columnId !== null;
    const isDragging = draggingId === appt.id;
    const estadoLabel = t(`estado.${appt.estado}`);
    const baseLabel = t('a11y.eventLabel', {
      client: appt.clientName ?? '—',
      start: appt.startTime,
      end: appt.endTime,
      service: appt.serviceName,
      estado: estadoLabel,
    });

    // Second line: "Servicio · Sala" (desktop) / "Servicio · Terapeuta" (compact).
    const secondary = isCompact
      ? appt.therapistId !== null
        ? therapistNameById.get(appt.therapistId)
        : unassignedTitle
      : appt.sala;
    const meta =
      secondary !== undefined && secondary !== null && secondary !== ''
        ? `${appt.serviceName} · ${secondary}`
        : appt.serviceName;
    const timeRange = t('grid.timeRange', { start: appt.startTime, end: appt.endTime });

    const status = (
      <StyledEvtStatus>
        {isTerminal && <StyledEvtLock aria-hidden="true">🔒</StyledEvtLock>}
        <StyledEstadoPill $estado={appt.estado} data-evt-pill="true" aria-hidden="true">
          {estadoLabel}
        </StyledEstadoPill>
        <StyledEvtGlyph data-evt-glyph="true" aria-hidden="true">
          {ESTADO_GLYPH[appt.estado]}
        </StyledEvtGlyph>
      </StyledEvtStatus>
    );

    let body: React.ReactNode;
    if (height >= 80) {
      body = (
        <>
          <StyledEvtRow>
            <StyledEvtTime>
              {t('grid.cardTime', {
                start: appt.startTime,
                end: appt.endTime,
                duration: appt.durationMin,
              })}
            </StyledEvtTime>
            {status}
          </StyledEvtRow>
          <StyledEvtClient>{appt.clientName ?? '—'}</StyledEvtClient>
          <StyledEvtMeta>{meta}</StyledEvtMeta>
          {height >= 112 && appt.centroName !== '' && (
            <StyledEvtCentro title={t('detail.centro')}>
              <span aria-hidden="true">📍</span>
              {appt.centroName}
            </StyledEvtCentro>
          )}
        </>
      );
    } else if (height >= 40) {
      body = (
        <>
          <StyledEvtRow>
            <StyledEvtClient>{appt.clientName ?? '—'}</StyledEvtClient>
            {status}
          </StyledEvtRow>
          <StyledEvtMeta>{`${timeRange} · ${appt.serviceName}`}</StyledEvtMeta>
        </>
      );
    } else {
      body = (
        <StyledEvtRow>
          <StyledEvtClient>{appt.clientName ?? '—'}</StyledEvtClient>
          <StyledEvtTime>{timeRange}</StyledEvtTime>
          {status}
        </StyledEvtRow>
      );
    }

    const lane = track.lanes?.get(appt.id);

    const eventEl = (
      <StyledEvt
        $variant={appt.evtVariant}
        $top={top}
        $height={height}
        $lane={lane?.lane}
        $lanes={lane?.lanes}
        $selected={isSelected}
        $optimistic={optimisticId === appt.id}
        $draggable={isDraggable}
        $lifted={isDragging}
        $dragging={isDragging}
        $dragDisabled={isDraggable && rescheduleBusy}
        tabIndex={0}
        role="button"
        aria-haspopup="dialog"
        aria-expanded={isSelected}
        aria-label={isTerminal ? `${baseLabel} ${t('a11y.lockedHint')}` : baseLabel}
        data-agenda-occupied="true"
        onPointerDown={
          // `isDraggable` already narrows `columnId` to non-null (aliased condition).
          isDraggable && !rescheduleBusy
            ? (e) => {
                beginDrag(appt, columnId, e);
              }
            : undefined
        }
        onClick={() => {
          onActivate(appt.id);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onActivate(appt.id);
          }
        }}
      >
        {body}
      </StyledEvt>
    );

    // Wrap only the selected event in the detail popover so it anchors to (and
    // restores focus to) the clicked block.
    return isSelected ? (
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
        {eventEl}
      </AgendaCitaDetailPopover>
    ) : (
      <React.Fragment key={appt.id}>{eventEl}</React.Fragment>
    );
  };

  /** "Descanso · 14:00 – 15:00" between two working windows (non-interactive). */
  const renderBreak = (gap: IAgendaBreakGap): React.ReactNode => {
    const startMin = Math.max(DAY_START_MIN, timeToMinutes(gap.start));
    const endMin = Math.min(DAY_END_MIN, timeToMinutes(gap.end));
    if (endMin <= startMin) return null;
    return (
      <StyledBlock
        key={`break-${gap.start}`}
        $top={minutesToTop(startMin)}
        $height={minutesToTop(endMin) - minutesToTop(startMin)}
        role="note"
        aria-label={t('grid.breakAria', { start: gap.start, end: gap.end })}
        data-agenda-occupied="true"
      >
        <StyledBlockLabel aria-hidden="true">
          {t('grid.breakLabel', { start: gap.start, end: gap.end })}
        </StyledBlockLabel>
      </StyledBlock>
    );
  };

  const renderTrack = (track: ITrackModel): React.ReactNode => {
    const { columnId } = track;
    const occupied: IMinuteRange[] = [
      ...track.appts.map(appointmentRange),
      ...track.breaks.map((g) => ({
        startMin: timeToMinutes(g.start),
        endMin: timeToMinutes(g.end),
      })),
    ];
    const canCreateHere = canManage && columnId !== null;
    const createTherapistId: TUserId | null =
      columnId === null || columnId === UNASSIGNED_COLUMN ? null : columnId;

    return (
      <StyledTrack
        key={track.key}
        ref={
          columnId !== null
            ? (el: HTMLDivElement | null) => {
                registerTrack(columnId, el);
              }
            : undefined
        }
        $unassigned={track.unassigned}
        $dropTarget={columnId !== null && dropTargetColumnId === columnId}
      >
        <StyledTrackInner
          $height={AGENDA_GRID_TRACK_PX}
          onDoubleClick={slotDoubleClickHandler(track)}
        >
          {canCreateHere && (
            <AgendaAddSlot
              freeSlots={findFreeSlotStarts(
                occupied,
                track.windows,
                DAY_START_MIN,
                DAY_END_MIN,
                AGENDA_SLOT_MIN,
              )}
              dayStartMin={DAY_START_MIN}
              disabled={draggingId !== null}
              label={(time) => t('grid.addAt', { time })}
              ariaLabel={(time) => t('grid.addAtAria', { time, column: track.columnName })}
              onCreate={(horaInicio) => {
                onCreateAtSlot({ therapistId: createTherapistId, horaInicio });
              }}
            />
          )}
          {showNow && <StyledNowLine $top={nowTop} aria-hidden="true" />}
          {renderGhost(columnId)}
          {track.breaks.map(renderBreak)}
          {track.appts.map((appt) => renderApptBlock(appt, track))}
        </StyledTrackInner>
      </StyledTrack>
    );
  };

  const trackCount = tracks.length;

  return (
    <StyledCal aria-label={t('grid.calendarAriaLabel')}>
      {isCompact && (
        <StyledMobileChips role="group" aria-label={t('grid.mobileFilterAria')}>
          <StyledMobileChip
            type="button"
            $tone="all"
            $active={effectiveCompact === 'all'}
            aria-pressed={effectiveCompact === 'all'}
            onClick={() => {
              setCompactColumn('all');
            }}
          >
            {t('grid.mobileAll')}
          </StyledMobileChip>
          {hasUnassigned && (
            <StyledMobileChip
              type="button"
              $tone="unassigned"
              $active={effectiveCompact === UNASSIGNED_COLUMN}
              aria-pressed={effectiveCompact === UNASSIGNED_COLUMN}
              aria-label={t('grid.mobileUnassignedAria', {
                title: unassignedTitle,
                count: unassignedAppointments.length,
              })}
              onClick={() => {
                setCompactColumn(UNASSIGNED_COLUMN);
              }}
            >
              !
            </StyledMobileChip>
          )}
          {therapists.map((th) => (
            <StyledMobileChip
              key={th.id}
              type="button"
              $tone="therapist"
              $active={effectiveCompact === th.id}
              aria-pressed={effectiveCompact === th.id}
              aria-label={therapistDisplayName(th)}
              onClick={() => {
                setCompactColumn(th.id);
              }}
            >
              {th.initials}
            </StyledMobileChip>
          ))}
        </StyledMobileChips>
      )}

      {!isCompact && (
        <StyledCalHead $trackCount={trackCount}>
          <StyledCalCorner />

          {hasUnassigned && (
            <StyledUnassignedColHeader>
              <StyledUnassignedColBadge aria-hidden="true">!</StyledUnassignedColBadge>
              <StyledUnassignedColMeta>
                <StyledUnassignedColTitle>{unassignedTitle}</StyledUnassignedColTitle>
                <StyledUnassignedColCount>
                  {t('grid.citasCount', { count: unassignedAppointments.length })}
                </StyledUnassignedColCount>
              </StyledUnassignedColMeta>
            </StyledUnassignedColHeader>
          )}

          {therapists.map((th) => {
            const thAppts = apptsByTherapist.get(th.id) ?? [];
            const realCount = thAppts.filter((a) => !isNonBookableBlock(a)).length;
            const windows = windowsFor(th.id);
            const occupancy = computeOccupancyPct(thAppts, windows);
            const hasSala = th.sala !== '' && th.sala !== '—';
            return (
              <StyledTherapistColHeader key={th.id}>
                <StyledTherapistAvatar $inactive={!th.isActive} aria-hidden="true">
                  {th.initials}
                </StyledTherapistAvatar>
                <StyledTherapistColMeta>
                  <StyledTherapistColName>{therapistDisplayName(th)}</StyledTherapistColName>
                  <StyledTherapistColSub>
                    {hasSala && (
                      <>
                        <span>{th.sala}</span>
                        {' · '}
                      </>
                    )}
                    <span>{t('grid.citasCount', { count: realCount })}</span>
                  </StyledTherapistColSub>
                </StyledTherapistColMeta>
                {occupancy !== null && (
                  <>
                    <StyledOccupancyPct>
                      <VisuallyHidden>{t('grid.occupancyLabel')} </VisuallyHidden>
                      {occupancy}%
                    </StyledOccupancyPct>
                    <StyledOccupancyBar $pct={occupancy} aria-hidden="true" />
                  </>
                )}
              </StyledTherapistColHeader>
            );
          })}
        </StyledCalHead>
      )}

      <StyledCalBody $trackCount={trackCount}>
        <StyledHourColWrapper aria-hidden="true">
          {HOURS.map((hour) => (
            <StyledHourLbl key={hour} $hidden={showNow && isHourLabelUnderNowPill(hour, nowMin)}>
              {minutesToTime(hour * 60)}
            </StyledHourLbl>
          ))}
          {showNow && <StyledNowPill $top={nowTop}>{minutesToTime(nowMin)}</StyledNowPill>}
        </StyledHourColWrapper>

        {tracks.map(renderTrack)}
      </StyledCalBody>
    </StyledCal>
  );
};

/**
 * memo(): the day grid is a hot path — T therapist columns × N appointment blocks.
 * Wrapping prevents re-renders when only selection/modal/cancel state flips in
 * AdminAgendaView; the grid only re-renders when its own data or stable callbacks
 * change. The DnD handlers and all array props are stabilized by useCallback /
 * useMemo in the parent (see AdminAgendaView). Compiler is NOT enabled —
 * see project_react_compiler_not_active.
 */
export const AgendaCalendarGrid = memo(AgendaCalendarGridInner);
