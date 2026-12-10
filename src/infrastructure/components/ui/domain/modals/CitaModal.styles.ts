/**
 * CitaModal.styles.ts — styled primitives for the create/edit appointment form.
 *
 * Redesign Fase 2 (`overlay-nueva-cita-1440.png`): two-up field rows, "opcional"
 * hints right-aligned on the label line, slot chips (listbox) with a free-slot
 * counter, the "Termina …" line, and a tinted price box carrying the derived
 * availability check. Theme tokens only; `brand` has no dark variant so brand
 * tints are gated on `theme.isDark`. Focus ring is always `intent.focusRing`.
 * Transient props use the `$` prefix.
 */
import styled from 'styled-components';

/** Vertical stack of form rows. */
export const StyledCitaFormGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};

  /* Phones stack every field: give them breathing room (fields carry no
     reserved message slot, see reserveMessageSpace in CitaModal). */
  @media (max-width: ${({ theme }) => theme.breakpoint.sm}) {
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

/** Two-column row (collapses to one column on phones). */
export const StyledFormRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing.md};

  @media (max-width: ${({ theme }) => theme.breakpoint.sm}) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

/** Form-level domain error banner (THERAPIST_CONFLICT, SALA_CONFLICT, …). */
export const StyledFormBanner = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.intent.errorZone};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.color.intent.errorSubtle};
`;

export const StyledFormBannerText = styled.p`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.error};
  margin: 0;
`;

/** Inline "Reintentar" button hosted inside the network-error banner. */
export const StyledBannerRetry = styled.button`
  align-self: flex-start;
  background: none;
  border: none;
  padding: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.error};
  text-decoration: underline;
  cursor: pointer;

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

// ── Start time: label row, slot chips, placeholder, end line ──────────────────

export const StyledSlotField = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.md};
`;

export const StyledSlotHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
`;

/** Mirrors the FormField label look (the chips are labelled via aria-labelledby). */
export const StyledSlotLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledRequiredMark = styled.span`
  color: ${({ theme }) => theme.color.intent.error};
  margin-left: ${({ theme }) => theme.spacing.xxs};
`;

export const StyledSlotList = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(${({ theme }) => theme.spacing['4xl']}, 1fr));
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledSlotChip = styled.div<{ $selected: boolean; $disabled: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: ${({ theme }) => theme.spacing['2xl']};
  padding: 0 ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ $selected, theme }) =>
      $selected
        ? theme.isDark
          ? theme.color.brand.gold[400]
          : theme.color.brand.ink[900]
        : theme.border.color.neutral.light};
  background: ${({ $selected, theme }) =>
    $selected
      ? theme.isDark
        ? theme.color.brand.gold[400]
        : theme.color.brand.ink[900]
      : theme.color.background.card};
  color: ${({ $selected, theme }) =>
    $selected
      ? theme.isDark
        ? theme.color.brand.ink[900]
        : theme.color.brand.gold[300]
      : theme.color.text.primary};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ $selected, theme }) =>
    $selected ? theme.typography.weight.semibold : theme.typography.weight.medium};
  font-variant-numeric: tabular-nums;
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ $disabled }) => ($disabled ? 0.6 : 1)};
  user-select: none;
  transition: transform 150ms ${({ theme }) => theme.transition.timing.easeOut};

  @media (hover: hover) {
    &:hover {
      transform: ${({ $disabled }) => ($disabled ? 'none' : 'translateY(-1px)')};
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

/** Disabled trigger shown while the chips cannot be offered (gated / loading / empty / error). */
export const StyledSlotPlaceholder = styled.button`
  display: flex;
  align-items: center;
  min-height: ${({ theme }) => theme.spacing['2xl']};
  padding: 0 ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  border: ${({ theme }) => theme.border.width.xs} dashed
    ${({ theme }) => theme.border.color.neutral.light};
  background: transparent;
  color: ${({ theme }) => theme.color.text.muted};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  text-align: left;

  &:disabled {
    cursor: not-allowed;
  }
`;

/** "Termina 13:00 · 90 min" — read-only derived end (Analyst edge #2). */
export const StyledEndLine = styled.p`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};

  svg {
    flex-shrink: 0;
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
  }
`;

// ── Price box + availability check ────────────────────────────────────────────

export const StyledPriceSummary = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
`;

export const StyledPriceGroup = styled.div`
  display: flex;
  align-items: baseline;
  gap: ${({ theme }) => theme.spacing.md};
`;

export const StyledPriceLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledPriceValue = styled.span`
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['2xl']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledAvailability = styled.p<{ $ok: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin: 0;
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $ok, theme }) =>
    $ok ? theme.color.intent.successZone : theme.color.intent.warningZone};
  color: ${({ $ok, theme }) => ($ok ? theme.color.text.success : theme.color.text.warning)};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-weight: ${({ theme }) => theme.typography.weight.medium};

  svg {
    flex-shrink: 0;
    width: ${({ theme }) => theme.typography.size.sm};
    height: ${({ theme }) => theme.typography.size.sm};
  }
`;

/** Small hint under a picker pointing at the fix (e.g. "Crea un cliente primero"). */
export const StyledFormHint = styled.p`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
  margin: ${({ theme }) => theme.spacing.xs} 0 0;
`;

/** aria-live caption shown while availability is being checked. */
export const StyledValidatingNote = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
`;

/**
 * Slot-field status caption (mutually exclusive with StyledValidatingNote).
 * Informational, NOT an error, so it recedes in muted text.
 */
export const StyledSlotStatus = styled.p`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
  margin: 0;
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

export const StyledFooterRight = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
`;

/**
 * Inline presentation container (`presentation="inline"`). A flat pane with NO
 * dialog chrome — it is embedded inside a host column that owns the surface.
 * The host overlay gives it its natural height, so every "Hora de inicio" chip
 * is shown as a wrapping block (no horizontal scroll) on every layout.
 */
export const StyledFormPane = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: 0;
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.xl};
  background: transparent;

  @media (max-width: ${({ theme }) => theme.breakpoint.lg}) {
    padding: ${({ theme }) => theme.spacing.md};
  }
`;

/** Eyebrow section heading (`<h3>` "Datos de la cita") in inline mode. */
export const StyledFormSectionTitle = styled.h3`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.text.secondary};
`;

/**
 * Flat action footer for inline mode when no host slot is provided —
 * `margin-top: auto` pins it to the bottom of the pane.
 */
export const StyledInlineActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-top: auto;
  padding-top: ${({ theme }) => theme.spacing.sm};
`;
