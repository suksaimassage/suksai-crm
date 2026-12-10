/**
 * ProximosDiasPanel.styles.ts
 *
 *   [LUN|7]  10:00 – 11:00 · Pablo Demo
 *            Masaje Tailandés Tradicional [· Sala Loto on mobile]
 *
 * Stacked on mobile, three columns from md.
 */

import styled, { css } from 'styled-components';

export const StyledUpcomingList = styled.ul`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};
    margin: 0;
    padding: 0;
    list-style: none;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  `}
`;

export const StyledUpcomingItem = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: ${theme.spacing.md};
  `}
`;

export const StyledDayBadge = styled.span`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: ${theme.border.radius.md};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
    color: ${theme.color.text.primary};
    line-height: 1;

    > span:first-child {
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size['2xs']};
      font-weight: ${theme.typography.weight.bold};
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: ${theme.color.text.muted};
    }

    > span:last-child {
      margin-top: ${theme.spacing.xxs};
      font-family: ${theme.typography.font.display};
      font-size: ${theme.typography.size.lg};
    }
  `}
`;

export const StyledUpcomingInfo = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledUpcomingTitle = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledUpcomingMeta = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    [data-upcoming-sala] {
      display: inline;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      [data-upcoming-sala] {
        display: none;
      }
    }
  `}
`;
