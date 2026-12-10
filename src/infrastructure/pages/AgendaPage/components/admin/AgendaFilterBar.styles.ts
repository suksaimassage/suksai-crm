/**
 * AgendaFilterBar.styles.ts — toolbar card of the studio agenda.
 *
 *   ≥ xl   [‹ fecha › Hoy] [Día|Semana|Mes|Lista] [Centro][Terapeutas][Servicio][Estado] … [Buscar]
 *          (wrapping flex row: if the filters do not fit they drop to a 2nd row)
 *   lg–xl  [‹ fecha › Hoy]                                  [Día|Semana|Mes|Lista]
 *          [Centro][Terapeutas][Servicio][Estado] … [Buscar]
 *   md–lg  same as lg–xl without the search field
 *   < md   [‹ fecha › Hoy] / [ Día | Semana | Mes | Lista ] / [Centro] [Filtros · N]
 */

import styled, { css } from 'styled-components';
import { below } from '@infra/styles/media';

export const StyledToolbar = styled.section`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'nav'
      'seg'
      'filters';
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    border-radius: ${theme.border.radius['2xl']};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-areas:
        'nav seg'
        'filters filters';
      align-items: center;
    }

    /*
     * ≥ xl: a wrapping flex row instead of a fixed 3-column grid. The filters
     * group takes the remaining width (flex: 1 1 auto, min-width: 0); when its
     * content does not fit beside nav + segmented it drops to a second row, and
     * inside it the chips/search wrap too — the toolbar never overflows its card.
     */
    @media (min-width: ${theme.breakpoint.xl}) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      column-gap: ${theme.spacing.sm};
    }
  `}
`;

// ─── Date navigation ────────────────────────────────────────────────────────

export const StyledNav = styled.div`
  ${({ theme }) => css`
    grid-area: nav;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: center;
    gap: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.md}) {
      display: inline-flex;
    }
  `}
`;

const focusRing = css`
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

export const StyledNavArrow = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;

    @media (min-width: ${theme.breakpoint.xl}) {
      width: 32px;
      height: 32px;
    }
    border: none;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[100]};
    color: ${theme.color.text.primary};
    cursor: pointer;

    svg {
      width: 14px;
      height: 14px;
    }

    &:hover {
      background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
    }
  `}
  ${focusRing}
`;

export const StyledDateButton = styled.button`
  ${({ theme }) => css`
    min-height: 36px;
    min-width: 0;
    padding: 0 ${theme.spacing.md};
    border: none;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[100]};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;

    @media (min-width: ${theme.breakpoint.xl}) {
      padding: 0 calc(${theme.spacing.sm} + ${theme.spacing.xs});
    }

    &:hover {
      background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
    }
  `}
  ${focusRing}
`;

export const StyledTodayButton = styled.button`
  ${({ theme }) => css`
    min-height: 36px;
    padding: 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[300]};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    cursor: pointer;

    @media (min-width: ${theme.breakpoint.xl}) {
      padding: 0 calc(${theme.spacing.sm} + ${theme.spacing.xs});
    }

    &:hover {
      background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[100]};
    }
  `}
  ${focusRing}
`;

// ─── Segmented Día / Semana / Mes / Lista ───────────────────────────────────

export const StyledModeGroup = styled.div`
  ${({ theme }) => css`
    grid-area: seg;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: ${theme.spacing.xxs};
    padding: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[100]};

    @media (min-width: ${theme.breakpoint.md}) {
      display: inline-grid;
      justify-self: end;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      justify-self: start;
    }
  `}
`;

export const StyledModeButton = styled.button`
  ${({ theme }) => css`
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

    @media (min-width: ${theme.breakpoint.xl}) {
      padding: 0 ${theme.spacing.sm};
    }

    &[aria-pressed='true'] {
      background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.card};
      color: ${theme.color.text.primary};
      font-weight: ${theme.typography.weight.semibold};
      box-shadow: ${theme.effect.shadow.outer.xs};
    }

    &:hover:not([aria-pressed='true']) {
      color: ${theme.color.text.primary};
    }
  `}
  ${focusRing}
`;

// ─── Filters row ────────────────────────────────────────────────────────────

export const StyledFilters = styled.div`
  ${({ theme }) => css`
    grid-area: filters;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm};
    min-width: 0;

    /* Mobile: «Centro» + «Filtros» share one row (the centre value truncates). */
    ${below.md} {
      flex-wrap: nowrap;
    }

    /* ≥ xl: fills the toolbar row; wraps internally instead of overflowing. */
    @media (min-width: ${theme.breakpoint.xl}) {
      flex: 1 1 auto;
    }
  `}
`;

/*
 * Visibility switches are written desktop-first (hidden with `below.*`), so an
 * environment that ignores media queries (jsdom) sees the desktop toolbar.
 */

/** Terapeutas / Servicio / Estado chips — tablet and up (mobile uses the sheet). */
export const StyledWideFilters = styled.div`
  display: contents;

  ${below.md} {
    display: none;
  }
`;

/** «Filtros · N» — mobile only. */
export const StyledFiltersButton = styled.button<{ readonly $active: boolean }>`
  ${({ theme, $active }) => css`
    display: none;
    flex-shrink: 0;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-height: 44px;
    padding: 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${$active
        ? theme.isDark
          ? theme.color.brand.gold.border
          : theme.color.brand.gold[300]
        : theme.isDark
          ? theme.border.color.neutral.medium
          : theme.color.neutralWarm[200]};
    background: ${$active
      ? theme.isDark
        ? theme.color.brand.gold.bg
        : theme.color.brand.gold[50]
      : theme.color.background.card};
    color: ${$active
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.gold[700]
      : theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    cursor: pointer;

    svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
    }

    ${below.md} {
      display: inline-flex;
    }
  `}
  ${focusRing}
`;

/** Search field — from lg (it does not fit the tablet filter row). */
export const StyledSearch = styled.div`
  ${({ theme }) => css`
    flex: 1 1 160px;
    min-width: 0;
    max-width: 240px;
    margin-left: auto;

    ${below.lg} {
      display: none;
    }

    input {
      border-radius: ${theme.border.radius.full};
      background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[50]};
    }
  `}
`;

export const StyledSearchIcon = styled.span`
  display: inline-flex;

  svg {
    width: 16px;
    height: 16px;
  }
`;
