/**
 * TerapeutaRow.styles.ts — compact row of the «lista» view.
 *
 * The list is a size container (`terapeutas-list`, set by the page):
 *
 *   container ≥ 900px  [AV] Nombre (pill) | Especialidades | Semana | Próxima | Ses. | € | ⋮
 *                           ⌁ Masajista
 *   narrower           [AV] Nombre (pill)                                    ⋮
 *                           ⌁ Masajista
 *                           Especialidades · Semana · Próxima · …  (wrapping cells)
 */

import styled, { css } from 'styled-components';
import type { TTerapeutaTone } from '@infra/utils/terapeutas.directory';
import {
  cardSurface,
  eyebrowText,
  goldText,
  toneText,
  toneTint,
} from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

const WIDE = '@container terapeutas-list (min-width: 900px)';

export const StyledRow = styled.article`
  ${cardSurface}
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'avatar identity menu'
      'avatar meta meta';
    align-items: center;
    gap: ${theme.spacing.sm} ${theme.spacing.md};
    min-width: 0;
    padding: ${theme.spacing.sm} ${theme.spacing.md};

    > :last-child {
      grid-area: menu;
    }

    ${WIDE} {
      grid-template-columns: auto minmax(0, 15rem) minmax(0, 1fr) auto;
      grid-template-areas: 'avatar identity meta menu';
    }
  `}
`;

export const StyledRowAvatar = styled.span<{ readonly $tone: TTerapeutaTone }>`
  ${({ theme, $tone }) => css`
    grid-area: avatar;
    align-self: start;
    display: inline-grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: ${theme.border.radius.full};
    background: ${toneTint(theme, $tone)};
    color: ${toneText(theme, $tone)};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};

    ${WIDE} {
      align-self: center;
    }
  `}
`;

export const StyledRowIdentity = styled.div`
  ${({ theme }) => css`
    grid-area: identity;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
  `}
`;

export const StyledRowTop = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${theme.spacing.xs} ${theme.spacing.sm};
    min-width: 0;

    /* The card's estado pill carries a top margin for the card header. */
    > span {
      margin-top: 0;
    }
  `}
`;

export const StyledRowName = styled.h3`
  ${({ theme }) => css`
    margin: 0;
    min-width: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.md};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.primary};
    overflow-wrap: anywhere;
  `}
`;

export const StyledRowRole = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.spacing.xs};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};

    svg {
      width: 13px;
      height: 13px;
      flex-shrink: 0;
      color: ${eyebrowText(theme)};
    }
  `}
`;

export const StyledRowMeta = styled.div`
  ${({ theme }) => css`
    grid-area: meta;
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm} ${theme.spacing.lg};
    min-width: 0;

    ${WIDE} {
      display: grid;
      grid-template-columns: minmax(0, 2fr) repeat(4, minmax(0, 1fr));
      gap: ${theme.spacing.md};
    }
  `}
`;

export const StyledRowCell = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;

    /* Reception rows have 4 cells: the last one takes the 2 figure columns. */
    &:last-child:nth-child(4) {
      ${WIDE} {
        grid-column: span 2;
      }
    }
  `}
`;

export const StyledRowCellLabel = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs'] ?? theme.typography.size.xs};
    font-weight: ${theme.typography.weight.medium};
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${theme.color.text.secondary};
    white-space: nowrap;
  `}
`;

export const StyledRowCellValue = styled.span<{ readonly $money?: boolean }>`
  ${({ theme, $money = false }) => css`
    min-width: 0;
    font-family: ${$money ? theme.typography.font.display : theme.typography.font.body};
    font-size: ${$money ? theme.typography.size.md : theme.typography.size.sm};
    color: ${$money ? goldText(theme) : theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-variant-numeric: tabular-nums;
  `}
`;
