/**
 * TerapeutaModal.styles.ts — redesign Fase 5 «Terapeutas» (`modal-terapeuta.png`).
 *
 * Re-skins the common `Modal` (read-only primitive) through `styled(Modal)` —
 * same technique as `ServicioModal` / `ClienteModal`. The header, section
 * titles and footer pieces are the ones `ServicioModal` already ships (same
 * board family), re-exported here so the modal reads from one namespace.
 *
 * Layout: desktop card (≈ 640px); ≤ md bottom sheet (grabber, top radius,
 * single-column fields, stacked centro cards, wide footer buttons).
 * Theme tokens only; `brand` has no dark variant → gated on `theme.isDark`.
 */
import styled from 'styled-components';
import { Modal } from '@infra/components/ui/common/Modal';
import { StyledMessageSlot } from '@infra/components/ui/common/FormField/FormField.styles';

export {
  StyledSheetGrabber,
  StyledHeaderRow,
  StyledHeaderMain,
  StyledEyebrow,
  StyledTitle,
  StyledSubtitle,
  StyledRoundClose,
  StyledSection,
  StyledSectionTitle,
  StyledFormBanner,
  StyledFieldNote,
  StyledFooter,
  StyledFooterLeft,
  StyledFooterRight,
  StyledRequiredNote,
  StyledRequiredMark,
} from './ServicioModal.styles';

// ── Shell ─────────────────────────────────────────────────────────────────────

export const StyledTerapeutaModal = styled(Modal)`
  display: flex;
  flex-direction: column;
  width: calc(100% - ${({ theme }) => theme.spacing.xl});
  /* 768 − 2 × 64 = 640px card, as on the board. */
  max-width: calc(
    ${({ theme }) => theme.breakpoint.md} - 2 * ${({ theme }) => theme.spacing['3xl']}
  );
  max-height: calc(100dvh - ${({ theme }) => theme.spacing['2xl']});
  background: ${({ theme }) => theme.color.background.elevated};
  border-radius: ${({ theme }) => theme.border.radius['2xl']};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    inset: auto 0 0 0;
    width: 100vw;
    max-width: none;
    height: auto;
    max-height: 94dvh;
    border-radius: ${({ theme }) => theme.border.radius['2xl']}
      ${({ theme }) => theme.border.radius['2xl']} 0 0;
  }
`;

export const StyledBody = styled(Modal.Body)`
  && {
    flex: 1 1 auto;
    min-height: 0;
    max-height: none;
    overflow-y: auto;
    padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg}
      ${({ theme }) => theme.spacing.lg};
    scrollbar-width: thin;
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    && {
      padding: ${({ theme }) => theme.spacing.md};
    }
  }
`;

// ── Header ────────────────────────────────────────────────────────────────────

/** Create: person glyph in a soft square. */
export const StyledHeaderIcon = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.spacing['2xl']};
  height: ${({ theme }) => theme.spacing['2xl']};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold.bgHero : theme.color.brand.gold[100]};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};

  svg {
    width: ${({ theme }) => theme.typography.size.lg};
    height: ${({ theme }) => theme.typography.size.lg};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    width: ${({ theme }) => theme.spacing.xl};
    height: ${({ theme }) => theme.spacing.xl};
  }
`;

/** Initials avatar — header (edit) and the active-citas row. */
export const StyledInitials = styled.span<{ readonly $size: 'lg' | 'sm' }>`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ theme, $size }) => ($size === 'lg' ? theme.spacing['2xl'] : theme.spacing.lg)};
  height: ${({ theme, $size }) => ($size === 'lg' ? theme.spacing['2xl'] : theme.spacing.lg)};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold.bgHero : theme.color.brand.gold[100]};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme, $size }) =>
    $size === 'lg' ? theme.typography.size.sm : theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  text-transform: uppercase;
`;

// ── Form ──────────────────────────────────────────────────────────────────────

export const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
`;

export const StyledFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};

  /* FormField always reserves a message line (min-height); on top of this
     gap it left ~40–50px holes. Only take space when there is an error or
     helper text (e.g. the read-only email hint in edit). */
  ${StyledMessageSlot}:empty {
    display: none;
  }
`;

/** Two-column row — one column on the sheet. */
export const StyledFormRow = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.md};
  align-items: start;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

/** Leading glyph inside an Input (mail / phone). */
export const StyledFieldIcon = styled.span`
  display: inline-flex;
  color: ${({ theme }) => theme.color.text.muted};

  svg {
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
  }
`;

// ── Active-citas guard row ────────────────────────────────────────────────────

export const StyledGuardRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => (theme.isDark ? theme.border.color.neutral.medium : 'transparent')};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.elevated : theme.color.brand.gold[50]};
  font-family: ${({ theme }) => theme.typography.font.body};
`;

export const StyledGuardName = styled.span`
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.primary};
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const StyledGuardCount = styled.span`
  flex-shrink: 0;
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
`;
