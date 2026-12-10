import styled from 'styled-components';
import type { TAgendaTherapistColor } from '@domain/types';

/**
 * CalendarWeekStrip.styles — week band of the AgendaCalendarOverlay (redesign
 * Fase 2). Seven equal day cards (`repeat(7, minmax(0, 1fr))` keeps a dense
 * count from stretching a track). The selected day inverts to the dark jungle
 * surface with a gold weekday label (in dark mode, where jungle would vanish
 * into the page, it becomes a gold-tinted card instead). Occupancy segments use
 * the therapist accent slots; the focus ring is always `intent.focusRing`.
 * Compact card (Penpot "Overlay Nueva cita - Escritorio"): the day number sits
 * on the left spanning both rows, weekday + count on top and the occupancy bar
 * below — placed with grid areas, so the DOM (and reading) order is unchanged.
 */

export const StyledWeekStrip = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledWeekDayButton = styled.button<{
  $isSelected: boolean;
  $isToday: boolean;
  $isDayOff: boolean;
  $empty: boolean;
}>`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-areas:
    'num top'
    'num bar';
  align-items: center;
  column-gap: ${({ theme }) => theme.spacing.sm};
  row-gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ $isSelected, $isToday, theme }) =>
      $isSelected
        ? theme.isDark
          ? theme.color.brand.gold[300]
          : theme.color.brand.ink[900]
        : $isToday
          ? theme.color.brand.gold.border
          : theme.border.color.neutral.light};
  background: ${({ $isSelected, theme }) =>
    $isSelected
      ? theme.isDark
        ? theme.color.brand.gold.bgHero
        : theme.color.brand.ink[900]
      : theme.color.background.card};
  color: ${({ theme }) => theme.color.text.primary};
  text-align: left;
  cursor: pointer;
  opacity: ${({ $isDayOff, $empty }) => ($isDayOff && $empty ? 0.6 : 1)};
  transition: transform 150ms ${({ theme }) => theme.transition.timing.easeOut};

  @media (hover: hover) {
    &:hover {
      transform: translateY(-1px);
    }
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:hover {
      transform: none;
    }
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.lg}) {
    padding: ${({ theme }) => theme.spacing.sm};
  }
`;

export const StyledWeekDayTop = styled.span`
  grid-area: top;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

export const StyledWeekDayLabel = styled.span<{ $isSelected: boolean }>`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ $isSelected, theme }) =>
    $isSelected
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.gold[400]
      : theme.color.text.secondary};
`;

export const StyledWeekDayCount = styled.span<{ $isSelected: boolean }>`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ $isSelected, theme }) =>
    $isSelected && !theme.isDark ? theme.color.brand.shell.textMuted : theme.color.text.muted};

  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    display: none;
  }
`;

export const StyledWeekDayNumber = styled.span<{ $isSelected: boolean; $isToday: boolean }>`
  grid-area: num;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['2xl']};
  font-weight: ${({ $isToday, theme }) =>
    $isToday ? theme.typography.weight.bold : theme.typography.weight.medium};
  line-height: 1;
  color: ${({ $isSelected, theme }) =>
    $isSelected && !theme.isDark ? theme.color.brand.shell.text : theme.color.text.primary};
`;

/** Occupancy bar — one segment per cita (decorative; count lives in the text). */
export const StyledWeekDayBar = styled.span`
  grid-area: bar;
  display: flex;
  gap: ${({ theme }) => theme.spacing.xs};
  min-height: ${({ theme }) => theme.spacing.xs};
`;

export const StyledWeekDaySegment = styled.span<{ $accent: TAgendaTherapistColor | null }>`
  flex: 1;
  height: ${({ theme }) => theme.spacing.xs};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $accent, theme }) =>
    $accent === null ? theme.color.brand.gold[400] : theme.color.brand.therapistAccent[$accent]};
`;
