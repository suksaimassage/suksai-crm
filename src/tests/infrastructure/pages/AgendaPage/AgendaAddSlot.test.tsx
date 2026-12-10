/**
 * AgendaAddSlot.test.tsx
 *
 * The «+ Añadir cita · HH:MM» affordance of ONE Day-grid column:
 *   - a single tab stop (one <button>) per column whose time moves between the
 *     FREE slots with ↑/↓ and jumps with Inicio/Fin (clamped at both ends);
 *   - activation (click — a native <button>, so Enter/Space also click in a real
 *     browser) → onCreate(horaInicio);
 *   - pointer hover over the layer re-targets the button to the hovered free slot;
 *   - its double-click never bubbles to the column's double-click-to-create.
 *
 * jsdom returns all-zero rects, so the pointer's clientY IS the offset inside the
 * layer: slot = floor(clientY / AGENDA_GRID_SLOT_PX(32)). The button's visibility
 * ($visible → CSS opacity) is presentation only and not asserted here.
 * `@testing-library/user-event` is not a dependency → fireEvent.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import { AgendaAddSlot } from '@infra/pages/AgendaPage/components/admin/AgendaAddSlot';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
);

const DAY_START = 10 * 60;
// 10:00, 10:30, 12:00, 12:30 (11:00–12:00 occupied).
const FREE = [600, 630, 720, 750] as const;

function renderSlot(overrides: Partial<React.ComponentProps<typeof AgendaAddSlot>> = {}): {
  onCreate: ReturnType<typeof vi.fn>;
} {
  const onCreate = vi.fn();
  render(
    <AgendaAddSlot
      freeSlots={FREE}
      dayStartMin={DAY_START}
      disabled={false}
      label={(time) => `+ Añadir cita · ${time}`}
      ariaLabel={(time) => `Añadir cita en Naree a las ${time}`}
      onCreate={onCreate}
      {...overrides}
    />,
    { wrapper: Wrapper },
  );
  return { onCreate };
}

const addButton = (): HTMLElement => screen.getByRole('button', { name: /^Añadir cita en Naree/ });

describe('AgendaAddSlot — rendering', () => {
  it('renders nothing when there is no free slot', () => {
    renderSlot({ freeSlots: [] });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders ONE button (single tab stop) targeting the first free slot', () => {
    renderSlot();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:00');
    expect(addButton()).toHaveTextContent('+ Añadir cita · 10:00');
  });

  it('advertises its arrow/Home/End keys via aria-keyshortcuts', () => {
    renderSlot();
    expect(addButton()).toHaveAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown Home End');
  });

  it('is disabled while a drag is in flight', () => {
    renderSlot({ disabled: true });
    expect(addButton()).toBeDisabled();
  });
});

describe('AgendaAddSlot — keyboard navigation between free slots', () => {
  it('ArrowDown moves to the next FREE slot (skipping occupied time)', () => {
    renderSlot();
    fireEvent.keyDown(addButton(), { key: 'ArrowDown' });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:30');
    fireEvent.keyDown(addButton(), { key: 'ArrowDown' });
    // 11:00–12:00 is not free → jumps straight to 12:00.
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 12:00');
  });

  it('ArrowUp moves to the previous free slot', () => {
    renderSlot();
    fireEvent.keyDown(addButton(), { key: 'End' });
    fireEvent.keyDown(addButton(), { key: 'ArrowUp' });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 12:00');
  });

  it('End jumps to the last free slot and Home back to the first', () => {
    renderSlot();
    fireEvent.keyDown(addButton(), { key: 'End' });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 12:30');
    fireEvent.keyDown(addButton(), { key: 'Home' });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:00');
  });

  it('is clamped at both ends (ArrowUp on the first / ArrowDown on the last stay put)', () => {
    renderSlot();
    fireEvent.keyDown(addButton(), { key: 'ArrowUp' });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:00');
    fireEvent.keyDown(addButton(), { key: 'End' });
    fireEvent.keyDown(addButton(), { key: 'ArrowDown' });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 12:30');
  });

  it('an unrelated key does not move the slot', () => {
    renderSlot();
    fireEvent.keyDown(addButton(), { key: 'ArrowRight' });
    fireEvent.keyDown(addButton(), { key: 'a' });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:00');
  });

  it('the navigation keys preventDefault (the grid does not scroll)', () => {
    renderSlot();
    const notPrevented = fireEvent.keyDown(addButton(), { key: 'ArrowDown' });
    expect(notPrevented).toBe(false);
  });

  it('a shrinking free list clamps the active index to the new last slot', () => {
    const onCreate = vi.fn();
    const props = {
      dayStartMin: DAY_START,
      disabled: false,
      label: (time: string) => `+ Añadir cita · ${time}`,
      ariaLabel: (time: string) => `Añadir cita en Naree a las ${time}`,
      onCreate,
    };
    const { rerender } = render(<AgendaAddSlot freeSlots={FREE} {...props} />, {
      wrapper: Wrapper,
    });
    fireEvent.keyDown(addButton(), { key: 'End' }); // 12:30 (index 3)
    rerender(<AgendaAddSlot freeSlots={[600, 630]} {...props} />);
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:30');
  });
});

describe('AgendaAddSlot — activation', () => {
  it('click calls onCreate with the targeted slot time', () => {
    const { onCreate } = renderSlot();
    fireEvent.click(addButton());
    expect(onCreate).toHaveBeenCalledWith('10:00');
  });

  it('after keyboard navigation, activation creates at the NEW slot', () => {
    const { onCreate } = renderSlot();
    fireEvent.keyDown(addButton(), { key: 'End' });
    fireEvent.click(addButton());
    expect(onCreate).toHaveBeenCalledWith('12:30');
  });

  it('a double-click on the button does not bubble to the column (no second create)', () => {
    const onColumnDoubleClick = vi.fn();
    const onCreate = vi.fn();
    render(
      <div onDoubleClick={onColumnDoubleClick}>
        <AgendaAddSlot
          freeSlots={FREE}
          dayStartMin={DAY_START}
          disabled={false}
          label={(time) => `+ Añadir cita · ${time}`}
          ariaLabel={(time) => `Añadir cita en Naree a las ${time}`}
          onCreate={onCreate}
        />
      </div>,
      { wrapper: Wrapper },
    );
    fireEvent.doubleClick(addButton());
    expect(onColumnDoubleClick).not.toHaveBeenCalled();
  });
});

describe('AgendaAddSlot — pointer hover', () => {
  // The layer is the button's parent; clientY / 32px = slot index from 10:00.
  const layer = (): HTMLElement => {
    const el = addButton().parentElement;
    if (el === null) throw new Error('add button has no layer');
    return el;
  };

  it('hovering a free slot re-targets the button to it', () => {
    renderSlot();
    fireEvent.pointerMove(layer(), { clientY: 4 * 32 + 5 }); // slot 4 → 12:00
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 12:00');
  });

  it('hovering an occupied slot keeps the previous target', () => {
    renderSlot();
    fireEvent.pointerMove(layer(), { clientY: 1 * 32 + 5 }); // slot 1 → 10:30 (free)
    fireEvent.pointerMove(layer(), { clientY: 2 * 32 + 5 }); // slot 2 → 11:00 (occupied)
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:30');
  });

  it('pointer movement is ignored while disabled', () => {
    renderSlot({ disabled: true });
    fireEvent.pointerMove(layer(), { clientY: 4 * 32 + 5 });
    expect(addButton()).toHaveAccessibleName('Añadir cita en Naree a las 10:00');
  });
});
