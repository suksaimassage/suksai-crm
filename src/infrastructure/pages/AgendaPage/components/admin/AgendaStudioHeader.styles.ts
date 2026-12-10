/**
 * AgendaStudioHeader.styles.ts
 *
 *   ≥ xl   [eyebrow / title]          [chips …] [Nueva cita]
 *   md–xl  [eyebrow / title]                    [Nueva cita]
 *          [chips …]
 *   < md   eyebrow / title / summary line / [ Nueva cita (full width) ]
 */

import styled, { css } from 'styled-components';
import { below } from '@infra/styles/media';

export const StyledStudioHeader = styled.header`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'title'
      'summary'
      'action';
    row-gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'title action'
        'chips chips';
      align-items: end;
      column-gap: ${theme.spacing.lg};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: minmax(0, 1fr) auto auto;
      grid-template-areas: 'title chips action';
      column-gap: ${theme.spacing.md};
    }
  `}
`;

export const StyledTitleBlock = styled.div`
  ${({ theme }) => css`
    grid-area: title;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledEyebrow = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${theme.isDark ? theme.color.text.secondary : theme.color.brand.jungle[700]};
  `}
`;

export const StyledTitle = styled.h1`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['3xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: ${theme.typography.type.largeTitle.lineHeight.xs};
    color: ${theme.color.text.primary};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['4xl']};
    }
  `}
`;

/*
 * Chips ↔ summary switch is written desktop-first (hidden with `below.md`), so
 * an environment that ignores media queries (jsdom) sees the chips.
 */

/** One-line summary — mobile only (replaces the chips). */
export const StyledSummary = styled.p`
  ${({ theme }) => css`
    grid-area: summary;
    display: none;
    margin: 0;
    margin-top: calc(-1 * ${theme.spacing.sm});
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.muted};

    ${below.md} {
      display: block;
    }
  `}
`;

export const StyledChipList = styled.ul`
  ${({ theme }) => css`
    grid-area: chips;
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
    gap: ${theme.spacing.sm};
    flex-wrap: wrap;

    ${below.md} {
      display: none;
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      flex-wrap: nowrap;
    }
  `}
`;

export type TStudioChipTone = 'neutral' | 'warning';

export const StyledChip = styled.li<{ readonly $tone: TStudioChipTone }>`
  ${({ theme, $tone }) => {
    const { color, isDark } = theme;
    const warning = $tone === 'warning';
    const bg = warning
      ? isDark
        ? color.brand.gold.bg
        : color.brand.gold[50]
      : color.background.card;
    const borderColor = warning
      ? isDark
        ? color.brand.gold.border
        : color.brand.gold[300]
      : theme.border.color.neutral.light;
    const fg = warning
      ? isDark
        ? color.brand.gold[300]
        : color.brand.gold[700]
      : color.text.secondary;
    return css`
      display: inline-flex;
      align-items: baseline;
      gap: ${theme.spacing.sm};
      min-height: 40px;
      padding: ${theme.spacing.sm} ${theme.spacing.md};
      border-radius: ${theme.border.radius.full};
      border: ${theme.border.width.xs} solid ${borderColor};
      background: ${bg};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.xs};
      white-space: nowrap;
    `;
  }}
`;

export const StyledChipValue = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1;
    color: ${theme.color.text.primary};
  `}
`;

export const StyledAction = styled.div`
  ${({ theme }) => css`
    grid-area: action;
    display: flex;

    @media (min-width: ${theme.breakpoint.md}) {
      justify-self: end;
    }
  `}
`;

export const StyledNewButton = styled.button`
  ${({ theme }) => {
    const { color, isDark } = theme;
    return css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: ${theme.spacing.sm};
      width: 100%;
      min-height: 44px;
      padding: 0 ${theme.spacing.lg};
      border: none;
      border-radius: ${theme.border.radius.full};
      background: ${isDark ? color.brand.gold[400] : color.brand.ink[900]};
      color: ${isDark ? color.brand.ink[900] : color.brand.shell.text};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      font-weight: ${theme.typography.weight.semibold};
      white-space: nowrap;
      cursor: pointer;
      transition: background ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

      svg {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
      }

      &:hover:not(:disabled) {
        background: ${isDark ? color.brand.gold[300] : color.brand.jungle[700]};
      }

      &:focus-visible {
        outline: 2px solid ${color.intent.focusRing};
        outline-offset: 2px;
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      @media (min-width: ${theme.breakpoint.md}) {
        width: auto;
      }

      @media (prefers-reduced-motion: reduce) {
        transition: none;
      }
    `;
  }}
`;
