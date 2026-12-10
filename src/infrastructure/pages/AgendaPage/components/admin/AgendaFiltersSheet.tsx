/**
 * AgendaFiltersSheet — mobile bottom sheet with the agenda filters
 * (Centro, Terapeutas, Servicio, Estado and the search). Built on the shared
 * Modal (focus trap, Escape, scroll lock). Choices apply immediately; the
 * primary button just closes the sheet and states how many citas are visible.
 */

import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@infra/components/ui/common/Modal';
import { Button } from '@infra/components/ui/common/Button';
import { Input } from '@infra/components/ui/common/Input';
import type { TEstadoCita } from '@domain/types';
import type { IAgendaFilterOption } from './AgendaFilterMenu';
import { StyledOptionDot } from './AgendaFilterMenu.styles';
import {
  StyledChoice,
  StyledChoiceList,
  StyledFooterActions,
  StyledSection,
  StyledSectionHead,
  StyledSectionHint,
  StyledSectionTitle,
  StyledSheet,
} from './AgendaFiltersSheet.styles';

interface IAgendaFiltersSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly centroOptions: readonly IAgendaFilterOption[];
  readonly centroValue: string | null;
  readonly onCentroChange: (value: string | null) => void;
  readonly terapeutaOptions: readonly IAgendaFilterOption[];
  readonly selectedTerapeutas: readonly string[];
  readonly onTerapeutasChange: (value: readonly string[]) => void;
  readonly servicioOptions: readonly IAgendaFilterOption[];
  readonly selectedServicio: string | null;
  readonly onServicioChange: (value: string | null) => void;
  readonly estadoOptions: readonly IAgendaFilterOption[];
  readonly selectedEstado: TEstadoCita | null;
  readonly onEstadoChange: (value: TEstadoCita | null) => void;
  readonly searchValue: string;
  readonly onSearchChange: (value: string) => void;
  readonly activeFilterCount: number;
  /** Citas visible with the current filters, or null when not countable (Mes). */
  readonly resultCount: number | null;
  readonly onClear: () => void;
}

export const AgendaFiltersSheet = ({
  open,
  onClose,
  centroOptions,
  centroValue,
  onCentroChange,
  terapeutaOptions,
  selectedTerapeutas,
  onTerapeutasChange,
  servicioOptions,
  selectedServicio,
  onServicioChange,
  estadoOptions,
  selectedEstado,
  onEstadoChange,
  searchValue,
  onSearchChange,
  activeFilterCount,
  resultCount,
  onClear,
}: IAgendaFiltersSheetProps): React.ReactElement => {
  const { t } = useTranslation('agenda');
  const baseId = useId();
  const sheetId = `${baseId}-sheet`;
  const searchId = `${baseId}-search`;
  const sectionId = (name: string): string => `${baseId}-${name}`;

  const toggleTerapeuta = (value: string): void => {
    onTerapeutasChange(
      selectedTerapeutas.includes(value)
        ? selectedTerapeutas.filter((v) => v !== value)
        : [...selectedTerapeutas, value],
    );
  };

  const renderSingle = (
    name: string,
    options: readonly IAgendaFilterOption[],
    value: string | null,
    onPick: (next: string | null) => void,
    allowDeselect: boolean,
  ): React.ReactElement => (
    <StyledChoiceList role="group" aria-labelledby={sectionId(name)}>
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <StyledChoice
            key={opt.value}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              if (selected) {
                if (allowDeselect) onPick(null);
                return;
              }
              onPick(opt.value);
            }}
          >
            {opt.estado !== undefined && (
              <StyledOptionDot $estado={opt.estado} aria-hidden="true" />
            )}
            {opt.label}
          </StyledChoice>
        );
      })}
    </StyledChoiceList>
  );

  return (
    <StyledSheet open={open} onClose={onClose} position="bottom" size="md" id={sheetId}>
      <Modal.Header
        title={t('studio.sheet.title')}
        subtitle={t('studio.sheet.activeCountAria', { count: activeFilterCount })}
        onClose={onClose}
      />
      <Modal.Body scrollable>
        <StyledSection>
          <StyledSectionHead>
            <StyledSectionTitle id={sectionId('centro')}>{t('filter.centro')}</StyledSectionTitle>
            <StyledSectionHint>{t('studio.sheet.centroHint')}</StyledSectionHint>
          </StyledSectionHead>
          {renderSingle('centro', centroOptions, centroValue, onCentroChange, false)}
        </StyledSection>

        <StyledSection>
          <StyledSectionHead>
            <StyledSectionTitle id={sectionId('terapeutas')}>
              {t('filter.terapeutas')}
            </StyledSectionTitle>
            <StyledSectionHint>
              {t('studio.sheet.selectedOf', {
                n: selectedTerapeutas.length,
                total: terapeutaOptions.length,
              })}
            </StyledSectionHint>
          </StyledSectionHead>
          <StyledChoiceList role="group" aria-labelledby={sectionId('terapeutas')}>
            {terapeutaOptions.map((opt) => (
              <StyledChoice
                key={opt.value}
                type="button"
                aria-pressed={selectedTerapeutas.includes(opt.value)}
                onClick={() => {
                  toggleTerapeuta(opt.value);
                }}
              >
                {opt.label}
              </StyledChoice>
            ))}
          </StyledChoiceList>
        </StyledSection>

        <StyledSection>
          <StyledSectionHead>
            <StyledSectionTitle id={sectionId('servicio')}>
              {t('filter.servicio')}
            </StyledSectionTitle>
          </StyledSectionHead>
          {renderSingle('servicio', servicioOptions, selectedServicio, onServicioChange, true)}
        </StyledSection>

        <StyledSection>
          <StyledSectionHead>
            <StyledSectionTitle id={sectionId('estado')}>{t('filter.estado')}</StyledSectionTitle>
          </StyledSectionHead>
          {renderSingle(
            'estado',
            estadoOptions,
            selectedEstado,
            (next) => {
              const match = estadoOptions.find((o) => o.value === next);
              onEstadoChange(match?.estado ?? null);
            },
            true,
          )}
        </StyledSection>

        <StyledSection>
          <StyledSectionHead>
            <StyledSectionTitle as="label" htmlFor={searchId}>
              {t('studio.sheet.search')}
            </StyledSectionTitle>
          </StyledSectionHead>
          <Input
            id={searchId}
            type="search"
            inputSize="md"
            value={searchValue}
            placeholder={t('studio.toolbar.searchPlaceholder')}
            onChange={(e) => {
              onSearchChange(e.target.value);
            }}
          />
        </StyledSection>
      </Modal.Body>
      <Modal.Footer>
        <StyledFooterActions>
          <Button variant="outlined" shape="pill" fullWidth onClick={onClear}>
            {t('studio.sheet.clear')}
          </Button>
          <Button variant="solid" shape="pill" fullWidth onClick={onClose}>
            {resultCount !== null
              ? t('studio.sheet.showResults', { count: resultCount })
              : t('studio.sheet.showResultsMonth')}
          </Button>
        </StyledFooterActions>
      </Modal.Footer>
    </StyledSheet>
  );
};
