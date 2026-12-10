/**
 * ClienteDetailPanel.styles.ts
 *
 * Redesign (Fase 3 «Clientes»): dark brand header (always dark, in both
 * themes, like the app shell), action cards, accessible tabs and the
 * Resumen / Historial / Notas panels.
 *
 * Mode-aware choices are gated by `theme.isDark` because the `brand` palette
 * has no dark override (see TherapistAgendaView.styles.ts for the same rule).
 * Only `opacity` is animated, and every animation honours
 * `prefers-reduced-motion`.
 */

import styled, { css, keyframes } from 'styled-components';
import type { DefaultTheme } from 'styled-components';

// ── Shared helpers ────────────────────────────────────────────────────────────

/** Soft warm surface for cards inside the panel (stats, note, neutral pills). */
const softSurface = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100];

/** Gold text that keeps ≥4.5:1 on the panel surface in each mode. */
const goldText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700];

/** Clay text (destructive tone) that keeps contrast in each mode. */
const clayText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.clay[500] : theme.color.brand.clay[600];

const focusRing = css`
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

const sectionLabelText = css`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
`;

// ── Panel shell ───────────────────────────────────────────────────────────────

export const StyledPanel = styled.aside`
  height: 100%;
  width: 100%;
  min-width: 0;
  background: ${({ theme }) => theme.color.background.card};
  border: 1px solid ${({ theme }) => theme.border.color.neutral.light};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  box-shadow: ${({ theme }) => theme.effect.shadow.outer.sm};

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

// ── Header (always dark) ──────────────────────────────────────────────────────

export const StyledPanelHeader = styled.header`
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.lg};
  padding-right: ${({ theme }) => theme.spacing['3xl'] ?? theme.spacing.xl};
  background: ${({ theme }) => theme.color.brand.ink[900]};
  color: ${({ theme }) => theme.color.brand.shell.text};

  &[data-scrolled='true'] {
    box-shadow: ${({ theme }) => theme.effect.shadow.outer.sm};
  }
`;

export const StyledHeaderAvatar = styled.span`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) => theme.color.brand.shell.avatarBg};
  color: ${({ theme }) => theme.color.brand.shell.avatarText};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  letter-spacing: 0.04em;
`;

export const StyledNameBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  flex: 1;
  min-width: 0;
`;

export const StyledClientName = styled.h2`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['2xl']};
  font-weight: ${({ theme }) => theme.typography.weight.regular};
  line-height: 1.15;
  color: ${({ theme }) => theme.color.brand.shell.text};
  overflow-wrap: anywhere;
`;

export const StyledChipRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.xs};
`;

/** Neutral header chip (frequency, plan); the segment uses SegmentoBadge. */
export const StyledHeaderChip = styled.span`
  display: inline-flex;
  align-items: center;
  padding: ${({ theme }) => `${theme.spacing.xxs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1.4;
  white-space: nowrap;

  background: ${({ theme }) => theme.color.brand.shell.chipBg};
  color: ${({ theme }) => theme.color.brand.shell.text};
  border: 1px solid ${({ theme }) => theme.color.brand.shell.chipBorder};
`;

export const StyledCloseButton = styled.button`
  position: absolute;
  top: ${({ theme }) => theme.spacing.md};
  right: ${({ theme }) => theme.spacing.md};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: ${({ theme }) => theme.border.radius.full};
  border: 1px solid ${({ theme }) => theme.color.brand.shell.chipBorder};
  background: ${({ theme }) => theme.color.brand.shell.chipBg};
  color: ${({ theme }) => theme.color.brand.shell.text};
  cursor: pointer;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: ${({ theme }) => theme.color.brand.shell.itemActiveBg};
    }
  }

  ${focusRing}
`;

/** Plain (non-dark) close row used by loading / error states. */
export const StyledStateCloseRow = styled.div`
  position: relative;
  min-height: 56px;
  background: ${({ theme }) => theme.color.brand.ink[900]};
