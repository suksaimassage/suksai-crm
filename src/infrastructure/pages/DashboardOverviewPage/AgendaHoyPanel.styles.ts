/**
 * AgendaHoyPanel.styles.ts
 *
 * «Agenda de hoy»: progress bar + vertical timeline.
 *
 *   [time / duration] [dot]  Client ………………… [estado chip]
 *                       │    Servicio              en 30 min
 *                       │    Terapeuta · Sala
 *
 * Past citas are dimmed, the next one is highlighted with the gold «now»
 * surface, and an «AHORA · hh:mm» clay rule marks the current time.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TEstadoCita } from '@domain/types';

export const StyledTimeline = styled.ol`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;

    /* Vertical rail behind the status dots. */
    &::before {
      content: '';
      position: absolute;
      top: ${theme.spacing.lg};
      bottom: ${theme.spacing.lg};
      left: calc(56px + ${theme.spacing.sm} + 5px);
      width: 1px;
      background: ${theme.border.color.neutral.light};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      &::before {
        left: calc(64px + ${theme.spacing.md} + 5px);
      }
    }
  `}
`;

export const StyledItem = styled.li<{
  readonly $past: boolean;
  readonly $next: boolean;
}>`
  ${({ theme, $past, $next }) => css`
    position: relative;
    display: grid;
    grid-template-columns: 56px 12px minmax(0, 1fr) auto;
    column-gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md} 0;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: 64px 12px minmax(0, 1fr) auto;
      column-gap: ${theme.spacing.md};
    }
    border-top: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};

    &:first-child {
      border-top: none;
    }

    ${$past &&
    css`
      [data-agenda-dim] {
        color: ${theme.color.text.disabled};
      }
    `}

    ${$next &&
    css`
      margin: 0 calc(-1 * ${theme.spacing.sm});
      padding-left: ${theme.spacing.sm};
      padding-right: ${theme.spacing.sm};
      border: ${theme.border.width.xs} solid ${theme.color.brand.gold.border};
      border-radius: ${theme.border.radius.lg};
      background: ${theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold.bgNow};

      & + li {
        border-top: none;
      }
    `}
  `}
`;

export const StyledTimeCol = styled.div`
  display: flex;
  flex-direction: column;
`;

export const StyledTime = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
    font-variant-numeric: lining-nums tabular-nums;
  `}
`;

export const StyledDuration = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

type TDotStyle = 'filled' | 'ring';

const dotFor = (
  theme: DefaultTheme,
  estado: TEstadoCita,
): { readonly color: string; readonly style: TDotStyle } => {
  switch (estado) {
    case 'completada':
      return { color: theme.color.text.disabled, style: 'filled' };
    case 'confirmada':
      return { color: theme.color.intent.success, style: 'ring' };
    case 'pendiente':
      return { color: theme.color.intent.warning, style: 'ring' };
    case 'en_curso':
      return { color: theme.color.intent.info, style: 'filled' };
    case 'no_presentado':
    case 'cancelada':
      return { color: theme.color.intent.error, style: 'ring' };
    case 'sin_asignar':
      return { color: theme.color.brand.clay[500], style: 'ring' };
  }
};

export const StyledDot = styled.span<{ readonly $estado: TEstadoCita }>`
  ${({ theme, $estado }) => {
    const { color, style } = dotFor(theme, $estado);
    return css`
      position: relative;
      z-index: 1;
      width: 12px;
      height: 12px;
      margin-top: ${theme.spacing.xs};
      border-radius: ${theme.border.radius.full};
      border: 2px solid ${color};
      background: ${style === 'filled' ? color : theme.color.background.card};
    `;
  }}
`;

export const StyledBody = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
  `}
`;

export const StyledClient = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.md};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledService = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledMeta = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

const clayText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.clay[500] : theme.color.brand.clay[600];

export const StyledUnassigned = styled.span`
  ${({ theme }) => css`
    color: ${clayText(theme)};
    font-weight: ${theme.typography.weight.semibold};
  `}
`;

export const StyledSide = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: ${theme.spacing.xs};
  `}
`;

export const StyledCountdown = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    color: ${clayText(theme)};
    white-space: nowrap;
  `}
`;

/** «AHORA · 11:00» rule inserted at the current time position. */
export const StyledNow = styled.li`
  ${({ theme }) => css`
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    margin: calc(-1 * ${theme.spacing.xs}) calc(-1 * ${theme.spacing.sm});
    border-top: none;

    &::after {
      content: '';
      flex: 1;
      height: 2px;
      background: ${theme.color.brand.clay[500]};
    }

    & + li {
      border-top: none;
    }
  `}
`;

export const StyledNowPill = styled.span`
  ${({ theme }) => css`
    padding: ${theme.spacing.xxs} ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${theme.color.brand.clay[600]};
    color: ${theme.color.brand.shell.text};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs']};
    font-weight: ${theme.typography.weight.bold};
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
  `}
`;
