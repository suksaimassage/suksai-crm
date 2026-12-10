/**
 * TerapeutaAddCard — «Sumar una nueva mano» band, full width under the
 * directory grid (redesign Fase 5). The whole band is a single button whose
 * accessible name is the title and whose description is the help text.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { IcoPlus } from './terapeuta.icons';
import * as S from './TerapeutaAddCard.styles';

interface ITerapeutaAddCardProps {
  readonly onAddClick: () => void;
  readonly label: string;
  readonly description?: string;
  /** Text of the visual pill shown on the right from md («Nuevo terapeuta»). */
  readonly actionLabel?: string;
}

export const TerapeutaAddCard = ({
  onAddClick,
  label,
  description,
  actionLabel,
}: ITerapeutaAddCardProps): ReactElement => {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <S.StyledAddBand
      type="button"
      onClick={onAddClick}
      aria-labelledby={titleId}
      aria-describedby={description !== undefined ? descriptionId : undefined}
    >
      <S.StyledAddCircle aria-hidden="true">
        <IcoPlus />
      </S.StyledAddCircle>
      <S.StyledAddText>
        <S.StyledAddTitle id={titleId}>{label}</S.StyledAddTitle>
        {description !== undefined && (
          <S.StyledAddDescription id={descriptionId}>{description}</S.StyledAddDescription>
        )}
      </S.StyledAddText>
      {actionLabel !== undefined && (
        <S.StyledAddPill aria-hidden="true">{actionLabel}</S.StyledAddPill>
      )}
    </S.StyledAddBand>
  );
};

TerapeutaAddCard.displayName = 'TerapeutaAddCard';
