/**
 * WorkScheduleCalendar.redesign.styles.ts — redesign Fase 5 «Terapeutas · Horarios».
 *
 * Toolbar (outside the card), view card, therapist × day Week MATRIX, phone day
 * strip + list, legend, shift detail popover, «Añadir horario» / «Editar turno»
 * modals (bottom sheet ≤ md) and the «¿Mover este turno?» De/A rows.
 *
 * Theme tokens only. `brand` has no dark variant → gated on `theme.isDark`;
 * every focus ring is `intent.focusRing`; borders in dark use
 * `border.color.neutral.medium` (light is invisible on dark cards).
 * Transient props use `$`. Motion: transform/opacity only + reduced-motion.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import { Modal } from '@infra/components/ui/common/Modal';
import {
  blockInk,
  blockInkSoft,
  resolvePaintAccent,
  resolvePaintBg,
  todayDotBg,
  todayDotFg,
} from './WorkScheduleCalendar.styles';
import type { TShiftPaint } from './WorkScheduleCalendar.types';
import { solidPill } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

// ─── Shared helpers ───────────────────────────────────────────────────────────

const hairline = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light;

const focusRing = (theme: DefaultTheme, offset = '2px') => css`
  &:focus-visible {
    outline: ${theme.border.width.sm} ${theme.border.style.solid} ${theme.color.intent.focusRing};
    outline-offset: ${offset};
  }
`;

const eyebrowText = (theme: DefaultTheme) => css`
  font-family: ${theme.typography.font.body};
  font-size: ${theme.typography.size['2xs']};
  font-weight: ${theme.typography.weight.bold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
`;

const goldInk = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700];

/** Matrix geometry: first column + 7 day columns (min widths, tokens only). */
const firstColWidth = (theme: DefaultTheme): string =>
  `calc(${theme.spacing['6xl']} + ${theme.spacing.lg})`;
const dayColMin = (theme: DefaultTheme): string =>
  `calc(${theme.spacing['4xl']} + ${theme.spacing.lg})`;

// ─── Toolbar ──────────────────────────────────────────────────────────────────

export const StyledToolbar = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.sm} ${theme.spacing.md};
  `}
`;

export const StyledToolbarNav = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    flex: 1 1 auto;
    min-width: 0;
  `}
`;

export const StyledRoundNavBtn = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: calc(${theme.spacing.xl} + ${theme.spacing.xs});
    height: calc(${theme.spacing.xl} + ${theme.spacing.xs});
    padding: 0;
    border: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.card};
    color: ${theme.color.text.primary};
    cursor: pointer;
    transition: opacity ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    svg {
      width: ${theme.typography.size.md};
      height: ${theme.typography.size.md};
    }

    @media (hover: hover) {
      &:hover {
        opacity: 0.8;
      }
    }

    ${focusRing(theme)}

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

export const StyledRangeTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0 0 0 ${theme.spacing.xs};
    min-width: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['2xl']};
    }
  `}
`;

export const StyledToolbarActions = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    flex-wrap: wrap;
  `}
`;

/** Phones: the segmented control takes its own full-width row. */
export const StyledSegmentRow = styled.div`
  ${({ theme }) => css`
    display: flex;

    @media not all and (min-width: ${theme.breakpoint.md}) {
      order: 3;
      flex-basis: 100%;

      & > * {
        flex: 1;
      }
    }
  `}
`;

/** The toolbar «Añadir horario» is replaced by a full-width bottom bar on phones. */
export const StyledToolbarAdd = styled.div`
  ${({ theme }) => css`
    display: none;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
    }
  `}
`;

/** «Añadir horario» — same dark pill as the page-header primary actions. */
export const StyledAddPillBtn = styled.button`
  ${solidPill}
`;

export const StyledMobileAddBar = styled.div`
  ${({ theme }) => css`
    display: flex;

    & > * {
      flex: 1;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      display: none;
    }
  `}
`;

// ─── Segmented control (toolbar views + modal «Tipo de horario») ─────────────

export const StyledSegment = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xxs};
    padding: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.neutral};
  `}
`;

