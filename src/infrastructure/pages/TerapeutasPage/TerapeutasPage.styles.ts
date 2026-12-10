/**
 * TerapeutasPage.styles.ts — page-level layout of Terapeutas (redesign Fase 5).
 *
 *   header · KPIs · toolbar (full width, common to both tabs)
 *   page tabs  [👤 Directorio 4] [▦ Horarios 21]   (line tabs, dark count when active)
 *   Directorio: title row · cards (4 / 3 / 2 / 1 columns by container width) or
 *               rows · «Sumar una nueva mano» band
 *
 * Every grid track is `minmax(0, …)` so long content never pushes the
 * document into horizontal scroll at 375 / 768 / 1280 / 1366 / 1440.
 */

import styled, { css } from 'styled-components';
import {
  softBorder,
  solidFill,
  solidText,
  warmFill,
} from '@infra/components/ui/domain/TerapeutaCard/terapeuta.theme';

export const StyledTerapeutasPage = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
    padding: ${theme.spacing.md} 0 ${theme.spacing.xl};

    @media (min-width: ${theme.breakpoint.md}) {
      padding-top: ${theme.spacing.lg};
    }
  `}
`;

/**
 * Restyles the shared `Tabs` (variant="line") as the redesign's page tabs:
 * neutral underline, dark underline + dark count badge on the active tab.
 * The badge is the trigger's 3rd child (icon · label · badge).
 */
export const StyledPageTabs = styled.div`
  ${({ theme }) => css`
    min-width: 0;

    [role='tablist'] {
      gap: ${theme.spacing.md};
      border-bottom-color: ${softBorder(theme)};
    }

    [role='tab'] {
      padding: 0 ${theme.spacing.sm};
      color: ${theme.color.text.secondary};
      font-weight: ${theme.typography.weight.medium};
    }

    [role='tab']:hover {
      color: ${theme.color.text.primary};
    }

    [role='tab'][aria-selected='true'] {
      color: ${theme.color.text.primary};
      font-weight: ${theme.typography.weight.semibold};
      border-bottom-color: ${solidFill(theme)};
    }

    [role='tab']:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: -2px;
    }

    [role='tab'] > span:nth-child(3) {
      min-width: 22px;
      height: 20px;
      padding: 0 ${theme.spacing.xs};
      background: ${warmFill(theme)};
      color: ${theme.color.text.secondary};
      font-variant-numeric: tabular-nums;
    }

    [role='tab'][aria-selected='true'] > span:nth-child(3) {
      background: ${solidFill(theme)};
      color: ${theme.isDark ? solidText(theme) : theme.color.brand.gold[300]};
    }

    [role='tabpanel'] {
      padding: ${theme.spacing.md} 0 0;
    }
  `}
`;

// ── Directorio ──────────────────────────────────────────────────────────────

export const StyledDirectorio = styled.section`
  ${({ theme }) => css`
    container: terapeutas-dir / inline-size;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledCardGrid = styled.ul`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};
    margin: 0;
    padding: 0;
    list-style: none;

    @container terapeutas-dir (min-width: 560px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @container terapeutas-dir (min-width: 900px) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    @container terapeutas-dir (min-width: 1180px) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  `}
`;

export const StyledCardItem = styled.li`
  display: flex;
  min-width: 0;

  > * {
    flex: 1 1 auto;
  }
`;

export const StyledRowList = styled.ul`
  ${({ theme }) => css`
    container: terapeutas-list / inline-size;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: 0;
    list-style: none;
  `}
`;
