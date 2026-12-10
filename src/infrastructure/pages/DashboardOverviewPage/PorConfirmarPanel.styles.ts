/**
 * PorConfirmarPanel.styles.ts
 *
 * «Por confirmar» rows.
 *
 *   ≥ xl   [avatar] Client / «Hoy 16:00 · Servicio»   (⇄) [Confirmar]
 *   < xl   [avatar] Client / «Hoy 16:00 · Servicio»
 *          [ Reasignar ]  [ Confirmar ]                 (two equal buttons)
 *
 * The reassign button is one element on every size: on xl its text is visually
 * hidden and only the ⇄ icon shows (the accessible name stays the same).
 */

import styled, { css } from 'styled-components';

export const StyledPendingRow = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      'avatar info'
      'actions actions';
    align-items: center;
    column-gap: ${theme.spacing.md};
    row-gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md} 0;

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: 'avatar info actions';
    }
  `}
`;

export const StyledPendingAvatar = styled.span`
  grid-area: avatar;
`;

export const StyledPendingInfo = styled.div`
  grid-area: info;
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledPendingClient = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.md};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledPendingWhen = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

export const StyledPendingActions = styled.div`
  ${({ theme }) => css`
    grid-area: actions;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.xl}) {
      display: flex;
      align-items: center;
    }
  `}
`;

/** Reassign: full outline pill below xl, round ⇄ icon button from xl. */
export const StyledReassignButton = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.sm};
    height: 32px;
    padding: 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.medium};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    cursor: pointer;

    [data-reassign-icon] {
      display: none;
    }

    &:hover:not(:disabled) {
      background: ${theme.isDark
        ? theme.color.background.elevated
        : theme.color.background.neutral};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }

    &:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      width: 32px;
      padding: 0;

      [data-reassign-icon] {
        display: inline-flex;
      }

      [data-reassign-text] {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
        border: 0;
      }
    }
  `}
`;

export const StyledDialogIntro = styled.p`
  ${({ theme }) => css`
    margin: 0 0 ${theme.spacing.md};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;
