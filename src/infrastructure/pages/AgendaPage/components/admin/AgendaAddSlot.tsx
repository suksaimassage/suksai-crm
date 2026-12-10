/**
 * AgendaAddSlot — "+ Añadir cita · 13:00" affordance for ONE Day-grid column.
 *
 * Pointer: a full-height layer UNDER the cards tracks the hovered 30-min slot;
 * when it is free the button appears there. Keyboard: the button is a single
 * tab stop per column; ArrowUp/ArrowDown (Home/End) move it between the free
 * slots and Enter/Space opens the same create flow as the double-click
 * (`onCreate(horaInicio)`).
 *
 * Owns its own hover/focus state so pointer movement re-renders only this layer,
 * never the (memoized) grid.
 */
import React, { useState } from 'react';
import { AGENDA_GRID_SLOT_PX, AGENDA_SLOT_MIN } from '../../agenda.constants';
import { minutesToTime } from '@infra/utils/agenda.dayGrid';
import { StyledAddLayer, StyledAddSlotButton } from './AgendaCalendarGrid.styles';

interface IAgendaAddSlotProps {
  /** Free slot starts, minutes from 00:00, ascending. Empty → renders nothing. */
  readonly freeSlots: readonly number[];
  /** First minute of the grid (e.g. 10:00 → 600). */
  readonly dayStartMin: number;
  /** Hide + disable while a drag is in flight. */
  readonly disabled: boolean;
  readonly label: (time: string) => string;
  readonly ariaLabel: (time: string) => string;
  readonly onCreate: (horaInicio: string) => void;
}

export const AgendaAddSlot = ({
  freeSlots,
  dayStartMin,
  disabled,
  label,
  ariaLabel,
  onCreate,
}: IAgendaAddSlotProps): React.ReactElement | null => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  if (freeSlots.length === 0) return null;

  const index = Math.min(activeIndex, freeSlots.length - 1);
  const slotStart = freeSlots[index];
  const time = minutesToTime(slotStart);
  const top = ((slotStart - dayStartMin) / AGENDA_SLOT_MIN) * AGENDA_GRID_SLOT_PX;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const slot = Math.floor((e.clientY - rect.top) / AGENDA_GRID_SLOT_PX);
    const hit = freeSlots.indexOf(dayStartMin + slot * AGENDA_SLOT_MIN);
    if (hit === -1) {
      setHovered(false);
      return;
    }
    setActiveIndex(hit);
    setHovered(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>): void => {
    let next: number | null = null;
    if (e.key === 'ArrowDown') next = Math.min(freeSlots.length - 1, index + 1);
    else if (e.key === 'ArrowUp') next = Math.max(0, index - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = freeSlots.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActiveIndex(next);
  };

  return (
    <StyledAddLayer
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setHovered(false);
      }}
    >
      <StyledAddSlotButton
        type="button"
        $top={top}
        $visible={!disabled && (hovered || focused)}
        disabled={disabled}
        aria-label={ariaLabel(time)}
        aria-keyshortcuts="ArrowUp ArrowDown Home End"
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onKeyDown={handleKeyDown}
        onClick={() => {
          onCreate(time);
        }}
        // The column's double-click-to-create must not fire a second time.
        onDoubleClick={(e) => {
          e.stopPropagation();
        }}
      >
        {label(time)}
      </StyledAddSlotButton>
    </StyledAddLayer>
  );
};
