/**
 * ServicioModal.styles.ts — redesign «Masajes» (`modales.png`, `modales-tablet.png`).
 *
 * Re-skins the common `Modal` (read-only primitive) through `styled(Modal)` —
 * same technique as `ClienteModal` / `shared/ActionDialog`.
 *
 * Layout by viewport:
 *   ≥ xl  → wide card (max `breakpoint.lg`), form column + «Vista previa» aside.
 *   md–xl → tablet card (max `breakpoint.md`), no aside, «Precio final» bar.
 *   ≤ md  → bottom sheet (grabber, top radius only), single-column fields.
 *
 * Theme tokens only; `brand` has no dark variant → gated on `theme.isDark`;
 * focus rings always `intent.focusRing`. Only transform/opacity animate and
 * every transition honours `prefers-reduced-motion`.
 */
import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import { Modal } from '@infra/components/ui/common/Modal';
import { servicioToneColors } from './servicio.presentation';
import type { TServicioTone } from './servicio.presentation';

// ── Shared fragments ──────────────────────────────────────────────────────────

const focusRing = (theme: DefaultTheme) => css`
  outline: ${theme.border.width.sm} ${theme.border.style.solid} ${theme.color.intent.focusRing};
  outline-offset: 2px;
`;

const reducedMotion = css`
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const warmSurface = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.dark : theme.color.brand.gold[50];

// Dark: `neutral.light` is ≈ the modal surface, so chips / option cards / centre
// cards lost their outline — `neutral.medium` (as the Clientes cards) stays visible.
const fieldBorder = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.color.brand.gold.border;

// ── Shell ─────────────────────────────────────────────────────────────────────

export const StyledServicioModal = styled(Modal)`
  display: flex;
  flex-direction: column;
  width: calc(100% - ${({ theme }) => theme.spacing.xl});
  max-width: ${({ theme }) => theme.breakpoint.md};
  max-height: calc(100dvh - ${({ theme }) => theme.spacing['2xl']});
  background: ${({ theme }) => theme.color.background.elevated};
  border-radius: ${({ theme }) => theme.border.radius['2xl']};

  @media (min-width: ${({ theme }) => theme.breakpoint.xl}) {
    max-width: ${({ theme }) => theme.breakpoint.lg};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    inset: auto 0 0 0;
    width: 100vw;
    height: auto;
    max-height: 94dvh;
    border-radius: ${({ theme }) => theme.border.radius['2xl']}
      ${({ theme }) => theme.border.radius['2xl']} 0 0;
  }
`;

/** Body: one scrolling form column; ≥ xl adds the preview aside. */
export const StyledBody = styled(Modal.Body)`
  && {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    flex: 1 1 auto;
    min-height: 0;
    max-height: none;
    padding: 0;
    overflow: hidden;
  }

  @media (min-width: ${({ theme }) => theme.breakpoint.xl}) {
    && {
      grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
    }
  }
`;

export const StyledFormScroll = styled.div`
  min-height: 0;
  overflow-y: auto;
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg}
    ${({ theme }) => theme.spacing.lg};
  scrollbar-width: thin;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    padding: ${({ theme }) => theme.spacing.md};
  }
`;

// ── Header ────────────────────────────────────────────────────────────────────

/** Sheet grabber — decorative, phones only. */
export const StyledSheetGrabber = styled.span`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: block;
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
  gap: ${({ theme }) => theme.spacing.md};
`;

export const StyledHeaderIcon = styled.span<{ $tone: TServicioTone }>`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.spacing['2xl']};
  height: ${({ theme }) => theme.spacing['2xl']};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme, $tone }) => servicioToneColors($tone, theme).tint};
  color: ${({ theme, $tone }) => servicioToneColors($tone, theme).accent};

  svg {
    width: ${({ theme }) => theme.typography.size.lg};
    height: ${({ theme }) => theme.typography.size.lg};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    width: ${({ theme }) => theme.spacing.xl};
    height: ${({ theme }) => theme.spacing.xl};
  }