export const StyledSegmentBtn = styled.button<{ $active: boolean }>`
  ${({ theme, $active }) => css`
    flex: 1;
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    border: none;
    border-radius: ${theme.border.radius.full};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${$active ? theme.typography.weight.semibold : theme.typography.weight.medium};
    white-space: nowrap;
    cursor: pointer;
    background: ${$active ? todayDotBg(theme) : 'transparent'};
    color: ${$active ? todayDotFg(theme) : theme.color.text.primary};
    transition: opacity ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    @media (hover: hover) {
      &:hover {
        opacity: ${$active ? 1 : 0.75};
      }
    }

    ${focusRing(theme)}

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

// ─── View card ────────────────────────────────────────────────────────────────

export const StyledViewCard = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    min-width: 0;
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    border-radius: ${theme.border.radius.xl};
    overflow: hidden;
  `}
`;

// ─── Week matrix ──────────────────────────────────────────────────────────────

export const StyledMatrixScroll = styled.div`
  ${({ theme }) => css`
    overflow-x: auto;
    min-width: 0;
    scrollbar-width: thin;
    scrollbar-color: ${theme.color.scrollbar.scrollbarThumb} transparent;

    ${focusRing(theme, '-2px')}
  `}
`;

export const StyledMatrixTable = styled.table`
  ${({ theme }) => css`
    width: 100%;
    min-width: calc(${firstColWidth(theme)} + 7 * ${dayColMin(theme)});
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 0;
    font-family: ${theme.typography.font.body};
  `}
`;

export const StyledFirstCol = styled.col`
  ${({ theme }) => css`
    width: ${firstColWidth(theme)};
  `}
`;

export const StyledCornerHead = styled.th`
  ${({ theme }) => css`
    ${eyebrowText(theme)};
    padding: ${theme.spacing.md};
    text-align: left;
    color: ${theme.color.text.secondary};
    border-bottom: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    border-right: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
  `}
`;

export const StyledDayHead = styled.th<{ $isToday: boolean }>`
  ${({ theme, $isToday }) => css`
    padding: 0;
    border-bottom: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    border-right: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    background: ${$isToday
      ? theme.isDark
        ? theme.color.background.elevated
        : theme.color.brand.gold.bgNow
      : 'transparent'};

    &:last-child {
      border-right: none;
    }
  `}
`;

export const StyledDayHeadBtn = styled.button`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${theme.spacing.xxs};
    width: 100%;
    padding: ${theme.spacing.sm} ${theme.spacing.xs};
    border: none;
    background: transparent;
    cursor: pointer;
    color: ${theme.color.text.primary};

    ${focusRing(theme, '-2px')}
  `}
