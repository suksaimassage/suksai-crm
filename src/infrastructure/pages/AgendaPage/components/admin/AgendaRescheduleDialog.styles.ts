import styled from 'styled-components';

/**
 * Styled body parts for AgendaRescheduleDialog — redesign Fase 2 "Mover cita":
 * a tinted panel holding the "De" and "A" cards (the destination carries the
 * gold border: it answers "where is it going?") and, below a hairline, the
 * therapist-reassignment row. `brand` has no dark variant → gated on `isDark`.
 */

/** Tinted panel around the De/A cards + reassignment row. */
export const StyledRescheduleMove = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
`;

export const StyledRescheduleSlots = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledRescheduleSlot = styled.div<{ $target: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) => theme.color.background.card};
  border: ${({ theme, $target }) => ($target ? theme.border.width.sm : theme.border.width.xs)}
    ${({ theme }) => theme.border.style.solid}
    ${({ theme, $target }) =>
      $target
        ? theme.isDark
          ? theme.color.brand.gold[300]
          : theme.color.brand.gold[400]
        : theme.border.color.neutral.light};
`;

export const StyledRescheduleSlotLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledRescheduleSlotDate = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};
  overflow-wrap: anywhere;
`;

export const StyledRescheduleSlotTime = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.md};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledRescheduleArrow = styled.span`
  display: inline-flex;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};

  svg {
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
  }
`;

/** "Terapeuta  {from} → {to}  [Reasignación]" — below a hairline. */
export const StyledRescheduleReassign = styled.p`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm};
  margin: 0;
  padding-top: ${({ theme }) => theme.spacing.sm};
  border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
`;

export const StyledRescheduleLabel = styled.span`
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledRescheduleReassignValue = styled.span`
  flex: 1;
  min-width: 0;
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.primary};
`;

/** Small "Reasignación" pill — a non-color-only flag that the assignee changes. */
export const StyledRescheduleReassignBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  background: ${({ theme }) => theme.color.brand.gold.bg};
`;

/** Optional advisory overlap hint (muted, never a blocker). */
export const StyledRescheduleHint = styled.p`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => theme.color.text.muted};
  margin: 0;
`;

/** Domain-failure message — same role="alert" idiom as AgendaCancelDialog. */
export const StyledRescheduleError = styled.p`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => theme.color.text.error};
  margin: 0;
`;
