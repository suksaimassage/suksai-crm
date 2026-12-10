/**
 * ClienteModal.styles.ts — redesign Fase 3 «Clientes» (`modales.png`).
 *
 * Re-skins the common `Modal` (read-only primitive) through `styled(Modal)` —
 * same technique as `shared/ActionDialog`: the generated class lands on Modal's
 * content node. Desktop: elevated card with a 2xl radius. ≤ md: bottom sheet
 * (grabber, top radius only, auto height) instead of the Modal's default
 * full-viewport takeover. Header: gold eyebrow + display title + round ✕.
 *
 * Theme tokens only; `brand` has no dark variant → gated on `theme.isDark`;
 * focus ring is always `intent.focusRing`. Transient props use `$`.
 */
import styled from 'styled-components';
import { Modal } from '@infra/components/ui/common/Modal';

export const StyledClienteModal = styled(Modal)`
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

/** Sheet grabber — decorative, phones only. */
export const StyledSheetGrabber = styled.span`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: block;
    align-self: center;
    width: ${({ theme }) => theme.spacing.xl};
    height: ${({ theme }) => theme.spacing.xs};
    margin: 0 auto ${({ theme }) => theme.spacing.sm};
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ theme }) => theme.border.color.neutral.light};
  }
`;

export const StyledHeaderRow = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
`;

export const StyledHeaderMain = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

export const StyledEyebrow = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: none;
  }
`;

export const StyledTitle = styled.h2`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['3xl']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1.15;
  color: ${({ theme }) => theme.color.text.primary};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    font-size: ${({ theme }) => theme.typography.size['2xl']};
  }
`;

/** Round neutral ✕ (replaces the Modal's square close button). */
export const StyledRoundClose = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: ${({ theme }) => theme.spacing.xl};
  height: ${({ theme }) => theme.spacing.xl};
  padding: 0;
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
  color: ${({ theme }) => theme.color.text.primary};
  cursor: pointer;
  transition: opacity 150ms ${({ theme }) => theme.transition.timing.easeOut};

  svg {
    width: ${({ theme }) => theme.typography.size.sm};
    height: ${({ theme }) => theme.typography.size.sm};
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

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Vertical stack of form rows. */
export const StyledFormGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
`;

/** Two-column row (Nombre + Apellidos) — one column at ≤ md (sheet). */
export const StyledFormRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing.md};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${({ theme }) => theme.spacing.xs};
  }
`;

/** "opcional" — floats to the right end of the label line (board layout). */
export const StyledOptionalHint = styled.span`
  float: right;
  margin-left: ${({ theme }) => theme.spacing.sm};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.regular};
  color: ${({ theme }) => theme.color.text.muted};
`;

/** Form-level error banner (load / network / unexpected). */
export const StyledFormBanner = styled.div`
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.intent.errorZone};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.color.intent.errorSubtle};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.error};
`;

export const StyledLoading = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: ${({ theme }) => theme.spacing['4xl']};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.secondary};
`;

/** Footer left slot: "* Campos obligatorios" (create) or "Eliminar cliente" (edit). */
export const StyledFooterLeft = styled.div`
  display: flex;
  align-items: center;
  margin-right: auto;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    &:empty {
      display: none;
    }
  }
`;

export const StyledRequiredNote = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: none;
  }
`;

export const StyledRequiredMark = styled.span`
  color: ${({ theme }) => theme.color.intent.error};
  margin-right: ${({ theme }) => theme.spacing.xxs};
`;

/** Cancel + submit. On the sheet both buttons split the full width. */
export const StyledFooterRight = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    flex: 1 1 100%;

    & > button {
      flex: 1 1 0;
    }

    & > button[type='submit'] {
      flex-grow: 1.6;
    }
  }
`;