`;

export const StyledHeaderMain = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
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
  overflow-wrap: anywhere;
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

export const StyledSubtitle = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.secondary};
`;

/** Round neutral ✕ (replaces the Modal's square close button). */
export const StyledRoundClose = styled.button`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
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
    ${({ theme }) => focusRing(theme)}
  }

  ${reducedMotion}
`;

// ── Form sections ─────────────────────────────────────────────────────────────

export const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.lg};
`;

export const StyledSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

export const StyledSectionHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

export const StyledSectionTitle = styled.h3`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.intent.success : theme.color.brand.jungle[700]};
`;

/** Two-column row — one column on the sheet. */
export const StyledFormRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing.md};
  align-items: start;
`;

/** Opciones row — the two switch cards stack on the sheet (board «móvil»). */
export const StyledOptionsRow = styled(StyledFormRow)`
  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${({ theme }) => theme.spacing.sm};
  }
`;

export const StyledOptionalHint = styled.span`
  margin-left: ${({ theme }) => theme.spacing.sm};
  font-weight: ${({ theme }) => theme.typography.weight.regular};
  color: ${({ theme }) => theme.color.text.muted};
`;

/** Error summary — «Revisa N campo(s) antes de guardar: …». */
export const StyledErrorSummary = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) =>
      theme.isDark ? theme.color.intent.errorSubtle : theme.color.brand.clay.border};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.clay.tint : theme.color.brand.clay.bg};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.error : theme.color.brand.clay[600])};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};

  svg {
    flex-shrink: 0;
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
    margin-top: ${({ theme }) => theme.spacing.xxs};
  }
`;

export const StyledFormBanner = styled.div`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.color.intent.errorSubtle};
  background: ${({ theme }) => theme.color.intent.errorZone};
  color: ${({ theme }) => theme.color.text.error};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
`;

export const StyledFieldNote = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

// ── Categoría (native select + colour dot) ────────────────────────────────────

export const StyledSelectWrap = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

export const StyledSelectDot = styled.span<{ $tone: TServicioTone }>`
  position: absolute;
  left: ${({ theme }) => theme.spacing.md};
  width: ${({ theme }) => theme.spacing.sm};
  height: ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme, $tone }) => servicioToneColors($tone, theme).accent};
  pointer-events: none;
`;

export const StyledSelectChevron = styled.span`
  position: absolute;
  right: ${({ theme }) => theme.spacing.md};
  display: inline-flex;
  color: ${({ theme }) => theme.color.text.secondary};
  pointer-events: none;

  svg {
    width: ${({ theme }) => theme.typography.size.sm};
    height: ${({ theme }) => theme.typography.size.sm};
  }
