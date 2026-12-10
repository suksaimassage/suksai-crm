/**
 * CalendarDayKanban — the day column of the AgendaCalendarOverlay (redesign
 * Fase 2, `overlay-nueva-cita-1440.png`: "Sin asignar" / "Asignadas").
 *
 * Renders the merged day list (`[...appointments, ...unassignedAppointments]`,
 * fused by `mergeDayCitas` upstream) split into two tinted columns by therapist
 * ASSIGNMENT via `partitionCitasByKanbanColumn`. Each card is compact (Penpot
 * "Overlay Nueva cita"): client on top, "start · service" below, the
 * therapist's identity on its left accent bar and initials on the right; the
 * full detail (therapist · room · centre) lives in the accessible name. The
 * card currently open in the form (`activeCitaId`, optional) is highlighted
 * with a gold border + "Editando" badge. Nullable fields render localised
 * placeholders, never the literal "null".
 *
 * Below xl (tablet + phone) each column shows only the first
 * `MOBILE_VISIBLE_CARDS` cards (the active card always stays visible) behind a
 * "+N más" toggle — pure CSS gating, so wide desktop lists every card. Phones
 * additionally stack the two columns.
 *
 * `memo` on the board and its cards — a busy day re-renders on every day
 * switch, and the parent passes a stable `onCardEdit` (`useCallback`).
 */

