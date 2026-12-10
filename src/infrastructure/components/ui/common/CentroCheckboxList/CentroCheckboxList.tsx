/**
 * CentroCheckboxList — centro membership picker with an optional single
 * «principal» radio per selected centro.
 *
 * Redesign Fase 5 «Terapeutas» (`modal-terapeuta.png`): each centro is a
 * bordered card (checkbox + name + «Principal» badge, radio below); the
 * selected card gets a strong border. The section head can show a «N de M»
 * counter (`countLabel`). The public API is unchanged — the new props
 * (`countLabel`, `principalBadge`, `emptyText`) are optional.
 */
import { useId } from 'react';
import type { ICentro } from '@domain/models';
import type { TCentroId } from '@domain/types';
import { Checkbox } from '@infra/components/ui/common/Checkbox';
import { Radio } from '@infra/components/ui/common/Radio';
import * as S from './CentroCheckboxList.styles';

export interface ICentroCheckboxListProps {
  readonly centros: readonly ICentro[];
  readonly selected: readonly TCentroId[];
  readonly onChange: (ids: readonly TCentroId[]) => void;
  readonly isLoading?: boolean;
  readonly label: string;
  /**
   * Currently-selected principal centro. When provided together with
   * `onPrincipalChange`, each SELECTED centro shows a "Principal" radio.
   * Omit both to keep the plain checkbox-only behavior (existing call sites).
   */
  readonly principalId?: TCentroId | null;
  readonly onPrincipalChange?: (id: TCentroId) => void;
  /** Label for the "Principal" radio shown per selected centro. */
  readonly principalLabel?: string;
  /** Help text describing the single-principal selection. */
  readonly principalHelp?: string;
  /** i18n-built aria-label for each principal radio. Receives the centro name. */
  readonly principalRadioAriaLabel?: (centroName: string) => string;
  /** Optional counter shown on the right of the label (e.g. «1 de 2»). */
  readonly countLabel?: string;
  /** Optional badge text shown on the principal centro's card (decorative). */
  readonly principalBadge?: string;
  /** Text shown when there are no centros. */
  readonly emptyText?: string;
}

const DEFAULT_EMPTY_TEXT = 'No hay centros disponibles';

export const CentroCheckboxList = ({
  centros,
  selected,
  onChange,
  isLoading = false,
  label,
  principalId,
  onPrincipalChange,
  principalLabel,
  principalHelp,
  principalRadioAriaLabel,
  countLabel,
  principalBadge,
  emptyText = DEFAULT_EMPTY_TEXT,
}: ICentroCheckboxListProps) => {
  const radioGroupName = useId();
  const helpId = useId();
  const showPrincipal = onPrincipalChange !== undefined;

  const handleToggle = (centroId: TCentroId, checked: boolean) => {
    if (checked) {
      onChange([...selected, centroId]);
    } else {
      onChange(selected.filter((id) => id !== centroId));
    }
  };

  return (
    <S.StyledCentroCheckboxList>
      <S.StyledListHead>
        <S.StyledListLabel>{label}</S.StyledListLabel>
        {countLabel !== undefined && !isLoading && centros.length > 0 && (
          <S.StyledCount aria-live="polite">{countLabel}</S.StyledCount>
        )}
      </S.StyledListHead>
      <S.StyledScrollBox
        aria-label={label}
        role={showPrincipal ? undefined : 'group'}
        {...(showPrincipal
          ? {
              'aria-describedby': principalHelp !== undefined ? helpId : undefined,
            }
          : {})}
      >
        {isLoading ? (
          <S.StyledGrid aria-busy="true">
            {Array.from({ length: 2 }).map((_, i) => (
              <S.StyledSkeletonRow key={i} aria-hidden="true" />
            ))}
          </S.StyledGrid>
        ) : centros.length === 0 ? (
          <S.StyledEmptyText>{emptyText}</S.StyledEmptyText>
        ) : showPrincipal ? (
          // No wrapping role="radiogroup": a radiogroup may only contain radios,
          // but each card pairs a Checkbox (membership) with a Radio (principal).
          // The principal radios share `name`, forming a native radio group, and
          // each carries its own aria-label — valid per WCAG 4.1.2 without the
          // invalid nesting.
          <S.StyledGrid>
            {centros.map((centro) => {
              const isChecked = selected.includes(centro.id);
              const isPrincipal = isChecked && principalId === centro.id;
              return (
                <S.StyledCentroCard key={centro.id} $checked={isChecked}>
                  <S.StyledCentroCardTop>
                    <Checkbox
                      label={centro.nombre}
                      checked={isChecked}
                      onChange={(checked) => {
                        handleToggle(centro.id, checked);
                      }}
                    />
                    {isPrincipal && principalBadge !== undefined && (
                      <S.StyledPrincipalBadge aria-hidden="true">
                        {principalBadge}
                      </S.StyledPrincipalBadge>
                    )}
                  </S.StyledCentroCardTop>
                  <S.StyledPrincipalSlot $disabled={!isChecked}>
                    <Radio
                      name={radioGroupName}
                      value={String(centro.id)}
                      label={principalLabel}
                      checked={isPrincipal}
                      disabled={!isChecked}
                      size="sm"
                      onChange={() => {
                        onPrincipalChange(centro.id);
                      }}
                      ariaLabel={
                        principalRadioAriaLabel !== undefined
                          ? principalRadioAriaLabel(centro.nombre)
                          : undefined
                      }
                    />
                  </S.StyledPrincipalSlot>
                </S.StyledCentroCard>
              );
            })}
          </S.StyledGrid>
        ) : (
          <S.StyledGrid>
            {centros.map((centro) => {
              const isChecked = selected.includes(centro.id);
              return (
                <S.StyledCentroCard key={centro.id} $checked={isChecked}>
                  <Checkbox
                    label={centro.nombre}
                    checked={isChecked}
                    onChange={(checked) => {
                      handleToggle(centro.id, checked);
                    }}
                  />
                </S.StyledCentroCard>
              );
            })}
          </S.StyledGrid>
        )}
      </S.StyledScrollBox>
      {showPrincipal && principalHelp !== undefined && (
        <S.StyledHelpText id={helpId}>{principalHelp}</S.StyledHelpText>
      )}
    </S.StyledCentroCheckboxList>
  );
};
