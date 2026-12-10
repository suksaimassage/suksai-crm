/**
 * DetailPanel.styles.ts — banner, mini KPIs and the salas section.
 *
 * Banner (always dark, like the app shell, in both themes):
 *   ≥ md   [eyebrow ··························· pill]
 *          [Estudio Suksai Centro ······ [Ver agenda] [Editar centro]]
 *          [📍 dirección · ciudad   🕑 Lun–Sáb · 10:00–21:30   📞 teléfono]
 *   < md   eyebrow / title / info (one per line) / pill / actions (2 columns)
 *
 * Mini KPIs: 4 (or 3 without revenue) cells in a row from md, 2 × 2 below.
 */

import styled, { css } from 'styled-components';
import type { TSlotState } from '@domain/services/centroOccupancy';
import {
  cardSurface,
  eyebrowText,
  hairline,
  reducedMotion,
  serifTitle,
  slotColor,
  warmFill,
} from './centros.shared.styles';

export const StyledDetailPanel = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

// ── Banner ───────────────────────────────────────────────────────────────────

export const StyledBanner = styled.section`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'eyebrow'
      'title'
      'info'
      'pill'
      'actions';
    align-items: center;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.lg};
    border-radius: ${theme.border.radius['2xl'] ?? theme.border.radius.lg};
    background: ${theme.color.brand.ink[900]};
    color: ${theme.color.brand.shell.text};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'eyebrow pill'
        'title actions'
        'info info';
      row-gap: ${theme.spacing.md};
      column-gap: ${theme.spacing.lg};
      padding: ${theme.spacing.lg} ${theme.spacing.xl};
    }
  `}
`;

export const StyledBannerEyebrow = styled.p`
  ${eyebrowText}
  grid-area: eyebrow;
  color: ${({ theme }) => theme.color.brand.gold[400]};
`;

export const StyledBannerTitle = styled.h2`
  ${serifTitle}
  ${({ theme }) => css`
    grid-area: title;
    min-width: 0;
    color: ${theme.color.brand.shell.text};
    font-size: ${theme.typography.size['2xl']};
    overflow-wrap: anywhere;

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['3xl']};
    }
  `}
`;

export const StyledBannerPill = styled.span<{ readonly $open: boolean }>`
  ${({ theme, $open }) => css`
    grid-area: pill;
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    padding: ${theme.spacing.xxs} ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${$open ? theme.color.brand.jungle[700] : theme.color.brand.shell.chipBg};
    color: ${$open ? theme.color.brand.shell.text : theme.color.brand.shell.textMuted};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    white-space: nowrap;

    &::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: ${theme.border.radius.full};
      background: ${$open ? theme.color.intent.success : theme.color.brand.shell.textMuted};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      justify-self: end;
    }
  `}
`;

export const StyledBannerInfo = styled.ul`
  ${({ theme }) => css`
    grid-area: info;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: ${theme.breakpoint.md}) {
      flex-direction: row;
      flex-wrap: wrap;
      column-gap: ${theme.spacing.xl};
    }
  `}
`;

export const StyledBannerInfoItem = styled.li`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.brand.shell.text};

    svg {
      flex-shrink: 0;
      width: 14px;
      height: 14px;
      color: ${theme.color.brand.gold[400]};
    }
  `}
`;

export const StyledBannerActions = styled.div`
  ${({ theme }) => css`
    grid-area: actions;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
      justify-content: flex-end;
    }
  `}
`;

const bannerButton = css`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.sm};
    min-height: 44px;
    padding: 0 ${theme.spacing.lg};
    border-radius: ${theme.border.radius.full};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }

    /* The banner is dark in both themes: use the light (dark-mode) focus ring. */
    &:focus-visible {
      outline: 2px solid ${theme.color.brand.gold[300]};
      outline-offset: 2px;
    }
  `}
  ${reducedMotion}
