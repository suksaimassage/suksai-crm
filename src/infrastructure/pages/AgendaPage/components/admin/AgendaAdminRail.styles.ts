/**
 * AgendaAdminRail.styles.ts — rail of the studio agenda: month card + «Por
 * confirmar» card.
 *
 *   ≥ xl   one column beside the view (the parent grid gives it ≈ 320 px)
 *   md–xl  below the view, the two cards side by side
 *   < md   below the view, stacked
 */

import styled, { css } from 'styled-components';
import { below } from '@infra/styles/media';

export const StyledRail = styled.aside`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: start;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: minmax(0, 1fr);
    }
  `}
`;

export const StyledRailCard = styled.section<{ readonly $hideBelowMd?: boolean }>`
  ${({ theme }) => css`
    min-width: 0;
    padding: ${theme.spacing.lg} ${theme.spacing.md};
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    border-radius: ${theme.border.radius['2xl']};
  `}

  /* Mes on mobile: the view already renders the month grid — drop the duplicate. */
  ${({ $hideBelowMd = false }) =>
    $hideBelowMd &&
    css`
      ${below.md} {
        display: none;
      }
    `}
`;

// ─── «Por confirmar» ────────────────────────────────────────────────────────

export const StyledCardHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    padding-bottom: ${theme.spacing.md};
    border-bottom: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
  `}
`;

export const StyledCardTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: ${theme.typography.type.largeTitle.lineHeight.xs};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledCountBadge = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    padding: 0 ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold[100]};
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
  `}
`;

export const StyledViewAll = styled.button`
  ${({ theme }) => css`
    margin-left: auto;
    padding: ${theme.spacing.xs} 0;
    border: none;
    background: none;
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.1em;
    text-transform: uppercase;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
      border-radius: ${theme.border.radius.xs};
    }
  `}
`;

export const StyledPendingList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const StyledPendingItem = styled.li<{ readonly $optimistic: boolean }>`
  ${({ theme, $optimistic }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      'avatar info'
      'actions actions';
    column-gap: ${theme.spacing.md};
    row-gap: ${theme.spacing.sm};
    align-items: center;
    padding: ${theme.spacing.md} 0;
    opacity: ${$optimistic ? 0.6 : 1};
    transition: opacity ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    & + & {
      border-top: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    }

    &:last-child {
      padding-bottom: 0;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

export const StyledPendingAvatar = styled.span`
  grid-area: avatar;
  display: inline-flex;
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

export const StyledPendingWhen = styled.span<{ readonly $alert: boolean }>`
  ${({ theme, $alert }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${$alert ? theme.typography.weight.semibold : theme.typography.weight.regular};
    color: ${$alert ? theme.color.intent.error : theme.color.text.muted};
  `}
`;

export const StyledPendingActions = styled.div`
  ${({ theme }) => css`
    grid-area: actions;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.sm};
  `}
`;

export const StyledPendingButton = styled.button<{ readonly $variant: 'dark' | 'outline' }>`
  ${({ theme, $variant }) => {
    const { color, isDark } = theme;
    const dark = $variant === 'dark';
    return css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 32px;
      padding: 0 ${theme.spacing.md};
      border-radius: ${theme.border.radius.full};
      border: ${theme.border.width.xs} solid
        ${dark ? 'transparent' : theme.border.color.neutral.medium};
      background: ${dark
        ? isDark
          ? color.brand.gold[400]
          : color.brand.ink[900]
        : color.background.card};
      color: ${dark
        ? isDark
          ? color.brand.ink[900]
          : color.brand.shell.text
        : color.text.primary};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      font-weight: ${theme.typography.weight.semibold};
      white-space: nowrap;
      cursor: pointer;

      &:hover:not(:disabled) {
        background: ${dark
          ? isDark
            ? color.brand.gold[300]
            : color.brand.jungle[700]
          : isDark
            ? color.background.elevated
            : color.background.neutral};
      }

      &:focus-visible {
        outline: 2px solid ${color.intent.focusRing};
        outline-offset: 2px;
      }

      &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }

      /* Lone action (no Confirmar) spans the row. */
      &:only-child {
        grid-column: 1 / -1;
      }
    `;
  }}
`;

export const StyledEmpty = styled.p`
  ${({ theme }) => css`
    margin: ${theme.spacing.md} 0 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.muted};
  `}
`;
