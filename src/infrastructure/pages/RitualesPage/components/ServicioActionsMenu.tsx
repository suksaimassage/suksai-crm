/**
 * ServicioActionsMenu — «…» menu button of a service card / row (WAI-ARIA
 * menu button pattern).
 *
 *   trigger  aria-haspopup="menu" · aria-expanded · aria-controls
 *   open     focus moves to the first item; ↑ / ↓ cycle, Home / End jump
 *   close    Escape · Tab (focus back to the trigger) · click outside
 *   select   the menu closes, focus returns to the trigger, then the action
 *            runs (so a modal opened by the action restores focus to «…»)
 *
 * The panel opens upwards from the card footer, aligned to the trigger's
 * right edge, inside the card (no portal: cards never clip overflow).
 */

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement, ReactNode } from 'react';
import { IcoDots } from './rituales.icons';
import { StyledRoundIconButton } from './rituales.shared.styles';
import {
  StyledMenu,
  StyledMenuItem,
  StyledMenuItemIcon,
  StyledMenuWrapper,
} from './ServicioActionsMenu.styles';

export interface IServicioMenuAction {
  readonly id: string;
  readonly label: string;
  readonly icon: ReactNode;
  readonly danger?: boolean;
  readonly disabled?: boolean;
  readonly onSelect: () => void;
}

interface IServicioActionsMenuProps {
  /** Accessible name of the trigger, e.g. «Más acciones para Masaje de Pies». */
  readonly label: string;
  readonly actions: readonly IServicioMenuAction[];
}

export const ServicioActionsMenu = ({
  label,
  actions,
}: IServicioActionsMenuProps): ReactElement => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const triggerId = useId();

  const enabledIndexes = actions.flatMap((a, i) => (a.disabled === true ? [] : [i]));

  const focusItem = (index: number): void => {
    itemRefs.current[index]?.focus();
  };

  const close = (restoreFocus: boolean): void => {
    setIsOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  // Focus the first enabled item once per opening (flag set by `open`), not on
  // every re-render while open (a parent re-render must not steal focus).
  const focusFirstOnOpenRef = useRef(false);
  useEffect(() => {
    if (!isOpen || !focusFirstOnOpenRef.current) return;
    focusFirstOnOpenRef.current = false;
    const first = enabledIndexes.at(0);
    if (first !== undefined) focusItem(first);
  });

  const open = (): void => {
    focusFirstOnOpenRef.current = true;
    setIsOpen(true);
  };

  // Close on pointer down outside the menu (mouse / touch).
  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (event: PointerEvent): void => {
      if (!(event.target instanceof Node)) return;
      if (wrapperRef.current?.contains(event.target) === true) return;
      setIsOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen]);

  const moveFocus = (direction: 1 | -1): void => {
    const current = itemRefs.current.findIndex((el) => el === document.activeElement);
    const pos = enabledIndexes.indexOf(current);
    const nextPos =
      pos === -1
        ? 0
        : (pos + direction + enabledIndexes.length) % Math.max(enabledIndexes.length, 1);
    const next = enabledIndexes.at(nextPos);
    if (next !== undefined) focusItem(next);
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        moveFocus(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        moveFocus(-1);
        break;
      case 'Home': {
        event.preventDefault();
        const first = enabledIndexes.at(0);
        if (first !== undefined) focusItem(first);
        break;
      }
      case 'End': {
        event.preventDefault();
        const last = enabledIndexes.at(-1);
        if (last !== undefined) focusItem(last);
        break;
      }
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case 'Tab':
        // Return focus to the trigger first: the focused item is about to unmount.
        event.preventDefault();
        close(true);
        break;
      default:
        break;
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open();
    }
  };

  const handleSelect = (action: IServicioMenuAction): void => {
    close(true);
    action.onSelect();
  };

  return (
    <StyledMenuWrapper ref={wrapperRef}>
      <StyledRoundIconButton
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => {
          if (isOpen) close(false);
          else open();
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <IcoDots />
      </StyledRoundIconButton>

      {isOpen && (
        <StyledMenu
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={handleMenuKeyDown}
        >
          {actions.map((action, index) => (
            <li key={action.id} role="none">
              <StyledMenuItem
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                disabled={action.disabled}
                $danger={action.danger === true}
                onClick={() => {
                  handleSelect(action);
                }}
              >
                <StyledMenuItemIcon aria-hidden="true">{action.icon}</StyledMenuItemIcon>
                {action.label}
              </StyledMenuItem>
            </li>
          ))}
        </StyledMenu>
      )}
    </StyledMenuWrapper>
  );
};
