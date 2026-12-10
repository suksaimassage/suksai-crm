/**
 * SalaViewToggle — segmented control Cuadrícula / Lista / Horario
 * (toggle buttons in a labelled group, `aria-pressed`).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { SALA_VIEW_MODES } from './centros.types';
import type { TSalaViewMode } from './centros.types';
import { StyledViewToggle, StyledViewToggleButton } from './SalaViewToggle.styles';

const LABEL_KEY: Record<TSalaViewMode, string> = {
  grid: 'grid',
  list: 'list',
  schedule: 'schedule',
};

interface ISalaViewToggleProps {
  readonly value: TSalaViewMode;
  readonly onChange: (mode: TSalaViewMode) => void;
}

export const SalaViewToggle = ({ value, onChange }: ISalaViewToggleProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);

  return (
    <StyledViewToggle role="group" aria-label={t('dashboard:centros.sala.viewToggle.ariaLabel')}>
      {SALA_VIEW_MODES.map((mode) => (
        <StyledViewToggleButton
          key={mode}
          type="button"
          aria-pressed={value === mode}
          onClick={() => {
            onChange(mode);
          }}
        >
          {t(`dashboard:centros.sala.viewToggle.${LABEL_KEY[mode]}`)}
        </StyledViewToggleButton>
      ))}
    </StyledViewToggle>
  );
};
