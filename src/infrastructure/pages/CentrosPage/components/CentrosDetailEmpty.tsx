/**
 * CentrosDetailEmpty — placeholder of the detail column while no centre is
 * selected (replaces the old inline-style `<div>`).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { IcoDoor } from './centros.icons';
import {
  StyledMiniKpiIcon,
  StyledSelectPrompt,
  StyledSelectPromptHint,
  StyledSelectPromptTitle,
} from './DetailPanel.styles';

export const CentrosDetailEmpty = (): ReactElement => {
  const { t } = useTranslation(['dashboard']);

  return (
    <StyledSelectPrompt aria-labelledby="centros-detail-empty-title">
      <StyledMiniKpiIcon aria-hidden="true">
        <IcoDoor />
      </StyledMiniKpiIcon>
      <StyledSelectPromptTitle id="centros-detail-empty-title">
        {t('dashboard:centros.detail.selectPrompt')}
      </StyledSelectPromptTitle>
      <StyledSelectPromptHint>
        {t('dashboard:centros.detail.selectPromptHint')}
      </StyledSelectPromptHint>
    </StyledSelectPrompt>
  );
};
