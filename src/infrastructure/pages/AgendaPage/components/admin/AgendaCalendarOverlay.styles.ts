import styled from 'styled-components';

/**
 * AgendaCalendarOverlay.styles — Penpot "Agenda - Admin - Modals" boards
 * (Overlay Nueva/Editar cita · Escritorio / Tablet / Móvil).
 *
 * The overlay is NOT the generic `Modal` (its sizes cannot host the full-width
 * layout), so it replicates the Modal a11y contract with its own scrim + card:
 * header → week band → body → footer. Three layouts:
 *  - Desktop (> xl): card up to 1580px wide, week band + body in three columns
 *    (month calendar | kanban | form). The card's height follows the form,
 *    which is always shown whole; the kanban scrolls internally and the body
 *    only scrolls when the form exceeds the viewport.
 *  - Tablet (md – xl): no week band; body is ONE scroll — calendar + kanban
 *    side by side on top, the form full width below.
 *  - Phone (< md): bottom sheet whose body is ONE scroll — calendar → stacked
 *    kanban → single-column form → required note, footer actions full width.
 * Only theme tokens; `brand` has no dark variant → gated on `theme.isDark`;
 * focus ring is always `intent.focusRing`.
 */

/**
 * Short viewports (e.g. 1366×768 laptops): the chrome around the form (scrim
 * inset, header, week band, footer) tightens so the desktop form still fits
 * without scrolling. The theme only has width breakpoints, hence the named
 * local height threshold.
 */
const SHORT_VIEWPORT = '(max-height: 820px)';

export const StyledOverlayScrim = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.overlay};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing.xl};
  background: ${({ theme }) => theme.color.background.overlay};

  @media ${SHORT_VIEWPORT} {
    padding: ${({ theme }) => theme.spacing.md};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    align-items: flex-end;
    padding: ${({ theme }) => theme.spacing.xl} 0 0;
  }
`;

export const StyledOverlayCard = styled.div`
  position: relative;
  z-index: ${({ theme }) => theme.zIndex.modal};
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1580px;
  /* Desktop: height follows the content (at least the whole form), capped by the viewport. */
  height: auto;
  max-height: calc(100dvh - 2 * ${({ theme }) => theme.spacing.xl});

  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    height: 100%;
  }

  @media ${SHORT_VIEWPORT} {
    max-height: calc(100dvh - 2 * ${({ theme }) => theme.spacing.md});
  }
  background: ${({ theme }) => theme.color.background.elevated};
  border-radius: ${({ theme }) => theme.border.radius['3xl']};
  box-shadow: ${({ theme }) => theme.effect.shadow.outer.md};
  overflow: hidden;

  /* Phone / small tablet: bottom sheet filling the viewport below the top inset. */
  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    max-width: 100%;
    max-height: 100%;
    border-radius: ${({ theme }) => theme.border.radius['3xl']}
      ${({ theme }) => theme.border.radius['3xl']} 0 0;
  }
`;

/** Sheet grabber — decorative, phones only. */
export const StyledOverlayGrabber = styled.span`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: block;
    align-self: center;
    flex-shrink: 0;
    width: ${({ theme }) => theme.spacing.xl};
    height: ${({ theme }) => theme.spacing.xs};
    margin-top: ${({ theme }) => theme.spacing.sm};
    border-radius: ${({ theme }) => theme.border.radius.full};
    /* strong: the light border equals the dark card surface (invisible grabber). */
    background: ${({ theme }) => theme.border.color.neutral.strong};
  }
`;

// ── Header: eyebrow + title, week nav, close ─────────────────────────────────

export const StyledOverlayHeader = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
  flex-shrink: 0;
  padding: ${({ theme }) => theme.spacing.lg} ${({ theme }) => theme.spacing.xl};

  @media ${SHORT_VIEWPORT} {
    padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.xl};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    align-items: center;
    padding: ${({ theme }) => theme.spacing.md};
    border-bottom: ${({ theme }) => theme.border.width.xs}
      ${({ theme }) => theme.border.style.solid} ${({ theme }) => theme.border.color.neutral.light};
  }
`;

export const StyledOverlayHeaderMain = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

export const StyledOverlayEyebrow = styled.p`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
`;

export const StyledOverlayTitle = styled.h2`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['3xl']};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  line-height: 1.15;
  color: ${({ theme }) => theme.color.text.primary};
`;

export const StyledOverlayHeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.lg};
  flex-shrink: 0;
`;

/** Week navigation (‹ Hoy ›), centred above the month calendar. */
export const StyledOverlayNav = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm};

  /* The sheet has no week band, so week navigation has nothing to drive. */
  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: none;
  }
`;

