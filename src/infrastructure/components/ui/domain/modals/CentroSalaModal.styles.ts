/**
 * CentroSalaModal.styles.ts — shared skin of `CentroModal` and `SalaModal`
 * (redesign Fase 6 «Centros y salas», `modal-centro.png` / `modal-sala.png`).
 *
 * Header typography (eyebrow, display title, subtitle, round ✕, sheet grabber)
 * is reused from `ServicioModal.styles` so every redesigned CRUD modal shares
 * one look. This file only owns what is specific to these two forms: the
 * compact card shell, the header icon square, the «CENTRO» context band, the
 * «activo» switch card and the footer that becomes two wide buttons on phones.
 *
 * Theme tokens only. Dark: fills → `background.elevated`, borders →
 * `border.color.neutral.medium`, focus → `intent.focusRing` (brand palettes have
 * no dark variant, so they are gated on `theme.isDark`). ≤ md: bottom sheet.
 */
import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';
import { Modal } from '@infra/components/ui/common/Modal';
import { StyledMessageSlot } from '@infra/components/ui/common/FormField/FormField.styles';

export {
  StyledEyebrow,
  StyledHeaderMain,
  StyledHeaderRow,
  StyledRoundClose,
  StyledSheetGrabber,
  StyledSubtitle,
  StyledTitle,
} from './ServicioModal.styles';

// ── Fragments ─────────────────────────────────────────────────────────────────

const phone = (theme: DefaultTheme): string => `(max-width: ${theme.breakpoint.md})`;

const warmFill = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.brand.gold[50];

const warmBorder = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.color.brand.gold.border;

// ── Shell ─────────────────────────────────────────────────────────────────────

/** Width comes from the Modal `size` prop (centro → md, sala → sm). */
export const StyledEntityModal = styled(Modal)`
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - ${({ theme }) => theme.spacing['2xl']});
  background: ${({ theme }) => theme.color.background.elevated};
  border-radius: ${({ theme }) => theme.border.radius['2xl']};

  @media ${({ theme }) => phone(theme)} {
    inset: auto 0 0 0;
    width: 100vw;
    max-width: none;
    height: auto;
    max-height: 94dvh;
    border-radius: ${({ theme }) => theme.border.radius['2xl']}
      ${({ theme }) => theme.border.radius['2xl']} 0 0;
  }
`;

/** Header icon square: soft neutral on create, gold on edit. */
export const StyledHeaderIcon = styled.span<{ $variant: 'soft' | 'gold' }>`
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.spacing['2xl']};
  height: ${({ theme }) => theme.spacing['2xl']};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme, $variant }) => {
    if ($variant === 'gold')
      return theme.isDark ? theme.color.brand.gold.bgHero : theme.color.brand.gold[100];
    return theme.isDark ? theme.color.background.dark : theme.color.background.neutral;
  }};
  color: ${({ theme, $variant }) => {
    if ($variant === 'gold')
      return theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700];
    return theme.color.text.primary;
  }};

  svg {
    width: ${({ theme }) => theme.typography.size.lg};
    height: ${({ theme }) => theme.typography.size.lg};
  }

  @media ${({ theme }) => phone(theme)} {
    width: ${({ theme }) => theme.spacing.xl};
    height: ${({ theme }) => theme.spacing.xl};
  }
`;

// ── Body ──────────────────────────────────────────────────────────────────────

export const StyledBody = styled(Modal.Body)`
  && {
    flex: 1 1 auto;
    min-height: 0;
    max-height: none;
    padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.lg}
      ${({ theme }) => theme.spacing.lg};
    overflow-y: auto;
    scrollbar-width: thin;
  }

  @media ${({ theme }) => phone(theme)} {
    && {
      padding: ${({ theme }) => theme.spacing.md};
    }
  }
`;

export const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.md};

  /* FormField always reserves a message line; on top of this gap it left
     ~40px holes. Only take space when there is an error or helper text. */
  ${StyledMessageSlot}:empty {
    display: none;
  }
`;

/** Two columns; collapses to one on phones unless `$keepOnPhone` (Ciudad + CP). */
export const StyledFormRow = styled.div<{ $keepOnPhone?: boolean; $narrowFirst?: boolean }>`
  display: grid;
  grid-template-columns: ${({ $narrowFirst }) =>
    $narrowFirst ? 'minmax(0, 1fr) minmax(0, 2.4fr)' : 'repeat(2, minmax(0, 1fr))'};
  gap: ${({ theme }) => theme.spacing.md};

  @media ${({ theme }) => phone(theme)} {
    grid-template-columns: ${({ $keepOnPhone }) =>
      $keepOnPhone ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)'};
  }
`;

export const StyledFormBanner = styled.div`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.intent.errorZone};
  color: ${({ theme }) => theme.color.text.error};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
`;

const warmCard = css`
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) => warmBorder(theme)};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  background: ${({ theme }) => warmFill(theme)};
`;

/** «📍 CENTRO  Estudio Suksai Centro» context band (sala modal). */
export const StyledContextBand = styled.div`
  ${warmCard}
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-width: 0;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.body};

  svg {
    flex-shrink: 0;
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
    color: ${({ theme }) =>
      theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  }
`;

export const StyledContextLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.text.secondary};
`;

export const StyledContextValue = styled.span`
  min-width: 0;
  overflow: hidden;
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => theme.color.text.primary};
  text-overflow: ellipsis;
  white-space: nowrap;
`;

/** «Centro activo / Sala activa» card — text on the left, switch on the right. */
export const StyledActiveCard = styled.div`
  ${warmCard}
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};

  /* The common Switch renders track-then-text; the board puts text first. */
  label {
    flex-direction: row-reverse;
    justify-content: space-between;
    width: 100%;
  }
`;

export const StyledFieldIcon = styled.span`
  display: inline-flex;
  color: ${({ theme }) => theme.color.text.secondary};

  svg {
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
  }
`;

// ── Footer ────────────────────────────────────────────────────────────────────

export const StyledFooter = styled(Modal.Footer)`
  && {
    flex-shrink: 0;
    flex-wrap: wrap;
    gap: ${({ theme }) => theme.spacing.sm};
    border-top: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
      ${({ theme }) =>
        theme.isDark ? theme.border.color.neutral.medium : theme.border.color.neutral.light};
  }

  @media ${({ theme }) => phone(theme)} {
    && {
      padding: ${({ theme }) => theme.spacing.md};
    }
  }
`;

/** «Eliminar …» slot. On phones it takes its own full-width row above. */
export const StyledFooterLeft = styled.div`
  display: flex;
  align-items: center;
  margin-right: auto;

  &:empty {
    display: none;
  }

  @media ${({ theme }) => phone(theme)} {
    flex: 1 1 100%;
    margin-right: 0;

    & > button {
      flex: 1 1 auto;
    }
  }
`;

/** «Entendido» spans the dialog width (board); ActionDialog right-aligns a lone action. */
export const StyledWideActions = styled.div`
  & > div > button {
    flex: 1 1 auto;
  }
`;

/** Cancelar + submit. On the sheet both split the width (submit wider). */
export const StyledFooterRight = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  margin-left: auto;

  @media ${({ theme }) => phone(theme)} {
    flex: 1 1 100%;
    margin-left: 0;

    & > button {
      flex: 1 1 0;
    }

    & > button[type='submit'] {
      flex-grow: 1.6;
    }
  }
`;
