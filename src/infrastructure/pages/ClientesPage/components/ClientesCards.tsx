/**
 * ClientesCards — card rendering of the clients: the mobile list (`rows`) and
 * the grid view (`grid`). Each card is one <button> that opens the detail
 * panel (it carries `data-cliente-trigger` so focus returns to it on close).
 *
 * Right column: segment badge + next cita (gold, with calendar icon) or, when
 * there is none, the relative last visit («hace 2 días»).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { SegmentoBadge } from '@infra/components/ui/domain/SegmentoBadge';
import { getInitials } from '@infra/components/ui/common/Avatar/Avatar.utils';
import type { TClienteId } from '@domain/types';
import type { IClienteTableRow } from '../Clientes.types';
import { formatRelativeVisit, getFrequencyView } from '../clientes.view';
import { StyledInitials } from './clientes.shared.styles';
import { NextCita } from './ClientesCells';
import {
  StyledCardAvatar,
  StyledCardBadge,
  StyledCardButton,
  StyledCardItem,
  StyledCardList,
  StyledCardMeta,
  StyledCardName,
  StyledCardWhen,
} from './ClientesCards.styles';
import type { TCardsVariant } from './ClientesCards.styles';

interface IClientesCardsProps {
  readonly rows: readonly IClienteTableRow[];
  readonly variant: TCardsVariant;
  readonly selectedId: TClienteId | null;
  readonly now: Date;
  readonly onSelect: (id: TClienteId) => void;
}

export const ClientesCards = ({
  rows,
  variant,
  selectedId,
  now,
  onSelect,
}: IClientesCardsProps): ReactElement => {
  const { t } = useTranslation('clientes');

  return (
    <StyledCardList $variant={variant} aria-label={t('list.label')}>
      {rows.map((row) => {
        const selected = row.clienteId === selectedId;
        const frequency = t(getFrequencyView(row.frecuenciaVisitas).labelKey);
        const meta =
          row.ritualFavorito !== null ? `${frequency} · ${row.ritualFavorito}` : frequency;
        const nextCita = row.proximaCita?.inicio ?? null;

        return (
          <StyledCardItem key={row.clienteId}>
            <StyledCardButton
              type="button"
              $variant={variant}
              data-selected={selected}
              data-cliente-trigger={String(row.clienteId)}
              aria-current={selected ? 'true' : undefined}
              onClick={() => {
                onSelect(row.clienteId);
              }}
            >
              <StyledCardAvatar aria-hidden="true">
                <StyledInitials $size="lg">{getInitials(row.nombreCompleto)}</StyledInitials>
              </StyledCardAvatar>
              <StyledCardName>{row.nombreCompleto}</StyledCardName>
              <StyledCardMeta>{meta}</StyledCardMeta>
              <StyledCardBadge>
                <SegmentoBadge segment={row.segmento} size="sm" />
              </StyledCardBadge>
              <StyledCardWhen>
                {nextCita !== null ? (
                  <NextCita date={nextCita} now={now} variant="inline" />
                ) : row.ultimaVisita !== null ? (
                  formatRelativeVisit(row.ultimaVisita, now, t)
                ) : (
                  t('relative.sinVisitas')
                )}
              </StyledCardWhen>
            </StyledCardButton>
          </StyledCardItem>
        );
      })}
    </StyledCardList>
  );
};
