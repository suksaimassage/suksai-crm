import styled from 'styled-components';
import type { TAgendaTherapistColor } from '@domain/types';

/**
 * CalendarDayKanban.styles — day column of the overlay (redesign Fase 2).
 *
 * Eyebrow title + two tinted columns ("Sin asignar" / "Asignadas"). On wide
 * desktop (> xl) each column scrolls independently (`min-height: 0;
 * overflow-y: auto`) so a busy day never pushes the overlay past its height;
 * below xl the board takes its natural height inside the overlay's single
 * scroll and collapses each column behind "+N más". Card identity (the therapist) is the left accent
 * bar (gold when unassigned) plus the initials disc; the active card gets a gold
 * border. `brand` has no dark variant → gated on `theme.isDark`. Focus ring is
 * always `intent.focusRing`.
 */

// ── Layout ─────────────────────────────────────────────────────────────────────

export const StyledKanban = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  min-height: 0;
  height: 100%;

  /* Tablet + phone: part of the overlay's single scroll — natural height. */
  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    height: auto;
  }
`;

/** Eyebrow: "DOMINGO 6 DE DICIEMBRE · CITAS DEL DÍA". */
export const StyledKanbanTitle = styled.h3`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.text.secondary};
`;

/**
 * Two equal columns side by side; compact cards truncate instead of forcing a
 * horizontal scroll. Phones stack them (mobile board).
 */
export const StyledKanbanColumns = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.md};
  min-height: 0;
  flex: 1;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const StyledKanbanColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: 0;
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
`;

export const StyledKanbanColumnHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: 0 ${({ theme }) => theme.spacing.sm};
`;

export const StyledKanbanColumnTitle = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledKanbanColumnCount = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: ${({ theme }) => theme.spacing.lg};
  height: ${({ theme }) => theme.spacing.lg};
  padding: 0 ${({ theme }) => theme.spacing.xs};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  color: ${({ theme }) => theme.color.text.primary};
  background: ${({ theme }) => theme.color.background.card};
`;

export const StyledKanbanList = styled.ul`
  list-style: none;
  margin: 0;
  padding: ${({ theme }) => theme.spacing.xxs};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: 0;
  overflow-y: auto;

  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    overflow-y: visible;
  }
`;

/** List item — hidden below xl beyond the visible quota until expanded. */
export const StyledKanbanItem = styled.li<{ $collapsed: boolean }>`
  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    display: ${({ $collapsed }) => ($collapsed ? 'none' : 'block')};
  }
`;

/** "+N más" / "Ver menos" toggle — below xl only (wide desktop lists every card). */
export const StyledKanbanMore = styled.button`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: ${({ theme }) => theme.spacing.xl};
    padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.md};
    border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.border.color.neutral.light};
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ theme }) => theme.color.background.card};
    color: ${({ theme }) =>
      theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
    font-family: ${({ theme }) => theme.typography.font.body};
    font-size: ${({ theme }) => theme.typography.size.xs};
    font-weight: ${({ theme }) => theme.typography.weight.semibold};
    cursor: pointer;
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

export const StyledKanbanEmpty = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.sm};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

// ── Card ─────────────────────────────────────────────────────────────────────

export const StyledKanbanCard = styled.button<{
  $accent: TAgendaTherapistColor | null;
  $active: boolean;
}>`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  width: 100%;
  min-width: 0;
  text-align: left;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.sm}
    ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => theme.color.background.card};
  border: ${({ theme, $active }) => ($active ? theme.border.width.sm : theme.border.width.xs)}
    ${({ theme }) => theme.border.style.solid}
    ${({ $active, theme }) =>
      $active
        ? theme.isDark
          ? theme.color.brand.gold[300]
          : theme.color.brand.gold[400]
        : theme.border.color.neutral.light};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  color: ${({ theme }) => theme.color.text.primary};
  cursor: pointer;
  transition: transform 150ms ${({ theme }) => theme.transition.timing.easeOut};

  /* Therapist identity bar (gold when unassigned). */
  &::before {
    content: '';
    position: absolute;
    top: ${({ theme }) => theme.spacing.sm};
    bottom: ${({ theme }) => theme.spacing.sm};
    left: ${({ theme }) => theme.spacing.sm};
    width: ${({ theme }) => theme.border.width.md};
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ $accent, theme }) =>
      $accent === null ? theme.color.brand.gold[400] : theme.color.brand.therapistAccent[$accent]};
  }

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
`;

export const StyledKanbanCardTop = styled.span`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

export const StyledKanbanCardTime = styled.span`
  font-variant-numeric: tabular-nums;
`;

export const StyledKanbanCardAvatar = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: ${({ theme }) => theme.spacing.lg};
  height: ${({ theme }) => theme.spacing.lg};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) => theme.color.brand.ink[900]};
  color: ${({ theme }) => theme.color.brand.shell.text};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
`;

export const StyledKanbanCardBadge = styled.span`
  flex-shrink: 0;
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold.bgHero : theme.color.brand.gold[100]};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
`;

export const StyledKanbanCardClient = styled.span<{ $placeholder: boolean }>`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ $placeholder, theme }) =>
    $placeholder ? theme.color.text.muted : theme.color.text.primary};
`;

/** "11:30 · Ritual Suksai" — one line, truncated. */
export const StyledKanbanCardLine = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};
`;

// ── Status bands (loading / error) ────────────────────────────────────────────

export const StyledKanbanError = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.intent.errorZone};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledKanbanRetry = styled.button`
  flex-shrink: 0;
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.md};
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.shell.text};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  cursor: pointer;

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

export const StyledKanbanSkeleton = styled.div`
  height: ${({ theme }) => theme.spacing['3xl']};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) => theme.color.background.card};
  opacity: 0.6;
`;
