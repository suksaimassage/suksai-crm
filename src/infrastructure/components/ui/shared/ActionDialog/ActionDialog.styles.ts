import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import { Modal } from '@infra/components/ui/common/Modal';

/**
 * ActionDialog.styles — confirmation surface of the agenda redesign
 * ("Mover cita", "Cancelar cita", "Cambios sin guardar", "No se puede cancelar").
 *
 * Wraps the common `Modal` (read-only primitive) through `styled(Modal)`: the
 * generated class lands on Modal's content node, so these rules only re-skin it
 * (no header divider, roomier padding, bottom sheet on phones instead of the
 * Modal's full-viewport default). Only theme tokens; `brand` has no dark variant,
 * so every brand colour is gated on `theme.isDark`.
 */

export type TActionDialogTone = 'move' | 'danger' | 'edit' | 'neutral';
export type TActionButtonTone = 'primary' | 'secondary' | 'danger';

export const StyledActionModal = styled(Modal)`
  background: ${({ theme }) => theme.color.background.elevated};
  border-radius: ${({ theme }) => theme.border.radius['2xl']};

  /* First child = Modal.Header: drop its divider (the design has none). */
  & > :first-child {
    border-bottom: none;
    padding: ${({ theme }) => theme.spacing.lg} ${({ theme }) => theme.spacing.lg} 0;
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    inset: auto 0 0 0;
    height: auto;
    max-height: 90dvh;
    border-radius: ${({ theme }) => theme.border.radius['2xl']}
      ${({ theme }) => theme.border.radius['2xl']} 0 0;
  }
`;

function toneColors(tone: TActionDialogTone, theme: DefaultTheme): { bg: string; fg: string } {
  const { brand } = theme.color;
  switch (tone) {
    case 'move':
    case 'edit':
      return {
        bg: theme.isDark ? brand.gold.bgHero : brand.gold[100],
        fg: theme.isDark ? brand.gold[300] : brand.gold[700],
      };
    case 'danger':
      return {
        bg: theme.isDark ? brand.clay.tint : brand.clay.bg,
        fg: theme.isDark ? theme.color.text.error : brand.clay[600],
      };
    case 'neutral':
      return {
        bg: theme.isDark ? theme.color.background.dark : theme.color.background.neutral,
        fg: theme.color.text.secondary,
      };
  }
}

export const StyledActionHead = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
`;

export const StyledActionIcon = styled.span<{ $tone: TActionDialogTone }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.spacing['2xl']};
  height: ${({ theme }) => theme.spacing['2xl']};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme, $tone }) => toneColors($tone, theme).bg};
  color: ${({ theme, $tone }) => toneColors($tone, theme).fg};

  svg {
    width: ${({ theme }) => theme.typography.size.lg};
    height: ${({ theme }) => theme.typography.size.lg};
  }
`;

export const StyledActionTitle = styled.h2`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['3xl']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1.2;
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledActionDescription = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  line-height: ${({ theme }) => theme.typography.type.body.lineHeight.xs};
  color: ${({ theme }) => theme.color.text.secondary};
  overflow-wrap: anywhere;
`;

export const StyledActionBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg}
    ${({ theme }) => theme.spacing.lg};
  text-align: left;
`;

export const StyledActionFooter = styled.div<{ $single: boolean }>`
  display: flex;
  justify-content: ${({ $single }) => ($single ? 'flex-end' : 'stretch')};
  gap: ${({ theme }) => theme.spacing.md};
  margin-top: ${({ theme }) => theme.spacing.md};

  & > button {
    flex: ${({ $single }) => ($single ? '0 0 auto' : '1 1 0')};
  }
`;

function buttonTone(tone: TActionButtonTone, theme: DefaultTheme) {
  const { brand } = theme.color;
  switch (tone) {
    case 'primary':
      return css`
        background: ${theme.isDark ? brand.gold[400] : brand.ink[900]};
        border-color: ${theme.isDark ? brand.gold[400] : brand.ink[900]};
        color: ${theme.isDark ? brand.ink[900] : brand.shell.text};
      `;
    case 'danger':
      return css`
        background: ${brand.clay[600]};
        border-color: ${brand.clay[600]};
        color: ${brand.shell.text};
      `;
    case 'secondary':
      return css`
        background: transparent;
        border-color: ${theme.isDark ? theme.border.color.neutral.light : brand.gold.border};
        color: ${theme.color.text.primary};
      `;
  }
}

export const StyledActionButton = styled.button<{ $tone: TActionButtonTone }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: ${({ theme }) => theme.spacing['2xl']};
  padding: 0 ${({ theme }) => theme.spacing.xl};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid};
  border-radius: ${({ theme }) => theme.border.radius.full};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  cursor: pointer;
  transition: opacity 150ms ${({ theme }) => theme.transition.timing.easeOut};
  ${({ theme, $tone }) => buttonTone($tone, theme)}

  @media (hover: hover) {
    &:hover:not(:disabled) {
      opacity: 0.88;
    }
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
