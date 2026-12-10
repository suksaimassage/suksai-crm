/**
 * AgendaAdminRail — side rail of the studio agenda (Fase 2 · bloque A).
 *
 * Two cards only:
 *  (a) the month calendar (`AgendaMiniCalendar`), and
 *  (b) «Por confirmar»: the active day's pending citas plus its unassigned
 *      citas, each with Reasignar/Asignar and Confirmar. «Ver todas» switches
 *      the agenda to the Lista view filtered by estado `pendiente`.
 */

import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@infra/components/ui/common/Avatar';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { IAgendaAppointment, IAgendaTherapist } from '@domain/models/agenda.models';
import type { TAgendaDateMode, TCentroId, TCitaId } from '@domain/types';
import { getTodayKey } from '@infra/utils/agenda.utils';
import { AgendaMiniCalendar } from './AgendaMiniCalendar';
import {
  StyledCardHead,
  StyledCardTitle,
  StyledCountBadge,
  StyledEmpty,
  StyledPendingActions,
  StyledPendingAvatar,
  StyledPendingButton,
  StyledPendingClient,
  StyledPendingInfo,
  StyledPendingItem,
  StyledPendingList,
  StyledPendingWhen,
  StyledRail,
  StyledRailCard,
  StyledViewAll,
} from './AgendaAdminRail.styles';

interface IAgendaAdminRailProps {
  readonly centroId: TCentroId;
  /** Agenda active date (YYYY-MM-DD). */
  readonly activeDate: string;
  readonly dateMode: TAgendaDateMode;
  /** Pending + unassigned citas of the active day, sorted by start time. */
  readonly pendingAppointments: readonly IAgendaAppointment[];
  readonly therapists: readonly IAgendaTherapist[];
  /** True when the user may mutate citas — hides the actions otherwise. */
  readonly canManage: boolean;
  /** Cita being optimistically confirmed — dims its row. */
  readonly optimisticId: TCitaId | null;
  readonly onDayNavigate: (dateStr: string) => void;
  readonly onConfirm: (id: TCitaId) => void;
  readonly onReassign: (id: TCitaId) => void;
  readonly onViewAllPending: () => void;
}

export const AgendaAdminRail = ({
  centroId,
  activeDate,
  dateMode,
  pendingAppointments,
  therapists,
  canManage,
  optimisticId,
  onDayNavigate,
  onConfirm,
  onReassign,
  onViewAllPending,
}: IAgendaAdminRailProps): React.ReactElement => {
  const { t, i18n } = useTranslation('agenda');
  const calendarTitleId = useId();
  const pendingTitleId = useId();

  const therapistsById = new Map(therapists.map((th) => [th.id, th]));
  const dayLabel =
    activeDate === getTodayKey()
      ? t('studio.pending.today')
      : new Intl.DateTimeFormat(i18n.language, {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }).format(new Date(activeDate + 'T00:00:00'));
  const count = pendingAppointments.length;

  return (
    <StyledRail aria-label={t('studio.railAriaLabel')}>
      <StyledRailCard aria-labelledby={calendarTitleId} $hideBelowMd={dateMode === 'month'}>
        <AgendaMiniCalendar
          centroId={centroId}
          activeDate={activeDate}
          dateMode={dateMode}
          titleId={calendarTitleId}
          onDayNavigate={onDayNavigate}
        />
      </StyledRailCard>

      <StyledRailCard aria-labelledby={pendingTitleId}>
        <StyledCardHead>
          <StyledCardTitle id={pendingTitleId}>{t('studio.pending.title')}</StyledCardTitle>
          {count > 0 && (
            <StyledCountBadge>
              <span aria-hidden="true">{count}</span>
              <VisuallyHidden>{t('studio.pending.countAria', { count })}</VisuallyHidden>
            </StyledCountBadge>
          )}
          <StyledViewAll
            type="button"
            aria-label={t('studio.pending.viewAllAria')}
            onClick={onViewAllPending}
          >
            {t('studio.pending.viewAll')}
          </StyledViewAll>
        </StyledCardHead>

        {/* Announces count changes to screen readers. */}
        <VisuallyHidden>
          <span aria-live="polite" aria-atomic="true">
            {t('studio.pending.countAria', { count })}
          </span>
        </VisuallyHidden>

        {count === 0 ? (
          <StyledEmpty>{t('studio.pending.empty')}</StyledEmpty>
        ) : (
          <StyledPendingList>
            {pendingAppointments.map((appt) => {
              const cliente = appt.clientName ?? t('rail.sinCliente');
              const therapist =
                appt.therapistId !== null ? therapistsById.get(appt.therapistId) : undefined;
              const hasTherapist = appt.therapistId !== null;
              const therapistName =
                therapist !== undefined
                  ? `${therapist.nombre}${therapist.apellidos ? ' ' + therapist.apellidos : ''}`
                  : '—';
              const when = hasTherapist
                ? t('studio.pending.withTherapist', {
                    day: dayLabel,
                    time: appt.startTime,
                    therapist: therapistName,
                  })
                : t('studio.pending.noTherapist', { day: dayLabel, time: appt.startTime });
              const busy = optimisticId === appt.id;
              return (
                <StyledPendingItem key={appt.id} $optimistic={busy}>
                  <StyledPendingAvatar aria-hidden="true">
                    <Avatar name={cliente} size="md" />
                  </StyledPendingAvatar>
                  <StyledPendingInfo>
                    <StyledPendingClient>{cliente}</StyledPendingClient>
                    <StyledPendingWhen $alert={!hasTherapist}>{when}</StyledPendingWhen>
                  </StyledPendingInfo>
                  {canManage && (
                    <StyledPendingActions>
                      <StyledPendingButton
                        type="button"
                        $variant="outline"
                        disabled={busy}
                        aria-label={t(
                          hasTherapist
                            ? 'studio.pending.reassignAria'
                            : 'studio.pending.assignAria',
                          { cliente },
                        )}
                        onClick={() => {
                          onReassign(appt.id);
                        }}
                      >
                        {hasTherapist ? t('studio.pending.reassign') : t('studio.pending.assign')}
                      </StyledPendingButton>
                      {appt.estado === 'pendiente' && (
                        <StyledPendingButton
                          type="button"
                          $variant="dark"
                          disabled={busy}
                          aria-busy={busy}
                          aria-label={t('studio.pending.confirmAria', { cliente })}
                          onClick={() => {
                            onConfirm(appt.id);
                          }}
                        >
                          {t('studio.pending.confirm')}
                        </StyledPendingButton>
                      )}
                    </StyledPendingActions>
                  )}
                </StyledPendingItem>
              );
            })}
          </StyledPendingList>
        )}
      </StyledRailCard>
    </StyledRail>
  );
};
