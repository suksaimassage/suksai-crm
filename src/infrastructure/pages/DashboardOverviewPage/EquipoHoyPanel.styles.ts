/**
 * EquipoHoyPanel.styles.ts
 *
 * «Equipo hoy»: one entry per therapist.
 *
 *   < xl  stacked rows   [avatar] Name / «2 citas · 3h» ………… 30%
 *                        ━━━━━━━━━━━━━━━━━━━━━━━━━ occupancy
 *                        Libre de 11:30 a 16:00
 *   ≥ xl  columns        [avatar] Name / meta
 *                        ━━━━━━━━━━━━━━
 *                        Libre de 11:30 a 16:00 …… 30%
 */

import styled, { css } from 'styled-components';

export const StyledTeamList = styled.ul`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;

    > li {
      padding: ${theme.spacing.md} 0;
      border-top: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    }

    @media (min-width: ${theme.breakpoint.xl}) {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: ${theme.spacing.md};

      > li {
        padding: 0;
        border-top: none;
      }
    }
  `}
`;

export const StyledMember = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'avatar who pct'
      'bar bar bar'
      'free free free';
    align-items: center;
    column-gap: ${theme.spacing.sm};
    row-gap: ${theme.spacing.sm};

    @media (min-width: ${theme.breakpoint.xl}) {
      grid-template-areas:
        'avatar who who'
        'bar bar bar'
        'free free pct';
    }
  `}
`;

export const StyledAvatarSlot = styled.span`
  grid-area: avatar;
`;

export const StyledWho = styled.div`
  grid-area: who;
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledName = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledMemberMeta = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

export const StyledPct = styled.span`
  ${({ theme }) => css`
    grid-area: pct;
    justify-self: end;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.lg};
    font-weight: ${theme.typography.weight.medium};
    color: ${theme.color.text.primary};
  `}
`;

export const StyledBarSlot = styled.span`
  grid-area: bar;
`;

export const StyledFree = styled.span`
  ${({ theme }) => css`
    grid-area: free;
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;
