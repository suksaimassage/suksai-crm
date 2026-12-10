/**
 * ClientesTable — list view of the clients (tablet and up).
 *
 * Step 0 audit: the shared `common/Table` was evaluated and NOT reused — it owns
 * its own pagination / sort state and a generic `Record<string, unknown>` row
 * shape, and cannot express the redesign's selected-row bar, hover/focus row
 * actions or container-query column hiding. This is a semantic <table> local to
 * the page (not a reusable component).
 *
 * Interaction: the client name is a <button> (Enter / Space) and a click
 * anywhere on the row does the same; Agendar / Email stop propagation. Header
 * cells of sortable columns are buttons kept in sync with the sort selector
 * (`aria-sort` on the active column).
 */

import type { MouseEvent, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { SegmentoBadge } from '@infra/components/ui/domain/SegmentoBadge';
import { getInitials } from '@infra/components/ui/common/Avatar/Avatar.utils';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { TClienteId } from '@domain/types';
import type { TClienteSortKey } from '@infra/utils/clientes.list';
import type { IClienteTableRow } from '../Clientes.types';
import { IcoArrowDown, IcoArrowUp, IcoCalendar, IcoChevronRight, IcoMail } from './clientes.icons';
import { StyledInitials, StyledRoundIconButton } from './clientes.shared.styles';
import { FrequencyBars, LastVisit, NextCita, ServiceLabel } from './ClientesCells';
import {
  StyledActionsCell,
  StyledClientCell,
  StyledClientText,
  StyledEmail,
  StyledNameButton,
  StyledRow,
  StyledRowActions,
  StyledSortButton,
  StyledTable,
  StyledTableContainer,
  StyledTd,
  StyledTh,
} from './ClientesTable.styles';

/** Sort direction implied by each key (see `sortClientes`). */
const SORT_DIRECTION: Readonly<Record<TClienteSortKey, 'ascending' | 'descending'>> = {
  ultimaVisita: 'descending',
  nombre: 'ascending',
  proximaCita: 'ascending',
  gastoAnual: 'descending',
  frecuencia: 'descending',
};

interface IClientesTableProps {
  readonly rows: readonly IClienteTableRow[];
  readonly selectedId: TClienteId | null;
  readonly sortKey: TClienteSortKey;
  readonly now: Date;
  readonly onSelect: (id: TClienteId) => void;
  readonly onSchedule: (id: TClienteId) => void;
  readonly onSortChange: (key: TClienteSortKey) => void;
}

interface ISortHeaderProps {
  readonly label: string;
  readonly col: string;
  readonly columnKey: TClienteSortKey;
  readonly sortKey: TClienteSortKey;
  readonly onSortChange: (key: TClienteSortKey) => void;
}

const SortHeader = ({
  label,
  col,
  columnKey,
  sortKey,
  onSortChange,
}: ISortHeaderProps): ReactElement => {
  const { t } = useTranslation('clientes');
  const active = sortKey === columnKey;
  const direction = SORT_DIRECTION[columnKey];
  return (
    <StyledTh scope="col" data-col={col} aria-sort={active ? direction : undefined}>
      <StyledSortButton
        type="button"
        data-active={active}
        title={t('table.ordenarPor', { column: label })}
        onClick={() => {
          onSortChange(columnKey);
        }}
      >
        {label}
        {active && (direction === 'descending' ? <IcoArrowDown /> : <IcoArrowUp />)}
      </StyledSortButton>
    </StyledTh>
  );
};

export const ClientesTable = ({
  rows,
  selectedId,
  sortKey,
  now,
  onSelect,
  onSchedule,
  onSortChange,
}: IClientesTableProps): ReactElement => {
  const { t } = useTranslation('clientes');

  const stop = (event: MouseEvent): void => {
    event.stopPropagation();
  };

  return (
    <StyledTableContainer>
      <StyledTable>
        <caption>
          <VisuallyHidden>{t('table.caption')}</VisuallyHidden>
        </caption>
        <thead>
          <tr>
            <SortHeader
              label={t('table.cliente')}
              col="cliente"
              columnKey="nombre"
              sortKey={sortKey}
              onSortChange={onSortChange}
            />
            <StyledTh scope="col" data-col="estado">
              {t('table.estado')}
            </StyledTh>
            <SortHeader
              label={t('table.frecuencia')}
              col="frecuencia"
              columnKey="frecuencia"
              sortKey={sortKey}
              onSortChange={onSortChange}
            />
            <SortHeader
              label={t('table.ultimaVisita')}
              col="ultimaVisita"
              columnKey="ultimaVisita"
              sortKey={sortKey}
              onSortChange={onSortChange}
            />
            <SortHeader
              label={t('table.proximaCita')}
              col="proximaCita"
              columnKey="proximaCita"
              sortKey={sortKey}
              onSortChange={onSortChange}
            />
            <StyledTh scope="col" data-col="servicio">
              {t('table.servicioTop')}
            </StyledTh>
            <StyledTh scope="col" data-col="acciones">
              <VisuallyHidden>{t('table.accionesHeader')}</VisuallyHidden>
            </StyledTh>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const selected = row.clienteId === selectedId;
            return (
              <StyledRow
                key={row.clienteId}
                data-selected={selected}
                onClick={() => {
                  onSelect(row.clienteId);
                }}
              >
                <StyledTd data-col="cliente">
                  <StyledClientCell>
                    <StyledInitials aria-hidden="true">
                      {getInitials(row.nombreCompleto)}
                    </StyledInitials>
                    <StyledClientText>
                      <StyledNameButton
                        type="button"
                        data-cliente-trigger={String(row.clienteId)}
                        aria-label={t('table.verDetalleDe', { name: row.nombreCompleto })}
                        aria-current={selected ? 'true' : undefined}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(row.clienteId);
                        }}
                      >
                        {row.nombreCompleto}
                      </StyledNameButton>
                      {row.email !== null && <StyledEmail>{row.email}</StyledEmail>}
                    </StyledClientText>
                  </StyledClientCell>
                </StyledTd>
                <StyledTd data-col="estado">
                  <SegmentoBadge segment={row.segmento} size="sm" />
                </StyledTd>
                <StyledTd data-col="frecuencia">
                  <FrequencyBars visitsPerMonth={row.frecuenciaVisitas} />
                </StyledTd>
                <StyledTd data-col="ultimaVisita">
                  <LastVisit date={row.ultimaVisita} now={now} />
                </StyledTd>
                <StyledTd data-col="proximaCita">
                  <NextCita date={row.proximaCita?.inicio ?? null} now={now} />
                </StyledTd>
                <StyledTd data-col="servicio">
                  <ServiceLabel name={row.ritualFavorito} />
                </StyledTd>
                <StyledTd data-col="acciones">
                  <StyledActionsCell>
                    <StyledRowActions>
                      <StyledRoundIconButton
                        type="button"
                        $size="sm"
                        aria-label={t('table.acciones.agendarDe', { name: row.nombreCompleto })}
                        title={t('table.acciones.agendar')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSchedule(row.clienteId);
                        }}
                      >
                        <IcoCalendar />
                      </StyledRoundIconButton>
                      {row.email !== null && (
                        <StyledRoundIconButton
                          as="a"
                          $size="sm"
                          href={`mailto:${row.email}`}
                          aria-label={t('table.acciones.emailA', { email: row.email })}
                          title={t('actions.mensaje')}
                          onClick={stop}
                        >
                          <IcoMail />
                        </StyledRoundIconButton>
                      )}
                    </StyledRowActions>
                    <IcoChevronRight />
                  </StyledActionsCell>
                </StyledTd>
              </StyledRow>
            );
          })}
        </tbody>
      </StyledTable>
    </StyledTableContainer>
  );
};