`;

export const StyledDayHeadLabel = styled.span`
  ${({ theme }) => css`
    ${eyebrowText(theme)};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledDayHeadNumber = styled.span<{ $isToday: boolean }>`
  ${({ theme, $isToday }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: calc(${theme.spacing.lg} + ${theme.spacing.xs});
    height: calc(${theme.spacing.lg} + ${theme.spacing.xs});
    border-radius: ${theme.border.radius.full};
    font-size: ${theme.typography.size.md};
    font-weight: ${$isToday ? theme.typography.weight.bold : theme.typography.weight.medium};
    background: ${$isToday ? todayDotBg(theme) : 'transparent'};
    color: ${$isToday ? todayDotFg(theme) : theme.color.text.primary};
  `}
`;

export const StyledRowHead = styled.th`
  ${({ theme }) => css`
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    text-align: left;
    font-weight: ${theme.typography.weight.regular};
    vertical-align: middle;
    border-bottom: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    border-right: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
  `}
`;

export const StyledEmployeeHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

export const StyledToneAvatar = styled.span<{ $tone: TShiftPaint; $size?: 'sm' | 'md' }>`
  ${({ theme, $tone, $size = 'md' }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: ${$size === 'sm' ? theme.spacing.lg : theme.spacing.xl};
    height: ${$size === 'sm' ? theme.spacing.lg : theme.spacing.xl};
    border-radius: ${theme.border.radius.full};
    font-family: ${theme.typography.font.body};
    font-size: ${$size === 'sm' ? theme.typography.size['2xs'] : theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    background: ${resolvePaintBg($tone, theme)};
    color: ${theme.isDark ? theme.color.text.primary : resolvePaintAccent($tone, theme)};
  `}
`;

export const StyledEmployeeText = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledEmployeeName = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledEmployeeMeta = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledMatrixCell = styled.td<{
  $isToday: boolean;
  $isDragOver: boolean;
  $isValidDrop: boolean;
}>`
  ${({ theme, $isToday, $isDragOver, $isValidDrop }) => css`
    position: relative;
    padding: ${theme.spacing.xs};
    vertical-align: top;
    border-bottom: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    background: ${$isToday
      ? theme.isDark
        ? theme.color.background.elevated
        : theme.color.brand.gold.bgNow
      : 'transparent'};

    ${$isDragOver &&
    css`
      background: ${$isValidDrop ? theme.color.overlay.primary : theme.color.intent.errorZone};
      outline: ${theme.border.width.sm} dashed
        ${$isValidDrop ? theme.color.intent.focusRing : theme.color.text.error};
      outline-offset: -${theme.spacing.xxs};
    `}
  `}
`;

export const StyledCellStack = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-height: calc(${theme.spacing['2xl']} + ${theme.spacing.xs});
  `}
`;

export const StyledMatrixShift = styled.button<{
  $paint: TShiftPaint;
  $isDragging: boolean;
  $readOnly: boolean;
  $isSelected: boolean;
}>`
  ${({ theme, $paint, $isDragging, $readOnly, $isSelected }) => css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: ${theme.spacing.xxs};
    width: 100%;
    min-width: 0;
    padding: ${theme.spacing.sm} ${theme.spacing.sm};
    border: none;
    border-left: ${theme.spacing.xxs} ${theme.border.style.solid}
      ${resolvePaintAccent($paint, theme)};
    border-radius: ${theme.border.radius.md};
    background: ${resolvePaintBg($paint, theme)};
    text-align: left;
    font-family: ${theme.typography.font.body};
    cursor: ${$readOnly ? 'pointer' : 'grab'};
    opacity: ${$isDragging ? 0.4 : 1};
    box-shadow: ${$isSelected ? `0 0 0 ${theme.border.width.sm} ${todayDotBg(theme)}` : 'none'};
    transition: opacity ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    @media (hover: hover) {
      &:hover {
        box-shadow: 0 0 0 ${theme.border.width.sm} ${theme.color.intent.focusRing};
      }
    }

    ${focusRing(theme, '1px')}

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

export const StyledShiftTime = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${blockInk(theme)};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  `}
`;

export const StyledShiftSub = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    max-width: 100%;
    font-size: ${theme.typography.size.xs};
    color: ${blockInkSoft(theme)};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    svg {
      flex-shrink: 0;
      width: ${theme.typography.size.xs};
      height: ${theme.typography.size.xs};
    }
  `}
`;

export const StyledEmptyWeekCell = styled.td`
  ${({ theme }) => css`
    padding: ${theme.spacing.xs};
    border-bottom: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
  `}
`;

export const StyledEmptyWeek = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.md};
    min-height: calc(${theme.spacing['2xl']} + ${theme.spacing.xs});
    padding: 0 ${theme.spacing.md};
    border: ${theme.border.width.xs} ${theme.border.style.solid}
      ${theme.border.color.neutral.medium};
    border-radius: ${theme.border.radius.md};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.background.light};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

/** Text-style «+ Añadir turno» (empty row, empty phone row is a pill). */
export const StyledAddInlineBtn = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    padding: ${theme.spacing.xs} ${theme.spacing.sm};
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    cursor: pointer;

    svg {
      width: ${theme.typography.size.sm};
      height: ${theme.typography.size.sm};
    }

    @media (hover: hover) {
      &:hover {
        background: ${theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
      }
    }

    ${focusRing(theme)}
  `}
`;

export const StyledTotalHead = styled.th`
  ${({ theme }) => css`
    padding: ${theme.spacing.md};
    text-align: left;
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    border-right: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
  `}
`;

export const StyledTotalCell = styled.td`
  ${({ theme }) => css`
    padding: ${theme.spacing.md} ${theme.spacing.xs};
    text-align: center;
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

// ─── Legend ───────────────────────────────────────────────────────────────────

export const StyledLegend = styled.p`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    margin: 0;
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};

    svg {
      width: ${theme.typography.size.sm};
      height: ${theme.typography.size.sm};
    }
  `}
`;

export const StyledViewEmpty = styled.p`
  ${({ theme }) => css`
    margin: 0;
    padding: ${theme.spacing.xl} ${theme.spacing.md};
    text-align: center;
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

// ─── Phone day strip + list ───────────────────────────────────────────────────

export const StyledDayStrip = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: ${theme.spacing.xs};
  `}