`;

export const StyledBannerGhostButton = styled.button`
  ${bannerButton}
  ${({ theme }) => css`
    border: ${theme.border.width.xs} solid ${theme.color.brand.shell.chipBorder};
    background: ${theme.color.brand.shell.chipBg};
    color: ${theme.color.brand.shell.text};

    &:hover {
      background: ${theme.color.brand.shell.itemHoverBg};
      border-color: ${theme.color.brand.gold[400]};
    }
  `}
`;

export const StyledBannerLightButton = styled.button`
  ${bannerButton}
  ${({ theme }) => css`
    border: none;
    background: ${theme.color.brand.shell.text};
    color: ${theme.color.brand.ink[900]};

    &:hover {
      background: ${theme.color.brand.gold[100]};
    }
  `}
`;

// ── Mini KPIs ────────────────────────────────────────────────────────────────

export const StyledMiniKpis = styled.section<{ readonly $count: number }>`
  ${cardSurface}
  ${({ theme, $count }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    min-width: 0;
    padding: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(${String($count)}, minmax(0, 1fr));
    }
  `}
`;

export const StyledMiniKpiCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    padding: ${theme.spacing.sm};

    /* Mobile 2 × 2: vertical rule between columns, horizontal between rows. */
    &:nth-child(2n) {
      border-left: ${theme.border.width.xs} solid ${hairline(theme)};
    }

    &:nth-child(n + 3) {
      border-top: ${theme.border.width.xs} solid ${hairline(theme)};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      &:nth-child(n) {
        border-top: none;
        border-left: none;
      }

      & + & {
        border-left: ${theme.border.width.xs} solid ${hairline(theme)};
      }
    }
  `}
`;

export const StyledMiniKpiIcon = styled.span`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: ${theme.border.radius.md};
    background: ${warmFill(theme)};
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.jungle[700]};

    svg {
      width: 18px;
      height: 18px;
    }
  `}
`;

export const StyledMiniKpiText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledMiniKpiLabel = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledMiniKpiValue = styled.span`
  ${serifTitle}
  font-size: ${({ theme }) => theme.typography.size.xl};
  white-space: nowrap;
`;

// ── Salas section ────────────────────────────────────────────────────────────

export const StyledSalasSection = styled.section`
  ${cardSurface}
  ${({ theme }) => css`
    container: centros-salas / inline-size;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
    padding: ${theme.spacing.md};
  `}
`;

export const StyledSalasHeader = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'heading'
      'toggle'
      'legend';
    gap: ${theme.spacing.sm};

    > :nth-child(1) {
      grid-area: heading;
    }

    > :nth-child(2) {
      grid-area: legend;
    }

    > :nth-child(3) {
      grid-area: toggle;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'heading toggle'
        'legend toggle';
      align-items: center;
      column-gap: ${theme.spacing.lg};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: 'heading legend toggle';
      align-items: end;
    }
  `}
`;

export const StyledSalasHeading = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledSalasTitle = styled.h3`
  ${serifTitle}
  font-size: ${({ theme }) => theme.typography.size.xl};
`;

export const StyledSalasSubtitle = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledLegend = styled.ul`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.xs} ${theme.spacing.md};
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;

export const StyledLegendItem = styled.li`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledLegendSwatch = styled.span<{ readonly $state: TSlotState }>`
  ${({ theme, $state }) => css`
    width: 14px;
    height: 6px;
    border-radius: ${theme.border.radius.full};
    background: ${slotColor(theme, $state)};
  `}
`;

// ── Empty selection (no centre selected) ─────────────────────────────────────

export const StyledSelectPrompt = styled.section`
  ${cardSurface}
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: ${theme.spacing.xs};
    min-height: 300px;
    padding: ${theme.spacing.xl};
    text-align: center;
  `}
`;

export const StyledSelectPromptTitle = styled.h2`
  ${serifTitle}
  font-size: ${({ theme }) => theme.typography.size.xl};
`;

export const StyledSelectPromptHint = styled.p`
  ${({ theme }) => css`
    margin: 0;
    max-width: 36ch;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;
