/**
 * AgendaCitaDetailPopover — anchored read-then-act surface for one cita.
 *
 * Wraps the activated event element as the Popover trigger (controlled `open`),
 * so the panel anchors to the clicked block and Popover's focus-return restores
 * focus to it on close. Loads the authoritative cita via `useCitaById` for
 * estado + loading/not-found/error; the lightweight `IAgendaAppointment`
 * supplies display strings immediately (no blank flash).
 *
 * Layout (Fase 2 redesign): estado pill + close → client name (display font,
 * accent bar) → meta rows (time, service · sala, therapist, centro) → notes box →
 * actions footer (Confirmar cita / Editar / Cancelar cita).
 *
 * Actions are gated: permission (canManage) → HIDDEN; state legality → the
 * confirm button only for 'pendiente'. Mutations live in the parent view; this
 * component only signals intent via callbacks.
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Popover } from '@infra/components/ui/common/Popover';
import { Button } from '@infra/components/ui/common/Button';
import { Empty } from '@infra/components/ui/common/Empty';
import { useCitaById } from '@infra/hooks/useCitaById';
import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { TCitaId, TEstadoCita } from '@domain/types';
import { StyledEstadoPill } from './agendaGrid.shared.styles';
import {
  IcoAgendaClock,
  IcoAgendaClose,
  IcoAgendaPin,
  IcoAgendaService,
  IcoAgendaUser,
} from './agendaGrid.icons';
import {
  StyledDetailPopoverBody,
  StyledDetailBody,
  StyledDetailTop,
  StyledDetailClient,
  StyledCoupleTag,
  StyledDetailMetaList,
  StyledDetailMetaRow,
  StyledDetailMetaIcon,
  StyledDetailMetaTime,
  StyledDetailNotes,
  StyledDetailNotesLabel,
  StyledDetailNotesText,
  StyledDetailActions,
  StyledDetailActionsRow,
  StyledDetailSkeleton,
  StyledSkeletonLine,
} from './AgendaCitaDetailPopover.styles';

interface IAgendaCitaDetailPopoverProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly appointment: IAgendaAppointment;
  /** Centre display name for the meta list (optional fallback). */
  readonly centroName?: string;
  /** Assigned therapist display name (optional — row hidden when absent). */
  readonly therapistName?: string;
  /** True if the current user may mutate citas (superadmin/recepcionista). */
  readonly canManage: boolean;
  /** A mutation is in flight for this cita → disable actions, show busy. */
  readonly actionPending: boolean;
  readonly onConfirm: (id: TCitaId) => void;
  /**
   * Retained on the contract (parents still pass it) but no longer consumed
   * here — estado transitions go through the Edit modal.
   */
  readonly onChangeEstado: (id: TCitaId, estado: TEstadoCita) => void;
  readonly onEdit: (id: TCitaId) => void;
  readonly onCancel: (id: TCitaId) => void;
  /** The activated event element this popover anchors to. */
  readonly children: React.ReactElement;
}

