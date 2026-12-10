/**
 * TerapeutasKpiStrip.styles.ts — four KPI cards of the Terapeutas page.
 *
 * The strip is a size container (`terapeutas-kpi`) so the cards adapt to the
 * width they really get:
 *
 *   container ≥ 1100px  [icon] LABEL ·············· (AM)(LF)(ME)
 *                       [icon] value ·············· subtitle
 *                       ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ bar ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
 *   narrower            LABEL / value / bar — no icon, avatars or subtitle
 *
 * Grid: 2 × 2 below md, 4 in a row from md.
 */

import styled, { css } from 'styled-components';
import type { TTerapeutaTone } from '@infra/utils/terapeutas.directory';
import {
  cardSurface,
  eyebrowText,
  toneAccent,
  toneText,
  toneTint,
  trackFill,
  warmFill,
} from '../TerapeutaCard/terapeuta.theme';

const WIDE = '@container terapeutas-kpi (min-width: 1100px)';

export const StyledKpiContainer = styled.section`
  container: terapeutas-kpi / inline-size;
  min-width: 0;
`;

export const StyledKpiList = styled.ul`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: ${theme.spacing.md};
    }
  `}
`;

export const StyledKpiCard = styled.li`
  ${cardSurface}
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'label'
      'value'
      'bar';
    align-content: start;
    row-gap: ${theme.spacing.xs};
    min-width: 0;
    padding: ${theme.spacing.md};

    ${WIDE} {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas:
        'icon label aside'
        'icon value sub'
        'bar bar bar';
      column-gap: ${theme.spacing.md};
      padding: ${theme.spacing.md} ${theme.spacing.md} ${theme.spacing.md} ${theme.spacing.md};
    }
  `}
`;

export const StyledKpiIcon = styled.span`
  ${({ theme }) => css`
    grid-area: icon;
    display: none;
    place-items: center;
    align-self: center;
    width: 36px;
    height: 36px;
    border-radius: ${theme.border.radius.md};
    background: ${warmFill(theme)};
    color: ${eyebrowText(theme)};

    svg {
      width: 18px;
      height: 18px;
    }

    ${WIDE} {
      display: inline-grid;
    }
  `}
`;

export const StyledKpiLabel = styled.span`
  ${({ theme }) => css`
    grid-area: label;
    align-self: center;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledKpiValue = styled.span`
  ${({ theme }) => css`
    /* Containing block for the visually-hidden spoken value. */
    position: relative;
    grid-area: value;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};
    white-space: nowrap;
    font-variant-numeric: lining-nums;
  `}
`;

export const StyledKpiSkeletonSlot = styled.span`
  grid-area: value;
  display: block;
`;

/** Subtitle — only on wide cards (the narrow design drops it). */
export const StyledKpiSub = styled.span`
  ${({ theme }) => css`
    grid-area: sub;
    display: none;
    align-self: end;
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;

    ${WIDE} {
      display: inline;
    }
  `}
`;

// ── Avatars («Equipo activo») ────────────────────────────────────────────────

export const StyledAvatarStack = styled.ul`
  ${({ theme }) => css`
    grid-area: aside;
    display: none;
    justify-content: flex-end;
    gap: ${theme.spacing.xxs};
    margin: 0;
    padding: 0;
    list-style: none;

    ${WIDE} {
      display: flex;
    }
  `}
`;

export const StyledMiniAvatar = styled.li<{ readonly $tone: TTerapeutaTone | null }>`
  ${({ theme, $tone }) => css`
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: ${theme.border.radius.full};
    background: ${$tone === null ? warmFill(theme) : toneTint(theme, $tone)};
    color: ${$tone === null ? theme.color.text.secondary : toneText(theme, $tone)};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    box-shadow: 0 0 0 ${theme.border.width.sm} ${theme.color.background.card};
  `}
`;

// ── Bars ────────────────────────────────────────────────────────────────────

export const StyledKpiBar = styled.span<{ readonly $pct: number }>`
  ${({ theme, $pct }) => css`
    grid-area: bar;
    position: relative;
    display: block;
    height: 4px;
    margin-top: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${trackFill(theme)};
    overflow: hidden;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: ${theme.isDark
        ? theme.color.brand.therapistAccent.d
        : theme.color.brand.jungle[700]};
      transform-origin: left center;
      transform: scaleX(${String(Math.min(Math.max($pct, 0), 100) / 100)});
      transition: transform ${theme.transition.duration.slow} ${theme.transition.timing.easeOut};
    }

    @media (prefers-reduced-motion: reduce) {
      &::after {
        transition: none;
      }
    }
  `}
`;

/** Segmented bar of «Horas · semana»: one segment per therapist. */
export const StyledKpiSegments = styled.span`
  ${({ theme }) => css`
    grid-area: bar;
    display: flex;
    gap: ${theme.spacing.xxs};
    height: 4px;
    margin-top: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${trackFill(theme)};
    overflow: hidden;
  `}
`;

export const StyledKpiSegment = styled.span<{
  readonly $tone: TTerapeutaTone;
  readonly $weight: number;
}>`
  ${({ theme, $tone, $weight }) => css`
    flex: ${String($weight)} 1 0;
    min-width: 0;
    border-radius: ${theme.border.radius.full};
    background: ${toneAccent(theme, $tone)};
  `}
`;
