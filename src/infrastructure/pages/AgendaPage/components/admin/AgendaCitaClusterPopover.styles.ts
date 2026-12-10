import styled from 'styled-components';
import type { TAgendaTherapistColor } from '@domain/types';
import { cardInk, cardInkSoft, therapistAccent } from './agendaGrid.shared.styles';

// ── Header (inside the DS PopoverHeader, next to its close button) ─────────────

export const StyledClusterHead = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledClusterTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledClusterTitle = styled.span`
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['2xl']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => cardInk(theme)};
`;

export const StyledClusterCount = styled.span`
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 24px;
  padding: 0 ${({ theme }) => theme.spacing.xs};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  color: ${({ theme }) => cardInkSoft(theme)};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
`;

export const StyledClusterSubtitle = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
  font-variant-numeric: tabular-nums;

  &::first-letter {
    text-transform: uppercase;
  }
`;

// ── List container ──────────────────────────────────────────────────────────────
// Scrolls past max-height for large clusters; thin-scrollbar idiom.

export const StyledClusterList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  padding: ${({ theme }) => theme.spacing.sm};
  max-height: 320px;
  overflow-y: auto;
  scrollbar-width: thin;

  @media (max-width: ${({ theme }) => theme.breakpoint.sm}) {
    max-height: min(60vh, 420px);
  }
`;

// ── Row (the whole row is the click target → onEdit) ────────────────────────────

export const StyledClusterRow = styled.button<{ $optimistic: boolean }>`
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: stretch;
  gap: ${({ theme }) => theme.spacing.sm};
  width: 100%;
  min-height: 44px;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.font.body};
  opacity: ${({ $optimistic }) => ($optimistic ? 0.6 : 1)};
  transition:
    background-color ${({ theme }) => theme.transition.duration.fast}
      ${({ theme }) => theme.transition.timing.easeOut},
    opacity ${({ theme }) => theme.transition.duration.fast};

  @media (hover: hover) {
    &:hover {
      background: ${({ theme }) =>
        theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
    }
  }

  &:active {
    background: ${({ theme }) =>
      theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: -2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// ── Leading therapist accent bar ─────────────────────────────────────────────────

export const StyledClusterRowBar = styled.span<{ $color: TAgendaTherapistColor }>`
  width: 3px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $color, theme }) => therapistAccent($color, theme).fg};
`;

// ── Main block (time + estado / client / meta) ───────────────────────────────────

export const StyledClusterRowMain = styled.span`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledClusterRowTop = styled.span`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.xs};
`;

export const StyledClusterRowEstadoGlyph = styled.span`
  margin-right: ${({ theme }) => theme.spacing.xxs};
  line-height: 1;
`;

export const StyledClusterRowTime = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  color: ${({ theme }) => cardInkSoft(theme)};
`;

export const StyledClusterRowClient = styled.span<{ $struck: boolean }>`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => cardInk(theme)};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-decoration: ${({ $struck }) => ($struck ? 'line-through' : 'none')};
`;

export const StyledClusterRowMeta = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// ── Trailing chevron ("this opens the editor"; aria-hidden) ─────────────────────

export const StyledClusterRowChevron = styled.span<{ $optimistic: boolean }>`
  display: inline-flex;
  align-self: center;
  flex-shrink: 0;
  color: ${({ theme }) => (theme.isDark ? theme.color.text.tertiary : theme.color.brand.ink[500])};
  visibility: ${({ $optimistic }) => ($optimistic ? 'hidden' : 'visible')};
  transition: transform ${({ theme }) => theme.transition.duration.fast}
    ${({ theme }) => theme.transition.timing.easeOut};

  ${StyledClusterRow}:hover & {
    transform: translateX(2px);
  }

  @media (max-width: 359px) {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
