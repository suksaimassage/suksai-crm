/**
 * TerapeutaCard.styles.ts — therapist card of the Terapeutas directory
 * (redesign Fase 5).
 *
 *   [AV] Nombre Apellido            (· Descanso) [⋮]
 *        ⌁ Masajista  [Top semana]
 *   ───────────────────────────────────────────────
 *   ESPECIALIDADES
 *   (Tailandés tradicional) (Aceites aromáticos) (+1)
 *   SEMANA                          70 h esta semana
 *   [L][M][X][J][V][S][D]
 *   ◷ Próxima · 11:30 · Sala Bambú
 *   ─────────────── footer (warm fill) ────────────
 *   11            Masaje Tailandés      625 €
 *   SESIONES·SEM  TOP SERVICIO          ▬▬▬▬▬ GENERADO·SEM
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TTerapeutaEstado } from '@domain/types';
import type { TTerapeutaTone } from '@infra/utils/terapeutas.directory';
import {
  cardSurface,
  eyebrowText,
  focusRing,
  goldText,
  reducedMotion,
  softBorder,
  toneText,
  toneTint,
  trackFill,
  warmFill,
} from './terapeuta.theme';

// ── Card shell ──────────────────────────────────────────────────────────────

export const StyledTerapeutaCard = styled.article`
  ${cardSurface}
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    height: 100%;
    min-width: 0;
    overflow: hidden;
    transition: border-color ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:focus-within,
    &:has([aria-expanded='true']) {
      border-color: ${theme.isDark ? theme.color.text.secondary : theme.color.brand.ink[900]};
    }
  `}
  ${reducedMotion}
`;

export const StyledCardBody = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    min-width: 0;
    padding: ${theme.spacing.md};
  `}
`;

// ── Header ──────────────────────────────────────────────────────────────────

export const StyledCardHeader = styled.header`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: start;
    column-gap: ${theme.spacing.sm};
    padding-bottom: ${theme.spacing.md};
    border-bottom: ${theme.border.width.xs} solid ${softBorder(theme)};
  `}
`;

export const StyledAvatar = styled.span<{ readonly $tone: TTerapeutaTone }>`
  ${({ theme, $tone }) => css`
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    border-radius: ${theme.border.radius.full};
    background: ${toneTint(theme, $tone)};
    color: ${toneText(theme, $tone)};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.02em;
    user-select: none;
  `}
`;

export const StyledHeaderText = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
    padding-top: ${theme.spacing.xxs};
  `}
`;

export const StyledTerapeutaName = styled.h3`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.lg};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
    overflow-wrap: anywhere;
  `}
`;

export const StyledRoleRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.xs} ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledRoleLabel = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};

    svg {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
      color: ${eyebrowText(theme)};
    }
  `}
`;

export const StyledTopBadge = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    min-height: 20px;
    padding: 0 ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.brand.gold.bgHero : theme.color.brand.gold.bg};
    color: ${goldText(theme)};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
  `}
`;

const estadoDot = (theme: DefaultTheme, estado: TTerapeutaEstado): string => {
  switch (estado) {
    case 'en_sala':
      return theme.isDark ? theme.color.intent.success : theme.color.brand.jungle[700];
    case 'disponible':
      return theme.color.brand.gold[400];
    case 'ausente':
      return theme.color.brand.therapistAccent.c;
    case 'descanso':
    case 'inactivo':
      return theme.color.text.tertiary;
  }
};

export const StyledStatusPill = styled.span<{ readonly $estado: TTerapeutaEstado }>`
  ${({ theme, $estado }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    min-height: 24px;
    margin-top: ${theme.spacing.xxs};
    padding: 0 ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${$estado === 'en_sala'
      ? theme.color.brand.therapistAccent.dBg
      : $estado === 'disponible'
        ? theme.isDark
          ? theme.color.brand.gold.bgHero
          : theme.color.brand.gold.bg
        : warmFill(theme)};
    color: ${$estado === 'disponible' ? goldText(theme) : theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;

    &::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: ${theme.border.radius.full};
      background: ${estadoDot(theme, $estado)};
    }
  `}
`;

export const StyledMenuSlot = styled.div`
  display: flex;
  align-items: flex-start;
`;

export const StyledMenuTrigger = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.primary};
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    svg {
      width: 18px;
      height: 18px;
    }

    &:hover,
    &[aria-expanded='true'] {
      background: ${warmFill(theme)};
    }
  `}
  ${focusRing}
  ${reducedMotion}
`;

// ── Sections ────────────────────────────────────────────────────────────────

export const StyledSectionRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledSectionLabel = styled.h4`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledHorasLabel = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  `}
`;

export const StyledChipList = styled.ul`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.spacing.xs};
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;

export const StyledEspecialidadChip = styled.li<{ readonly $more?: boolean }>`
  ${({ theme, $more = false }) => css`
    /* Containing block for the visually-hidden «+N» description. */
    position: relative;
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-height: 26px;
    padding: 0 ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${$more
      ? warmFill(theme)
      : theme.isDark
        ? theme.color.brand.gold.bgHero
        : theme.color.brand.gold.bg};
    color: ${$more ? theme.color.text.secondary : goldText(theme)};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledMutedText = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

