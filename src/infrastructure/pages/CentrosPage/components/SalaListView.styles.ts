/**
 * SalaListView.styles.ts — sala table (≥ md) and compact cards (< md).
 */

import styled, { css } from 'styled-components';
import { hairline, serifTitle, warmFill } from './centros.shared.styles';

export const StyledListWrapper = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledTable = styled.table`
  ${({ theme }) => css`
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-family: ${theme.typography.font.body};

    caption,
    thead th {
      /* Anchors the visually-hidden header / caption text. */
      position: relative;
    }

    thead th {
      padding: ${theme.spacing.sm} ${theme.spacing.md};
      background: ${warmFill(theme)};
      color: ${theme.color.text.secondary};
      font-size: ${theme.typography.size.xs};
      font-weight: ${theme.typography.weight.semibold};
      letter-spacing: 0.12em;
      text-align: left;
      text-transform: uppercase;
      white-space: nowrap;
    }

    thead th:first-child {
      border-radius: ${theme.border.radius.md} 0 0 ${theme.border.radius.md};
    }

    thead th:last-child {
      border-radius: 0 ${theme.border.radius.md} ${theme.border.radius.md} 0;
    }

    tbody th,
    tbody td {
      padding: ${theme.spacing.sm} ${theme.spacing.md};
      border-bottom: ${theme.border.width.xs} solid ${hairline(theme)};
      font-weight: ${theme.typography.weight.regular};
      text-align: left;
      vertical-align: middle;
    }

    tbody td:last-child {
      text-align: right;
    }
  `}
`;

export const StyledNameCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledNameText = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledRowName = styled.span`
  ${serifTitle}
  font-size: ${({ theme }) => theme.typography.size.md};
`;

export const StyledRowSub = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledCapacity = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.primary};
    white-space: nowrap;

    svg {
      width: 14px;
      height: 14px;
      color: ${theme.color.text.secondary};
    }
  `}
`;

export const StyledTodayCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 160px;
  `}
`;

export const StyledTodayCount = styled.span`
  ${({ theme }) => css`
    flex-shrink: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    font-variant-numeric: tabular-nums;
    color: ${theme.color.text.primary};
  `}
`;

// ── Mobile cards ─────────────────────────────────────────────────────────────

export const StyledMobileList = styled.ul`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;

export const StyledMobileCard = styled.li`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    border: ${theme.border.width.xs} solid ${hairline(theme)};
    border-radius: ${theme.border.radius.xl ?? theme.border.radius.lg};
    background: ${theme.color.background.card};
  `}
`;

export const StyledMobileHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-start;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledMobileToday = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
  `}
`;
