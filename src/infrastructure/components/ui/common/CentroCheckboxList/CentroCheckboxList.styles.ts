/**
 * CentroCheckboxList.styles — redesign Fase 5 «Terapeutas» (`modal-terapeuta.png`).
 *
 * Section head (uppercase label + «N de M» counter), one bordered card per
 * centro (two columns ≥ md, stacked below), help text under the cards.
 * Theme tokens only; `brand` has no dark variant → gated on `theme.isDark`
 * (dark borders use `neutral.medium`: `neutral.light` vanishes on the surface).
 */
import styled, { keyframes } from 'styled-components';
import type { DefaultTheme } from 'styled-components';

const cardBorder = (theme: DefaultTheme): string =>
  theme.isDark ? theme.border.color.neutral.medium : theme.color.brand.gold.border;

const cardBorderChecked = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900];

export const StyledCentroCheckboxList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
`;

export const StyledListHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
`;

export const StyledListLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.intent.success : theme.color.brand.jungle[700]};
`;

export const StyledCount = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
`;

export const StyledHelpText = styled.span`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.color.text.muted};
`;

export const StyledScrollBox = styled.div`
  min-width: 0;
`;

export const StyledGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${({ theme }) => theme.spacing.sm};

  @media (min-width: ${({ theme }) => theme.breakpoint.md}) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${({ theme }) => theme.spacing.md};
  }
`;

/** One centro: checkbox row on top, «Centro principal» radio below. */
export const StyledCentroCard = styled.div<{ readonly $checked: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  border: ${({ theme }) => theme.border.width.xs} ${({ theme }) => theme.border.style.solid}
    ${({ theme, $checked }) => ($checked ? cardBorderChecked(theme) : cardBorder(theme))};
  border-radius: ${({ theme }) => theme.border.radius.md};
  /* Inset ring thickens the selected border without shifting the layout. */
  box-shadow: ${({ theme, $checked }) =>
    $checked ? `inset 0 0 0 ${theme.border.width.xs} ${cardBorderChecked(theme)}` : 'none'};
  background: ${({ theme, $checked }) =>
    $checked
      ? theme.isDark
        ? theme.color.background.elevated
        : theme.color.brand.gold[50]
      : 'transparent'};
`;

export const StyledCentroCardTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  min-width: 0;
`;

export const StyledPrincipalBadge = styled.span`
  flex-shrink: 0;
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold.bgHero : theme.color.brand.gold[100]};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
`;

// «Centro principal» radio slot — dims itself when the centro is unchecked.
export const StyledPrincipalSlot = styled.div<{ readonly $disabled: boolean }>`
  display: flex;
  align-items: center;
  opacity: ${({ $disabled }) => ($disabled ? 0.5 : 1)};
  transition: opacity ${({ theme }) => theme.transition.duration.fast}
    ${({ theme }) => theme.transition.timing.ease};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const StyledEmptyText = styled.p`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => theme.color.text.muted};
  text-align: center;
  padding: ${({ theme }) => theme.spacing.md};
  margin: 0;
`;

const shimmer = keyframes`
  0%   { opacity: 0.6; }
  50%  { opacity: 1;   }
  100% { opacity: 0.6; }
`;

export const StyledSkeletonRow = styled.div`
  height: ${({ theme }) => theme.spacing['3xl']};
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: ${({ theme }) => theme.color.background.neutral};
  animation: ${shimmer} 1.4s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
