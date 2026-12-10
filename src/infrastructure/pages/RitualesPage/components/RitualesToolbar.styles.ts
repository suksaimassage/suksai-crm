/**
 * RitualesToolbar.styles.ts — selects + estado tabs + search.
 *
 *   ≥ lg   [Centro ▾][Duración ▾][⇅ Nombre ▾] [Activos 4|Inactivos|Archivados|Todos 4] ··· [🔍 Buscar…  /]
 *          (wrapping flex: the search drops to its own row when it does not fit)
 *   md–lg  selects + tabs / [🔍 Buscar masaje, categoría…  /] (full width)
 *   < md   [🔍 Buscar…] / [Centro][Duración][Nombre] (3 equal) / tabs (scrolls if needed)
 *
 * Visual order on mobile puts the search first (`order`); the DOM keeps the
 * desktop order so keyboard focus follows the wide layout.
 */

import styled, { css } from 'styled-components';
import {
  cardSurface,
  controlBorder,
  focusRing,
  reducedMotion,
  solidFill,
  solidText,
  warmFill,
  warmFillHover,
} from './rituales.shared.styles';

export const StyledToolbar = styled.section`
  ${cardSurface}
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    padding: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.md}) {
      padding: ${theme.spacing.sm} ${theme.spacing.md};
      column-gap: ${theme.spacing.md};
    }
  `}
`;

// ── Selects ─────────────────────────────────────────────────────────────────

export const StyledSelects = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: ${theme.spacing.sm};
    flex: 1 1 100%;
    min-width: 0;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
      flex: 0 0 auto;
    }
  `}
`;

export const StyledSelectPill = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: inline-flex;
    align-items: center;
    min-width: 0;
    height: 40px;
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    &:focus-within {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  `}
`;

/**
 * Decorative icon slot inside `StyledSelectPill` (leading icon or chevron).
 * Below md the pills share a 3-column row: the lead icon is dropped and the
 * paddings tighten so «Duración» still fits at 375px.
 */
export const StyledSelectIcon = styled.span<{ readonly $slot: 'lead' | 'chevron' }>`
  ${({ theme, $slot }) => css`
    position: absolute;
    top: 50%;
    ${$slot === 'lead' ? 'left' : 'right'}: ${theme.spacing.sm};
    display: ${$slot === 'lead' ? 'none' : 'inline-flex'};
    transform: translateY(-50%);
    pointer-events: none;

    svg {
      width: 14px;
      height: 14px;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      ${$slot === 'lead' ? 'left' : 'right'}: ${theme.spacing.md};
      display: inline-flex;
    }
  `}
`;

export const StyledNativeSelect = styled.select<{ readonly $withLead?: boolean }>`
  ${({ theme, $withLead = false }) => css`
    appearance: none;
    width: 100%;
    min-width: 0;
    height: 100%;
    padding: 0 calc(${theme.spacing.sm} + ${theme.spacing.md}) 0
      calc(${theme.spacing.sm} + ${theme.spacing.xs});
    border: none;
    border-radius: inherit;
    background: transparent;
    color: inherit;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    text-overflow: ellipsis;
    cursor: pointer;

    @media (min-width: ${theme.breakpoint.md}) {
      width: auto;
      padding: 0 calc(${theme.spacing.md} + ${theme.spacing.lg}) 0
        ${$withLead ? `calc(${theme.spacing.md} + ${theme.spacing.lg})` : theme.spacing.md};
    }

    /* The ring is drawn by the pill (:focus-within). */
    &:focus,
    &:focus-visible {
      outline: none;
    }

    option {
      color: ${theme.color.text.primary};
      background: ${theme.color.background.card};
    }
  `}
`;

// ── Estado tabs ─────────────────────────────────────────────────────────────

export const StyledTabs = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.xxs};
    flex: 1 1 100%;
    min-width: 0;
    padding: ${theme.spacing.xxs};
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      flex: 0 1 auto;
    }
  `}
`;

export const StyledTab = styled.button`
  ${({ theme }) => css`
    /* Containing block for the visually-hidden count (see CategoryRail). */
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.xs};
    flex: 1 0 auto;
    min-height: 36px;
    padding: 0 ${theme.spacing.md};
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover:not([aria-pressed='true']) {
      background: ${warmFillHover(theme)};
      color: ${theme.color.text.primary};
    }

    &[aria-pressed='true'] {
      background: ${solidFill(theme)};
      color: ${solidText(theme)};
      font-weight: ${theme.typography.weight.semibold};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      flex: 0 0 auto;
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

export const StyledTabCount = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    font-variant-numeric: tabular-nums;

    [aria-pressed='true'] > & {
      background: ${theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.jungle[700]};
      color: ${theme.isDark ? theme.color.brand.shell.text : theme.color.brand.gold[300]};
    }
  `}
`;

// ── Search ──────────────────────────────────────────────────────────────────

export const StyledSearch = styled.div`
  ${({ theme }) => css`
    order: -1;
    display: flex;
    align-items: center;
    flex: 1 1 100%;
    min-width: 0;
    height: 40px;
    padding: 0 ${theme.spacing.sm} 0 ${theme.spacing.md};
    gap: ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};
    color: ${theme.color.text.secondary};
    border: ${theme.border.width.xs} solid transparent;

    > svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    &:focus-within {
      border-color: ${theme.color.intent.focusRing};
      box-shadow: 0 0 0 1px ${theme.color.intent.focusRing};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      order: 0;
    }

    @media (min-width: ${theme.breakpoint.lg}) {
      flex: 1 1 240px;
      margin-left: auto;
    }
  `}
`;

export const StyledSearchInput = styled.input`
  ${({ theme }) => css`
    flex: 1 1 auto;
    min-width: 0;
    height: 100%;
    border: none;
    background: transparent;
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};

    &::placeholder {
      color: ${theme.color.text.placeholder};
    }

    /* The ring is drawn by the wrapper (:focus-within). */
    &:focus,
    &:focus-visible {
      outline: none;
    }

    &::-webkit-search-cancel-button {
      cursor: pointer;
    }
  `}
`;

export const StyledKbd = styled.kbd`
  ${({ theme }) => css`
    display: none;
    place-items: center;
    flex-shrink: 0;
    min-width: 20px;
    height: 20px;
    padding: 0 ${theme.spacing.xs};
    border-radius: ${theme.border.radius.sm};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.mono};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};

    @media (min-width: ${theme.breakpoint.md}) {
      display: inline-grid;
    }
  `}
`;
