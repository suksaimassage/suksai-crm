/**
 * SalaScheduleView — «Horario» view: today's 30-min slots of every sala on a
 * shared time axis (opening hours from `CENTRO_OPENING_HOURS`), plus a vertical
 * «Ahora · HH:MM» line while the local time is inside the opening hours.
 *
 *   ≥ md  hour axis 10:00 … 21:00 on top, one row per sala (label | track),
 *         a single now-line across every track.
 *   < md  one compact block per sala: name + «x / N franjas», track with its
 *         own now-line, and an open / middle / close mini axis.
 *
 * Each track is a `role="img"` with «Hoy: x de N franjas ocupadas».
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { ISala } from '@domain/models';
import type { TSalaId } from '@domain/types';
import type { ISalaDaySlots } from '@domain/services/centroOccupancy';
import {
  CENTRO_OPENING_HOURS,
  isCentroOpeningDay,
  minutesOfDay,
} from '@domain/services/centroOccupancy';
import { formatClock, salaCode } from '../centros.view';
import { IcoPlus } from './centros.icons';
import { StyledOutlinePill } from './centros.shared.styles';
import { SalaSlotBar } from './SalaCard';
import { StyledSalaCodeTile } from './SalaCard.styles';
import { useSalaLabels } from './useSalaLabels';
import {
  StyledAxis,
  StyledAxisLabel,
  StyledMobileAxis,
  StyledMobileBlock,
  StyledMobileHead,
  StyledMobileTrack,
  StyledNowLabel,
  StyledNowLine,
  StyledNowOverlay,
  StyledRowCount,
  StyledRowLabel,
  StyledRowName,
  StyledRowText,
  StyledSchedule,
  StyledScheduleWrapper,
  StyledTrackCell,
} from './SalaScheduleView.styles';

const { openMinutes, closeMinutes } = CENTRO_OPENING_HOURS;
const SPAN = closeMinutes - openMinutes;
const MINUTES_PER_HOUR = 60;

/** Fraction (0–1) of the opening hours at `minutes`. */
const toFraction = (minutes: number): number => (minutes - openMinutes) / SPAN;

/** Whole hours from opening to closing: 10:00, 11:00 … 21:00. */
const HOUR_MARKS: readonly number[] = Array.from(
  {
    length:
      Math.floor((closeMinutes - 1) / MINUTES_PER_HOUR) -
      Math.ceil(openMinutes / MINUTES_PER_HOUR) +
      1,
  },
  (_, i) => (Math.ceil(openMinutes / MINUTES_PER_HOUR) + i) * MINUTES_PER_HOUR,
);

/** Mobile mini axis: opening, the whole hour nearest the middle, closing. */
const MOBILE_MARKS: readonly number[] = [
  openMinutes,
  Math.round((openMinutes + closeMinutes) / 2 / MINUTES_PER_HOUR) * MINUTES_PER_HOUR,
  closeMinutes,
];

interface ISalaScheduleViewProps {
  readonly salas: readonly ISala[];
  readonly salaSlots: ReadonlyMap<TSalaId, ISalaDaySlots>;
  readonly now: Date;
  readonly isMobile: boolean;
  readonly onAddSala: (() => void) | null;
}

export const SalaScheduleView = ({
  salas,
  salaSlots,
  now,
  isMobile,
  onAddSala,
}: ISalaScheduleViewProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);
  const labels = useSalaLabels();

  const nowMinutes = minutesOfDay(now);
  const showNow = isCentroOpeningDay(now) && nowMinutes >= openMinutes && nowMinutes < closeMinutes;
  const nowFraction = toFraction(nowMinutes);
  const nowLabel = t('dashboard:centros.sala.schedule.now', { time: formatClock(nowMinutes) });

  const addButton =
    onAddSala !== null ? (
      <StyledOutlinePill type="button" onClick={onAddSala}>
        <IcoPlus />
        {t('dashboard:centros.sala.addLabel')}
      </StyledOutlinePill>
    ) : null;

  if (isMobile) {
    return (
      <StyledScheduleWrapper
        role="group"
        aria-label={t('dashboard:centros.sala.schedule.ariaLabel')}
      >
        {salas.map((sala, idx) => {
          const slots = salaSlots.get(sala.id);
          return (
            <StyledMobileBlock key={sala.id}>
              <StyledMobileHead>
                <StyledSalaCodeTile aria-hidden="true">{salaCode(idx)}</StyledSalaCodeTile>
                <StyledRowName>{sala.nombre}</StyledRowName>
                <StyledRowCount aria-hidden="true">{labels.fraction(slots)}</StyledRowCount>
              </StyledMobileHead>
              <StyledMobileTrack>
                <SalaSlotBar slots={slots} label={labels.barLabel(slots)} tall />
                {showNow && <StyledNowLine $fraction={nowFraction} aria-hidden="true" />}
              </StyledMobileTrack>
              <StyledMobileAxis aria-hidden="true">
                {MOBILE_MARKS.map((m) => (
                  <StyledAxisLabel key={m} $fraction={toFraction(m)}>
                    {formatClock(m)}
                  </StyledAxisLabel>
                ))}
              </StyledMobileAxis>
            </StyledMobileBlock>
          );
        })}
        {addButton}
      </StyledScheduleWrapper>
    );
  }

  return (
    <StyledScheduleWrapper role="group" aria-label={t('dashboard:centros.sala.schedule.ariaLabel')}>
      <StyledSchedule $withNowLabel={showNow && salas.length > 0}>
        <StyledAxis aria-hidden="true">
          {HOUR_MARKS.map((m) => (
            <StyledAxisLabel key={m} $fraction={toFraction(m)}>
              {formatClock(m)}
            </StyledAxisLabel>
          ))}
        </StyledAxis>

        {salas.map((sala, idx) => {
          const slots = salaSlots.get(sala.id);
          const row = idx + 2;
          return (
            <StyledRowLabel key={`label-${String(sala.id)}`} $row={row}>
              <StyledSalaCodeTile aria-hidden="true">{salaCode(idx)}</StyledSalaCodeTile>
              <StyledRowText>
                <StyledRowName>{sala.nombre}</StyledRowName>
                <StyledRowCount aria-hidden="true">{labels.fraction(slots)}</StyledRowCount>
              </StyledRowText>
            </StyledRowLabel>
          );
        })}

        {salas.map((sala, idx) => {
          const slots = salaSlots.get(sala.id);
          return (
            <StyledTrackCell key={`track-${String(sala.id)}`} $row={idx + 2}>
              <SalaSlotBar slots={slots} label={`${sala.nombre}. ${labels.barLabel(slots)}`} tall />
            </StyledTrackCell>
          );
        })}

        {showNow && salas.length > 0 && (
          <StyledNowOverlay $rowEnd={salas.length + 2} aria-hidden="true">
            <StyledNowLine $fraction={nowFraction} />
            <StyledNowLabel $fraction={nowFraction}>{nowLabel}</StyledNowLabel>
          </StyledNowOverlay>
        )}
      </StyledSchedule>
      {addButton}
    </StyledScheduleWrapper>
  );
};
