/**
 * AgendaCitaClusterPopover — anchored list of edit-only rows for a week-view
 * "folder" (overlapping citas). Sibling of AgendaCitaDetailPopover; composes the
 * same `common/Popover` family (controlled `open`, `trigger="manual"`,
 * `closeOnEscape`/`ClickOutside`, focus-return-to-trigger).
 *
 * Rows are EDIT-ONLY: each row is ONE full-width `<button>` that opens the edit
 * modal via `onEdit(id)`. Rows render from the in-memory `IAgendaAppointment`
 * snapshots already grouped by the parent — no per-row fetch.
 *
 * Fase 2 look: display-font title + count badge, "Jueves 3 dic · 10:00 – 11:30"
 * subtitle, rows with the therapist accent bar, estado pill and chevron.
 *
 * Focus on open → the first row button (Popover handles focus-return on close).
 */

import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Popover, PopoverHeader, PopoverBody } from '@infra/components/ui/common/Popover';
import type { IAgendaAppointment, TTherapistColorMap } from '@domain/models/agenda.models';
import type { TAgendaTherapistColor, TCitaId } from '@domain/types';
import { ESTADO_GLYPH, isStruckEstado } from '../shared/agendaEstado';
import { StyledEstadoPill } from './agendaGrid.shared.styles';
import { IcoAgendaChevronRight } from './agendaGrid.icons';
import {
  StyledClusterHead,
  StyledClusterTitleRow,
  StyledClusterTitle,
  StyledClusterCount,
  StyledClusterSubtitle,
  StyledClusterList,
  StyledClusterRow,
  StyledClusterRowBar,
  StyledClusterRowMain,
  StyledClusterRowTop,
  StyledClusterRowEstadoGlyph,
  StyledClusterRowTime,
  StyledClusterRowClient,
  StyledClusterRowMeta,
  StyledClusterRowChevron,
} from './AgendaCitaClusterPopover.styles';

const DEFAULT_COLOR: TAgendaTherapistColor = 'a';

interface IAgendaCitaClusterPopoverProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The clustered citas, already chronologically ordered by the grouping pass. */
  readonly appointments: readonly IAgendaAppointment[];
  /** therapistId → color slot (a–f) for the per-row accent bar. */
  readonly colorMap: TTherapistColorMap;
  /** Cita being optimistically mutated → its row is dimmed. */
  readonly optimisticId: TCitaId | null;
  /** Earliest start of the union span (for the list aria-label range). */
  readonly rangeStart: string;
  /** Latest end of the union span (for the list aria-label range). */
  readonly rangeEnd: string;
  /** Localized day label for the subtitle (e.g. "jueves 3 dic"); optional. */
  readonly dateLabel?: string;
  /** Opens the edit modal for the given cita. */
  readonly onEdit: (id: TCitaId) => void;
  /** The folder control this popover anchors to. */
  readonly children: React.ReactElement;
}

export const AgendaCitaClusterPopover = ({
  open,
  onOpenChange,
  appointments,
  colorMap,
  optimisticId,
  rangeStart,
  rangeEnd,
  dateLabel,
  onEdit,
  children,
}: IAgendaCitaClusterPopoverProps): React.ReactElement => {
  const { t } = useTranslation('agenda');
  const listRef = useRef<HTMLDivElement>(null);

  const count = appointments.length;
  const close = (): void => {
    onOpenChange(false);
  };

  // Focus the first row on open. rAF + preventScroll avoids the
  // focus→scroll→forced-reflow chain documented in the overlay-perf bugfix.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const first = listRef.current?.querySelector<HTMLButtonElement>('button');
      first?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [open]);

  const listLabel = t('week.cluster.triggerLabel', {
    count,
    start: rangeStart,
    end: rangeEnd,
  });
  const rangeLabel = t('grid.timeRange', { start: rangeStart, end: rangeEnd });

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      trigger="manual"
      role="dialog"
      ariaLabel={t('week.cluster.title')}
      placement="right-start"
      closeOnEscape
      closeOnClickOutside
      arrow={false}
      width={340}
      maxWidth="calc(100vw - 32px)"
      content={
        // Portal-rendered content lives outside the grid track's real DOM
        // subtree — this marker lets the Week double-click-to-create guard
        // (`closest('[data-agenda-occupied]')`) recognize a click anywhere
        // inside this popover as landing on an existing cita.
        <div data-agenda-occupied="true">
          <PopoverHeader showCloseButton onClose={close}>
            <StyledClusterHead>
              <StyledClusterTitleRow>
                <StyledClusterTitle>{t('week.cluster.title')}</StyledClusterTitle>
                <StyledClusterCount aria-hidden="true">{count}</StyledClusterCount>
              </StyledClusterTitleRow>
              <StyledClusterSubtitle>
                {dateLabel !== undefined && dateLabel !== ''
                  ? t('week.cluster.subtitle', { date: dateLabel, range: rangeLabel })
                  : rangeLabel}
              </StyledClusterSubtitle>
            </StyledClusterHead>
          </PopoverHeader>
          <PopoverBody padding="none">
            <StyledClusterList ref={listRef} role="list" aria-label={listLabel}>
              {appointments.map((appt) => {
                const color: TAgendaTherapistColor =
                  (appt.therapistId !== null
                    ? (colorMap as Record<number, TAgendaTherapistColor>)[appt.therapistId]
                    : undefined) ?? DEFAULT_COLOR;
                const isOptimistic = optimisticId === appt.id;
                const struck = isStruckEstado(appt.estado);
                const clientLabel = appt.clientName ?? t('rail.sinCliente');
                const rowLabel = t('week.cluster.rowLabel', {
                  client: clientLabel,
                  start: appt.startTime,
                  end: appt.endTime,
                  service: appt.serviceName,
                  estado: t(`estado.${appt.estado}`),
                });
                const meta =
                  appt.sala !== null && appt.sala !== ''
                    ? `${appt.serviceName} · ${appt.sala}`
                    : appt.serviceName;

                return (
                  <div role="listitem" key={appt.id}>
                    <StyledClusterRow
                      type="button"
                      $optimistic={isOptimistic}
                      aria-label={rowLabel}
                      onClick={() => {
                        onEdit(appt.id);
                      }}
                    >
                      <StyledClusterRowBar $color={color} aria-hidden="true" />
                      <StyledClusterRowMain>
                        <StyledClusterRowTop>
                          <StyledClusterRowTime>
                            {appt.startTime}–{appt.endTime}
                          </StyledClusterRowTime>
                          <StyledEstadoPill $estado={appt.estado}>
                            <StyledClusterRowEstadoGlyph aria-hidden="true">
                              {ESTADO_GLYPH[appt.estado]}
                            </StyledClusterRowEstadoGlyph>
                            {t(`estado.${appt.estado}`)}
                          </StyledEstadoPill>
                        </StyledClusterRowTop>
                        <StyledClusterRowClient $struck={struck}>
                          {clientLabel}
                        </StyledClusterRowClient>
                        <StyledClusterRowMeta>{meta}</StyledClusterRowMeta>
                      </StyledClusterRowMain>
                      <StyledClusterRowChevron $optimistic={isOptimistic} aria-hidden="true">
                        <IcoAgendaChevronRight />
                      </StyledClusterRowChevron>
                    </StyledClusterRow>
                  </div>
                );
              })}
            </StyledClusterList>
          </PopoverBody>
        </div>
      }
    >
      {children}
    </Popover>
  );
};
