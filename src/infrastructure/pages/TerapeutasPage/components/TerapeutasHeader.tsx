/**
 * TerapeutasHeader — page heading of Terapeutas: eyebrow «EQUIPO ·
 * TERAPEUTAS», the single page h1, description and the actions «Exportar»
 * (outline pill, CSV of the filtered list) + «Nuevo terapeuta» (dark pill).
 *
 * Below md the design keeps only «Nuevo terapeuta» (full width): «Exportar»
 * is hidden there by CSS (a spreadsheet export is a desktop task).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { IcoDownload, IcoPlus } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.icons';
import { StyledOutlinePill, StyledSolidPill } from './terapeutas.shared.styles';
import {
  StyledActions,
  StyledDescription,
  StyledExportSlot,
  StyledEyebrow,
  StyledHeader,
  StyledTitle,
  StyledTitleBlock,
} from './TerapeutasHeader.styles';

interface ITerapeutasHeaderProps {
  /** False when the current (filtered) list is empty. */
  readonly canExport: boolean;
  readonly onExport: () => void;
  readonly onCreate: () => void;
}

export const TerapeutasHeader = ({
  canExport,
  onExport,
  onCreate,
}: ITerapeutasHeaderProps): ReactElement => {
  const { t } = useTranslation('terapeutas');
  const exportTitle = canExport ? t('actions.exportAria') : t('actions.exportEmpty');

  return (
    <StyledHeader>
      <StyledTitleBlock>
        <StyledEyebrow>{t('page.eyebrow')}</StyledEyebrow>
        <StyledTitle>{t('page.title')}</StyledTitle>
        <StyledDescription>{t('page.description')}</StyledDescription>
      </StyledTitleBlock>

      <StyledActions>
        <StyledExportSlot>
          <StyledOutlinePill
            type="button"
            onClick={onExport}
            disabled={!canExport}
            title={exportTitle}
          >
            <IcoDownload />
            {t('actions.export')}
          </StyledOutlinePill>
        </StyledExportSlot>
        <StyledSolidPill type="button" onClick={onCreate}>
          <IcoPlus />
          {t('actions.add')}
        </StyledSolidPill>
      </StyledActions>
    </StyledHeader>
  );
};
