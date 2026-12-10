/**
 * ClientesHeader — page heading of the client list (Fase 3 · bloque B).
 *
 * Eyebrow, the single page h1 «Clientes.», a one-line summary and the two
 * actions. Desktop/tablet: «Exportar» (outline pill) + «Nuevo cliente» (dark
 * pill). Mobile: «Nuevo cliente» full width + a square export icon button.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { IcoDownload, IcoPlus } from './clientes.icons';
import {
  StyledOutlinePill,
  StyledRoundIconButton,
  StyledSolidPill,
} from './clientes.shared.styles';
import {
  StyledActions,
  StyledEyebrow,
  StyledHeader,
  StyledSummary,
  StyledTitle,
  StyledTitleBlock,
  StyledTitleRow,
} from './ClientesHeader.styles';

interface IClientesHeaderProps {
  readonly totalClientes: number;
  readonly nuevos30Dias: number;
  readonly isLoading: boolean;
  readonly isMobile: boolean;
  /** False when the current (filtered) list is empty. */
  readonly canExport: boolean;
  readonly onExport: () => void;
  readonly onCreate: () => void;
}

export const ClientesHeader = ({
  totalClientes,
  nuevos30Dias,
  isLoading,
  isMobile,
  canExport,
  onExport,
  onCreate,
}: IClientesHeaderProps): ReactElement => {
  const { t } = useTranslation('clientes');

  const summary = `${t('header.summaryClientes', { count: totalClientes })} · ${t(
    'header.summaryNuevos',
    { count: nuevos30Dias },
  )}`;

  const exportTitle = canExport ? t('header.exportAria') : t('header.exportEmpty');

  return (
    <StyledHeader>
      <StyledTitleBlock>
        <StyledEyebrow>{t('page.eyebrow')}</StyledEyebrow>
        <StyledTitleRow>
          <StyledTitle>{t('header.title')}</StyledTitle>
          <StyledSummary aria-live="polite">{isLoading ? ' ' : summary}</StyledSummary>
        </StyledTitleRow>
      </StyledTitleBlock>

      <StyledActions>
        {isMobile ? (
          <>
            <StyledSolidPill type="button" onClick={onCreate}>
              <IcoPlus />
              {t('actions.add')}
            </StyledSolidPill>
            <StyledRoundIconButton
              type="button"
              $size="lg"
              onClick={onExport}
              disabled={!canExport}
              aria-label={exportTitle}
              title={exportTitle}
            >
              <IcoDownload />
            </StyledRoundIconButton>
          </>
        ) : (
          <>
            <StyledOutlinePill
              type="button"
              onClick={onExport}
              disabled={!canExport}
              title={exportTitle}
            >
              <IcoDownload />
              {t('header.export')}
            </StyledOutlinePill>
            <StyledSolidPill type="button" onClick={onCreate}>
              <IcoPlus />
              {t('actions.add')}
            </StyledSolidPill>
          </>
        )}
      </StyledActions>
    </StyledHeader>
  );
};
