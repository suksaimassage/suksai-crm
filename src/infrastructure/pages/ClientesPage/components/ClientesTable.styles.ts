/**
 * ClientesTable.styles.ts
 *
 * The wrapper is a size container (`clientes-table`): the optional columns
 * (Frecuencia, Servicio más solicitado) hide when the table gets narrow — on
 * tablet AND when the docked detail panel narrows the list at xl — so the table
 * never overflows the document horizontally.
 *
 *   container ≥ 900px   Cliente · Estado · Frecuencia · Última visita · Próxima cita · Servicio · ›
 *   narrower            Cliente · Estado · Última visita · Próxima cita · ›
 */

import styled, { css } from 'styled-components';
import { focusRing } from './clientes.shared.styles';

const NARROW = '@container clientes-table (max-width: 899px)';

export const StyledTableContainer = styled.div`
  container: clientes-table / inline-size;
  min-width: 0;
  overflow-x: auto;
`;

export const StyledTable = styled.table`
  ${({ theme }) => css`
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: auto;
    font-family: ${theme.typography.font.body};

    ${NARROW} {
      [data-col='frecuencia'],
      [data-col='servicio'] {
        display: none;
      }
    }
  `}
`;

export const StyledTh = styled.th`
  ${({ theme }) => css`
    padding: ${theme.spacing.md} ${theme.spacing.md};
    text-align: left;
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
    background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[50]};
    border-bottom: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light};
    white-space: nowrap;

    &:first-child {
      padding-left: ${theme.spacing.lg};
    }

    &:last-child {
      padding-right: ${theme.spacing.lg};
    }
  `}
`;

export const StyledSortButton = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    padding: 0;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    cursor: pointer;

    svg {
      width: 12px;
      height: 12px;
    }

    &[data-active='true'] {
      color: ${theme.color.text.primary};
    }

    &:hover {
      color: ${theme.color.text.primary};
    }
  `}
  ${focusRing}
`;

export const StyledRow = styled.tr`
  ${({ theme }) => css`
    cursor: pointer;
    transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &:hover,
    &:focus-within {
      background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[50]};
    }

    &[data-selected='true'] {
      background: ${theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold.bgNow};
    }

    /* Gold bar on the left edge of the selected row. */
    &[data-selected='true'] > td:first-child {
      box-shadow: inset ${theme.border.width.md} 0 0 ${theme.color.brand.gold[400]};
    }

    &:last-child > td {
      border-bottom: none;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

export const StyledTd = styled.td`
  ${({ theme }) => css`
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    height: 56px;
    vertical-align: middle;
    border-bottom: ${theme.border.width.xs} solid
      ${theme.isDark
        ? theme.border.color.neutral.light
        : (theme.border.color.neutral.subtle ?? theme.border.color.neutral.light)};

    &:first-child {
      padding-left: ${theme.spacing.lg};
    }

    &:last-child {
      padding-right: ${theme.spacing.lg};
    }

    &[data-col='servicio'] {
      max-width: 220px;
    }
  `}
`;

export const StyledClientCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledClientText = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
`;

/** The row's real trigger: the client name (Enter / Space open the panel). */
export const StyledNameButton = styled.button`
  ${({ theme }) => css`
    max-width: 100%;
    padding: 0;
    border: none;
    background: transparent;
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
  `}
  ${focusRing}
`;

export const StyledEmail = styled.span`
  ${({ theme }) => css`
    max-width: 100%;
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledActionsCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: ${theme.spacing.xs};
    color: ${theme.color.text.secondary};

    > svg {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }
  `}
`;

/** Agendar / Email — visible on row hover or when anything in the row has focus. */
export const StyledRowActions = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    gap: ${theme.spacing.xs};
    opacity: 0;
    transform: translateX(${theme.spacing.xs});
    transition:
      opacity ${theme.transition.duration.fast} ${theme.transition.timing.easeOut},
      transform ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    tr:hover &,
    tr:focus-within & {
      opacity: 1;
      transform: none;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
      transform: none;
    }
  `}
`;
