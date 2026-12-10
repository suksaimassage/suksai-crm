/**
 * CentrosToolbar.styles.ts — grid areas per breakpoint:
 *
 *   ≥ xl   [Ciudad ▾][⇅ Nombre · A-Z ▾][Todos 2 | Abiertos hoy 2 | …][🔍 Buscar centro…  /]
 *   md–xl  [Ciudad ▾][⇅ Nombre · A-Z ▾][🔍 Buscar centro…  /]
 *          [ Todos 2 | Abiertos hoy 2 | Con suite pareja 2 | Con incidencias 2 ]
 *   < md   [🔍 Buscar centro…] / [Ciudad ▾][A-Z ▾] / tabs 2 × 2
 */

import styled, { css } from 'styled-components';
import {
  cardSurface,
  focusRing,
  hairline,
  solidFill,
  solidText,
  warmFill,
  warmFillHover,
} from './centros.shared.styles';

export const StyledToolbar = styled.section`
  ${cardSurface}
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'search search'
      'ciudad sort'
      'tabs tabs';
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    padding: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: auto auto minmax(0, 1fr);
      grid-template-areas:
        'ciudad sort search'
        'tabs tabs tabs';
      padding: ${theme.spacing.sm} ${theme.spacing.md};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: auto auto auto minmax(200px, 1fr);
      grid-template-areas: 'ciudad sort tabs search';
    }
  `}
`;

// ── Selects ──────────────────────────────────────────────────────────────────

export const StyledSelectPill = styled.div<{ readonly $area: 'ciudad' | 'sort' }>`
  ${({ theme, $area }) => css`
    grid-area: ${$area};
    position: relative;
    display: inline-flex;
    align-items: center;
    min-width: 0;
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

export const StyledSelectIcon = styled.span<{ readonly $slot: 'lead' | 'chevron' }>`
  ${({ theme, $slot }) => css`
    position: absolute;
    top: 50%;
    ${$slot === 'lead' ? 'left' : 'right'}: ${theme.spacing.md};
    display: inline-flex;
    transform: translateY(-50%);
    pointer-events: none;
    color: ${$slot === 'lead' ? theme.color.text.secondary : theme.color.text.primary};

    svg {
      width: 14px;
      height: 14px;
    }
  `}
`;

export const StyledNativeSelect = styled.select`
  ${({ theme }) => css`
    appearance: none;
    width: 100%;
    height: 100%;
    padding: 0 calc(${theme.spacing.md} + ${theme.spacing.lg}) 0
      calc(${theme.spacing.md} + ${theme.spacing.lg});
    border: none;
    border-radius: inherit;
    background: transparent;
    color: inherit;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    text-overflow: ellipsis;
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

// ── Tabs ─────────────────────────────────────────────────────────────────────

export const StyledTabs = styled.div`
  ${({ theme }) => css`
    grid-area: tabs;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.xxs};
    min-width: 0;
    padding: ${theme.spacing.xxs};
    border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
    background: ${warmFill(theme)};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-radius: ${theme.border.radius.full};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      display: inline-flex;
    }
  `}
`;

export const StyledTab = styled.button`
  ${({ theme }) => css`
    /* Anchors the visually-hidden counter text. */
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    min-width: 0;
    min-height: 36px;
    padding: 0 ${theme.spacing.md};
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    @media (min-width: ${theme.breakpoint.md}) {
      justify-content: center;
    }

    &:hover:not([aria-pressed='true']) {
      background: ${warmFillHover(theme)};
    }

    &[aria-pressed='true'] {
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

// ── Search ───────────────────────────────────────────────────────────────────

export const StyledSearch = styled.div`
  ${({ theme }) => css`
    grid-area: search;
    display: flex;
    align-items: center;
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
      ${theme.isDark ? hairline(theme) : theme.color.neutralWarm[300]};
    background: ${theme.color.background.card};
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.mono};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
  `}
`;
