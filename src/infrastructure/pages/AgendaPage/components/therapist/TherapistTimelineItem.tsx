/**
 * TherapistTimelineItem.tsx — one cita of «Tu jornada».
 *
 *   11:30   o   ┃ Marta Prueba                         [Confirmada]
 *   45 min      ┃ Masaje de Pies
 *               ┃ Sala Loto · en 30 min
 *               ┃ Nota · Primera visita…        [Nota] [Completar]
 *
 * Actionable citas render an `<article>` whose «Nota» / «Completar» buttons open
 * the quick-edit modal (the modal owns the note editor and the armed
 * «completar» toggle). Terminal citas (completada / cancelada / no presentado)
 * have no actions: the whole card is a `<button>` that re-opens the modal, so a
 * note can still be added after the session. «Pasada» is announced with
 * visually hidden text, never by the dimming alone.
 */

import { useId, type ReactElement } from 'react';
import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { TCitaId, TEstadoCita } from '@domain/types';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { isTerminalEstado } from './therapistAgenda.utils';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledCardActions,
  StyledCardBody,
  StyledCardButton,
  StyledCardClient,
  StyledCardHead,
  StyledCardLine,
  StyledCardNote,
  StyledEstadoPill,
  StyledTimelineCard,
  StyledTimelineDuration,
  StyledTimelineNode,
  StyledTimelineRow,
  StyledTimelineTime,
  StyledTimelineWhen,
} from '../../views/TherapistAgendaView.styles';
import type { TCardTone, TEstadoPillTone, TNodeTone } from '../../views/TherapistAgendaView.styles';

interface ITherapistTimelineItemProps {
  readonly appointment: IAgendaAppointment;
  /** The cita has already ended (relative to the view's clock). */
  readonly isPast: boolean;
  /** Minutes until start when this is the next cita of the day; null otherwise. */
  readonly startsInMinutes: number | null;
  /** Opens the quick-edit modal for this cita. */
  readonly onAppointmentClick?: (id: TCitaId) => void;
}

const PILL_TONE: Readonly<Record<TEstadoCita, TEstadoPillTone>> = {
  sin_asignar: 'info',
  pendiente: 'warning',
  confirmada: 'success',
  en_curso: 'gold',
  completada: 'neutral',
  cancelada: 'error',
  no_presentado: 'neutral',
};

export const TherapistTimelineItem = ({
  appointment,
  isPast,
  startsInMinutes,
  onAppointmentClick,
}: ITherapistTimelineItemProps): ReactElement => {
  const { t, durationMin, inTime } = useTherapistFormat();
  // The terminal card is a button whose aria-label overrides its content, so the
  // body (estado, «Cita pasada», service, sala, note) is exposed as its description.
  const bodyId = useId();

  const client = appointment.clientName ?? '—';
  const terminal = isTerminalEstado(appointment.estado);
  const inactive = appointment.estado === 'cancelada' || appointment.estado === 'no_presentado';
  const isNext = startsInMinutes !== null;

  const cardTone: TCardTone = isPast ? 'past' : inactive ? 'inactive' : isNext ? 'next' : 'default';
  const nodeTone: TNodeTone = isPast ? 'past' : inactive ? 'muted' : 'active';

  const pillLabel =
    appointment.estado === 'completada'
      ? t('therapist.day.done')
      : t(`estado.${appointment.estado}`);

  const labelArgs = { client, time: appointment.startTime };
  const open = (): void => {
    onAppointmentClick?.(appointment.id);
  };

  const body = (
    <StyledCardBody id={bodyId}>
      <StyledCardHead>
        <StyledCardClient>{client}</StyledCardClient>
        <StyledEstadoPill $tone={PILL_TONE[appointment.estado]}>{pillLabel}</StyledEstadoPill>
      </StyledCardHead>
      {isPast && <VisuallyHidden>{t('therapist.day.pastHint')}</VisuallyHidden>}
      <StyledCardLine $tone="primary">{appointment.serviceName}</StyledCardLine>
      <StyledCardLine $tone={isNext ? 'clay' : 'muted'}>
        {appointment.sala ?? '—'}
        {isNext && ` · ${inTime(startsInMinutes)}`}
      </StyledCardLine>
      <StyledCardNote>
        {appointment.notes !== null && appointment.notes.trim() !== ''
          ? t('therapist.day.note', { note: appointment.notes })
          : t('therapist.day.noteEmpty')}
      </StyledCardNote>
    </StyledCardBody>
  );

  return (
    <StyledTimelineRow>
      <StyledTimelineWhen>
        <StyledTimelineTime $muted={isPast || inactive}>{appointment.startTime}</StyledTimelineTime>
        <StyledTimelineDuration>{durationMin(appointment.durationMin)}</StyledTimelineDuration>
      </StyledTimelineWhen>
      <StyledTimelineNode $tone={nodeTone} aria-hidden="true" />

      {terminal ? (
        <StyledTimelineCard
          as="button"
          type="button"
          $tone={cardTone}
          aria-label={t('therapist.day.openAriaLabel', labelArgs)}
          aria-describedby={bodyId}
          onClick={open}
        >
          {body}
        </StyledTimelineCard>
      ) : (
        <StyledTimelineCard $tone={cardTone}>
          {body}
          <StyledCardActions>
            <StyledCardButton
              type="button"
              $variant="outline"
              aria-label={t('therapist.day.noteAriaLabel', labelArgs)}
              onClick={open}
            >
              {t('therapist.day.noteBtn')}
            </StyledCardButton>
            <StyledCardButton
              type="button"
              $variant="dark"
              aria-label={t('therapist.day.completeAriaLabel', labelArgs)}
              onClick={open}
            >
              {t('therapist.day.completeBtn')}
            </StyledCardButton>
          </StyledCardActions>
        </StyledTimelineCard>
      )}
    </StyledTimelineRow>
  );
};