`;

// ── Action cards ──────────────────────────────────────────────────────────────

export const StyledActionGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.lg} 0`};
`;

export type TActionTone = 'primary' | 'neutral' | 'danger' | 'success';

export const StyledActionCard = styled.button<{ $tone: TActionTone }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.xs};
  min-height: 56px;
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.xs}`};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  border: 1px solid transparent;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1.2;
  cursor: pointer;
  text-align: center;
  overflow-wrap: anywhere;

  ${({ $tone, theme }) => {
    const { brand } = theme.color;
    switch ($tone) {
      case 'primary':
        return css`
          background: ${theme.isDark ? brand.gold[400] : brand.ink[900]};
          color: ${theme.isDark ? brand.ink[900] : brand.shell.text};
          & svg {
            color: ${theme.isDark ? brand.ink[900] : brand.gold[300]};
          }
        `;
      case 'danger':
        return css`
          background: ${brand.clay.bg};
          border-color: ${brand.clay.border};
          color: ${clayText(theme)};
        `;
      case 'success':
        return css`
          background: ${brand.jungle.bg};
          border-color: ${brand.jungle.border};
          color: ${theme.isDark ? theme.color.intent.success : brand.jungle[700]};
        `;
      case 'neutral':
        return css`
          background: ${softSurface(theme)};
          color: ${theme.color.text.primary};
          & svg {
            color: ${theme.isDark ? brand.gold[300] : brand.jungle[700]};
          }
        `;
    }
  }}

  @media (hover: hover) and (pointer: fine) {
    &:hover:not(:disabled) {
      opacity: 0.88;
    }
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  ${focusRing}
`;

// ── Tabs ──────────────────────────────────────────────────────────────────────

export const StyledTabList = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.lg};
  margin-top: ${({ theme }) => theme.spacing.md};
  padding: 0 ${({ theme }) => theme.spacing.lg};
  border-bottom: 1px solid ${({ theme }) => theme.border.color.neutral.light};
`;

export const StyledTab = styled.button<{ $active: boolean }>`
  position: relative;
  padding: ${({ theme }) => `${theme.spacing.sm} 0`};
  border: none;
  background: transparent;
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ $active, theme }) =>
    $active ? theme.typography.weight.semibold : theme.typography.weight.regular};
  color: ${({ $active, theme }) =>
    $active ? theme.color.text.primary : theme.color.text.secondary};

  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 2px;
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ theme }) => theme.color.brand.gold[400]};
    opacity: ${({ $active }) => ($active ? 1 : 0)};
    transition: opacity ${({ theme }) => theme.transition.duration.fast}
      ${({ theme }) => theme.transition.timing.easeOut};

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      color: ${({ theme }) => theme.color.text.primary};
    }
  }

  ${focusRing}
`;

export const StyledTabPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
  padding: ${({ theme }) => theme.spacing.lg};

  &[hidden] {
    display: none;
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: -2px;
  }
`;

// ── Sections ──────────────────────────────────────────────────────────────────

export const StyledSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledSectionHeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledSectionTitle = styled.h3`
  margin: 0;
  ${sectionLabelText}
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledLinkButton = styled.button`
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  ${sectionLabelText}
  color: ${({ theme }) => goldText(theme)};
  border-radius: ${({ theme }) => theme.border.radius.xs};

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      text-decoration: underline;
    }
  }

  ${focusRing}
`;

export const StyledMutedText = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.secondary};
`;

// ── Contact ───────────────────────────────────────────────────────────────────

export const StyledContactList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledContactItem = styled.li`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-width: 0;

  & > svg {
    flex-shrink: 0;
    color: ${({ theme }) => goldText(theme)};
  }
`;

export const StyledContactLink = styled.a`
  min-width: 0;
  overflow-wrap: anywhere;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.primary};
  text-decoration: none;
  border-radius: ${({ theme }) => theme.border.radius.xs};

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      text-decoration: underline;
    }
  }

  ${focusRing}
`;

// ── Stats ─────────────────────────────────────────────────────────────────────

export const StyledStatsGrid = styled.dl`
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledStatCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) => softSurface(theme)};
  min-width: 0;