export const AgendaCitaDetailPopover = ({
  open,
  onOpenChange,
  appointment,
  centroName,
  therapistName,
  canManage,
  actionPending,
  onConfirm,
  onEdit,
  onCancel,
  children,
}: IAgendaCitaDetailPopoverProps): React.ReactElement => {
  const { t } = useTranslation('agenda');

  // Authoritative estado/loading — only fetched while open.
  const { cita, isLoading, isError } = useCitaById(open ? appointment.id : null);

  // Estado: prefer the freshly-loaded value, fall back to the list snapshot.
  const estado: TEstadoCita = cita?.estado ?? appointment.estado;
  const isCouple = appointment.tags.includes('pareja');

  // Centro label: prefer the per-cita centro carried by the appointment model;
  // fall back to the view-level `centroName` prop for callers that still pass it.
  const centroLabel = appointment.centroName !== '' ? appointment.centroName : centroName;

  const close = (): void => {
    onOpenChange(false);
  };

  const closeButton = (
    <Button
      variant="ghost"
      color="neutral"
      shape="circle"
      size="sm"
      iconOnly
      type="button"
      aria-label={t('detail.closeAria')}
      onClick={close}
    >
      <IcoAgendaClose />
    </Button>
  );

  const renderContent = (): React.ReactNode => {
    if (isLoading && !cita) {
      return (
        <StyledDetailSkeleton aria-busy="true" aria-live="polite">
          <StyledDetailTop>
            <StyledSkeletonLine $w="30%" />
            {closeButton}
          </StyledDetailTop>
          <StyledSkeletonLine $w="40%" />
          <StyledSkeletonLine $w="80%" />
          <StyledSkeletonLine $w="65%" />
          <StyledSkeletonLine $w="55%" />
        </StyledDetailSkeleton>
      );
    }

    if (isError) {
      return (
        <StyledDetailBody>
          <Empty
            preset="error"
            size="sm"
            title={t('detail.errorTitle')}
            description={t('detail.errorDescription')}
          >
            <Button variant="ghost" color="neutral" type="button" onClick={close}>
              {t('detail.retry')}
            </Button>
          </Empty>
        </StyledDetailBody>
      );
    }

    if (!isLoading && cita === null) {
      return (
        <StyledDetailBody>
          <Empty
            preset="no-results"
            size="sm"
            title={t('detail.notFoundTitle')}
            description={t('detail.notFoundDescription')}
          >
            <Button variant="ghost" color="neutral" type="button" onClick={close}>
              {t('detail.close')}
            </Button>
          </Empty>
        </StyledDetailBody>
      );
    }

    const showConfirm = canManage && estado === 'pendiente';
    const hasSala = appointment.sala !== null && appointment.sala !== '';
    const hasNotes = appointment.notes !== null && appointment.notes !== '';

    return (
      <StyledDetailBody>
        <StyledDetailTop>
          <StyledEstadoPill $estado={estado}>{t(`estado.${estado}`)}</StyledEstadoPill>
          {closeButton}
        </StyledDetailTop>

        <StyledDetailClient $variant={appointment.evtVariant}>
          {appointment.clientName ?? t('rail.sinCliente')}
          {isCouple && <StyledCoupleTag>{t('detail.couple')}</StyledCoupleTag>}
        </StyledDetailClient>

        <StyledDetailMetaList>
          <StyledDetailMetaRow>
            <StyledDetailMetaIcon>
              <IcoAgendaClock />
            </StyledDetailMetaIcon>
            <StyledDetailMetaTime>
              {t('detail.meta.time', {
                start: appointment.startTime,
                end: appointment.endTime,
                duration: appointment.durationMin,
              })}
            </StyledDetailMetaTime>
          </StyledDetailMetaRow>
          <StyledDetailMetaRow>
            <StyledDetailMetaIcon>
              <IcoAgendaService />
            </StyledDetailMetaIcon>
            {hasSala
              ? t('detail.meta.service', {
                  service: appointment.serviceName,
                  room: appointment.sala,
                })
              : appointment.serviceName}
          </StyledDetailMetaRow>
          {therapistName !== undefined && therapistName !== '' && (
            <StyledDetailMetaRow>
              <StyledDetailMetaIcon>
                <IcoAgendaUser />
              </StyledDetailMetaIcon>
              {therapistName}
            </StyledDetailMetaRow>
          )}
          {centroLabel !== undefined && centroLabel !== '' && (
            <StyledDetailMetaRow>
              <StyledDetailMetaIcon>
                <IcoAgendaPin />
              </StyledDetailMetaIcon>
              {t('detail.meta.center', { center: centroLabel })}
            </StyledDetailMetaRow>
          )}
        </StyledDetailMetaList>

        {hasNotes && (
          <StyledDetailNotes>
            <StyledDetailNotesLabel>{t('detail.notes')}</StyledDetailNotesLabel>
            <StyledDetailNotesText>{appointment.notes}</StyledDetailNotesText>
          </StyledDetailNotes>
        )}

        {canManage && (
          <StyledDetailActions aria-busy={actionPending}>
            {showConfirm && (
              <Button
                variant="solid"
                color="neutralDark"
                shape="pill"
                fullWidth
                type="button"
                disabled={actionPending}
                onClick={() => {
                  onConfirm(appointment.id);
                }}
              >
                {t('detail.confirmCita')}
              </Button>
            )}
            <StyledDetailActionsRow>
              <Button
                variant="outlined"
                color="neutral"
                shape="pill"
                fullWidth
                type="button"
                disabled={actionPending}
                onClick={() => {
                  onEdit(appointment.id);
                }}
              >
                {t('detail.edit')}
              </Button>
              <Button
                variant="outlined"
                color="error"
                shape="pill"
                fullWidth
                type="button"
                disabled={actionPending}
                onClick={() => {
                  onCancel(appointment.id);
                }}
              >
                {t('detail.cancel')}
              </Button>
            </StyledDetailActionsRow>
          </StyledDetailActions>
        )}
      </StyledDetailBody>
    );
  };

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      trigger="manual"
      role="dialog"
      ariaLabel={t('detail.title')}
      placement="right-start"
      closeOnEscape
      closeOnClickOutside
      arrow={false}
      width={340}
      maxWidth="calc(100vw - 32px)"
      content={
        // Portal-rendered content lives outside the grid track's real DOM
        // subtree — this marker lets the Day/Week double-click-to-create
        // guard (`closest('[data-agenda-occupied]')`) recognize a click
        // anywhere inside this popover as landing on an existing cita.
        <div data-agenda-occupied="true">
          <StyledDetailPopoverBody padding="none">{renderContent()}</StyledDetailPopoverBody>
        </div>
      }
    >
      {children}
    </Popover>
  );
};
