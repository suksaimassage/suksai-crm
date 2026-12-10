/**
 * DashboardHeader.styles.ts
 *
 * App shell header of the redesign (Penpot "Renew - Screens" → page Layout).
 *
 *   ≥ xl (1280)   one dark bar: logo · menu · language · user          (72px)
 *   md – xl       dark bar: logo · language · user (72px) + menu row   (48px)
 *   < md          dark bar: burger · logo · language · avatar (56px)
 *                 + dropdown panel with the menu under the bar
 *   all sizes     breadcrumb row underneath (44px; 40px on mobile)
 *
 * The bar is always dark in both themes; the breadcrumb row follows the theme.
 */

import styled, { css } from 'styled-components';

// ─── Header root (sticky) ───────────────────────────────────────────────────

export const StyledHeaderRoot = styled.header`
  position: sticky;
  top: 0;
  z-index: ${({ theme }) => theme.zIndex.sticky};
`;

// ─── Dark bar ───────────────────────────────────────────────────────────────

export const StyledHeaderBar = styled.div`
  ${({ theme }) => css`
    display: grid;
    align-items: center;
    column-gap: ${theme.spacing.sm};
    padding: 0 ${theme.spacing.md};
    background: linear-gradient(
      135deg,
      ${theme.color.brand.shell.barFrom},
      ${theme.color.brand.shell.barTo}
    );
    /* Hairline drawn inside the bar (inset shadow) so it adds no height. */
    box-shadow: inset 0 -1px 0 ${theme.color.brand.shell.barBorder};

    /* Mobile: burger · logo · actions */
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: 'burger logo actions';
    height: 56px;

    /* Tablet: logo · actions, menu in its own row below */
    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'logo actions'
        'nav nav';
      grid-template-rows: 72px 48px;
      height: auto;
      padding: 0;
      /* The hairline sits between the bar and the menu row (see StyledNav). */
      box-shadow: none;
    }

    /* Desktop: everything on one line */
    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: 'logo nav actions';
      grid-template-rows: 72px;
      column-gap: ${theme.spacing.lg};
      padding: 0 ${theme.spacing.md};
      box-shadow: inset 0 -1px 0 ${theme.color.brand.shell.barBorder};
    }
  `}
`;

// ─── Burger / close button (mobile only) ────────────────────────────────────

export const StyledBurgerBtn = styled.button`
  ${({ theme }) => css`
    grid-area: burger;
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: ${theme.border.radius.full};
    border: 1px solid ${theme.color.brand.shell.chipBorder};
    background: ${theme.color.brand.shell.chipBg};
    color: ${theme.color.brand.shell.text};
    cursor: pointer;

    svg {
      width: 18px;
      height: 18px;
      display: block;
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.brand.shell.itemActiveText};
      outline-offset: 2px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      display: none;
    }
  `}
`;

// ─── Logo ───────────────────────────────────────────────────────────────────

export const StyledLogoLink = styled.a`
  ${({ theme }) => css`
    grid-area: logo;
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    text-decoration: none;
    border-radius: ${theme.border.radius.md};
    /* The lotus mark strokes with currentColor. */
    color: ${theme.color.brand.gold[400]};

    svg {
      width: 30px;
      height: 30px;
      flex-shrink: 0;
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.brand.shell.itemActiveText};
      outline-offset: 4px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      padding-left: ${theme.spacing.md};

      svg {
        width: 40px;
        height: 40px;
      }
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      padding-left: 0;
    }
  `}
`;

export const StyledLogoText = styled.span`
  display: flex;
  flex-direction: column;
  line-height: 1;
  min-width: 0;
`;

export const StyledLogoWordmark = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.display};
    font-size: 18px;
    font-weight: 500;
    letter-spacing: 0.06em;
    color: ${theme.color.brand.shell.text};
    white-space: nowrap;

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: 20px;
    }
  `}
`;

export const StyledLogoSubtitle = styled.span`
  ${({ theme }) => css`
    display: none;
    margin-top: 4px;
    font-family: ${theme.typography.font.body};
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.32em;
    text-transform: uppercase;
    color: ${theme.color.brand.shell.textMuted};
    white-space: nowrap;

    @media (min-width: ${theme.breakpoint.md}) {
      display: block;
    }
  `}
`;

// ─── Main navigation (inline on desktop, own row on tablet) ─────────────────

export const StyledNav = styled.nav`
  ${({ theme }) => css`
    grid-area: nav;
    display: none;
    min-width: 0;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
      align-items: center;
      height: 100%;
      padding: 0 ${theme.spacing.md};
      background: ${theme.color.brand.shell.barTo};
      box-shadow: inset 0 1px 0 ${theme.color.brand.shell.barBorder};
      overflow-x: auto;
      scrollbar-width: none;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      padding: 0;
      background: transparent;
      box-shadow: none;
    }
  `}
`;

