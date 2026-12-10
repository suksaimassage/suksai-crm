/**
 * AgendaFilterMenu — generic filter chip + Popover menu (redesign Fase 2,
 * `menus-filtros.png`).
 *
 * One reusable composition for all four filter chips (Centro / Terapeutas /
 * Servicio / Estado). The chip trigger shows the SELECTED VALUE
 * ("Estado · Confirmada", "Terapeutas · 2 activos"), not a bare label — so the
 * active state is conveyed by the text itself, not colour alone (WCAG 1.4.1).
 *
 *  - `mode="single"` → Radio options.
 *  - `mode="multi"`  → Checkbox options; footer shows "N de M seleccionados".
 * Each option may carry an estado dot, therapist initials and a right-aligned
 * meta (e.g. "2 citas"), all optional. Selections apply immediately (no
 * "Aplicar" in the desktop menus — the board's mobile sheet owns that step);
 * "Limpiar" resets to the default.
 *
 * Public API unchanged; `meta`, `initials` (option) and `footerNote` (menu) are
 * additive and optional.
 */

import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Popover, PopoverBody } from '@infra/components/ui/common/Popover';
import { Radio } from '@infra/components/ui/common/Radio';
import { Checkbox } from '@infra/components/ui/common/Checkbox';
import type { TEstadoCita } from '@domain/types';
import {
  StyledFilterChip,
  StyledChipValue,
  StyledMenuTitle,
  StyledMenuList,
  StyledMenuOption,
  StyledOptionDot,
  StyledOptionInitials,
  StyledOptionMeta,
  StyledMenuFooter,
  StyledMenuFooterNote,
  StyledClearButton,
  StyledMenuEmpty,
} from './AgendaFilterMenu.styles';

export interface IAgendaFilterOption {
  readonly value: string;
  readonly label: string;
  /** Estado options render a coloured dot keyed by this. */
  readonly estado?: TEstadoCita;
  /** Optional initials avatar (therapist options). */
  readonly initials?: string;
  /** Optional right-aligned, pre-formatted counter (e.g. "2 citas", "3 terapeutas"). */
  readonly meta?: string;
}

interface IAgendaFilterMenuBaseProps {
  readonly label: string;
  readonly title: string;
  readonly options: readonly IAgendaFilterOption[];
  readonly isLoading?: boolean;
  /** Optional leading icon for the chip. */
  readonly icon?: React.ReactNode;
  /** Optional footer note (single mode), e.g. "Siempre hay un centro". */
  readonly footerNote?: string;
}

interface IAgendaFilterMenuSingleProps extends IAgendaFilterMenuBaseProps {
  readonly mode: 'single';
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
}

interface IAgendaFilterMenuMultiProps extends IAgendaFilterMenuBaseProps {
  readonly mode: 'multi';
  readonly value: readonly string[];
  readonly onChange: (value: readonly string[]) => void;
}

type TAgendaFilterMenuProps = IAgendaFilterMenuSingleProps | IAgendaFilterMenuMultiProps;

const Chevron = () => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M3.5 5.5L7 9l3.5-3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const AgendaFilterMenu = (props: TAgendaFilterMenuProps): React.ReactElement => {
  const { t } = useTranslation('agenda');
  const [open, setOpen] = useState(false);
  const titleId = useId();

  const { label, title, options, isLoading = false, icon, footerNote } = props;

  const isActive = props.mode === 'single' ? props.value !== null : props.value.length > 0;

  // ── Value summary shown on the chip ──────────────────────────────────────────
  let valueSummary: string;
  if (props.mode === 'single') {
    valueSummary =
      props.value === null
        ? t('filterMenu.all')
        : (options.find((o) => o.value === props.value)?.label ?? t('filterMenu.all'));
  } else if (props.value.length === 0) {
    valueSummary = t('filterMenu.all');
  } else if (props.value.length === 1) {
    valueSummary = options.find((o) => o.value === props.value[0])?.label ?? t('filterMenu.all');
  } else {
    valueSummary = t('filterMenu.terapeutasCount', { n: props.value.length });
  }

  const footerText =
    props.mode === 'multi'
      ? t('filterMenu.selectedCount', { n: props.value.length, total: options.length })
      : footerNote;

  const handleClear = () => {
    if (props.mode === 'single') props.onChange(null);
    else props.onChange([]);
  };

  const toggleMulti = (value: string) => {
    if (props.mode !== 'multi') return;
    const next = props.value.includes(value)
      ? props.value.filter((v) => v !== value)
      : [...props.value, value];
    props.onChange(next);
  };

  const renderLeading = (opt: IAgendaFilterOption): React.ReactNode => {
    if (opt.estado !== undefined)
      return <StyledOptionDot $estado={opt.estado} aria-hidden="true" />;
    if (opt.initials !== undefined) {
      return <StyledOptionInitials aria-hidden="true">{opt.initials}</StyledOptionInitials>;
    }
    return undefined;
  };

  const renderOptions = (): React.ReactNode => {
    if (isLoading) {
      return <StyledMenuEmpty>{t('filterMenu.loading')}</StyledMenuEmpty>;
    }
    if (options.length === 0) {
      return <StyledMenuEmpty>{t('filterMenu.noOptions')}</StyledMenuEmpty>;
    }
    return (
      <StyledMenuList role="group" aria-labelledby={titleId}>
        {options.map((opt) => {
          const selected =
            props.mode === 'single' ? props.value === opt.value : props.value.includes(opt.value);
          return (
            <StyledMenuOption key={opt.value} $selected={selected}>
              {props.mode === 'single' ? (
                <Radio
                  name={`filter-${label}`}
                  value={opt.value}
                  checked={selected}
                  onChange={(val) => {
                    props.onChange(val);
                  }}
                  label={opt.label}
                  icon={renderLeading(opt)}
                />
              ) : (
                <Checkbox
                  checked={selected}
                  onChange={() => {
                    toggleMulti(opt.value);
                  }}
                  label={opt.label}
                  icon={renderLeading(opt)}
                />
              )}
              {opt.meta !== undefined && <StyledOptionMeta>{opt.meta}</StyledOptionMeta>}
            </StyledMenuOption>
          );
        })}
      </StyledMenuList>
    );
  };

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      placement="bottom-start"
      arrow={false}
      width={props.mode === 'multi' ? 300 : 280}
      maxWidth="calc(100vw - 32px)"
      content={
        <PopoverBody padding="sm">
          <StyledMenuTitle id={titleId}>{title}</StyledMenuTitle>
          {renderOptions()}
          <StyledMenuFooter>
            <StyledMenuFooterNote>{footerText}</StyledMenuFooterNote>
            <StyledClearButton type="button" onClick={handleClear}>
              {t('filterMenu.clear')}
            </StyledClearButton>
          </StyledMenuFooter>
        </PopoverBody>
      }
    >
      <StyledFilterChip
        type="button"
        $active={isActive}
        $open={open}
        aria-pressed={isActive}
        aria-label={`${label} · ${valueSummary}`}
      >
        {icon}
        {label} · <StyledChipValue>{valueSummary}</StyledChipValue>
        <Chevron />
      </StyledFilterChip>
    </Popover>
  );
};
