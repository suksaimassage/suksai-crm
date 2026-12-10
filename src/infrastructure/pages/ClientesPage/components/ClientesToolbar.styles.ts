/**
 * ClientesToolbar.styles.ts — segment chips + search + sort + view toggle.
 *
 *   ≥ lg   [Todos 12][VIP][Activo]…[Inactivo 8]  [🔍 Buscar cliente…  /] [⇅ Última visita ▾] [≡|▦]
 *          (wrapping flex: the controls drop below the chips when they do not fit)
 *   md–lg  chips row / [🔍 Buscar por nombre, email o teléfono…  /] [⇅ Última visita ▾] [≡|▦]
 *   < md   [🔍 Buscar cliente…] [⇅]  /  chips in a horizontal scroller + [›]
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TClienteSegmentFilter } from '../Clientes.types';
import {
  cardSurface,
  focusRing,
  solidFill,
  solidText,
  warmFill,
  warmFillHover,
} from './clientes.shared.styles';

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
      row-gap: ${theme.spacing.md};
    }
  `}
`;

// ── Segment chips ───────────────────────────────────────────────────────────

export const StyledChipsRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    min-width: 0;
    flex: 1 1 100%;

    @media (min-width: ${theme.breakpoint.lg}) {
      flex: 0 1 auto;
    }
  `}
`;

export const StyledChipGroup = styled.div<{ readonly $scroll: boolean }>`
  ${({ theme, $scroll }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    min-width: 0;
    flex-wrap: ${$scroll ? 'nowrap' : 'wrap'};
    ${$scroll &&
    css`
      flex: 1 1 auto;
      overflow-x: auto;
      scroll-behavior: smooth;
      scrollbar-width: none;
      /* room for the focus ring of the first / last chip */
      padding: ${theme.spacing.xxs};

      &::-webkit-scrollbar {
        display: none;
      }

      @media (prefers-reduced-motion: reduce) {
        scroll-behavior: auto;
      }
    `}
  `}
`;

/** Segment hue (same family as the segment badges), from brand tokens. */
const segmentDot = (theme: DefaultTheme, segment: TClienteSegmentFilter): string => {
  const { brand, neutralWarm } = theme.color;
  switch (segment) {
    case 'todos':
      return 'transparent';
    case 'vip':
      return brand.gold[400];
    case 'activo':
      return brand.therapistAccent.d;
    case 'nuevo':
      return brand.therapistAccent.b;
    case 'en_riesgo':
      return brand.clay[500];
    case 'inactivo':
      return neutralWarm[400];
  }
};

export const StyledChip = styled.button<{ readonly $hasCount: boolean }>`
  ${({ theme, $hasCount }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    flex-shrink: 0;
    min-height: 36px;
    padding: 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${$hasCount
        ? 'transparent'
        : theme.isDark
          ? theme.border.color.neutral.medium
          : theme.color.neutralWarm[200]};
    background: ${$hasCount ? warmFill(theme) : theme.color.background.card};
    color: ${$hasCount ? theme.color.text.primary : theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover:not([aria-pressed='true']) {
      background: ${warmFillHover(theme)};
    }

    &[aria-pressed='true'] {
      border-color: transparent;
      background: ${solidFill(theme)};
      color: ${solidText(theme)};
      font-weight: ${theme.typography.weight.semibold};
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
  ${focusRing}
`;

export const StyledChipDot = styled.span<{ readonly $segment: TClienteSegmentFilter }>`
  ${({ theme, $segment }) => css`
    width: 6px;
    height: 6px;
    border-radius: ${theme.border.radius.full};
    background: ${segmentDot(theme, $segment)};
    flex-shrink: 0;
  `}
`;

export const StyledChipCount = styled.span`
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

export const StyledChipScrollButton = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    padding: 0;
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    border-radius: ${theme.border.radius.full};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    cursor: pointer;

    svg {
      width: 14px;
      height: 14px;
    }
  `}
`;

// ── Controls (search / sort / view) ─────────────────────────────────────────

export const StyledControls = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    flex: 1 1 100%;

    @media (min-width: ${theme.breakpoint.lg}) {
      flex: 1 1 440px;
    }
  `}
`;

export const StyledSearch = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    align-items: center;
    flex: 1 1 200px;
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
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    min-width: 20px;
    height: 20px;
    padding: 0 ${theme.spacing.xs};
    border-radius: ${theme.border.radius.sm};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    background: ${theme.color.background.card};
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.mono};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
  `}
`;

/** Pill wrapping a native <select> (sort / page size): icon + value + chevron. */
export const StyledSelectPill = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: inline-flex;
    align-items: center;
    flex-shrink: 0;
    height: 40px;
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    &:focus-within {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  `}
`;

/** Decorative icon slot inside `StyledSelectPill` (leading icon or chevron). */
export const StyledSelectIcon = styled.span<{ readonly $slot: 'lead' | 'chevron' }>`
  ${({ theme, $slot }) => css`
    position: absolute;
    top: 50%;
    ${$slot === 'lead' ? 'left' : 'right'}: ${theme.spacing.md};
    display: inline-flex;
    transform: translateY(-50%);
    pointer-events: none;

    svg {
      width: 14px;
      height: 14px;
    }
  `}
`;

export const StyledNativeSelect = styled.select<{ readonly $withLead?: boolean }>`
  ${({ theme, $withLead = false }) => css`
    appearance: none;
    height: 100%;
    padding: 0 calc(${theme.spacing.md} + ${theme.spacing.lg}) 0
      ${$withLead ? `calc(${theme.spacing.md} + ${theme.spacing.lg})` : theme.spacing.md};
    border: none;
    border-radius: inherit;
    background: transparent;
    color: inherit;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    cursor: pointer;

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

/** Mobile: square icon button with a transparent native <select> on top. */
export const StyledSortIconButton = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    > svg {
      width: 16px;
      height: 16px;
      pointer-events: none;
    }

    select {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
    }

    &:focus-within {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  `}
`;

export const StyledViewToggle = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    flex-shrink: 0;
    gap: ${theme.spacing.xxs};
    padding: ${theme.spacing.xxs};
    border-radius: ${theme.border.radius.full};
    background: ${warmFill(theme)};
  `}
`;

export const StyledViewButton = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.secondary};
    cursor: pointer;

    svg {
      width: 16px;
      height: 16px;
    }

    &[aria-pressed='true'] {
      background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.card};
      color: ${theme.color.text.primary};
      box-shadow: ${theme.effect.shadow.outer.xs};
    }

    &:hover:not([aria-pressed='true']) {
      color: ${theme.color.text.primary};
    }
  `}
  ${focusRing}
`;
