import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  IAgendaAppointment,
  IAgendaTherapist,
  IAgendaWeekDay,
} from '@domain/models/agenda.models';
import type { TCitaId, TEstadoCita, TUserId } from '@domain/types';
import {
  StyledList,
  StyledListEmpty,
  StyledListScroll,
  StyledListTable,
  StyledListHeadCell,
  StyledListHeadSuffix,
  StyledListStack,
  StyledListInlineSala,
  StyledListGroupRow,
  StyledListGroupHeader,
  StyledListGroupCount,
  StyledListDayNumber,
  StyledListTodayPill,
  StyledListRow,
  StyledListCell,
  StyledListTime,
  StyledListClientCell,
  StyledListAvatar,
  StyledListItemClient,
  StyledListService,
  StyledListServiceDot,
  StyledListEllipsis,
  StyledListActionsButton,
  StyledListStatusBadge,
  StyledListStatusGlyph,
  StyledListFooter,
  StyledListRange,
  StyledListPager,
  StyledListPagerButton,
  StyledListPagerLabel,
  StyledListLoadMore,
  StyledListMobileGroup,
  StyledListMobileGroupHeader,
  StyledListMobileGroupCount,
  StyledListMobileItems,
  StyledListMobileItem,
  StyledListMobileRow,
  StyledListMobileTime,
  StyledListMobileStart,
  StyledListMobileEnd,
  StyledListMobileBar,
  StyledListMobileMeta,
  StyledListMobileClient,
} from './AgendaListView.styles';
import { AgendaCitaDetailPopover } from './AgendaCitaDetailPopover';
import { ESTADO_GLYPH, isStruckEstado } from '../shared/agendaEstado';
import { useAgendaIsMobile } from './useAgendaIsMobile';
import { clientInitials, firstName, formatGroupDateParts } from './agendaMonthList.utils';

/** Desktop page size — the board shows "Mostrando 9 de 25 · 1 de 3". */
const DESKTOP_PAGE_SIZE = 9;
/** Mobile incremental step — the board shows "Mostrando 7 de 25 · VER MÁS". */
const MOBILE_STEP = 7;
/** Number of table columns (Hora, Cliente, Servicio, Terapeuta, Sala, Estado, ⋯). */
const COLUMN_COUNT = 7;

interface IAgendaListViewProps {
  /** The active week's days (Mon–Sun), already filtered — see AdminAgendaView's filteredWeekDays. */
  readonly weekDays: readonly IAgendaWeekDay[];
  readonly selectedId: TCitaId | null;
  readonly optimisticId: TCitaId | null;
  readonly canManage: boolean;
  readonly actionPending: boolean;
  readonly centroName?: string;
  /**
   * Therapists of the active week (same list the week grid receives) — resolves
   * `therapistId` → display name for the TERAPEUTA column. Optional: without it
   * the column shows "—" for assigned citas.
   */
  readonly therapists?: readonly IAgendaTherapist[];
  readonly onActivate: (id: TCitaId) => void;
  readonly onDetailOpenChange: (open: boolean) => void;
  readonly onConfirm: (id: TCitaId) => void;
  readonly onChangeEstado: (id: TCitaId, estado: TEstadoCita) => void;
  readonly onEdit: (id: TCitaId) => void;
  readonly onCancel: (id: TCitaId) => void;
}

interface IListEntry {
  readonly day: IAgendaWeekDay;
  readonly appt: IAgendaAppointment;
}

interface IListGroup {
  readonly day: IAgendaWeekDay;
  readonly entries: readonly IListEntry[];
}

interface IPagerState {
  /** Week the pager position belongs to — a new week resets it. */
  readonly weekKey: string;
  readonly page: number;
  readonly visible: number;
}

/** Days in array order, each day's citas by start time (never re-sorted across days). */
function flattenWeek(weekDays: readonly IAgendaWeekDay[]): IListEntry[] {
  return weekDays.flatMap((day) =>
    [...day.appointments]
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((appt) => ({ day, appt })),
  );
}

/** Re-groups a (paged) slice by day, preserving order. */
function groupByDay(entries: readonly IListEntry[]): IListGroup[] {
  const groups: IListGroup[] = [];
  for (const entry of entries) {
    const last = groups.length > 0 ? groups[groups.length - 1] : null;
    if (last !== null && last.day.dateStr === entry.day.dateStr) {
      groups[groups.length - 1] = { day: last.day, entries: [...last.entries, entry] };
    } else {
      groups.push({ day: entry.day, entries: [entry] });
    }
  }
  return groups;
}