`;

export const StyledDayChip = styled.button<{ $selected: boolean }>`
  ${({ theme, $selected }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${theme.spacing.xxs};
    padding: ${theme.spacing.sm} 0;
    border: ${theme.border.width.xs} ${theme.border.style.solid}
      ${$selected ? todayDotBg(theme) : hairline(theme)};
    border-radius: ${theme.border.radius.lg};
    background: ${$selected
      ? todayDotBg(theme)
      : theme.isDark
        ? theme.color.background.elevated
        : theme.color.background.card};
    color: ${$selected ? todayDotFg(theme) : theme.color.text.primary};
    cursor: pointer;
    font-family: ${theme.typography.font.body};

    ${focusRing(theme)}
  `}
`;

export const StyledDayChipLabel = styled.span<{ $selected: boolean }>`
  ${({ theme, $selected }) => css`
    ${eyebrowText(theme)};
    letter-spacing: 0.06em;
    color: ${$selected
      ? theme.isDark
        ? theme.color.brand.jungle[700]
        : theme.color.brand.gold[300]
      : theme.color.text.secondary};
  `}
`;

export const StyledDayChipNumber = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.typography.size.lg};
    font-weight: ${theme.typography.weight.semibold};
  `}
`;

export const StyledPhoneList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const StyledPhoneRow = styled.li`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md};

    & + & {
      border-top: ${theme.border.width.xs} ${theme.border.style.solid} ${hairline(theme)};
    }
  `}
`;

export const StyledPhoneShifts = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: ${theme.spacing.xs};
    flex-shrink: 0;
  `}
`;

export const StyledShiftPill = styled.button<{ $paint: TShiftPaint; $isSelected: boolean }>`
  ${({ theme, $paint, $isSelected }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    border: none;
    border-radius: ${theme.border.radius.lg};
    background: ${resolvePaintBg($paint, theme)};
    color: ${blockInk(theme)};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
    cursor: pointer;
    box-shadow: ${$isSelected ? `0 0 0 ${theme.border.width.sm} ${todayDotBg(theme)}` : 'none'};

    svg {
      width: ${theme.typography.size.sm};
      height: ${theme.typography.size.sm};
      color: ${theme.isDark ? theme.color.text.secondary : resolvePaintAccent($paint, theme)};
    }

    ${focusRing(theme)}
  `}
`;

export const StyledAddPill = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    border: ${theme.border.width.xs} ${theme.border.style.solid}
      ${theme.border.color.neutral.medium};
    border-radius: ${theme.border.radius.lg};
    background: transparent;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    cursor: pointer;

    svg {
      width: ${theme.typography.size.sm};
      height: ${theme.typography.size.sm};
    }

    ${focusRing(theme)}
  `}
`;

export const StyledNoShift = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

// ─── Shift detail popover ─────────────────────────────────────────────────────

export const StyledDetail = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md};
    font-family: ${theme.typography.font.body};
  `}
`;

export const StyledDetailHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
  `}
`;

export const StyledDetailEyebrow = styled.p`
  ${({ theme }) => css`
    ${eyebrowText(theme)};
    margin: 0;
    color: ${theme.isDark ? theme.color.text.secondary : theme.color.brand.jungle[700]};
  `}
`;

export const StyledDetailTitle = styled.p`
  ${({ theme }) => css`
    margin: ${theme.spacing.xxs} 0 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledDetailRows = styled.dl`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto 1fr;
    gap: ${theme.spacing.xs} ${theme.spacing.md};
    margin: 0;
    font-size: ${theme.typography.size.sm};

    dt {
      color: ${theme.color.text.secondary};
    }

    dd {
      margin: 0;
      text-align: right;
      font-weight: ${theme.typography.weight.medium};
      color: ${theme.color.text.primary};
      overflow-wrap: anywhere;
    }
  `}
`;

export const StyledDetailBadge = styled.p`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    margin: 0;
    padding: ${theme.spacing.xs} ${theme.spacing.sm};
    border-radius: ${theme.border.radius.md};
    background: ${theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};

    svg {
      width: ${theme.typography.size.xs};
      height: ${theme.typography.size.xs};
    }
  `}
`;

