import styled, { css } from 'styled-components';

export const StyledAdminKpis = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;

  /* tablet: 3 columns */
  @media (max-width: ${({ theme }) => theme.breakpoint.lg}) {
    grid-template-columns: repeat(3, 1fr);
  }

  /* tablet portrait: 2 columns */
  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    grid-template-columns: repeat(2, 1fr);

    /* 5 KPIs is odd — last item stretches full width */
    & > *:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }

  /* mobile: tighter gap */
  @media (max-width: ${({ theme }) => theme.breakpoint.sm}) {
    gap: 10px;
  }
`;

export const StyledSegmented = styled.div`
  display: inline-flex;
  padding: 3px;
  gap: 2px;
  border-radius: 999px;
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.light : theme.color.neutralWarm[100]};
  border: 1px solid ${({ theme }) => theme.border.color.neutral.subtle};
`;

export const StyledSegmentBtn = styled.button<{ $active: boolean }>`
  padding: 6px 12px;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: 12px;
  font-weight: 600;
  border: none;
  border-radius: 999px;
  cursor: pointer;
  /* WCAG 2.5.5 — minimum touch target 44 × 44 px */
  min-height: 44px;
  transition:
    background 150ms,
    color 150ms;
  color: ${({ $active, theme }) =>
    $active
      ? theme.isDark
        ? theme.color.text.primary
        : theme.color.brand.ink[900]
      : theme.isDark
        ? theme.color.text.secondary
        : theme.color.brand.ink[500]};
  background: ${({ $active, theme }) =>
    $active
      ? theme.isDark
        ? theme.color.background.elevated
        : theme.color.background.card
      : 'transparent'};
  box-shadow: ${({ $active }) => ($active ? '0 1px 2px 0 oklch(0.11 0.018 67 / 0.08)' : 'none')};

  &:hover:not([data-active='true']) {
    background: ${({ theme }) =>
      theme.isDark ? theme.color.background.neutral : 'rgba(0, 0, 0, 0.04)'};
    color: ${({ theme }) => theme.color.text.primary};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.brand.gold[400]};
    outline-offset: 2px;
  }
`;

/**
 * View + rail. ≥ xl the rail sits on the right (320 px); below xl it goes under
 * the view (the rail lays its own cards out in 2 columns on tablet, 1 on mobile).
 */
export const StyledAdminGrid = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-columns: minmax(0, 1fr) 320px;
      gap: ${theme.spacing.lg};
    }
  `}
`;

/** Main view column — `min-width: 0` lets wide grids scroll inside it. */
export const StyledAdminMain = styled.div`
  min-width: 0;
`;

export const StyledKpiMiniCard = styled.article<{ $accent: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px;
  border-radius: 14px;
  border: 1px solid ${({ theme }) => theme.border.color.neutral.light};
  overflow: hidden;
  position: relative;

  background: ${({ $accent, theme }) =>
    $accent
      ? `radial-gradient(ellipse at 20% 12%, ${theme.color.brand.gold.bgHero}, transparent 55%),
         linear-gradient(180deg, ${theme.color.brand.ink[900]} 0%, ${theme.color.brand.jungle[700]} 100%)`
      : theme.color.background.card};
`;

export const StyledKpiMiniLabel = styled.span<{ $accent: boolean }>`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: ${({ $accent, theme }) =>
    $accent
      ? theme.color.brand.gold[300]
      : theme.isDark
        ? theme.color.text.secondary
        : theme.color.brand.ink[500]};
`;

export const StyledKpiMiniValue = styled.span<{ $accent: boolean }>`
  font-family: ${({ theme }) => theme.typography.font.display};
  font-size: ${({ theme }) => theme.typography.size['3xl']};
  font-weight: 300;
  line-height: 1;
  color: ${({ $accent, theme }) =>
    $accent
      ? theme.color.brand.gold[50]
      : theme.isDark
        ? theme.color.text.primary
        : theme.color.brand.ink[900]};

  em {
    font-style: normal;
    font-size: 0.55em;
    color: ${({ $accent, theme }) =>
      $accent
        ? theme.color.brand.gold[300]
        : theme.isDark
          ? theme.color.text.secondary
          : theme.color.brand.ink[500]};
  }

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    font-size: ${({ theme }) => theme.typography.size['2xl']};
  }
`;

export const StyledKpiMiniSub = styled.span<{ $accent: boolean }>`
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: 11.5px;
  color: ${({ $accent, theme }) =>
    $accent
      ? theme.color.brand.gold.subText
      : theme.isDark
        ? theme.color.text.secondary
        : theme.color.brand.ink[500]};
  margin-top: 2px;
`;

/** Configuration empty-state wrapper when the user has no centre (§3.8). */
export const StyledNullCentroWrap = styled.div`
  padding: 48px 24px;
  background: ${({ theme }) => theme.color.background.card};
  border: 1px solid ${({ theme }) => theme.border.color.neutral.light};
  border-radius: 16px;
`;

export const StyledModeEmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 48px 24px;
  background: ${({ theme }) => theme.color.background.card};
  border: 1px solid ${({ theme }) => theme.border.color.neutral.light};
  border-radius: 16px;
  text-align: center;
  font-family: ${({ theme }) => theme.typography.font.body};
  color: ${({ theme }) => (theme.isDark ? theme.color.text.secondary : theme.color.brand.ink[500])};
`;