/** Round neutral button (week prev/next, close). */
export const StyledOverlayRoundButton = styled.button`
  display: inline-flex;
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
  transition: transform 150ms ${({ theme }) => theme.transition.timing.easeOut};

  svg {
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
  }

  @media (hover: hover) {
    &:hover {
      transform: scale(1.06);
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

export const StyledOverlayTodayChip = styled.button`
  display: inline-flex;
  align-items: center;
  height: ${({ theme }) => theme.spacing.xl};
  padding: 0 ${({ theme }) => theme.spacing.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) =>
      theme.isDark ? theme.border.color.neutral.light : theme.color.brand.gold.border};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.color.text.primary};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
  cursor: pointer;

  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: 2px;
  }
`;

// ── Week band ─────────────────────────────────────────────────────────────────

export const StyledWeekBand = styled.div`
  flex-shrink: 0;
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.xl};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.light : theme.color.brand.gold[50]};
  border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};
  border-bottom: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};

  @media ${SHORT_VIEWPORT} {
    padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.xl};
  }

  /* Tablet + phone: the month calendar in the body replaces the band. */
  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    display: none;
  }
`;

// ── Body: calendar | kanban | form ───────────────────────────────────────────

export const StyledOverlayBody = styled.div`
  display: grid;
  grid-template-columns: minmax(260px, 320px) minmax(0, 1fr) minmax(0, 1.2fr);
  grid-template-areas: 'calendar kanban form';
  /* The row takes the form's natural height; the body only scrolls as a
     fallback when that exceeds the viewport cap of the card. */
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;

  /* Tablet: one scroll — calendar + kanban on top, form full width below. */
  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    grid-template-columns: minmax(240px, 2fr) minmax(0, 3fr);
    grid-template-areas:
      'calendar kanban'
      'form form';
    grid-template-rows: auto auto;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    display: flex;
    flex-direction: column;
  }
`;

/** Month calendar card — first column (desktop), top-left (tablet), top (phone). */
/** First column: week navigation (‹ Hoy ›) stacked above the month calendar. */
export const StyledCalendarColumn = styled.div`
  grid-area: calendar;
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
  flex-shrink: 0;
  margin: ${({ theme }) => theme.spacing.lg} 0 ${({ theme }) => theme.spacing.lg}
    ${({ theme }) => theme.spacing.xl};

  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    margin: ${({ theme }) => theme.spacing.md} 0 ${({ theme }) => theme.spacing.md}
      ${({ theme }) => theme.spacing.lg};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    margin: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.md} 0;
  }
`;

export const StyledCalendarArea = styled.section`
  padding: ${({ theme }) => theme.spacing.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  background: ${({ theme }) => theme.color.background.card};
`;

/** "* Campos obligatorios" at the end of the scroll — phones only. */
export const StyledMobileRequiredNote = styled.p`
  flex-shrink: 0;
  margin: 0;
  padding: 0 ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

export const StyledKanbanArea = styled.div`
  grid-area: kanban;
  display: flex;
  flex-direction: column;
  /* Desktop: never sizes the row (height 0) but fills it (min-height 100% of
     the grid area), so a busy day scrolls inside the kanban instead of
     stretching the card beyond the form. */
  height: 0;
  min-height: 100%;
  padding: ${({ theme }) => theme.spacing.lg};
  border-right: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};

  /* Tablet: beside the calendar, natural height inside the body scroll. */
  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    height: auto;
    min-height: 0;
    padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg};
    border-right: none;
  }

  /* Phone: stacked under the calendar. */
  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    flex-shrink: 0;
    padding: ${({ theme }) => theme.spacing.md};
    border-bottom: ${({ theme }) => theme.border.width.xs}
      ${({ theme }) => theme.border.style.solid} ${({ theme }) => theme.border.color.neutral.light};
  }
`;

/**
 * Host column for the embedded inline `CitaModal`. Natural height on every
 * layout — the form is never clipped or scrolled on its own; on desktop it
 * sets the body row height, below xl the body is the only scroll container.
 */
export const StyledFormArea = styled.div`
  grid-area: form;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: visible;

  & > * {
    flex: none;
    overflow: visible;
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.xl}) {
    border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) => theme.border.color.neutral.light};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    border-top: none;
  }
`;

// ── Footer: required note + the form's actions (portalled in) ────────────────

export const StyledOverlayFooter = styled.footer`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.md};
  flex-shrink: 0;
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.xl};
  border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => theme.border.color.neutral.light};

  @media ${SHORT_VIEWPORT} {
    padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.xl};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    padding: ${({ theme }) => theme.spacing.md};
    padding-bottom: max(${({ theme }) => theme.spacing.md}, env(safe-area-inset-bottom, 16px));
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

export const StyledFooterActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.spacing.md};
  flex: 1;
  min-width: 0;

  /* Phones: Cancelar | Crear cita split the full width. */
  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    & > *,
    & > * > * {
      flex: 1;
    }
  }
`;

/** Visually hidden polite live region — announces day changes to screen readers. */
export const StyledLiveRegion = styled.div`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
`;