export const StyledRoundClose = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: ${theme.spacing.xl};
    height: ${theme.spacing.xl};
    padding: 0;
    border: none;
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
    color: ${theme.color.text.primary};
    cursor: pointer;

    svg {
      width: ${theme.typography.size.sm};
      height: ${theme.typography.size.sm};
    }

    @media (hover: hover) {
      &:hover:not(:disabled) {
        opacity: 0.8;
      }
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    ${focusRing(theme)}
  `}
`;

// ─── Shift modals ─────────────────────────────────────────────────────────────

/** Re-skins the common Modal: elevated card, 2xl radius; bottom sheet ≤ md. */
export const StyledShiftModal = styled(Modal)`
  background: ${({ theme }) => theme.color.background.elevated};
  border-radius: ${({ theme }) => theme.border.radius['2xl']};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    inset: auto 0 0 0;
    height: auto;
    max-height: 92dvh;
    border-radius: ${({ theme }) => theme.border.radius['2xl']}
      ${({ theme }) => theme.border.radius['2xl']} 0 0;
  }
`;

export const StyledSheetGrabber = styled.span`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: block;
    align-self: center;
    width: ${({ theme }) => theme.spacing.xl};
    height: ${({ theme }) => theme.spacing.xs};
    margin: 0 auto ${({ theme }) => theme.spacing.sm};
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ theme }) => theme.border.color.neutral.medium};
  }
`;

export const StyledModalHeadRow = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-start;
    gap: ${theme.spacing.md};
  `}
`;

export const StyledModalIcon = styled.span<{ $accent: boolean }>`
  ${({ theme, $accent }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: ${theme.spacing['2xl']};
    height: ${theme.spacing['2xl']};
    border-radius: ${theme.border.radius.lg};
    background: ${$accent
      ? theme.color.brand.gold.bgHero
      : theme.isDark
        ? theme.color.background.dark
        : theme.color.background.neutral};
    color: ${goldInk(theme)};

    svg {
      width: ${theme.typography.size.lg};
      height: ${theme.typography.size.lg};
    }
  `}
`;

export const StyledModalHeadMain = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    flex: 1;
    min-width: 0;
  `}
`;

export const StyledModalEyebrow = styled.p`
  ${({ theme }) => css`
    ${eyebrowText(theme)};
    margin: 0;
    color: ${goldInk(theme)};
  `}
`;

export const StyledModalTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.15;
    color: ${theme.color.text.primary};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['3xl']};
    }
  `}
`;

export const StyledModalSubtitle = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledForm = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    font-family: ${theme.typography.font.body};
  `}
`;

export const StyledField = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledFieldRow = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: ${theme.spacing.md};
  `}
`;

export const StyledFieldLabel = styled.label`
  ${({ theme }) => css`
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.primary};
  `}
`;

/** Wraps a control with a leading glyph (calendar / clock / avatar). */
export const StyledControl = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    align-items: center;

    & > [data-lead] {
      position: absolute;
      left: ${theme.spacing.md};
      display: inline-flex;
      pointer-events: none;
      color: ${theme.color.text.secondary};

      svg {
        width: ${theme.typography.size.md};
        height: ${theme.typography.size.md};
      }
    }
  `}
`;

const controlBase = (theme: DefaultTheme, hasLead: boolean) => css`
  width: 100%;
  min-height: calc(${theme.spacing['2xl']} - ${theme.spacing.xs});
  padding: ${theme.spacing.sm} ${theme.spacing.md};
  padding-left: ${hasLead
    ? `calc(${theme.spacing.md} * 2 + ${theme.spacing.sm})`
    : theme.spacing.md};
  border: ${theme.border.width.xs} ${theme.border.style.solid} ${theme.border.color.neutral.medium};
  border-radius: ${theme.border.radius.lg};
  background: ${theme.isDark ? theme.color.background.dark : theme.color.background.card};
  color: ${theme.color.text.primary};
  font-family: ${theme.typography.font.body};
  font-size: ${theme.typography.size.sm};
  color-scheme: ${theme.isDark ? 'dark' : 'light'};

  &::placeholder {
    color: ${theme.color.text.muted};
  }

  &:focus-visible {
    outline: ${theme.border.width.sm} ${theme.border.style.solid} ${theme.color.intent.focusRing};
    outline-offset: 1px;
  }
`;

export const StyledInput = styled.input<{ $hasLead?: boolean }>`
  ${({ theme, $hasLead = false }) => controlBase(theme, $hasLead)}
