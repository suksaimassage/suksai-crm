/**
 * ClientesDetailSheet.styles.ts — container of the detail panel below xl.
 *
 *   md–xl  right-hand side sheet (max 420px, full height) over a scrim
 *   < md   full-screen sheet
 *
 * Enter animation: transform + opacity only, disabled with reduced motion.
 * z-index `overlay` keeps the edit / delete / reactivate modals (`modal`) above.
 */

import styled, { css, keyframes } from 'styled-components';

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const slideFromRight = keyframes`
  from { transform: translateX(24px); opacity: 0; }
  to { transform: none; opacity: 1; }
`;

const slideFromBottom = keyframes`
  from { transform: translateY(24px); opacity: 0; }
  to { transform: none; opacity: 1; }
`;

export const StyledScrim = styled.div`
  ${({ theme }) => css`
    position: fixed;
    inset: 0;
    z-index: ${theme.zIndex.overlay};
    background: ${theme.color.overlay.dark};
    animation: ${fadeIn} ${theme.transition.duration.base} ${theme.transition.timing.easeOut};

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  `}
`;

export const StyledSheet = styled.div`
  ${({ theme }) => css`
    position: fixed;
    inset: 0;
    z-index: ${theme.zIndex.overlay};
    display: flex;
    flex-direction: column;
    background: ${theme.color.background.card};
    animation: ${slideFromBottom} ${theme.transition.duration.slow}
      ${theme.transition.timing.drawer};

    /* The panel fills the sheet and scrolls inside it. */
    > * {
      flex: 1 1 auto;
      min-height: 0;
      border-radius: 0;
      border: none;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      left: auto;
      width: min(420px, 100%);
      box-shadow: ${theme.effect.shadow.outer.lg};
      animation-name: ${slideFromRight};
    }

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  `}
`;
