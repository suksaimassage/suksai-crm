import styled from 'styled-components';

// ── Page wrapper ──────────────────────────────────────────────────────────────

export const StyledCentrosPage = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
  padding: ${({ theme }) => `${theme.spacing.lg} 0`};
  min-width: 0;
`;

// ── Content grid ──────────────────────────────────────────────────────────────
// < xl: list on top, detail below · ≥ xl: list (380px) | detail.

export const StyledContentGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing.lg};
  align-items: start;

  @media (min-width: ${({ theme }) => theme.breakpoint.xl}) {
    grid-template-columns: 380px minmax(0, 1fr);
  }
`;