// ── Week pills ──────────────────────────────────────────────────────────────

export const StyledWeekList = styled.ul`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: ${theme.spacing.xs};
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;

export const StyledWeekDay = styled.li<{ readonly $hasShift: boolean; readonly $isToday: boolean }>`
  ${({ theme, $hasShift, $isToday }) => css`
    /* Containing block for the visually-hidden day description. */
    position: relative;
    display: grid;
    place-items: center;
    min-width: 0;
    height: 28px;
    border-radius: ${theme.border.radius.md};
    border: ${theme.border.width.xs} solid ${$isToday ? theme.color.brand.gold[400] : 'transparent'};
    background: ${$hasShift
      ? theme.color.brand.therapistAccent.dBg
      : $isToday
        ? 'transparent'
        : warmFill(theme)};
    color: ${$hasShift ? theme.color.text.primary : theme.color.text.tertiary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${$hasShift ? theme.typography.weight.semibold : theme.typography.weight.regular};

    ${$isToday &&
    css`
      box-shadow: inset 0 0 0 ${theme.border.width.xs} ${theme.color.brand.gold[400]};
      color: ${goldText(theme)};
    `}
  `}
`;

// ── Próxima strip ───────────────────────────────────────────────────────────

export const StyledProxima = styled.p<{ readonly $hasCita: boolean }>`
  ${({ theme, $hasCita }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    min-width: 0;
    margin: 0 calc(-1 * ${theme.spacing.xs});
    padding: ${theme.spacing.xxs} ${theme.spacing.xs};
    border-radius: ${theme.border.radius.md};
    background: ${$hasCita ? theme.color.brand.therapistAccent.dBg : 'transparent'};
    color: ${$hasCita ? theme.color.text.primary : theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${$hasCita ? theme.typography.weight.medium : theme.typography.weight.regular};

    svg {
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }

    > span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `}
`;

// ── Footer ──────────────────────────────────────────────────────────────────

export const StyledFooter = styled.footer`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(0, 0.9fr);
    align-items: end;
    gap: ${theme.spacing.md};
    margin-top: auto;
    padding: ${theme.spacing.md};
    border-top: ${theme.border.width.xs} solid ${softBorder(theme)};
    background: ${warmFill(theme)};
  `}
`;

export const StyledFooterRecepcion = styled.footer`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    margin-top: auto;
    min-height: 72px;
    padding: ${theme.spacing.md};
    border-top: ${theme.border.width.xs} solid ${softBorder(theme)};
    background: ${warmFill(theme)};
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};

    svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }
  `}
`;

export const StyledFooterCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
  `}
`;

export const StyledFooterValue = styled.span<{ readonly $variant?: 'number' | 'text' | 'money' }>`
  ${({ theme, $variant = 'number' }) => css`
    min-width: 0;
    font-family: ${$variant === 'text'
      ? theme.typography.font.body
      : theme.typography.font.display};
    font-size: ${$variant === 'text' ? theme.typography.size.sm : theme.typography.size.xl};
    font-weight: ${$variant === 'text'
      ? theme.typography.weight.semibold
      : theme.typography.weight.medium};
    line-height: 1.2;
    color: ${$variant === 'money' ? goldText(theme) : theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-variant-numeric: lining-nums tabular-nums;
  `}
`;

export const StyledFooterLabel = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledRevenueBar = styled.span<{ readonly $pct: number }>`
  ${({ theme, $pct }) => css`
    position: relative;
    display: block;
    height: 3px;
    border-radius: ${theme.border.radius.full};
    background: ${trackFill(theme)};
    overflow: hidden;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: ${theme.color.brand.gold[400]};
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

// ── Skeleton ────────────────────────────────────────────────────────────────

export const StyledSkeletonCard = styled.div`
  ${cardSurface}
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-height: 320px;
    padding: ${theme.spacing.md};
  `}
`;

export const StyledSkeletonHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
  `}
`;
