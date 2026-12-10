/**
 * DashboardPage.styles.ts
 *
 * Styled components for the Suksai CRM dashboard shell (redesign without
 * sidebar). The header lives in DashboardHeader.styles.ts.
 */

import styled, { css } from 'styled-components';

// ─── Shell root ─────────────────────────────────────────────────────────────

export const StyledShellRoot = styled.div`
  display: grid;
  /* Cover the viewport and GROW with content — scroll lives on the body, not
     trapped inside the grid (100dvh handles the mobile URL-bar collapse). */
  min-height: 100dvh;
  grid-template-rows: auto 1fr auto;
  grid-template-columns: minmax(0, 1fr);
`;

// ─── Main content wrapper ───────────────────────────────────────────────────

// A plain div: pages render their own <main> through PageLayout.
export const StyledMainContent = styled.div`
  min-width: 0;
  min-height: 0;
`;

// ─── Shell footer ───────────────────────────────────────────────────────────

export const StyledDashboardFooter = styled.footer`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${theme.spacing.sm};
    text-align: center;
    padding: ${theme.spacing.md} ${theme.spacing.lg};
    border-top: 1px solid ${theme.border.color.neutral.light};
    background: ${theme.color.background.light};

    @media (min-width: ${theme.breakpoint.lg}) {
      flex-direction: row;
      justify-content: space-between;
      align-items: center;
      text-align: left;
    }
  `}
`;

export const StyledDashboardFooterCopyright = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

export const StyledDashboardFooterLinks = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.lg};

  a {
    font-family: ${({ theme }) => theme.typography.font.body};
    font-size: ${({ theme }) => theme.typography.size.xs};
    color: ${({ theme }) => theme.color.text.secondary};
    text-decoration: underline;
    text-decoration-color: transparent;
    transition:
      color ${({ theme }) => theme.transition.duration.fast}
        ${({ theme }) => theme.transition.timing.easeOut},
      text-decoration-color ${({ theme }) => theme.transition.duration.fast}
        ${({ theme }) => theme.transition.timing.easeOut};

    &:hover {
      color: ${({ theme }) => theme.color.text.primary};
      text-decoration-color: currentColor;
    }

    &:focus-visible {
      outline: 2px solid ${({ theme }) => theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  }
`;
