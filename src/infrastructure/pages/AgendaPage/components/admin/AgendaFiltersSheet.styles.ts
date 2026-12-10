import styled, { css } from 'styled-components';
import { Modal } from '@infra/components/ui/common/Modal';

/**
 * Bottom sheet on mobile. The shared Modal goes full-viewport below md; the
 * doubled class raises specificity so the sheet keeps its natural height and is
 * pinned to the bottom edge with rounded top corners.
 */
export const StyledSheet = styled(Modal)`
  ${({ theme }) => css`
    && {
      @media (max-width: ${theme.breakpoint.md}) {
        inset: auto 0 0 0;
        height: auto;
        max-height: 90dvh;
        border-radius: ${theme.border.radius['2xl']} ${theme.border.radius['2xl']} 0 0;
      }
    }
  `}
`;

export const StyledSection = styled.section`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};

    & + & {
      margin-top: ${theme.spacing.lg};
    }
  `}
`;

export const StyledSectionHead = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
  `}
`;

export const StyledSectionTitle = styled.h3`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledSectionHint = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

export const StyledChoiceList = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm};
  `}
`;

export const StyledChoice = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.sm};
    min-height: 40px;
    padding: 0 ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    border: ${theme.border.width.xs} solid
      ${theme.isDark ? theme.border.color.neutral.medium : theme.color.neutralWarm[200]};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    cursor: pointer;

    &[aria-pressed='true'] {
      border-color: transparent;
      background: ${theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};
      color: ${theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.shell.text};
      font-weight: ${theme.typography.weight.semibold};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 2px;
    }
  `}
`;

export const StyledFooterActions = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: ${theme.spacing.sm};
    width: 100%;
  `}
`;
