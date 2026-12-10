/**
 * useAgendaIsMobile — true below the `md` breakpoint (< 768px).
 *
 * The Month and List views render a structurally DIFFERENT layout on phones
 * (number grid + selected-day list; card rows + incremental "ver más") rather
 * than a CSS-restyled desktop one, so the decision has to be made in JS: hiding
 * one tree with CSS would duplicate every row/button in the accessibility tree.
 * Mirrors the `useIsMobile` precedent in ClientesPage (matchMedia + change
 * listener). Reads the breakpoint from the theme token, never a literal.
 */

import { useEffect, useState } from 'react';
import { useTheme } from 'styled-components';

function buildQuery(mdToken: string): string {
  // Tokens are min-widths ("768px"): "below md" is max-width md − 1px.
  const px = Number.parseInt(mdToken, 10);
  return `(max-width: ${String(px - 1)}px)`;
}

function readMatches(query: string): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(query).matches;
}

export const useAgendaIsMobile = (): boolean => {
  const theme = useTheme();
  const query = buildQuery(theme.breakpoint.md);
  const [isMobile, setIsMobile] = useState<boolean>(() => readMatches(query));

  useEffect(() => {
    const mql = window.matchMedia(query);
    const sync = (): void => {
      setIsMobile(mql.matches);
    };
    sync();
    mql.addEventListener('change', sync);
    return () => {
      mql.removeEventListener('change', sync);
    };
  }, [query]);

  return isMobile;
};
