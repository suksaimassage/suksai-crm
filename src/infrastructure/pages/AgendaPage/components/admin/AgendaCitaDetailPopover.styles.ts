import styled from 'styled-components';
import { PopoverBody } from '@infra/components/ui/common/Popover';
import type { TAgendaEvtVariant } from '@domain/types';
import { cardInk, variantAccent } from './agendaGrid.shared.styles';

/**
 * The common PopoverBody is always scrollable with a 300px cap, which clipped
 * the actions footer of this panel. Size the cap to the viewport instead so the
 * whole panel (footer included) shows; it only scrolls on very short screens.
 */
export const StyledDetailPopoverBody = styled(PopoverBody)`
  && {
    max-height: calc(100dvh - 2 * ${({ theme }) => theme.spacing.xl});
  }
`;

export const StyledDetailBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  min-width: 0;
  padding: ${({ theme }) => theme.spacing.lg};
`;

/** Estado pill (left) + close button (right). */
export const StyledDetailTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
`;

/** Client name — display font with the cita's accent bar on the left. */
export const StyledDetailClient = styled.h4<{ $variant: TAgendaEvtVariant }>`
  position: relative;
  margin: 0;
  padding-left: ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['2xl']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => cardInk(theme)};
  overflow-wrap: anywhere;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: ${({ theme }) => theme.spacing.xxs};
    bottom: ${({ theme }) => theme.spacing.xxs};
    width: 3px;
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ $variant, theme }) => variantAccent($variant, theme)};
  }
`;

export const StyledCoupleTag = styled.span`
  display: inline-block;
  vertical-align: middle;
  margin-left: ${({ theme }) => theme.spacing.xs};
  padding: 1px ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.tertiary[300] : theme.color.brand.lotus.text};
  background: ${({ theme }) => theme.color.brand.lotus.bg};
  border: ${({ theme }) => theme.border.width.xs} solid
    ${({ theme }) => theme.color.brand.lotus.border};
`;

export const StyledDetailMetaList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const StyledDetailMetaRow = styled.li`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => cardInk(theme)};
  min-width: 0;
`;

export const StyledDetailMetaIcon = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
`;

export const StyledDetailMetaTime = styled.span`
  font-variant-numeric: tabular-nums;
`;

export const StyledDetailNotes = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
`;

export const StyledDetailNotesLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) => (theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500])};
`;

export const StyledDetailNotesText = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.md};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.secondary : theme.color.brand.ink[700])};
`;

/** Footer: separated from the body by a hairline, stretched to the panel edges. */
export const StyledDetailActions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  margin: 0 calc(-1 * ${({ theme }) => theme.spacing.lg})
    calc(-1 * ${({ theme }) => theme.spacing.lg});
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg}
    ${({ theme }) => theme.spacing.lg};
  border-top: ${({ theme }) => theme.border.width.xs} solid
    ${({ theme }) =>
      theme.isDark ? theme.border.color.neutral.light : theme.color.neutralWarm[200]};
`;

export const StyledDetailActionsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.spacing.sm};
`;

/** Skeleton placeholder rows for the loading state. */
export const StyledDetailSkeleton = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.lg};
`;

export const StyledSkeletonLine = styled.span<{ $w: string }>`
  display: block;
  height: 12px;
  width: ${({ $w }) => $w};
  border-radius: ${({ theme }) => theme.border.radius.sm};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
`;
