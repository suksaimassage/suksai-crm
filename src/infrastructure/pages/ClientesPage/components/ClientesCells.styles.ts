/**
 * ClientesCells.styles.ts — small value renderers shared by the table rows and
 * the client cards (frequency bars, last visit, next-cita pill, service).
 */

import styled, { css } from 'styled-components';
import type { TFrequencyLevel, TServiceAccent } from '../clientes.view';

export const StyledFrequency = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;

export const StyledBars = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: flex-end;
    gap: ${theme.spacing.xxs};
    height: 10px;
  `}
`;

export const StyledBar = styled.span<{ readonly $index: number; readonly $level: TFrequencyLevel }>`
  ${({ theme, $index, $level }) => css`
    display: block;
    width: 3px;
    height: ${String(4 + $index * 3)}px;
    border-radius: ${theme.border.radius.xs};
    background: ${$index < $level
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.jungle[700]
      : theme.isDark
        ? theme.color.background.elevated
        : theme.color.neutralWarm[300]};
  `}
`;

export const StyledTwoLine = styled.span`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    line-height: 1.3;
    color: ${theme.color.text.primary};
    white-space: nowrap;
  `}
`;

export const StyledSecondLine = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledMuted = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;

export const StyledCitaPill = styled.span<{ readonly $plain?: boolean }>`
  ${({ theme, $plain = false }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    min-height: 24px;
    padding: 0 ${$plain ? '0' : theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    background: ${$plain
      ? 'transparent'
      : theme.isDark
        ? theme.color.brand.gold.bg
        : theme.color.brand.gold[100]};
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;

    svg {
      width: 12px;
      height: 12px;
      flex-shrink: 0;
    }
  `}
`;

export const StyledService = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
    max-width: 100%;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledServiceDot = styled.span<{ readonly $accent: TServiceAccent }>`
  ${({ theme, $accent }) => css`
    flex-shrink: 0;
    width: 7px;
    height: 7px;
    border-radius: ${theme.border.radius.full};
    background: ${theme.color.brand.therapistAccent[$accent]};
  `}
`;

export const StyledServiceText = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