`;

export const StyledSelect = styled.select<{ $hasLead?: boolean }>`
  ${({ theme, $hasLead = false }) => controlBase(theme, $hasLead)}
  cursor: pointer;
`;

export const StyledTextarea = styled.textarea`
  ${({ theme }) => css`
    ${controlBase(theme, false)};
    min-height: calc(${theme.spacing['3xl']} + ${theme.spacing.xs});
    resize: vertical;
  `}
`;

export const StyledDuration = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.isDark ? theme.color.intent.success : theme.color.brand.jungle[700]};
  `}
`;

export const StyledColorChips = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: ${theme.spacing.sm};

    @media (max-width: ${theme.breakpoint.sm}) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  `}
`;

export const StyledColorChip = styled.button<{ $paint: TShiftPaint; $selected: boolean }>`
  ${({ theme, $paint, $selected }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    min-width: 0;
    padding: ${theme.spacing.sm};
    border: ${$selected ? theme.border.width.sm : theme.border.width.xs} ${theme.border.style.solid}
      ${$selected ? todayDotBg(theme) : theme.border.color.neutral.medium};
    border-radius: ${theme.border.radius.md};
    background: ${theme.isDark ? theme.color.background.dark : theme.color.background.card};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${$selected ? theme.typography.weight.semibold : theme.typography.weight.regular};
    color: ${theme.color.text.primary};
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    &::before {
      content: '';
      flex-shrink: 0;
      width: ${theme.spacing.sm};
      height: ${theme.spacing.sm};
      border-radius: ${theme.border.radius.full};
      background: ${resolvePaintAccent($paint, theme)};
    }

    ${focusRing(theme)}
  `}
`;

export const StyledInlineAlert = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: flex-start;
    gap: ${theme.spacing.sm};
    padding: ${theme.spacing.md};
    border: ${theme.border.width.xs} ${theme.border.style.solid} ${theme.color.intent.errorSubtle};
    border-radius: ${theme.border.radius.lg};
    background: ${theme.color.intent.errorZone};
    color: ${theme.color.text.error};
    font-size: ${theme.typography.size.sm};

    & > svg {
      flex-shrink: 0;
      width: ${theme.typography.size.md};
      height: ${theme.typography.size.md};
    }
  `}
`;

export const StyledInlineAlertText = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    flex: 1;
    min-width: 0;

    strong {
      font-weight: ${theme.typography.weight.semibold};
    }
  `}
`;

export const StyledAlertDismiss = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    flex-shrink: 0;
    padding: ${theme.spacing.xxs};
    border: none;
    border-radius: ${theme.border.radius.sm};
    background: transparent;
    color: inherit;
    cursor: pointer;

    svg {
      width: ${theme.typography.size.sm};
      height: ${theme.typography.size.sm};
    }

    ${focusRing(theme)}
  `}
`;

export const StyledFooterSplit = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    width: 100%;
    flex-wrap: wrap;
  `}
`;

export const StyledFooterGroup = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    margin-left: auto;
  `}
`;

// ─── «¿Mover este turno?» De / A rows ────────────────────────────────────────

export const StyledMoveRows = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    margin-bottom: ${theme.spacing.md};
  `}
`;

export const StyledMoveRow = styled.div<{ $to: boolean }>`
  ${({ theme, $to }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.md};
    padding: ${theme.spacing.md};
    border: ${theme.border.width.xs} ${theme.border.style.solid}
      ${$to ? theme.color.brand.gold.border : 'transparent'};
    border-radius: ${theme.border.radius.lg};
    background: ${$to
      ? theme.color.brand.gold.bg
      : theme.isDark
        ? theme.color.background.dark
        : theme.color.background.neutral};
    font-size: ${theme.typography.size.sm};
  `}
`;

export const StyledMoveLabel = styled.span`
  ${({ theme }) => css`
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledMoveValue = styled.span<{ $to: boolean }>`
  ${({ theme, $to }) => css`
    font-weight: ${theme.typography.weight.semibold};
    text-align: right;
    color: ${$to ? goldInk(theme) : theme.color.text.primary};
  `}
`;

export const StyledMoveBadge = styled.span`
  ${({ theme }) => css`
    align-self: flex-start;
    padding: ${theme.spacing.xxs} ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${theme.color.intent.warningZone};
    color: ${theme.color.text.primary};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
  `}
`;
