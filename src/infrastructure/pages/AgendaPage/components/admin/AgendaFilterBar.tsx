/**
 * AgendaFilterBar — toolbar card of the studio agenda (Fase 2 · bloque A).
 *
 * ‹ fecha › + «Hoy», the Día / Semana / Mes / Lista segmented control, the
 * filter menus (Centro, Terapeutas, Servicio, Estado) and the «Buscar cliente o
 * cita» field. Below md the Terapeutas / Servicio / Estado menus and the search
 * move into a bottom sheet opened by «Filtros · N». Layout per breakpoint lives
 * in `AgendaFilterBar.styles.ts`.
 */

import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type { IAgendaCalendarFilters } from '@domain/models/agenda.models';
import type { TAgendaDateMode, TEstadoCita } from '@domain/types';
import { useFloatingPanel } from '@infra/hooks/useFloatingPanel';
import { Calendar } from '@infra/components/ui/common/DatePicker';
import * as DatePickerStyles from '@infra/components/ui/common/DatePicker/DatePicker.styles';
import { Input } from '@infra/components/ui/common/Input';
import { getWeekStart } from '@infra/utils/agenda.utils';
import { AgendaFilterMenu, type IAgendaFilterOption } from './AgendaFilterMenu';
import { AgendaFiltersSheet } from './AgendaFiltersSheet';
import {
  StyledDateButton,
  StyledFilters,
  StyledFiltersButton,
  StyledModeButton,
  StyledModeGroup,
  StyledNav,
  StyledNavArrow,
  StyledSearch,
  StyledSearchIcon,
  StyledTodayButton,
  StyledToolbar,
  StyledWideFilters,
} from './AgendaFilterBar.styles';

interface IAgendaFilterBarProps {
  readonly filters: IAgendaCalendarFilters;
  readonly centroOptions: readonly IAgendaFilterOption[];
  /** Currently active centre (id as string) — drives the centre selector. */
  readonly centroValue: string | null;
  readonly terapeutaOptions: readonly IAgendaFilterOption[];
  readonly servicioOptions: readonly IAgendaFilterOption[];
  readonly estadoOptions: readonly IAgendaFilterOption[];
  readonly optionsLoading: boolean;
  /** Disable the filters when there is no centre. */
  readonly disabled: boolean;
  /** Free-text search over the loaded citas. */
  readonly searchValue: string;
  /** Number of active filters (terapeutas + servicio + estado + search). */
  readonly activeFilterCount: number;
  /** Citas visible with the current filters, or null when not countable (Mes). */
  readonly resultCount: number | null;
  readonly onDateModeChange: (mode: TAgendaDateMode) => void;
  readonly onPrevPeriod: () => void;
  readonly onNextPeriod: () => void;
  readonly onTodayClick: () => void;
  /** Called when the user picks a specific date from the calendar popup. */
  readonly onActiveDateChange: (dateStr: string) => void;
  readonly onCentroChange: (value: string | null) => void;
  readonly onTerapeutasChange: (value: readonly string[]) => void;
  readonly onServicioChange: (value: string | null) => void;
  readonly onEstadoChange: (value: TEstadoCita | null) => void;
  readonly onSearchChange: (value: string) => void;
  /** Clears terapeutas, servicio, estado and the search (never the centre). */
  readonly onClearFilters: () => void;
}

const DATE_MODES: readonly TAgendaDateMode[] = ['day', 'week', 'month', 'list'];

function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function prevLabel(mode: TAgendaDateMode, t: (k: string) => string): string {
  if (mode === 'week' || mode === 'list') return t('filter.prevWeek');
  if (mode === 'month') return t('filter.prevMonth');
  return t('filter.prevDay');
}

function nextLabel(mode: TAgendaDateMode, t: (k: string) => string): string {
  if (mode === 'week' || mode === 'list') return t('filter.nextWeek');
  if (mode === 'month') return t('filter.nextMonth');
  return t('filter.nextDay');
}