export const AgendaListView = ({
  weekDays,
  selectedId,
  optimisticId,
  canManage,
  actionPending,
  centroName,
  therapists,
  onActivate,
  onDetailOpenChange,
  onConfirm,
  onChangeEstado,
  onEdit,
  onCancel,
}: IAgendaListViewProps): React.ReactElement => {
  const { t, i18n } = useTranslation('agenda');
  const isMobile = useAgendaIsMobile();

  const weekKey = weekDays[0]?.dateStr ?? '';
  const [pager, setPager] = useState<IPagerState>({ weekKey, page: 1, visible: MOBILE_STEP });
  // Navigating to another week restarts paging (render-time reset, no effect).
  if (pager.weekKey !== weekKey) {
    setPager({ weekKey, page: 1, visible: MOBILE_STEP });
  }

  // ── Derived values ──────────────────────────────────────────────────────────
  const allEntries = flattenWeek(weekDays);
  const total = allEntries.length;
  const pageCount = Math.max(1, Math.ceil(total / DESKTOP_PAGE_SIZE));
  // Filters can shrink the list under the current page → clamp.
  const page = Math.min(pager.page, pageCount);

  const visibleEntries = isMobile
    ? allEntries.slice(0, pager.visible)
    : allEntries.slice((page - 1) * DESKTOP_PAGE_SIZE, page * DESKTOP_PAGE_SIZE);
  const groups = groupByDay(visibleEntries);

  const therapistNames = new Map<TUserId, string>(
    (therapists ?? []).map((th) => [th.id, `${th.nombre} ${th.apellidos}`.trim()]),
  );
  const therapistName = (appt: IAgendaAppointment): string => {
    if (appt.therapistId === null) return t('list.unassigned');
    return therapistNames.get(appt.therapistId) ?? '—';
  };

  const eventLabel = (appt: IAgendaAppointment): string =>
    t('a11y.eventLabel', {
      client: appt.clientName ?? '—',
      start: appt.startTime,
      end: appt.endTime,
      service: appt.serviceName,
      estado: t(`estado.${appt.estado}`),
    });

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleActivateKey = (e: React.KeyboardEvent, id: TCitaId): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onActivate(id);
    }
  };

  const goToPage = (next: number): void => {
    setPager((prev) => ({ ...prev, page: Math.min(Math.max(1, next), pageCount) }));
  };

  const showMore = (): void => {
    setPager((prev) => ({ ...prev, visible: prev.visible + MOBILE_STEP }));
  };

  /** Wraps the activation target in the detail popover when it is the selected cita. */
  const withPopover = (
    appt: IAgendaAppointment,
    trigger: React.ReactElement,
  ): React.ReactElement =>
    selectedId === appt.id ? (
      <AgendaCitaDetailPopover
        open
        onOpenChange={onDetailOpenChange}
        appointment={appt}
        centroName={centroName}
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
      trigger
    );

  const renderGroupDate = (day: IAgendaWeekDay): React.ReactNode => {
    const parts = formatGroupDateParts(day.dateStr, i18n.language);
    if (parts.length === 0) return day.label;
    return parts.map((part, idx) =>
      part.type === 'day' ? (
        <StyledListDayNumber key={idx} $isToday={day.isToday}>
          {part.value}
        </StyledListDayNumber>
      ) : (
        <React.Fragment key={idx}>{part.value}</React.Fragment>
      ),
    );
  };

  const statusPill = (appt: IAgendaAppointment): React.ReactElement => (
    <StyledListStatusBadge $estado={appt.estado}>
      <StyledListStatusGlyph aria-hidden="true">{ESTADO_GLYPH[appt.estado]}</StyledListStatusGlyph>
      {t(`estado.${appt.estado}`)}
    </StyledListStatusBadge>
  );

  const rangeText = t('list.showing', { shown: visibleEntries.length, total });

  // ── Empty state ─────────────────────────────────────────────────────────────
  if (total === 0) {
    return (
      <StyledList aria-label={t('list.ariaLabel')}>
        <StyledListEmpty>{t('list.empty')}</StyledListEmpty>
      </StyledList>
    );
  }

  // ── Mobile: card rows + incremental "Ver más" ───────────────────────────────
  if (isMobile) {
    return (
      <StyledList aria-label={t('list.ariaLabel')}>
        {groups.map((group) => (
          <StyledListMobileGroup key={group.day.dateStr}>
            <StyledListMobileGroupHeader>
              <span>
                {renderGroupDate(group.day)}
                {group.day.isToday && <StyledListTodayPill>{t('list.today')}</StyledListTodayPill>}
              </span>
              <StyledListMobileGroupCount>
                {t('list.groupCount', { count: group.day.appointments.length })}
              </StyledListMobileGroupCount>
            </StyledListMobileGroupHeader>

            <StyledListMobileItems>
              {group.entries.map(({ appt }) => {
                const isSelected = selectedId === appt.id;
                const therapist = therapistName(appt);
                const row = (
                  <StyledListMobileRow
                    $selected={isSelected}
                    $optimistic={optimisticId === appt.id}
                    role="button"
                    tabIndex={0}
                    aria-haspopup="dialog"
                    aria-expanded={isSelected}
                    aria-label={eventLabel(appt)}
                    onClick={() => {
                      onActivate(appt.id);
                    }}
                    onKeyDown={(e) => {
                      handleActivateKey(e, appt.id);
                    }}
                  >
                    <StyledListMobileTime>
                      <StyledListMobileStart>{appt.startTime}</StyledListMobileStart>
                      <StyledListMobileEnd>{appt.endTime}</StyledListMobileEnd>
                    </StyledListMobileTime>
                    <StyledListMobileBar $variant={appt.evtVariant} aria-hidden="true" />
                    <StyledListMobileMeta>
                      <StyledListMobileClient $struck={isStruckEstado(appt.estado)}>
                        {appt.clientName ?? '—'}
                      </StyledListMobileClient>
                      <span>{appt.serviceName}</span>
                      <span>
                        {appt.therapistId === null ? therapist : firstName(therapist)} ·{' '}
                        {appt.sala ?? '—'}
                      </span>
                    </StyledListMobileMeta>
                    {statusPill(appt)}
                  </StyledListMobileRow>
                );
                return (
                  <StyledListMobileItem key={appt.id}>
                    {withPopover(appt, row)}
                  </StyledListMobileItem>
                );
              })}
            </StyledListMobileItems>
          </StyledListMobileGroup>
        ))}

        <StyledListFooter>
          <StyledListRange aria-live="polite" aria-atomic="true">
            {rangeText}
          </StyledListRange>
          {visibleEntries.length < total && (
            <StyledListLoadMore type="button" onClick={showMore}>
              {t('list.loadMore')}
            </StyledListLoadMore>
          )}
        </StyledListFooter>
      </StyledList>
    );
  }

  // ── Desktop: semantic table grouped by day + client-side pagination ─────────
  return (
    <StyledList aria-label={t('list.ariaLabel')}>
      <StyledListScroll>
        <StyledListTable>
          <thead>
            <tr>
              <StyledListHeadCell scope="col" $col="hora">
                {t('list.colHora')}
              </StyledListHeadCell>
              <StyledListHeadCell scope="col" $col="cliente">
                {t('list.colCliente')}
              </StyledListHeadCell>
              <StyledListHeadCell scope="col" $col="servicio">
                {t('list.colServicio')}
              </StyledListHeadCell>
              <StyledListHeadCell scope="col" $col="terapeuta">
                {t('list.colTerapeuta')}
                {/* Compact layout: the room folds under the therapist. */}
                <StyledListHeadSuffix aria-hidden="true">
                  {' · '}
                  {t('list.colSala')}
                </StyledListHeadSuffix>
              </StyledListHeadCell>
              <StyledListHeadCell scope="col" $col="sala">
                <span>{t('list.colSala')}</span>
              </StyledListHeadCell>
              <StyledListHeadCell scope="col" $col="estado">
                {t('list.colEstado')}
              </StyledListHeadCell>
              <StyledListHeadCell scope="col" $col="acciones" $align="end">
                <span className="sr-only">{t('list.colAcciones')}</span>
              </StyledListHeadCell>
            </tr>
          </thead>

          {groups.map((group) => (
            <tbody key={group.day.dateStr}>
              <StyledListGroupRow>
                <StyledListGroupHeader scope="rowgroup" colSpan={COLUMN_COUNT - 2}>
                  {renderGroupDate(group.day)}
                  {group.day.isToday && (
                    <StyledListTodayPill>{t('list.today')}</StyledListTodayPill>
                  )}
                </StyledListGroupHeader>
                <StyledListGroupCount colSpan={2}>
                  {t('list.groupCount', { count: group.day.appointments.length })}
                </StyledListGroupCount>
              </StyledListGroupRow>

              {group.entries.map(({ appt }) => {
                const isSelected = selectedId === appt.id;
                const trigger = (
                  <StyledListActionsButton
                    type="button"
                    aria-haspopup="dialog"
                    aria-expanded={isSelected}
                    aria-label={eventLabel(appt)}
                    onClick={(e) => {
                      // The row also activates on click; don't fire twice.
                      e.stopPropagation();
                      onActivate(appt.id);
                    }}
                    onKeyDown={(e) => {
                      handleActivateKey(e, appt.id);
                    }}
                  >
                    <span aria-hidden="true">⋯</span>
                  </StyledListActionsButton>
                );

                return (
                  <StyledListRow
                    key={appt.id}
                    $selected={isSelected}
                    $optimistic={optimisticId === appt.id}
                    // Mouse convenience only — the keyboard/SR target is the ⋯ button.
                    onClick={() => {
                      onActivate(appt.id);
                    }}
                  >
                    <StyledListCell>
                      <StyledListTime>
                        {appt.startTime} – {appt.endTime}
                      </StyledListTime>
                    </StyledListCell>
                    <StyledListCell>
                      <StyledListClientCell>
                        <StyledListAvatar aria-hidden="true">
                          {clientInitials(appt.clientName)}
                        </StyledListAvatar>
                        <StyledListItemClient
                          $struck={isStruckEstado(appt.estado)}
                          title={appt.clientName ?? undefined}
                        >
                          {appt.clientName ?? '—'}
                        </StyledListItemClient>
                      </StyledListClientCell>
                    </StyledListCell>
                    <StyledListCell>
                      <StyledListService>
                        <StyledListServiceDot $variant={appt.evtVariant} aria-hidden="true" />
                        <StyledListEllipsis title={appt.serviceName}>
                          {appt.serviceName}
                        </StyledListEllipsis>
                      </StyledListService>
                    </StyledListCell>
                    <StyledListCell>
                      <StyledListStack>
                        <span>{therapistName(appt)}</span>
                        {/* Visual-only in the compact layout; the SALA cell carries the value for AT. */}
                        <StyledListInlineSala aria-hidden="true">
                          {appt.sala ?? '—'}
                        </StyledListInlineSala>
                      </StyledListStack>
                    </StyledListCell>
                    <StyledListCell $muted $col="sala">
                      <span>{appt.sala ?? '—'}</span>
                    </StyledListCell>
                    <StyledListCell $col="estado">{statusPill(appt)}</StyledListCell>
                    <StyledListCell $align="end" $col="acciones">
                      {withPopover(appt, trigger)}
                    </StyledListCell>
                  </StyledListRow>
                );
              })}
            </tbody>
          ))}
        </StyledListTable>
      </StyledListScroll>

      <StyledListFooter>
        <StyledListRange aria-live="polite" aria-atomic="true">
          {rangeText}
        </StyledListRange>
        {pageCount > 1 && (
          <StyledListPager aria-label={t('list.paginationLabel')}>
            <StyledListPagerButton
              type="button"
              aria-label={t('list.prevPage')}
              disabled={page <= 1}
              onClick={() => {
                goToPage(page - 1);
              }}
            >
              <span aria-hidden="true">‹</span>
            </StyledListPagerButton>
            <StyledListPagerLabel aria-live="polite">
              {t('list.pageOf', { page, pages: pageCount })}
            </StyledListPagerLabel>
            <StyledListPagerButton
              type="button"
              aria-label={t('list.nextPage')}
              disabled={page >= pageCount}
              onClick={() => {
                goToPage(page + 1);
              }}
            >
              <span aria-hidden="true">›</span>
            </StyledListPagerButton>
          </StyledListPager>
        )}
      </StyledListFooter>
    </StyledList>
  );
};