export const StyledNavList = styled.ul`
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const StyledNavLink = styled.a<{ $active: boolean }>`
  ${({ theme, $active }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    height: 36px;
    padding: 0 14px;
    border-radius: 10px;
    font-family: ${theme.typography.font.body};
    font-size: 14px;
    font-weight: ${$active ? 600 : 500};
    letter-spacing: 0.01em;
    white-space: nowrap;
    text-decoration: none;
    color: ${$active ? theme.color.brand.shell.itemActiveText : theme.color.brand.shell.text};
    background: ${$active ? theme.color.brand.shell.itemActiveBg : 'transparent'};
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    svg {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }

    &:hover {
      background: ${$active
        ? theme.color.brand.shell.itemActiveBg
        : theme.color.brand.shell.itemHoverBg};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.brand.shell.itemActiveText};
      outline-offset: 2px;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      height: 40px;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

// ─── Right-side actions ─────────────────────────────────────────────────────

export const StyledActions = styled.div`
  ${({ theme }) => css`
    grid-area: actions;
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.md}) {
      padding-right: ${theme.spacing.md};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      padding-right: 0;
    }
  `}
`;

/** Round 40px button on the dark bar (36px on mobile). */
export const StyledRoundBtn = styled.button`
  ${({ theme }) => css`
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: ${theme.border.radius.full};
    border: 1px solid ${theme.color.brand.shell.chipBorder};
    background: ${theme.color.brand.shell.chipBg};
    color: ${theme.color.brand.shell.text};
    cursor: pointer;

    svg {
      width: 18px;
      height: 18px;
      display: block;
    }

    &:hover {
      background: ${theme.color.brand.shell.itemHoverBg};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.brand.shell.itemActiveText};
      outline-offset: 2px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      width: 40px;
      height: 40px;
    }
  `}
`;

// ─── User pill ──────────────────────────────────────────────────────────────

export const StyledUserPill = styled.button`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    padding: 0;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    cursor: pointer;
    text-align: left;

    &:focus-visible {
      outline: 2px solid ${theme.color.brand.shell.itemActiveText};
      outline-offset: 2px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      height: 44px;
      padding: 0 12px 0 7px;
      border: 1px solid ${theme.color.brand.shell.chipBorder};
      background: ${theme.color.brand.shell.chipBg};

      &:hover {
        background: ${theme.color.brand.shell.itemHoverBg};
      }
    }
  `}
`;

export const StyledUserAvatar = styled.span`
  ${({ theme }) => css`
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    border-radius: ${theme.border.radius.full};
    background: ${theme.color.brand.shell.avatarBg};
    color: ${theme.color.brand.shell.avatarText};
    font-family: ${theme.typography.font.body};
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;

    @media (min-width: ${theme.breakpoint.md}) {
      width: 30px;
      height: 30px;
    }
  `}
`;

export const StyledUserMeta = styled.span`
  ${({ theme }) => css`
    display: none;
    flex-direction: column;
    line-height: 1.25;
    min-width: 0;
    max-width: 180px;

    strong,
    span {
      font-family: ${theme.typography.font.body};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    strong {
      font-size: 13px;
      font-weight: 600;
      color: ${theme.color.brand.shell.text};
    }

    span {
      font-size: 11px;
      color: ${theme.color.brand.shell.textMuted};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
    }
  `}
`;

export const StyledUserCaret = styled.span`
  ${({ theme }) => css`
    display: none;
    color: ${theme.color.brand.shell.text};

    svg {
      width: 14px;
      height: 14px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
    }
  `}
`;

// ─── Breadcrumb row ─────────────────────────────────────────────────────────

export const StyledCrumbRow = styled.nav`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    height: 40px;
    padding: 0 ${theme.spacing.md};
    background: ${theme.color.background.light};
    border-bottom: 1px solid ${theme.border.color.neutral.light};
    font-family: ${theme.typography.font.body};
    font-size: 13px;
    font-weight: 500;
    min-width: 0;

    @media (min-width: ${theme.breakpoint.md}) {
      height: 44px;
    }
  `}
`;

export const StyledCrumbLink = styled.a`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    color: ${theme.color.text.secondary};
    text-decoration: none;
    white-space: nowrap;
    border-radius: 3px;

    &:hover {
      color: ${theme.color.text.primary};
      text-decoration: underline;
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  `}
`;

export const StyledCrumbSep = styled.span`
  color: ${({ theme }) => theme.color.text.disabled};
  user-select: none;
`;

export const StyledCrumbCurrent = styled.span`
  color: ${({ theme }) => theme.color.text.primary};
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ─── Mobile menu panel ──────────────────────────────────────────────────────

export const StyledMobileScrim = styled.div`
  ${({ theme }) => css`
    position: fixed;
    inset: 56px 0 0 0;
    background: ${theme.color.background.overlay};
    z-index: ${theme.zIndex.overlay};

    @media (min-width: ${theme.breakpoint.md}) {
      display: none;
    }
  `}
`;

export const StyledMobilePanel = styled.div`
  ${({ theme }) => css`
    position: fixed;
    top: 56px;
    left: 0;
    right: 0;
    z-index: ${theme.zIndex.modal};
    padding: 12px ${theme.spacing.md};
    background: ${theme.color.brand.shell.barTo};
    box-shadow: ${theme.effect.shadow.outer.lg};

    ul {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    a {
      height: 48px;
      font-size: 15px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      display: none;
    }
  `}
`;
