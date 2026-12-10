import { useSyncExternalStore } from 'react';
import { below } from '@infra/styles/media';

/**
 * True below the `md` breakpoint (phone). The admin Day/Week grids switch to a
 * different STRUCTURE there (single filtered column / grouped list), which CSS
 * alone can't express without rendering both trees (duplicate buttons for AT
 * and tests) — so the switch is a JS media query, derived from the same
 * `below.md` token string the styles use.
 *
 * SSR / environments without `matchMedia` → false (desktop layout).
 */
const COMPACT_QUERY = below.md.replace(/^@media\s+/, '');

function hasMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

function subscribe(onChange: () => void): () => void {
  if (!hasMatchMedia()) return () => undefined;
  const mql = window.matchMedia(COMPACT_QUERY);
  mql.addEventListener('change', onChange);
  return () => {
    mql.removeEventListener('change', onChange);
  };
}

function getSnapshot(): boolean {
  return hasMatchMedia() ? window.matchMedia(COMPACT_QUERY).matches : false;
}

function getServerSnapshot(): boolean {
  return false;
}

export function useAgendaCompactViewport(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
