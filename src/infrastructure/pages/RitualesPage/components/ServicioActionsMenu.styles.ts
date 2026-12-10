/**
 * ServicioActionsMenu.styles.ts — «…» trigger wrapper + upward floating menu.
 */

import styled, { css, keyframes } from 'styled-components';
import { focusRing, softBorder, warmFill } from './rituales.shared.styles';

export const StyledMenuWrapper = styled.div`
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
`;

const menuIn = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
`;

export const StyledMenu = styled.ul`
  ${({ theme }) => css`
    position: absolute;
    right: 0;
    bottom: calc(100% + ${theme.spacing.xs});
    z-index: ${theme.zIndex.dropdown};
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 200px;
    margin: 0;
    padding: ${theme.spacing.xs};
    list-style: none;
    border-radius: ${theme.border.radius.lg};
    border: ${theme.border.width.xs} solid ${softBorder(theme)};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.card};
    box-shadow: ${theme.effect.shadow.outer.md};
    animation: ${menuIn} ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  `}
`;

export const StyledMenuItem = styled.button<{ readonly $danger: boolean }>`
  ${({ theme, $danger }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    width: 100%;
    min-height: 40px;
    padding: 0 ${theme.spacing.sm};
    border: none;
    border-radius: ${theme.border.radius.md};
    background: transparent;
    color: ${$danger ? theme.color.text.error : theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    text-align: left;
    white-space: nowrap;
    cursor: pointer;

    &:hover:not(:disabled),
    &:focus-visible {
      background: ${$danger ? theme.color.intent.errorSubtle : warmFill(theme)};
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `}
  ${focusRing}

  &:focus-visible {
    outline-offset: -2px;
  }
`;

export const StyledMenuItemIcon = styled.span`
  display: inline-flex;
  flex-shrink: 0;

  svg {
    width: 16px;
    height: 16px;
  }
`;
