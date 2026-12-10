/**
 * RitualesPage.styles.ts — page-level layout of the Masajes catalogue.
 *
 *   header · KPIs · toolbar (full width)
 *   ≥ lg   [ rail 260px, sticky ] [ results (minmax(0, 1fr)) ]
 *   < lg   rail as a chip row above the results (one column)
 *   complementos band (full width)
 *
 * Every grid track is `minmax(0, …)` so long content never pushes the
 * document into horizontal scroll at 375 / 768 / 1280 / 1366 / 1440.
 */

import styled, { css } from 'styled-components';

export const StyledRitualesPage = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
    padding: ${theme.spacing.md} 0 ${theme.spacing.xl};

    @media (min-width: ${theme.breakpoint.md}) {
      padding-top: ${theme.spacing.lg};
    }
  `}
`;

/** 260px — rail column of the design (7xl 256 + xs 4). */
export const StyledWorkspace = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.lg}) {
      grid-template-columns: calc(${theme.spacing['7xl']} + ${theme.spacing.xs}) minmax(0, 1fr);
    }
  `}
`;

export const StyledResults = styled.section`
  ${({ theme }) => css`
    container: rituales-results / inline-size;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;