`;

export const StyledSelect = styled.select<{ $hasError: boolean; $hasDot: boolean }>`
  width: 100%;
  min-height: ${({ theme }) => theme.spacing['2xl']};
  padding: 0 ${({ theme }) => theme.spacing.xl} 0
    ${({ theme, $hasDot }) => ($hasDot ? theme.spacing.xl : theme.spacing.md)};
  appearance: none;
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme, $hasError }) => ($hasError ? theme.color.intent.error : fieldBorder(theme))};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.background.card};
  color: ${({ theme }) => theme.color.text.primary};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  cursor: pointer;

  &:invalid,
  &[data-empty='true'] {
    color: ${({ theme }) => theme.color.text.placeholder};
  }

  option {
    color: ${({ theme }) => theme.color.text.primary};
  }

  &:focus-visible {
    ${({ theme }) => focusRing(theme)}
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`;

/** Trailing unit inside an Input («min», «€», «%»). */
export const StyledUnit = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
  pointer-events: none;
`;

// ── Duración chips ────────────────────────────────────────────────────────────

export const StyledChipRow = styled.div`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.xs};
  margin-top: ${({ theme }) => theme.spacing.xs};
`;

export const StyledChip = styled.button`
  min-height: ${({ theme }) => theme.spacing.xl};
  padding: 0 ${({ theme }) => theme.spacing.xs};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => fieldBorder(theme)};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.color.text.secondary};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: opacity 150ms ${({ theme }) => theme.transition.timing.easeOut};

  &[aria-pressed='true'] {
    border-color: ${({ theme }) =>
      theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};
    background: ${({ theme }) =>
      theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};
    color: ${({ theme }) =>
      theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.shell.text};
    font-weight: ${({ theme }) => theme.typography.weight.semibold};
  }

  @media (hover: hover) {
    &:hover:not(:disabled):not([aria-pressed='true']) {
      opacity: 0.75;
    }
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:focus-visible {
    ${({ theme }) => focusRing(theme)}
  }

  ${reducedMotion}
`;

// ── Precio final (read-only) ──────────────────────────────────────────────────

export const StyledPriceOutput = styled.output<{ $highlight: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: ${({ theme }) => theme.spacing['2xl']};
  padding: 0 ${({ theme }) => theme.spacing.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme, $highlight }) =>
      $highlight
        ? theme.isDark
          ? theme.color.brand.gold[400]
          : theme.color.brand.gold.border
        : 'transparent'};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme, $highlight }) =>
    $highlight
      ? theme.isDark
        ? theme.color.brand.gold.bgHero
        : theme.color.brand.gold.bg
      : warmSurface(theme)};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledPriceValue = styled.span<{ $empty: boolean }>`
  font-family: ${({ theme, $empty }) =>
    $empty ? theme.typography.font.body : theme.typography.font.display};
  font-size: ${({ theme, $empty }) =>
    $empty ? theme.typography.size.sm : theme.typography.size.xl};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme, $empty }) => ($empty ? theme.color.text.muted : theme.color.text.primary)};
  font-variant-numeric: tabular-nums;
`;

export const StyledPriceDetail = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

export const StyledFieldLabel = styled.label`
  display: block;
  margin-bottom: ${({ theme }) => theme.spacing.xs};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.color.text.primary};
`;

// ── Opciones (switch cards) ───────────────────────────────────────────────────

export const StyledOptionCard = styled.div<{ $active: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  min-width: 0;
  padding: ${({ theme }) => theme.spacing.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => fieldBorder(theme)};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme, $active }) => ($active ? warmSurface(theme) : 'transparent')};
`;

/** −/+ stepper around the sesiones input. */
export const StyledStepper = styled.div<{ $hasError: boolean }>`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xs};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme, $hasError }) => ($hasError ? theme.color.intent.error : fieldBorder(theme))};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.background.card};

  &:focus-within {
    ${({ theme }) => focusRing(theme)}
  }
`;

export const StyledStepperButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.spacing.xl};
  height: ${({ theme }) => theme.spacing.xl};
  padding: 0;
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.sm};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.dark : theme.color.background.neutral};
  color: ${({ theme }) => theme.color.text.primary};
  cursor: pointer;

  svg {
    width: ${({ theme }) => theme.typography.size.sm};
    height: ${({ theme }) => theme.typography.size.sm};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  &:focus-visible {
    ${({ theme }) => focusRing(theme)}
  }
`;

export const StyledStepperInput = styled.input`
  width: 100%;
  min-width: 0;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.color.text.primary};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-variant-numeric: tabular-nums;
  text-align: center;
  appearance: textfield;

  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }

  /* The wrapper draws the focus ring (:focus-within). */
  &:focus-visible {
    outline: none;
  }
`;

// ── Centros ───────────────────────────────────────────────────────────────────

export const StyledCentrosMeta = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

export const StyledLinkButton = styled.button`
  padding: 0;
  border: none;
  background: none;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  font: inherit;
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  cursor: pointer;

  @media (hover: hover) {
    &:hover:not(:disabled) {
      text-decoration: underline;
    }
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  &:focus-visible {
    ${({ theme }) => focusRing(theme)}
  }
`;

