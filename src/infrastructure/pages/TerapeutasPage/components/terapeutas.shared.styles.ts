/**
 * terapeutas.shared.styles.ts — pill buttons and the round view-toggle shared
 * by the TerapeutasPage sections. Colour helpers live in
 * `TerapeutaCard/terapeuta.theme.ts` (also used by the card and KPI strip).
 */

import styled, { css } from 'styled-components';
import {
  controlBorder,
  pillBase,
  solidPill,
  warmFill,
} from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

export const StyledSolidPill = styled.button`
  ${solidPill}
`;

export const StyledOutlinePill = styled.button`
  ${pillBase}
  ${({ theme }) => css`
    border: ${theme.border.width.xs} solid ${controlBorder(theme)};
    background: ${theme.color.background.card};
    color: ${theme.color.text.primary};

    &:hover:not(:disabled) {
      background: ${warmFill(theme)};
    }
  `}
`;
