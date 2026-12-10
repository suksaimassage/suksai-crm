/**
 * ClientesPagination.styles.ts — list footer.
 *
 *   ≥ md   Mostrando 1–10 de 12 clientes          [10 / pág. ▾] [‹] (1) 2 [›]
 *   < md   1–10 de 12                                         [‹] (1) 2 [›]
 */

import styled, { css } from 'styled-components';
import { focusRing, solidFill } from './clientes.shared.styles';

export const StyledFooter = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm} ${theme.spacing.md};
    padding: ${theme.spacing.md} ${theme.spacing.lg};
    border-top: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light};
  `}
`;

export const StyledRange = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledFooterControls = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.md};
  `}
`;

export const StyledPager = styled.ul`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;

export const StyledPageButton = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    min-width: 32px;
    height: 32px;
    padding: 0 ${theme.spacing.xs};
    border: none;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[100]};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    font-variant-numeric: tabular-nums;
    cursor: pointer;

    &[aria-current='page'] {
      background: ${theme.isDark ? theme.color.brand.ink[900] : solidFill(theme)};
      color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[400]};
      font-weight: ${theme.typography.weight.semibold};
    }

    &:hover:not([aria-current='page']) {
      background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
    }
  `}
  ${focusRing}
`;

export const StyledEllipsis = styled.span`
  ${({ theme }) => css`
    padding: 0 ${theme.spacing.xs};
    color: ${theme.color.text.secondary};
  `}
`;
