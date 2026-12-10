import styled, { css } from 'styled-components';

export const StyledCalHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    margin-bottom: ${theme.spacing.md};
  `}
`;

export const StyledCalTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: ${theme.typography.type.largeTitle.lineHeight.xs};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledCalNav = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    gap: ${theme.spacing.sm};
  `}
`;

export const StyledCalNavButton = styled.button`
  ${({ theme }) => css`
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.neutral : theme.color.neutralWarm[100]};
    color: ${theme.color.text.primary};
    cursor: pointer;

    svg {
      width: 14px;
      height: 14px;
    }

    &:hover {
      background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  `}
`;

export const StyledCalTable = styled.table`
  ${({ theme }) => css`
    width: 100%;
    border-collapse: separate;
    border-spacing: 0 ${theme.spacing.xxs};
    table-layout: fixed;
  `}
`;

export const StyledCalWeekday = styled.th`
  ${({ theme }) => css`
    padding-bottom: ${theme.spacing.sm};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.muted};
    text-align: center;
  `}
`;

/** Active week (Día / Semana) is shown as a soft band across the row. */
export const StyledCalRow = styled.tr<{ readonly $highlight: boolean }>`
  ${({ theme, $highlight }) => css`
    td {
      background: ${$highlight
        ? theme.isDark
          ? theme.color.background.neutral
          : theme.color.neutralWarm[100]
        : 'transparent'};
    }

    td:first-child {
      border-radius: ${theme.border.radius.full} 0 0 ${theme.border.radius.full};
    }

    td:last-child {
      border-radius: 0 ${theme.border.radius.full} ${theme.border.radius.full} 0;
    }
  `}
`;

export const StyledCalCell = styled.td`
  padding: 0;
  text-align: center;
`;

export const StyledCalDay = styled.button<{
  readonly $outside: boolean;
  readonly $active: boolean;
  readonly $today: boolean;
}>`
  ${({ theme, $outside, $active, $today }) => {
    const { color, isDark } = theme;
    const fg = $active
      ? isDark
        ? color.brand.ink[900]
        : color.brand.gold[300]
      : $outside
        ? color.text.muted
        : color.text.primary;
    return css`
      position: relative;
      display: inline-grid;
      place-items: center;
      width: 36px;
      height: 36px;
      margin: ${theme.spacing.xxs} 0 ${theme.spacing.xs};
      border: none;
      border-radius: ${theme.border.radius.full};
      background: ${$active
        ? isDark
          ? color.brand.gold[400]
          : color.brand.ink[900]
        : 'transparent'};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      font-weight: ${$active || $today
        ? theme.typography.weight.bold
        : theme.typography.weight.medium};
      text-decoration: ${$today && !$active ? 'underline' : 'none'};
      text-underline-offset: 3px;
      cursor: pointer;

      &:hover {
        background: ${$active
          ? isDark
            ? color.brand.gold[300]
            : color.brand.jungle[700]
          : isDark
            ? color.background.elevated
            : color.neutralWarm[200]};
      }

      &:focus-visible {
        outline: 2px solid ${color.intent.focusRing};
        outline-offset: 2px;
      }
    `;
  }}
`;

/** «Has citas» dot under the day number. */
export const StyledCalDot = styled.span<{ readonly $outside: boolean }>`
  ${({ theme, $outside }) => css`
    position: absolute;
    left: 50%;
    bottom: calc(-1 * ${theme.spacing.xs});
    width: 4px;
    height: 4px;
    margin-left: -2px;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.clay[500]};
    opacity: ${$outside ? 0.5 : 1};
  `}
`;
