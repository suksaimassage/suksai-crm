/**
 * useClientesViewport — viewport flags of the ClientesPage, read from the theme
 * breakpoint tokens (never literals).
 *
 *   isMobile (< md, 768)  → card list instead of the table, full-screen sheet.
 *   isWide   (≥ xl, 1280) → detail panel docked to the right of the list;
 *                            below it the panel opens as a sheet (portal).
 *
 * These switch STRUCTURALLY different trees (table ↔ cards, inline ↔ portal),
 * so the decision lives in JS: hiding one tree with CSS would duplicate every
 * row in the accessibility tree. Same pattern as `useAgendaIsMobile`.
 */

import { useEffect, useState } from 'react';
import { useTheme } from 'styled-components';

export interface IClientesViewport {
  readonly isMobile: boolean;
  readonly isWide: boolean;
}

const toPx = (token: string): number => Number.parseInt(token, 10);

function readMatches(query: string): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(query).matches;
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => readMatches(query));

  useEffect(() => {
    const mql = window.matchMedia(query);
    const sync = (): void => {
      setMatches(mql.matches);
    };
    sync();
    mql.addEventListener('change', sync);
    return () => {
      mql.removeEventListener('change', sync);
    };
  }, [query]);

  return matches;
}

export const useClientesViewport = (): IClientesViewport => {
  const theme = useTheme();
  const isMobile = useMediaQuery(`(max-width: ${String(toPx(theme.breakpoint.md) - 1)}px)`);
  const isWide = useMediaQuery(`(min-width: ${String(toPx(theme.breakpoint.xl))}px)`);
  return { isMobile, isWide };
};