import { memo, useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type {
  IAgendaAppointment,
  IAgendaTherapist,
  TTherapistColorMap,
} from '@domain/models/agenda.models';
import type { TCitaId } from '@domain/types';
import { KANBAN_COLUMN_IDS } from '../../agenda.constants';
import { partitionCitasByKanbanColumn, resolveTherapistName } from './calendarOverlay.utils';
import * as S from './CalendarDayKanban.styles';

// ── Card ─────────────────────────────────────────────────────────────────────

interface IKanbanCardProps {
  readonly appointment: IAgendaAppointment;
  readonly therapists: readonly IAgendaTherapist[];
  readonly colorMap: TTherapistColorMap;
  readonly centroName: string;
  readonly isActive: boolean;
  readonly onEdit: (citaId: TCitaId) => void;
}

const KanbanCardComponent = ({
  appointment,
  therapists,
  colorMap,
  centroName,
  isActive,
  onEdit,
}: IKanbanCardProps) => {
  const { t } = useTranslation('agenda');

  const therapistName =
    resolveTherapistName(appointment.therapistId, therapists) ??
    t('calendarOverlay.card.unassigned');
  const initials =
    appointment.therapistId === null
      ? null
      : (therapists.find((th) => th.id === appointment.therapistId)?.initials ?? null);
  const salaName = appointment.sala ?? t('calendarOverlay.card.noRoom');
  const clientName = appointment.clientName ?? t('calendarOverlay.card.noClient');
  const accent =
    appointment.therapistId === null ? null : (colorMap[appointment.therapistId] ?? null);

  const handleClick = useCallback(() => {
    onEdit(appointment.id);
  }, [onEdit, appointment.id]);

  return (
    <S.StyledKanbanCard
      type="button"
      $accent={accent}
      $active={isActive}
      onClick={handleClick}
      aria-current={isActive ? 'true' : undefined}
      aria-label={t('calendarOverlay.card.ariaLabel', {
        hora: appointment.startTime,
        servicio: appointment.serviceName,
        sala: salaName,
        masajista: therapistName,
        centro: centroName,
      })}
    >
      <S.StyledKanbanCardTop>
        <S.StyledKanbanCardClient $placeholder={appointment.clientName === null}>
          {clientName}
        </S.StyledKanbanCardClient>
        {isActive ? (
          <S.StyledKanbanCardBadge>{t('calendarOverlay.card.editing')}</S.StyledKanbanCardBadge>
        ) : (
          initials !== null && (
            <S.StyledKanbanCardAvatar aria-hidden="true">{initials}</S.StyledKanbanCardAvatar>
          )
        )}
      </S.StyledKanbanCardTop>
      <S.StyledKanbanCardLine>
        <S.StyledKanbanCardTime>{appointment.startTime}</S.StyledKanbanCardTime>
        <span aria-hidden="true"> · </span>
        {appointment.serviceName}
      </S.StyledKanbanCardLine>
    </S.StyledKanbanCard>
  );
};

const KanbanCard = memo(KanbanCardComponent);

/** Cards shown per column on phones before the "+N más" toggle. */
const MOBILE_VISIBLE_CARDS = 2;

// ── Board ─────────────────────────────────────────────────────────────────────

export interface ICalendarDayKanbanProps {
  readonly dayCitas: readonly IAgendaAppointment[];
  readonly therapists: readonly IAgendaTherapist[];
  readonly colorMap: TTherapistColorMap;
  readonly centroName: string;
  readonly dateLabel: string;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly onRetry: () => void;
  readonly onCardEdit: (citaId: TCitaId) => void;
  /** Cita currently loaded in the form (edit mode) — highlighted as "Editando". */
  readonly activeCitaId?: TCitaId | null;
}

const CalendarDayKanbanComponent = ({
  dayCitas,
  therapists,
  colorMap,
  centroName,
  dateLabel,
  isLoading,
  isError,
  onRetry,
  onCardEdit,
  activeCitaId = null,
}: ICalendarDayKanbanProps) => {
  const { t } = useTranslation('agenda');

  const partition = useMemo(() => partitionCitasByKanbanColumn(dayCitas), [dayCitas]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const toggleColumn = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return (
    <S.StyledKanban aria-label={t('calendarOverlay.kanbanSectionLabel')}>
      <S.StyledKanbanTitle>
        {t('calendarOverlay.dayTitle', { fecha: dateLabel })}
      </S.StyledKanbanTitle>

      {isError ? (
        <S.StyledKanbanError role="alert">
          <span>{t('calendarOverlay.error.day')}</span>
          <S.StyledKanbanRetry type="button" onClick={onRetry}>
            {t('calendarOverlay.error.retry')}
          </S.StyledKanbanRetry>
        </S.StyledKanbanError>
      ) : isLoading ? (
        <S.StyledKanbanColumns role="status" aria-label={t('loading')}>
          {KANBAN_COLUMN_IDS.map((id) => (
            <S.StyledKanbanColumn key={id}>
              <S.StyledKanbanSkeleton aria-hidden="true" />
              <S.StyledKanbanSkeleton aria-hidden="true" />
            </S.StyledKanbanColumn>
          ))}
        </S.StyledKanbanColumns>
      ) : (
        <S.StyledKanbanColumns>
          {KANBAN_COLUMN_IDS.map((id) => {
            const items = partition[id];
            const isExpanded = expanded.has(id);
            const isCollapsed = (index: number, citaId: TCitaId): boolean =>
              !isExpanded && index >= MOBILE_VISIBLE_CARDS && citaId !== activeCitaId;
            const hiddenCount = items.filter((a, i) => isCollapsed(i, a.id)).length;
            return (
              <S.StyledKanbanColumn
                key={id}
                role="group"
                aria-label={t(`calendarOverlay.columns.${id}`)}
              >
                <S.StyledKanbanColumnHeader>
                  <S.StyledKanbanColumnTitle>
                    {t(`calendarOverlay.columns.${id}`)}
                  </S.StyledKanbanColumnTitle>
                  <S.StyledKanbanColumnCount>{items.length}</S.StyledKanbanColumnCount>
                </S.StyledKanbanColumnHeader>

                {items.length === 0 ? (
                  <S.StyledKanbanEmpty>{t(`calendarOverlay.empty.${id}`)}</S.StyledKanbanEmpty>
                ) : (
                  <S.StyledKanbanList>
                    {items.map((appointment, index) => (
                      <S.StyledKanbanItem
                        key={appointment.id}
                        $collapsed={isCollapsed(index, appointment.id)}
                      >
                        <KanbanCard
                          appointment={appointment}
                          therapists={therapists}
                          colorMap={colorMap}
                          centroName={centroName}
                          isActive={appointment.id === activeCitaId}
                          onEdit={onCardEdit}
                        />
                      </S.StyledKanbanItem>
                    ))}
                  </S.StyledKanbanList>
                )}
                {(hiddenCount > 0 || (isExpanded && items.length > MOBILE_VISIBLE_CARDS)) && (
                  <S.StyledKanbanMore
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => {
                      toggleColumn(id);
                    }}
                  >
                    {isExpanded
                      ? t('calendarOverlay.showLess')
                      : t('calendarOverlay.showMore', { count: hiddenCount })}
                  </S.StyledKanbanMore>
                )}
              </S.StyledKanbanColumn>
            );
          })}
        </S.StyledKanbanColumns>
      )}
    </S.StyledKanban>
  );
};

export const CalendarDayKanban = memo(CalendarDayKanbanComponent);