`;

export const StyledStatLabel = styled.dt`
  ${sectionLabelText}
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledStatValue = styled.dd`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size.xl};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1.2;
  color: ${({ theme }) => theme.color.text.primary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// ── Status pill ───────────────────────────────────────────────────────────────

export type TPillTone = 'gold' | 'jungle' | 'neutral' | 'clay';

export const StyledStatusPill = styled.span<{ $tone: TPillTone }>`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: ${({ theme }) => `${theme.spacing.xxs} ${theme.spacing.sm}`};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  line-height: 1.4;
  white-space: nowrap;

  ${({ $tone, theme }) => {
    const { brand } = theme.color;
    switch ($tone) {
      case 'gold':
        return css`
          background: ${brand.gold.bg};
          color: ${goldText(theme)};
        `;
      case 'jungle':
        return css`
          background: ${brand.jungle.bg};
          color: ${theme.isDark ? theme.color.intent.success : brand.jungle[700]};
        `;
      case 'clay':
        return css`
          background: ${brand.clay.bg};
          color: ${clayText(theme)};
        `;
      case 'neutral':
        return css`
          background: ${theme.isDark ? theme.color.background.light : theme.color.neutralWarm[200]};
          color: ${theme.color.text.secondary};
        `;
    }
  }}
`;

// ── Next appointment card ─────────────────────────────────────────────────────

export const StyledNextCard = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  border: 1px solid ${({ theme }) => theme.color.brand.gold.border};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold[50]};
`;

export const StyledNextAccent = styled.span`
  flex-shrink: 0;
  width: 3px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) => theme.color.brand.gold[400]};
`;

export const StyledNextBody = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
`;

export const StyledNextTopRow = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledNextWhen = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledNextService = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.primary};
  overflow-wrap: anywhere;
`;

export const StyledNextMeta = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};
  overflow-wrap: anywhere;
`;

// ── Timeline ──────────────────────────────────────────────────────────────────

export const StyledTimeline = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
`;

export const StyledTimelineItem = styled.li`
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.md};
  padding-bottom: ${({ theme }) => theme.spacing.md};

  /* Connector line between nodes */
  &:not(:last-child)::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 14px;
    bottom: 0;
    width: 1px;
    background: ${({ theme }) => theme.border.color.neutral.medium};
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const StyledTimelineNode = styled.span`
  flex-shrink: 0;
  width: 9px;
  height: 9px;
  margin-top: 5px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.jungle[700]};
`;

export const StyledTimelineContent = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
`;

export const StyledTimelineDate = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledTimelineSub = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};
  overflow-wrap: anywhere;
`;

// ── Note ──────────────────────────────────────────────────────────────────────

export const StyledNoteBox = styled.div`
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) => softSurface(theme)};
`;

export const StyledNoteText = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  line-height: 1.6;
  color: ${({ theme }) => theme.color.text.secondary};
  white-space: pre-line;
  overflow-wrap: anywhere;
`;

export const StyledNoteEditButton = styled.button`
  align-self: flex-start;
  padding: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
  border-radius: ${({ theme }) => theme.border.radius.full};
  border: 1px solid ${({ theme }) => theme.border.color.neutral.light};
  background: transparent;
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.color.text.primary};

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: ${({ theme }) => softSurface(theme)};
    }
  }

  ${focusRing}
`;

// ── Skeleton ──────────────────────────────────────────────────────────────────

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50%      { opacity: 0.5; }
`;

export const StyledSkeletonStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.lg};
`;

export const StyledSkeletonBlock = styled.div<{ $w?: string; $h?: string; $round?: boolean }>`
  width: ${({ $w }) => $w ?? '100%'};
  height: ${({ $h }) => $h ?? '14px'};
  border-radius: ${({ theme, $round = false }) =>
    $round ? theme.border.radius.full : theme.border.radius.sm};
  background: ${({ theme }) => softSurface(theme)};
  animation: ${pulse} 1.6s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const StyledSkeletonHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => theme.color.brand.ink[900]};
`;

export const StyledSkeletonOnDark = styled.div<{ $w?: string; $h?: string; $round?: boolean }>`
  width: ${({ $w }) => $w ?? '100%'};
  height: ${({ $h }) => $h ?? '14px'};
  border-radius: ${({ theme, $round = false }) =>
    $round ? theme.border.radius.full : theme.border.radius.sm};
  background: ${({ theme }) => theme.color.brand.shell.chipBorder};
  animation: ${pulse} 1.6s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// ── Error ─────────────────────────────────────────────────────────────────────

export const StyledErrorState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.xl};
  text-align: center;
`;

export const StyledErrorMessage = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.secondary};
`;
