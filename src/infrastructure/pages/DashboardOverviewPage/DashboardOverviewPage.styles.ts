/**
 * DashboardOverviewPage.styles.ts
 *
 * Page frame + board layouts of the redesigned Dashboard (Fase 1).
 * The shell no longer pads its pages: this page owns its 16px side margin.
 *
 * Centre view (superadmin / recepcionista)
 *   < md    agenda · por confirmar · equipo · densidad · clientes   (1 column)
 *   md–xl   agenda / [por confirmar | equipo] / densidad / clientes
 *   ≥ xl    [agenda] [densidad + equipo] [por confirmar + clientes]   (3 stacks)
 *
 * Masajista view
 *   < xl    agenda · densidad · tu semana · próximos días            (1 column)
 *   ≥ xl    [agenda | densidad] / [tu semana | próximos días]
 */

import styled, { css } from 'styled-components';

export const StyledOverview = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    padding: ${theme.spacing.lg} ${theme.spacing.md} ${theme.spacing.xl};
    min-width: 0;
  `}
`;

// ─── Centre board ───────────────────────────────────────────────────────────

export type TCentroArea = 'agenda' | 'pending' | 'team' | 'density' | 'clients';

export const StyledCentroBoard = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'agenda'
      'pending'
      'team'
      'density'
      'clients';
    gap: ${theme.spacing.md};
    align-items: stretch;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-areas:
        'agenda agenda'
        'pending team'
        'density density'
        'clients clients';
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) minmax(0, 1.05fr);
      grid-template-areas: none;
    }
  `}
`;

/**
 * A desktop column. Below xl it dissolves (`display: contents`) so its panels
 * take part in the board's template areas directly.
 */
export const StyledColumn = styled.div`
  ${({ theme }) => css`
    display: contents;

    @media (min-width: ${theme.breakpoint.xl}) {
      display: flex;
      flex-direction: column;
      gap: ${theme.spacing.md};
      min-width: 0;

      /* The last panel of each stack fills the column so the board ends flush. */
      > :last-child {
        flex: 1;
      }
    }
  `}
`;

export const StyledArea = styled.div<{ readonly $area: TCentroArea }>`
  ${({ theme, $area }) => css`
    grid-area: ${$area};
    min-width: 0;

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-area: auto;
    }
  `}
`;

// ─── Masajista board ────────────────────────────────────────────────────────

export const StyledTerapeutaBoard = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
    }

    > * {
      min-width: 0;
    }
  `}
`;
