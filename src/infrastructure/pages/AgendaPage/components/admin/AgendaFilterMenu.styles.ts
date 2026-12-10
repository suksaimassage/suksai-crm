import styled from 'styled-components';
import type { TEstadoCita } from '@domain/types';
import { estadoDotColor } from '../shared/agendaEstado';

/**
 * AgendaFilterMenu.styles — redesign Fase 2 (`menus-filtros.png`): gold pill
 * chip, eyebrow title, rows with a soft selected tint, right-aligned counters
 * and a "N de M seleccionados · Limpiar" footer. Only theme tokens; `brand` has
 * no dark variant so light-only brand tints are gated on `theme.isDark`.
 * `StyledOptionDot` is also consumed by AgendaFiltersSheet — keep its contract.
 */

/**
 * Chip trigger — the selected value is part of the label; chevron flips when open.
 * Compact (xs text, 12 px inline padding) so the whole studio toolbar fits one
 * row at 1440 px and «Centro» + «Filtros» share a row on mobile. It may shrink
 * (`min-width: 0`): the selected value then truncates with an ellipsis.
 */
export const StyledFilterChip = styled.button<{ $active: boolean; $open: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
  max-width: 100%;
  min-height: 36px;
  padding: ${({ theme }) => theme.spacing.xs}
    calc(${({ theme }) => theme.spacing.sm} + ${({ theme }) => theme.spacing.xs});
  border-radius: ${({ theme }) => theme.border.radius.full};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ $active, $open, theme }) =>
      $active || $open ? theme.color.brand.gold[300] : theme.border.color.neutral.light};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color 150ms ${({ theme }) => theme.transition.timing.easeOut},
    background 150ms ${({ theme }) => theme.transition.timing.easeOut};
  background: ${({ $active, $open, theme }) =>
    $active || $open
      ? theme.isDark
        ? theme.color.brand.gold.bgHero
        : theme.color.brand.gold[50]
      : theme.color.background.card};
  color: ${({ $active, theme }) =>
    theme.isDark
      ? $active
        ? theme.color.brand.gold[300]
        : theme.color.text.secondary
      : $active
        ? theme.color.brand.gold[700]
        : theme.color.brand.ink[700]};

  @media (hover: hover) {
    &:hover {
      border-color: ${({ theme }) => theme.color.brand.gold[300]};
    }
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }

  svg {
    width: ${({ theme }) => theme.typography.size.sm};
    height: ${({ theme }) => theme.typography.size.sm};
    flex-shrink: 0;
    transition: transform 150ms ${({ theme }) => theme.transition.timing.easeOut};
    transform: ${({ $open }) => ($open ? 'rotate(180deg)' : 'rotate(0deg)')};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    svg {
      transition: none;
    }
  }
`;

export const StyledChipValue = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
`;

/** Eyebrow heading ("FILTRAR POR TERAPEUTA") — names the option group. */
export const StyledMenuTitle = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.sm}
    ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledMenuList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  max-height: ${({ theme }) => theme.spacing['8xl']};
  overflow-y: auto;
`;

export const StyledMenuOption = styled.div<{ $selected: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: ${({ theme }) => theme.spacing['2xl']};
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.md};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.primary};
  background: ${({ $selected, theme }) =>
    $selected
      ? theme.isDark
        ? theme.color.brand.gold.bg
        : theme.color.brand.gold[50]
      : 'transparent'};

  @media (hover: hover) {
    &:hover {
      background: ${({ theme }) =>
        theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
    }
  }

  &:focus-within {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }

  /* The Radio/Checkbox's own <label> IS the clickable row (native label→input
     association — clicking the text toggles the input in one native step). */
  & > label {
    flex: 1;
    min-width: 0;
  }

  input {
    flex-shrink: 0;
  }
`;

export const StyledOptionDot = styled.span<{ $estado: TEstadoCita }>`
  width: ${({ theme }) => theme.spacing.sm};
  height: ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  flex-shrink: 0;
  background: ${({ $estado, theme }) => estadoDotColor($estado, theme)};
`;

/** Therapist initials avatar (dark disc, light text — identical in both themes). */
export const StyledOptionInitials = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: ${({ theme }) => theme.spacing.lg};
  height: ${({ theme }) => theme.spacing.lg};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) => theme.color.brand.ink[900]};
  color: ${({ theme }) => theme.color.brand.shell.text};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
`;

/** Right-aligned counter ("2 citas"). */
export const StyledOptionMeta = styled.span`
  flex-shrink: 0;
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

export const StyledMenuFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.sm} 0;
  border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};
`;

export const StyledMenuFooterNote = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

export const StyledClearButton = styled.button`
  background: none;
  border: none;
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  cursor: pointer;
  border-radius: ${({ theme }) => theme.border.radius.sm};

  @media (hover: hover) {
    &:hover {
      text-decoration: underline;
    }
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

export const StyledMenuEmpty = styled.p`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.muted};
  text-align: center;
  padding: ${({ theme }) => theme.spacing.md} 0;
  margin: 0;
`;