export const StyledCentroFieldset = styled.fieldset`
  margin: 0;
  padding: 0;
  border: none;
  min-width: 0;
`;

export const StyledCentroGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.spacing.md};
`;

export const StyledCentroCard = styled.label<{ $checked: boolean; $disabled: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-width: 0;
  min-height: ${({ theme }) => theme.spacing['2xl']};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: ${({ theme, $checked }) => ($checked ? theme.border.width.sm : theme.border.width.xs)}
    ${({ theme }) => theme.border.style.solid}
    ${({ theme, $checked }) =>
      $checked
        ? theme.isDark
          ? theme.color.brand.gold[400]
          : theme.color.brand.ink[900]
        : fieldBorder(theme)};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme, $checked }) => ($checked ? warmSurface(theme) : 'transparent')};
  color: ${({ theme }) => theme.color.text.primary};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ $disabled }) => ($disabled ? 0.6 : 1)};

  &:focus-within {
    ${({ theme }) => focusRing(theme)}
  }
`;

export const StyledCentroCheckbox = styled.input`
  flex-shrink: 0;
  width: ${({ theme }) => theme.typography.size.md};
  height: ${({ theme }) => theme.typography.size.md};
  margin: 0;
  accent-color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};
  cursor: inherit;

  /* The card draws the focus ring (:focus-within). */
  &:focus-visible {
    outline: none;
  }
`;

export const StyledCentroName = styled.span`
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const StyledCentroPin = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  color: ${({ theme }) => theme.color.text.secondary};

  svg {
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
  }
`;

export const StyledCentroSkeleton = styled.div`
  min-height: ${({ theme }) => theme.spacing['2xl']};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.background.neutral};
`;

// ── Precio final bar (below xl) ───────────────────────────────────────────────

export const StyledPriceBar = styled.div`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg};
  background: ${({ theme }) => warmSurface(theme)};
  border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};

  @media (min-width: ${({ theme }) => theme.breakpoint.xl}) {
    display: none;
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  }
`;

export const StyledPriceBarText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
`;

export const StyledPriceBarLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledPriceBarMeta = styled.span`
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
  font-variant-numeric: tabular-nums;
`;

// ── Preview aside (≥ xl) ──────────────────────────────────────────────────────

export const StyledAside = styled.aside`
  display: none;

  @media (min-width: ${({ theme }) => theme.breakpoint.xl}) {
    display: flex;
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing.lg};
    min-height: 0;
    overflow-y: auto;
    padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg}
      ${({ theme }) => theme.spacing.lg};
    background: ${({ theme }) => warmSurface(theme)};
    border-left: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.border.color.neutral.light};
    scrollbar-width: thin;
  }
`;

export const StyledAsideTitle = styled.h3`
  margin: 0 0 ${({ theme }) => theme.spacing.sm};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledPreviewCard = styled.div`
  overflow: hidden;
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => fieldBorder(theme)};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) => theme.color.background.card};
`;

export const StyledPreviewHead = styled.div<{ $tone: TServicioTone }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  background: ${({ theme, $tone }) => servicioToneColors($tone, theme).tint};
`;

export const StyledPreviewGlyph = styled.span<{ $tone: TServicioTone }>`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.spacing.xl};
  height: ${({ theme }) => theme.spacing.xl};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) => theme.color.background.card};
  color: ${({ theme, $tone }) => servicioToneColors($tone, theme).accent};

  svg {
    width: ${({ theme }) => theme.typography.size.sm};
    height: ${({ theme }) => theme.typography.size.sm};
  }
`;

export const StyledPreviewHeadText = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
`;

