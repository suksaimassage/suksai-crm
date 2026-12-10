/**
 * DeactivateClienteDialog.styles — body pieces rendered inside the shared
 * `ActionDialog` (redesign Fase 3 «Eliminar cliente», `modales.png`).
 *
 * Theme tokens only; `brand` has no dark variant → every brand colour is gated
 * on `theme.isDark` (same mapping as ActionDialog's `danger` tone).
 */
import styled, { keyframes } from 'styled-components';

const shimmer = keyframes`
  0%   { background-position: -400px 0; }
  100% { background-position: 400px 0; }
`;

/** Clay warning box: "Este cliente tiene N cita(s) futura(s)…" + first cita. */
export const StyledCitasWarning = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  column-gap: ${({ theme }) => theme.spacing.sm};
  row-gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.lg};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme }) =>
      theme.isDark ? theme.color.intent.errorSubtle : theme.color.brand.clay.border};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.clay.tint : theme.color.brand.clay.bg};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.error : theme.color.brand.clay[600])};
  font-family: ${({ theme }) => theme.typography.font.body};

  svg {
    width: ${({ theme }) => theme.typography.size.md};
    height: ${({ theme }) => theme.typography.size.md};
    margin-top: ${({ theme }) => theme.spacing.xxs};
  }
`;

export const StyledCitasWarningText = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  line-height: 1.4;
`;

export const StyledNextCita = styled.p`
  grid-column: 2;
  margin: 0;
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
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

export const StyledLoadingRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledSkeletonBlock = styled.div<{ $w?: string }>`
  width: ${({ $w }) => $w ?? '100%'};
  height: ${({ theme }) => theme.spacing.md};
  border-radius: ${({ theme }) => theme.border.radius.sm};
  background: linear-gradient(
    90deg,
    ${({ theme }) => theme.color.background.neutral} 25%,
    ${({ theme }) => theme.color.background.card} 50%,
    ${({ theme }) => theme.color.background.neutral} 75%
  );
  background-size: 800px 100%;
  animation: ${shimmer} 1.6s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
