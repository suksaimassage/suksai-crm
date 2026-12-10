/**
 * PorConfirmarPanel.tsx
 *
 * «Por confirmar» (centre scope): pending citas from today to today + 7 days.
 * «Confirmar» → `useConfirmCita` (pendiente → confirmada); «Reasignar» opens
 * `ReasignarCitaDialog`. Feedback goes through the shared Toast system and a
 * polite live region.
 */

import { useId, useState } from 'react';
import type { ReactElement } from 'react';
import { addLocalDays } from '@domain/index';
import type { TCentroId, TCitaId } from '@domain/types';
import type { IDashboardCitaView } from '@infra/hooks/useDashboardData';
import { useConfirmCita } from '@infra/hooks/useConfirmCita';
import { useToast } from '@infra/components/ui/common/Toast';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { DashboardPanel } from './DashboardPanel';
import {
  StyledChip,
  StyledInitials,
  StyledPillButton,
  StyledRowList,
} from './DashboardPanel.styles';
import { IcoSwap } from './DashboardOverview.icons';
import { initialsOf, isSameLocalDay } from './dashboardOverview.utils';
import { useOverviewFormat } from './useOverviewFormat';
import type { IOverviewFormat } from './useOverviewFormat';
import { ReasignarCitaDialog } from './ReasignarCitaDialog';
import {
  StyledPendingActions,
  StyledPendingAvatar,
  StyledPendingClient,
  StyledPendingInfo,
  StyledPendingRow,
  StyledPendingWhen,
  StyledReassignButton,
} from './PorConfirmarPanel.styles';

/** Rows shown in the panel; the rest are one click away in the agenda. */
const MAX_ROWS = 5;

/** «Hoy 16:00» · «Mañana 10:00» · «Lun 8 dic 10:00». */
function whenOf(cita: IDashboardCitaView, now: Date, fmt: IOverviewFormat): string {
  const day = isSameLocalDay(cita.inicio, now)
    ? fmt.t('overview.pending.today')
    : isSameLocalDay(cita.inicio, addLocalDays(now, 1))
      ? fmt.t('overview.pending.tomorrow')
      : `${fmt.weekdayShort(cita.inicio)} ${fmt.dayMonth(cita.inicio)}`;
  return fmt.t('overview.pending.when', { day, time: fmt.time(cita.inicio) });
}

interface IPorConfirmarPanelProps {
  readonly pendientes: readonly IDashboardCitaView[];
  readonly now: Date;
  readonly centroId: TCentroId;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export const PorConfirmarPanel = ({
  pendientes,
  now,
  centroId,
  isLoading,
  isError,
}: IPorConfirmarPanelProps): ReactElement => {
  const fmt = useOverviewFormat();
  const { t } = fmt;
  const titleId = useId();
  const { success: toastSuccess, error: toastError } = useToast();
  const confirm = useConfirmCita();
  const [reassignTarget, setReassignTarget] = useState<IDashboardCitaView | null>(null);
  const [liveMessage, setLiveMessage] = useState('');

  const confirmingId: TCitaId | null = confirm.isPending ? confirm.variables : null;

  const handleConfirm = (cita: IDashboardCitaView): void => {
    const cliente = cita.clienteNombre ?? t('overview.unknownCliente');
    confirm.mutate(cita.id, {
      onSuccess: () => {
        toastSuccess(t('overview.pending.toast.confirmed'));
        setLiveMessage(t('overview.pending.confirmedAnnounce', { cliente }));
      },
      onError: (err) => {
        toastError(t('overview.pending.toast.confirmError'), { description: err.message });
      },
    });
  };

  const renderContent = (): ReactElement => {
    if (isError) return <DashboardPanel.Message kind="error" />;
    if (isLoading) return <DashboardPanel.Skeleton rows={2} rowHeight={56} />;
    if (pendientes.length === 0) {
      return (
        <DashboardPanel.Message
          kind="empty"
          title={t('overview.pending.emptyTitle')}
          description={t('overview.pending.emptyDescription')}
        />
      );
    }
    return (
      <StyledRowList>
        {pendientes.slice(0, MAX_ROWS).map((cita) => {
          const cliente = cita.clienteNombre ?? t('overview.unknownCliente');
          const busy = confirmingId === cita.id;
          return (
            <li key={cita.id}>
              <StyledPendingRow>
                <StyledPendingAvatar aria-hidden="true">
                  <StyledInitials $tone="warm">{initialsOf(cita.clienteNombre)}</StyledInitials>
                </StyledPendingAvatar>
                <StyledPendingInfo>
                  <StyledPendingClient>{cliente}</StyledPendingClient>
                  <StyledPendingWhen>
                    {whenOf(cita, now, fmt)}
                    {cita.servicioNombre !== null && ` · ${cita.servicioNombre}`}
                  </StyledPendingWhen>
                </StyledPendingInfo>
                <StyledPendingActions>
                  <StyledReassignButton
                    type="button"
                    aria-label={t('overview.pending.reassignAria', { cliente })}
                    disabled={busy}
                    onClick={() => {
                      setReassignTarget(cita);
                    }}
                  >
                    <span data-reassign-icon aria-hidden="true">
                      <IcoSwap size={16} />
                    </span>
                    <span data-reassign-text>{t('overview.pending.reassign')}</span>
                  </StyledReassignButton>
                  <StyledPillButton
                    type="button"
                    $variant="dark"
                    $size="sm"
                    aria-label={t('overview.pending.confirmAria', { cliente })}
                    disabled={busy}
                    aria-busy={busy}
                    onClick={() => {
                      handleConfirm(cita);
                    }}
                  >
                    {t('overview.pending.confirm')}
                  </StyledPillButton>
                </StyledPendingActions>
              </StyledPendingRow>
            </li>
          );
        })}
      </StyledRowList>
    );
  };

  return (
    <DashboardPanel labelledBy={titleId} aria-busy={isLoading}>
      <DashboardPanel.Header
        titleId={titleId}
        title={t('overview.pending.title')}
        adornment={
          !isLoading && !isError && pendientes.length > 0 ? (
            <StyledChip $tone="gold">
              <span aria-hidden="true">{pendientes.length}</span>
              <VisuallyHidden>
                {t('overview.pending.countAria', { count: pendientes.length })}
              </VisuallyHidden>
            </StyledChip>
          ) : undefined
        }
        link={{ to: '/dashboard/agenda', label: t('overview.pending.viewAll') }}
      />
      {renderContent()}
      <VisuallyHidden>
        <span aria-live="polite">{liveMessage}</span>
      </VisuallyHidden>
      <ReasignarCitaDialog
        cita={reassignTarget}
        whenLabel={reassignTarget !== null ? whenOf(reassignTarget, now, fmt) : ''}
        centroId={centroId}
        onClose={() => {
          setReassignTarget(null);
        }}
      />
    </DashboardPanel>
  );
};
