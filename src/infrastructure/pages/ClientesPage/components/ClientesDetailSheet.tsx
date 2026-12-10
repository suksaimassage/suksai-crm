/**
 * ClientesDetailSheet — modal container (portal) for the client detail panel
 * below xl: side sheet on tablet / small laptop, full screen on mobile.
 *
 * Dialog semantics: role="dialog" + aria-modal, Escape and scrim click close,
 * Tab cycles inside, body scroll is locked while open. The panel focuses itself
 * on open; the page returns focus to the row/card trigger on close.
 * `suspended` hands the keyboard to a modal opened on top (edit / delete /
 * reactivate) so Escape only closes the topmost layer.
 */

import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { StyledScrim, StyledSheet } from './ClientesDetailSheet.styles';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface IClientesDetailSheetProps {
  readonly label: string;
  readonly suspended: boolean;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export const ClientesDetailSheet = ({
  label,
  suspended,
  onClose,
  children,
}: IClientesDetailSheetProps): ReactElement => {
  const sheetRef = useRef<HTMLDivElement>(null);
  // Latest onClose without re-subscribing the key listener on every render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const { body } = document;
    const previous = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (suspended) return undefined;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const sheet = sheetRef.current;
      if (sheet === null) return;
      const focusables = Array.from(sheet.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !sheet.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !sheet.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [suspended]);

  return createPortal(
    <>
      <StyledScrim aria-hidden="true" onClick={onClose} />
      <StyledSheet ref={sheetRef} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </StyledSheet>
    </>,
    document.body,
  );
};
