/**
 * ArchiveServicioDialog.styles — body pieces rendered inside the shared
 * `ActionDialog` (redesign «Masajes» → «Eliminar servicio», `modales.png`).
 *
 * Theme tokens only; `brand` has no dark variant → gated on `theme.isDark`.
 */
import styled from 'styled-components';
import { servicioToneColors } from '@infra/components/ui/domain/modals/servicio.presentation';
import type { TServicioTone } from '@infra/components/ui/domain/modals/servicio.presentation';

/** Summary card: glyph bubble + «Masaje de Pies» + «MA · 03 · 45 min · 40,00 €». */
export const StyledServicioCard = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.dark : theme.color.brand.gold[50]};
`;

export const StyledGlyph = styled.span<{ $tone: TServicioTone }>`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.spacing.xl};
  height: ${({ theme }) => theme.spacing.xl};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme, $tone }) => servicioToneColors($tone, theme).tint};
  color: ${({ theme, $tone }) => servicioToneColors($tone, theme).accent};

  svg {
    width: ${({ theme }) => theme.typography.size.sm};
    height: ${({ theme }) => theme.typography.size.sm};
  }
`;

export const StyledCardText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
`;

export const StyledCardName = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size.lg};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.color.text.primary};
  overflow-wrap: anywhere;
`;

export const StyledCardMeta = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};
  font-variant-numeric: tabular-nums;
`;

export const StyledHint = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledErrorBanner = styled.div`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.color.intent.errorSubtle};
  background: ${({ theme }) => theme.color.intent.errorZone};
  color: ${({ theme }) => theme.color.text.error};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
`;