const ChevronIcon = ({ dir }: { readonly dir: 'left' | 'right' }): React.ReactElement => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path
      d={dir === 'left' ? 'M9 11L5 7l4-4' : 'M5 11l4-4-4-4'}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SearchIcon = (): React.ReactElement => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const FiltersIcon = (): React.ReactElement => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const AgendaFilterBar = ({
  filters,
  centroOptions,
  centroValue,
  terapeutaOptions,
  servicioOptions,
  estadoOptions,
  optionsLoading,
  disabled,
  searchValue,
  activeFilterCount,
  resultCount,
  onDateModeChange,
  onPrevPeriod,
  onNextPeriod,
  onTodayClick,
  onActiveDateChange,
  onCentroChange,
  onTerapeutasChange,
  onServicioChange,
  onEstadoChange,
  onSearchChange,
  onClearFilters,
}: IAgendaFilterBarProps): React.ReactElement => {
  const { t, i18n } = useTranslation('agenda');
  const searchId = useId();

  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetTriggerRef = useRef<HTMLButtonElement>(null);

  const { panelRef, floatingStyles, mounted } = useFloatingPanel(triggerRef, datePickerOpen, {
    placement: 'bottom-start',
    offset: 6,
  });

  const closePicker = useCallback(() => {
    setDatePickerOpen(false);
  }, []);

  // Click-outside: close picker when clicking outside trigger + panel.
  useEffect(() => {
    if (!datePickerOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        closePicker();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
    };
  }, [datePickerOpen, panelRef, closePicker]);

  // Escape key: close picker.
  useEffect(() => {
    if (!datePickerOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePicker();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [datePickerOpen, closePicker]);

  const handleDateSelect = (date: Date) => {
    onActiveDateChange(toDateStr(date));
    closePicker();
  };

  const handleCloseSheet = (): void => {
    setSheetOpen(false);
    // Return focus to the trigger once the sheet has unmounted.
    requestAnimationFrame(() => {
      sheetTriggerRef.current?.focus();
    });
  };

  const currentDateValue = new Date(filters.activeDate + 'T00:00:00');

  // ── Period label: day «dom, 6 dic» · week/list «30 nov – 6 dic» · month «diciembre 2026»
  const dayMonth = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short' });
  let periodLabel: string;
  if (filters.dateMode === 'month') {
    // Month + year only (drops the «de» literal of the es locale) so the pill
    // fits the 375 px toolbar row without truncating.
    periodLabel = new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' })
      .formatToParts(currentDateValue)
      .filter((part) => part.type === 'month' || part.type === 'year')
      .map((part) => part.value)
      .join(' ');
  } else if (filters.dateMode === 'week' || filters.dateMode === 'list') {
    const start = new Date(getWeekStart(filters.activeDate) + 'T00:00:00');
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    periodLabel = t('studio.toolbar.dateRange', {
      start: dayMonth.format(start),
      end: dayMonth.format(end),
    });
  } else {
    periodLabel = new Intl.DateTimeFormat(i18n.language, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(currentDateValue);
  }

  const handleEstadoMenuChange = (value: string | null): void => {
    const match = estadoOptions.find((o) => o.value === value);
    onEstadoChange(match?.estado ?? null);
  };

  return (
    <StyledToolbar role="toolbar" aria-label={t('studio.toolbar.ariaLabel')}>
      <StyledNav>
        <StyledNavArrow
          type="button"
          onClick={() => {
            closePicker();
            onPrevPeriod();
          }}
          aria-label={prevLabel(filters.dateMode, t)}
        >
          <ChevronIcon dir="left" />
        </StyledNavArrow>

        <StyledDateButton
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={datePickerOpen}
          aria-label={`${t('filter.openDatePicker')}: ${periodLabel}`}
          onClick={() => {
            setDatePickerOpen((o) => !o);
          }}
        >
          {periodLabel}
        </StyledDateButton>

        <StyledNavArrow
          type="button"
          onClick={() => {
            closePicker();
            onNextPeriod();
          }}
          aria-label={nextLabel(filters.dateMode, t)}
        >
          <ChevronIcon dir="right" />
        </StyledNavArrow>

        <StyledTodayButton
          type="button"
          onClick={() => {
            closePicker();
            onTodayClick();
          }}
        >
          {t('filter.today')}
        </StyledTodayButton>
      </StyledNav>

      {datePickerOpen &&
        mounted &&
        createPortal(
          <DatePickerStyles.Popup
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t('filter.openDatePicker')}
            style={floatingStyles}
          >
            <Calendar
              selected={currentDateValue}
              onSelect={handleDateSelect}
              onClose={closePicker}
            />
          </DatePickerStyles.Popup>,
          document.body,
        )}

      <StyledModeGroup role="group" aria-label={t('filter.dateViewAriaLabel')}>
        {DATE_MODES.map((mode) => (
          <StyledModeButton
            key={mode}
            type="button"
            aria-pressed={filters.dateMode === mode}
            onClick={() => {
              onDateModeChange(mode);
            }}
          >
            {t(`filter.${mode}`)}
          </StyledModeButton>
        ))}
      </StyledModeGroup>

      {!disabled && (
        <StyledFilters role="group" aria-label={t('filter.filtersGroupAriaLabel')}>
          <AgendaFilterMenu
            mode="single"
            label={t('filter.centro')}
            title={t('filterMenu.centroTitle')}
            options={centroOptions}
            value={centroValue}
            onChange={onCentroChange}
            isLoading={optionsLoading}
          />
          <StyledWideFilters>
            <AgendaFilterMenu
              mode="multi"
              label={t('filter.terapeutas')}
              title={t('filterMenu.terapeutasTitle')}
              options={terapeutaOptions}
              value={filters.selectedTerapeutas}
              onChange={onTerapeutasChange}
              isLoading={optionsLoading}
            />
            <AgendaFilterMenu
              mode="single"
              label={t('filter.servicio')}
              title={t('filterMenu.servicioTitle')}
              options={servicioOptions}
              value={filters.selectedServicio}
              onChange={onServicioChange}
              isLoading={optionsLoading}
            />
            <AgendaFilterMenu
              mode="single"
              label={t('filter.estado')}
              title={t('filterMenu.estadoTitle')}
              options={estadoOptions}
              value={filters.selectedEstado}
              onChange={handleEstadoMenuChange}
            />
          </StyledWideFilters>

          <StyledFiltersButton
            ref={sheetTriggerRef}
            type="button"
            $active={activeFilterCount > 0}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-label={t('studio.toolbar.filtersAria', { count: activeFilterCount })}
            onClick={() => {
              setSheetOpen(true);
            }}
          >
            <FiltersIcon />
            {activeFilterCount > 0
              ? t('studio.toolbar.filtersCount', { count: activeFilterCount })
              : t('studio.toolbar.filters')}
          </StyledFiltersButton>

          <StyledSearch role="search">
            <label htmlFor={searchId} className="sr-only">
              {t('studio.toolbar.searchLabel')}
            </label>
            <Input
              id={searchId}
              type="search"
              inputSize="sm"
              value={searchValue}
              placeholder={t('studio.toolbar.searchPlaceholder')}
              leadingSlot={
                <StyledSearchIcon>
                  <SearchIcon />
                </StyledSearchIcon>
              }
              onChange={(e) => {
                onSearchChange(e.target.value);
              }}
            />
          </StyledSearch>
        </StyledFilters>
      )}

      {sheetOpen && (
        <AgendaFiltersSheet
          open
          onClose={handleCloseSheet}
          centroOptions={centroOptions}
          centroValue={centroValue}
          onCentroChange={onCentroChange}
          terapeutaOptions={terapeutaOptions}
          selectedTerapeutas={filters.selectedTerapeutas}
          onTerapeutasChange={onTerapeutasChange}
          servicioOptions={servicioOptions}
          selectedServicio={filters.selectedServicio}
          onServicioChange={onServicioChange}
          estadoOptions={estadoOptions}
          selectedEstado={filters.selectedEstado}
          onEstadoChange={onEstadoChange}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          activeFilterCount={activeFilterCount}
          resultCount={resultCount}
          onClear={onClearFilters}
        />
      )}
    </StyledToolbar>
  );
};
