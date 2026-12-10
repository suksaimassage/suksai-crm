/**
 * ClientesPage.styles.ts — page-level layout of the client list.
 *
 *   header (full width)
 *   ≥ xl with a client selected:
 *     [ KPIs / toolbar / list (minmax(0, 1fr)) ] [ detail panel 320px, sticky ]
 *   otherwise one column (the panel opens as a sheet below xl).
 *
 * Every grid track is `minmax(0, …)` so long content never pushes the document
 * into horizontal scroll (1280–1440 with the panel docked included).
 */

import styled, { css } from 'styled-components';
import { cardSurface } from './components/clientes.shared.styles';

export const StyledClientesPage = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.lg};
    min-width: 0;
    padding: ${theme.spacing.md} 0 ${theme.spacing.xl};

    @media (min-width: ${theme.breakpoint.md}) {
      padding-top: ${theme.spacing.lg};
    }
  `}
`;

/** 320px — the detail column of the design (7xl 256 + 3xl 64). */
const PANEL_WIDTH = css`calc(${({ theme }) => theme.spacing['7xl']} + ${({ theme }) =>
  theme.spacing['3xl']})`;

export const StyledWorkspace = styled.div<{ readonly $withPanel: boolean }>`
  ${({ theme, $withPanel }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: ${theme.spacing.md};

    ${$withPanel &&
    css`
      @media (min-width: ${theme.breakpoint.xl}) {
        grid-template-columns: minmax(0, 1fr) ${PANEL_WIDTH};
      }
    `}
  `}
`;

export const StyledMain = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

/** Docked panel (≥ xl): sticky, bounded by the viewport, the panel scrolls inside. */
export const StyledPanelDock = styled.div`
  ${({ theme }) => css`
    position: sticky;
    top: ${theme.spacing.md};
    display: flex;
    flex-direction: column;
    min-width: 0;
    max-height: calc(100dvh - ${theme.spacing['5xl']});

    > * {
      flex: 0 1 auto;
      min-height: 0;
    }
  `}
`;

export const StyledListCard = styled.section`
  ${cardSurface}
  min-width: 0;
  overflow: hidden;
`;
