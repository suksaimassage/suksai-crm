/**
 * TerapeutasHeader.styles.ts
 *
 *   ≥ md   [eyebrow / «Terapeutas» / description]     [Exportar] [+ Nuevo terapeuta]
 *   < md   eyebrow / title / description / [ + Nuevo terapeuta (full width) ]
 */

import styled, { css } from 'styled-components';
import { eyebrowText } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

export const StyledHeader = styled.header`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};

    @media (min-width: ${theme.breakpoint.md}) {
      flex-direction: row;
      align-items: flex-end;
      justify-content: space-between;
      gap: ${theme.spacing.lg};
    }
  `}
`;

export const StyledTitleBlock = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledEyebrow = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${eyebrowText(theme)};
  `}
`;

export const StyledTitle = styled.h1`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['3xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['4xl']};
    }
  `}
`;

export const StyledDescription = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${theme.color.text.secondary};
  `}
`;

export const StyledActions = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing.sm};

    > :last-child {
      flex: 1 1 auto;
    }

    @media (min-width: ${theme.breakpoint.md}) {
      flex-shrink: 0;

      > :last-child {
        flex: 0 0 auto;
      }
    }
  `}
`;

/** «Exportar» — hidden below md (design keeps only «Nuevo terapeuta»). */
export const StyledExportSlot = styled.div`
  ${({ theme }) => css`
    display: none;

    @media (min-width: ${theme.breakpoint.md}) {
      display: flex;
    }
  `}
`;
