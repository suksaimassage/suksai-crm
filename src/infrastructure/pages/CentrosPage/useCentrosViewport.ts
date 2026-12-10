/**
 * useCentrosViewport — viewport + clock of the CentrosPage.
 *
 *   isMobile (< md, 768) → structurally different trees (sala list as cards,
 *   compact schedule rows, short sort labels). Hiding one tree with CSS would
 *   duplicate rows in the accessibility tree, so the switch lives in JS (same
 *   pattern as `useClientesViewport`). Breakpoint read from the theme token.
 *
 * useNow — current time, refreshed every minute, so «Abierto ahora», «En
 * sesión» and the schedule «Ahora» line stay true while the page is open.
 */

import { useEffect, useState } from 'react';
import { useTheme } from 'styled-components';

const toPx = (token: string): number => Number.parseInt(token, 10);

function readMatches(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(query).matches;
}

export function useCentrosIsMobile(): boolean {
  const theme = useTheme();
  const query = `(max-width: ${String(toPx(theme.breakpoint.md) - 1)}px)`;
  const [matches, setMatches] = useState<boolean>(() => readMatches(query));

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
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

const MINUTE_MS = 60_000;

export function useNow(intervalMs: number = MINUTE_MS): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, intervalMs);
    return () => {
      window.clearInterval(id);
    };
  }, [intervalMs]);

  return now;
}