export const StyledPreviewCode = styled.span`
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledPreviewCategory = styled.span<{ $tone: TServicioTone }>`
  overflow: hidden;
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme, $tone }) =>
    $tone === 'neutral' ? theme.color.text.secondary : servicioToneColors($tone, theme).accent};
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const StyledEstadoPill = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) => theme.color.background.card};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.intent.success : theme.color.brand.jungle[700]};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};

  &::before {
    content: '';
    width: ${({ theme }) => theme.spacing.xs};
    height: ${({ theme }) => theme.spacing.xs};
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: currentColor;
  }
`;

export const StyledPreviewBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.body};
`;

export const StyledPreviewName = styled.p<{ $placeholder: boolean }>`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size.xl};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1.2;
  color: ${({ theme, $placeholder }) =>
    $placeholder ? theme.color.text.muted : theme.color.text.primary};
  overflow-wrap: anywhere;
`;

export const StyledPreviewDescription = styled.p`
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
`;

export const StyledPreviewTags = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.xs};
`;

export const StyledPreviewTag = styled.span<{ $variant: 'neutral' | 'gold' }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme, $variant }) =>
    $variant === 'gold'
      ? theme.isDark
        ? theme.color.brand.gold.bgHero
        : theme.color.brand.gold[100]
      : warmSurface(theme)};
  color: ${({ theme, $variant }) =>
    $variant === 'gold'
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.gold[700]
      : theme.color.text.primary};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};

  svg {
    width: ${({ theme }) => theme.typography.size.xs};
    height: ${({ theme }) => theme.typography.size.xs};
  }
`;

export const StyledPreviewMeta = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};

  svg {
    width: ${({ theme }) => theme.typography.size.xs};
    height: ${({ theme }) => theme.typography.size.xs};
  }
`;

export const StyledPreviewFoot = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  padding-top: ${({ theme }) => theme.spacing.sm};
  border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};
`;

export const StyledPreviewPrice = styled.span`
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size.xl};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  color: ${({ theme }) => theme.color.text.primary};
  font-variant-numeric: tabular-nums;
`;

/** Decorative replica of the card's «Editar» / «…» buttons (not interactive). */
export const StyledPreviewFakeButton = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => fieldBorder(theme)};
  border-radius: ${({ theme }) => theme.border.radius.full};
  color: ${({ theme }) => theme.color.text.primary};
  font-size: ${({ theme }) => theme.typography.size.xs};

  svg {
    width: ${({ theme }) => theme.typography.size.xs};
    height: ${({ theme }) => theme.typography.size.xs};
  }
`;

export const StyledPreviewActions = styled.span`
  display: inline-flex;
  gap: ${({ theme }) => theme.spacing.xs};
`;

export const StyledSummaryList = styled.dl`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  row-gap: ${({ theme }) => theme.spacing.sm};
  column-gap: ${({ theme }) => theme.spacing.md};
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};

  dt {
    color: ${({ theme }) => theme.color.text.secondary};
  }

  dd {
    margin: 0;
    color: ${({ theme }) => theme.color.text.primary};
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
`;

export const StyledSummaryAccent = styled.span`
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.clay[500] : theme.color.brand.clay[600]};
`;

export const StyledSummaryTotal = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
  margin-top: ${({ theme }) => theme.spacing.md};
  padding-top: ${({ theme }) => theme.spacing.md};
  border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.primary};
`;

// ── Footer ────────────────────────────────────────────────────────────────────

export const StyledFooter = styled(Modal.Footer)`
  && {
    flex-shrink: 0;
    border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.border.color.neutral.light};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    && {
      padding: ${({ theme }) => theme.spacing.md};
    }
  }
`;

export const StyledFooterLeft = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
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
  margin-right: ${({ theme }) => theme.spacing.xxs};
  color: ${({ theme }) => theme.color.intent.error};
`;

export const StyledUnsaved = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.secondary};

  &::before {
    content: '';
    width: ${({ theme }) => theme.spacing.sm};
    height: ${({ theme }) => theme.spacing.sm};
    border-radius: ${({ theme }) => theme.border.radius.full};
    background: ${({ theme }) =>
      theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[400]};
  }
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
