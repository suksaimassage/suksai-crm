/**
 * TerapeutasToolbar.styles.ts — selects + estado tabs + search, in one card.
 *
 *   ≥ xl   [◎ Centro ▾][Especialidad ▾][⇅ Nombre ▾] [Todos 4|En sala|…] [🔍 Buscar…  /]
 *          (one row, no wrap: the tabs scroll and the search takes the rest)
 *   md–xl  [◎ Centro ▾][Especialidad ▾][⇅ Nombre ▾] [🔍 Buscar…  /]
 *          [ Todos 4 | En sala | Disponibles | Descanso 4 | Inactivos ]  (stretched)
 *   < md   [🔍 Buscar…] / [Centro][Especialidad][A–Z] (content-sized, wrap) / tabs (scroll)
 *
 * Each select pill is sized by its SELECTED value: the visible text is a
 * decorative span and the native <select> is a transparent overlay (a native
 * select is otherwise as wide as its longest option). Below sm the sort shows
 * its short label («A–Z»).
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
} from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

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
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      flex-wrap: nowrap;
    }
  `}
`;

// ── Selects ─────────────────────────────────────────────────────────────────

export const StyledSelects = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm};
    flex: 1 1 100%;
    min-width: 0;

    @media (min-width: ${theme.breakpoint.md}) {
      flex-wrap: nowrap;
      flex: 0 0 auto;
    }
  `}
`;

export const StyledSelectPill = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: 1 1 auto;
    min-width: 0;
    max-width: 100%;
    height: 40px;
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    &:focus-within {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }

    &:has(select:disabled) {
      opacity: 0.6;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      flex: 0 0 auto;
    }
  `}
`;

/**
 * Decorative icon slot inside `StyledSelectPill` (leading icon or chevron).
 * Below md the pills share a 3-column row: the lead icon is dropped and the
 * paddings tighten.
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
      ${$slot === 'lead' ? 'left' : 'right'}: calc(${theme.spacing.sm} + ${theme.spacing.xs});
      display: inline-flex;
    }
  `}
`;

/** Visible (decorative) value of a select pill — it sizes the pill. */
export const StyledSelectValue = styled.span<{ readonly $withLead?: boolean }>`
  ${({ theme, $withLead = false }) => css`
    display: block;
    min-width: 0;
    padding: 0 calc(${theme.spacing.sm} + ${theme.spacing.md}) 0
      calc(${theme.spacing.sm} + ${theme.spacing.xs});
    overflow: hidden;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    text-overflow: ellipsis;

    @media (min-width: ${theme.breakpoint.md}) {
      padding: 0 calc(${theme.spacing.lg} + ${theme.spacing.sm}) 0
        ${$withLead ? `calc(${theme.spacing.lg} + ${theme.spacing.sm})` : theme.spacing.md};
    }
  `}
`;

/** Full / short variant of a value label (short below sm). */
export const StyledValueVariant = styled.span<{ readonly $variant: 'full' | 'short' }>`
  ${({ theme, $variant }) => css`
    display: ${$variant === 'full' ? 'none' : 'inline'};

    @media (min-width: ${theme.breakpoint.sm}) {
      display: ${$variant === 'full' ? 'inline' : 'none'};
    }
  `}
`;

/** Native select as a transparent overlay of the whole pill. */
export const StyledNativeSelect = styled.select`
  ${({ theme }) => css`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: inherit;
    appearance: none;
    background: transparent;
    color: inherit;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    opacity: 0;
    cursor: pointer;

    &:disabled {
      cursor: not-allowed;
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
    order: 1;
    min-width: 0;
    padding: ${theme.spacing.xxs};
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      flex: 0 1 auto;
      order: 0;
    }
  `}
`;

export const StyledTab = styled.button`
  ${({ theme }) => css`
    /* Containing block for the visually-hidden count (no page overflow at 375). */
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.xs};
    flex: 1 0 auto;
    min-height: 36px;
    padding: 0 ${theme.spacing.sm};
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
      padding: 0 ${theme.spacing.md};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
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
      flex: 1 1 180px;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      flex: 1 1 240px;
      min-width: 200px;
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
