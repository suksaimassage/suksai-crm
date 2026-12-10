/**
 * DashboardGreeting.styles.ts
 *
 * Page heading of the Dashboard overview: date eyebrow, time-of-day greeting
 * with the name in the brand accent, one-line summary and the controls
 * (centre selector, Hoy/Semana/Mes segmented control, quick actions).
 *
 *   ≥ xl   text block left · controls right on the same row
 *   md–xl  text block, then controls row (actions pushed to the right)
 *   < md   stacked; selector + period on one row, actions on the next
 */

import styled, { css } from 'styled-components';

export const StyledGreeting = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.xl}) {
      flex-direction: row;
      align-items: flex-end;
      justify-content: space-between;
      gap: ${theme.spacing.lg};
    }
  `}
`;

export const StyledGreetingText = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledEyebrow = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledTitleRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};

    @media (min-width: ${theme.breakpoint.md}) {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: ${theme.spacing.xl};
      row-gap: ${theme.spacing.xs};
    }
  `}
`;

export const StyledTitle = styled.h1`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['3xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['4xl']};
    }
  `}
`;

export const StyledTitleAccent = styled.span`
  ${({ theme }) => css`
    color: ${theme.isDark ? theme.color.primary[300] : theme.color.primary[500]};
  `}
`;

export const StyledSummary = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.muted};
  `}
`;

// ─── Controls ───────────────────────────────────────────────────────────────

export const StyledControls = styled.div`
  ${({ theme }) => css`
    display: grid;
    /* The period control keeps its natural width («Semana» must not be cut);
       the centre selector takes what is left. */
    grid-template-columns: minmax(0, 1fr) auto;
    gap: ${theme.spacing.sm};
    align-items: center;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
      flex-wrap: wrap;
      gap: ${theme.spacing.sm};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      flex-wrap: nowrap;
      flex-shrink: 0;
    }
  `}
`;

/** Wraps «Nuevo cliente» + «Nueva cita»; pushed right on tablet. */
export const StyledActions = styled.div`
  ${({ theme }) => css`
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
      margin-left: auto;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      margin-left: ${theme.spacing.sm};
    }
  `}
`;

/** Period control spans the whole row when there is no centre selector. */
export const StyledPeriodSlot = styled.div<{ readonly $alone: boolean }>`
  ${({ theme, $alone }) => css`
    min-width: 0;
    ${$alone &&
    css`
      grid-column: 1 / -1;
    `}

    @media (min-width: ${theme.breakpoint.md}) {
      ${$alone &&
      css`
        margin-left: auto;
      `}
    }
  `}
`;

// ─── Centre selector (native select styled as the board's pill) ─────────────

export const StyledCentroSelect = styled.label`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    height: 40px;
    color: ${theme.color.text.primary};

    > svg {
      position: absolute;
      pointer-events: none;
      color: ${theme.color.text.secondary};
    }

    > svg:first-of-type {
      left: ${theme.spacing.md};
    }

    > svg:last-of-type {
      right: ${theme.spacing.md};
    }

    select {
      appearance: none;
      width: 100%;
      height: 100%;
      min-width: 0;
      padding: 0 calc(${theme.spacing.xl} + ${theme.spacing.sm}) 0
        calc(${theme.spacing.xl} + ${theme.spacing.xs});
      border-radius: ${theme.border.radius.full};
      border: ${theme.border.width.xs} solid ${theme.border.color.neutral.medium};
      background: ${theme.color.background.card};
      color: inherit;
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      font-weight: ${theme.typography.weight.semibold};
      text-overflow: ellipsis;
      cursor: pointer;

      &:focus-visible {
        outline: 2px solid ${theme.color.intent.focusRing};
        outline-offset: 2px;
      }
    }

    @media (min-width: ${theme.breakpoint.md}) {
      width: 190px;
    }
  `}
`;

// ─── Segmented control (Hoy / Semana / Mes) ─────────────────────────────────

export const StyledSegmented = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    align-items: center;
    height: 40px;
    padding: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-auto-columns: auto;
    }
  `}
`;

export const StyledSegment = styled.button`
  ${({ theme }) => css`
    height: 100%;
    min-width: 0;
    /* Mobile: three 1fr columns in half the row — side padding would push
       «Semana» into «Mes». The roomier padding starts at md. */
    padding: 0 ${theme.spacing.xs};
    border: none;
    overflow: hidden;
    text-overflow: ellipsis;

    @media (min-width: ${theme.breakpoint.md}) {
      padding: 0 ${theme.spacing.md};
    }
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &[aria-pressed='true'] {
      background: ${theme.color.background.card};
      color: ${theme.color.text.primary};
      font-weight: ${theme.typography.weight.semibold};
      box-shadow: ${theme.effect.shadow.outer.sm};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 1px;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;
