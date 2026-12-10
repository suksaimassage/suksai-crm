/**
 * ServicioParts.styles.ts — estado pill and price block.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import type { TEstadoServicio } from '@domain/types';

const estadoColor = (theme: DefaultTheme, estado: TEstadoServicio): string => {
  switch (estado) {
    case 'activo':
      return theme.color.brand.therapistAccent.d;
    case 'inactivo':
      return theme.color.brand.clay[500];
    case 'archivado':
      return theme.color.neutralWarm[400];
  }
};

export const StyledEstadoPill = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    flex-shrink: 0;
    min-height: 24px;
    padding: 0 ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.card};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
  `}
`;

export const StyledEstadoDot = styled.span<{ readonly $estado: TEstadoServicio }>`
  ${({ theme, $estado }) => css`
    width: 6px;
    height: 6px;
    border-radius: ${theme.border.radius.full};
    background: ${estadoColor(theme, $estado)};
  `}
`;

export const StyledPrice = styled.p`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    column-gap: ${theme.spacing.sm};
    min-width: 0;
    margin: 0;
  `}
`;

export const StyledPriceBase = styled.s`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;

export const StyledPriceFinal = styled.span<{ readonly $size: 'md' | 'lg' }>`
  ${({ theme, $size }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${$size === 'lg'
      ? (theme.typography.size['2xl'] ?? theme.typography.size.md)
      : (theme.typography.size.xl ?? theme.typography.size.md)};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};
    white-space: nowrap;
    font-variant-numeric: lining-nums;
  `}
`;
