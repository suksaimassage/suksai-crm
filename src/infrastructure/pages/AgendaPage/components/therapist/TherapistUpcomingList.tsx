/**
 * TherapistUpcomingList.tsx — date-badged list of coming citas, shared by
 * «Próximos días» (Mi día) and «Por venir» (Mi semana).
 *
 *   [LUN|7]  10:00 – 11:00 · Pablo Demo
 *            Masaje Tailandés Tradicional · Sala Loto
 */

import type { ReactElement } from 'react';
import type { TCitaId } from '@domain/types';
import { useTherapistFormat } from './useTherapistFormat';
import {
  StyledDayBadge,
  StyledUpcomingInfo,
  StyledUpcomingItem,
  StyledUpcomingList,
  StyledUpcomingMeta,
  StyledUpcomingTitle,
} from '../../views/TherapistAgendaView.styles';

export interface IUpcomingCita {
  readonly id: TCitaId;
  readonly date: Date;
  readonly isToday: boolean;
  readonly startTime: string;
  readonly endTime: string;
  readonly client: string;
  readonly service: string;
  readonly sala: string | null;
}

interface ITherapistUpcomingListProps {
  readonly items: readonly IUpcomingCita[];
  readonly emptyLabel: string;
  /** Lay the items in a row of three on tablet (md–lg). */
  readonly rowOnTablet?: boolean;
}

export const TherapistUpcomingList = ({
  items,
  emptyLabel,
  rowOnTablet = false,
}: ITherapistUpcomingListProps): ReactElement => {
  const { t, weekdayShort, weekdayLong } = useTherapistFormat();

  if (items.length === 0) {
    return <StyledUpcomingMeta>{emptyLabel}</StyledUpcomingMeta>;
  }

  return (
    <StyledUpcomingList $rowOnTablet={rowOnTablet}>
      {items.map((item) => (
        <StyledUpcomingItem key={item.id}>
          <StyledDayBadge
            $today={item.isToday}
            aria-label={`${weekdayLong(item.date)} ${String(item.date.getDate())}`}
            role="img"
          >
            <span aria-hidden="true">{weekdayShort(item.date)}</span>
            <span aria-hidden="true">{item.date.getDate()}</span>
          </StyledDayBadge>
          <StyledUpcomingInfo>
            <StyledUpcomingTitle>
              {t('therapist.side.upcomingItem', {
                from: item.startTime,
                to: item.endTime,
                client: item.client,
              })}
            </StyledUpcomingTitle>
            <StyledUpcomingMeta>
              {item.sala !== null ? `${item.service} · ${item.sala}` : item.service}
            </StyledUpcomingMeta>
          </StyledUpcomingInfo>
        </StyledUpcomingItem>
      ))}
    </StyledUpcomingList>
  );
};
