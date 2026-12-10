/**
 * TherapistAgendaView.tsx — the masajista's own agenda (redesign Fase 2 · D).
 *
 * Header card (greeting + Mi día / Mi semana) and two modes:
 *   Mi día     «Tu jornada» timeline + «Tu turno» / «Tu horario» / «Próximos días»
 *   Mi semana  «Tu semana» grid + «Tu balance» / «Por venir» / «Horas en sala»
 *
 * Data: today's citas + the therapist's own horarios (useTherapistAgendaData),
 * this week's and next week's citas (useTherapistWeekData). Everything else is
 * derived here with the domain predicates; nothing is fetched beyond that.
 * One CitaQuickEditModal instance serves both modes.
 */

import { useEffect, useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { resolveWorkingWindowsForDate } from '@domain/index';
import type { TAgendaTherapistDateMode, TCitaId } from '@domain/types';
import type { IAgendaAppointment, IAgendaTherapistWeekDay } from '@domain/models/agenda.models';
import { CitaQuickEditModal } from '@infra/components/ui/domain/modals';
import { useUserStore } from '@app/stores/useUserStore';
import { useTherapistAgendaData } from '@infra/hooks/useTherapistAgendaData';
import { useTherapistWeekData } from '@infra/hooks/useTherapistWeekData';
import { getTodayKey, getWeekStart } from '@infra/utils/agenda.utils';
import { firstNameOf } from '@infra/pages/DashboardOverviewPage/dashboardOverview.utils';
import { TherapistHeroBanner } from '../components/therapist/TherapistHeroBanner';
import { TherapistTimeline } from '../components/therapist/TherapistTimeline';
import { TherapistRail } from '../components/therapist/TherapistRail';
import type { ITherapistScheduleSummary } from '../components/therapist/TherapistRail';
import { TherapistWeekBanner } from '../components/therapist/TherapistWeekBanner';
import { TherapistWeekGrid } from '../components/therapist/TherapistWeekGrid';
import { TherapistWeekRail } from '../components/therapist/TherapistWeekRail';
import type { IUpcomingCita } from '../components/therapist/TherapistUpcomingList';
import { useTherapistFormat } from '../components/therapist/useTherapistFormat';
import {
  addDaysToKey,
  dateFromKey,
  formatSpan,
  isActiveCita,
  isTerminalEstado,
  minutesInRoom,
  minutesOfDay,
  mostFrequentSala,
  mostFrequentService,
  scheduleBreaks,
  shiftSpan,
  timeToMinutes,
  windowsToSpans,
} from '../components/therapist/therapistAgenda.utils';
import {
  StyledAgendaLayout,
  StyledAgendaStack,
  StyledSegment,
  StyledSegmented,
} from './TherapistAgendaView.styles';

const DATE_MODES: readonly TAgendaTherapistDateMode[] = ['day', 'week'];
const UPCOMING_DAYS_LIMIT = 3;
const POR_VENIR_LIMIT = 5;
const MINUTE_MS = 60_000;
const NO_DATES: ReadonlySet<string> = new Set<string>();

/** Current time, refreshed on every wall-clock minute (moves «AHORA»). */
const useMinuteTicker = (): Date => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const timeout = setTimeout(
      () => {
        setNow(new Date());
        interval = setInterval(() => {
          setNow(new Date());
        }, MINUTE_MS);
      },
      MINUTE_MS - (Date.now() % MINUTE_MS),
    );
    return () => {
      clearTimeout(timeout);
      if (interval !== undefined) clearInterval(interval);
    };
  }, []);
  return now;
};

/** Future citas (after `nowMin` today, any time on later days) as upcoming rows. */
function collectUpcoming(
  days: readonly IAgendaTherapistWeekDay[],
  todayKey: string,
  nowMin: number,
  includeToday: boolean,
  limit: number,
): IUpcomingCita[] {
  const rows: IUpcomingCita[] = [];
  const seen = new Set<TCitaId>();
  const sortedDays = [...days].sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  for (const day of sortedDays) {
    if (day.dateStr < todayKey || (!includeToday && day.dateStr === todayKey)) continue;
    const citas = day.appointments
      .filter(
        (a) =>
          isActiveCita(a) &&
          !isTerminalEstado(a.estado) &&
          (day.dateStr > todayKey || timeToMinutes(a.startTime) > nowMin),
      )
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    for (const a of citas) {
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      rows.push({
        id: a.id,
        date: dateFromKey(day.dateStr),
        isToday: day.dateStr === todayKey,
        startTime: a.startTime,
        endTime: a.endTime,
        client: a.clientName ?? '—',
        service: a.serviceName,
        sala: a.sala,
      });
      if (rows.length >= limit) return rows;
    }
  }
  return rows;
}

export const TherapistAgendaView = (): ReactElement => {
  const { t, range } = useTherapistFormat();
  const user = useUserStore((s) => s.user);
  const now = useMinuteTicker();
  const headerTitleId = useId();
  const [mode, setMode] = useState<TAgendaTherapistDateMode>('day');
  // Quick-edit modal target — one modal instance serves both Mi día and Mi semana.
  const [quickEditAppt, setQuickEditAppt] = useState<IAgendaAppointment | null>(null);

  // This view only renders for masajistas: always the signed-in user's agenda.
  const therapistId = user?.id ?? null;
  const firstName = firstNameOf(user?.nombre);

  const todayKey = getTodayKey();
  const weekStartKey = getWeekStart(todayKey);
  const nextWeekStartKey = addDaysToKey(weekStartKey, 7);

  const day = useTherapistAgendaData(therapistId, todayKey);
  const week = useTherapistWeekData(therapistId, weekStartKey);
  const nextWeek = useTherapistWeekData(therapistId, nextWeekStartKey);

  // ── Schedule (horarios) ────────────────────────────────────────────────────
  const { horarios, horariosLoaded } = day;
  const hasSchedule = horariosLoaded && horarios.length > 0;
  const todaySpans = hasSchedule
    ? windowsToSpans(resolveWorkingWindowsForDate(horarios, dateFromKey(todayKey)))
    : null;

  // Days of this week without any working window. Deliberate memo (Compiler is
  // off): the Set is a prop of the memo()'d TherapistWeekGrid and must keep its
  // identity across the minute tick and modal renders.
  const libranzaDates = useMemo((): ReadonlySet<string> => {
    if (!hasSchedule) return NO_DATES;
    const keys = Array.from({ length: 7 }, (_, i) => addDaysToKey(weekStartKey, i));
    return new Set(
      keys.filter((k) => resolveWorkingWindowsForDate(horarios, dateFromKey(k)).length === 0),
    );
  }, [hasSchedule, horarios, weekStartKey]);

  // ── Day derivations ────────────────────────────────────────────────────────
  const nowMin = minutesOfDay(now);
  const todayCitas = day.appointments.filter(isActiveCita);
  const nextToday = [...todayCitas]
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
    .find((a) => !isTerminalEstado(a.estado) && timeToMinutes(a.startTime) > nowMin);
  const centroFromCitas = todayCitas.find((a) => a.centroName !== '')?.centroName ?? null;

  const weekAppointments = week.weekDays.flatMap((d) => d.appointments);
  const weekCitas = weekAppointments.filter(isActiveCita);
  const masajeMasRealizado = mostFrequentService(weekAppointments);

  const shift = todaySpans === null ? null : shiftSpan(todaySpans);
  const breaks = todaySpans === null ? null : scheduleBreaks(todaySpans);
  const schedule: ITherapistScheduleSummary = {
    turno: todaySpans === null ? null : shift === null ? '' : formatSpan(shift),
    descanso: breaks === null ? null : breaks.map(formatSpan).join(', '),
    salaHabitual: mostFrequentSala([
      ...weekAppointments,
      ...nextWeek.weekDays.flatMap((d) => d.appointments),
    ]),
    centro: user?.centroPrincipalNombre ?? centroFromCitas,
  };

  const upcomingDays = collectUpcoming(
    [...week.weekDays, ...nextWeek.weekDays],
    todayKey,
    nowMin,
    false,
    UPCOMING_DAYS_LIMIT,
  );

  // ── Week derivations ───────────────────────────────────────────────────────
  const weekStartDate = dateFromKey(weekStartKey);
  const weekEndDate = dateFromKey(addDaysToKey(weekStartKey, 6));
  const porVenir = collectUpcoming(week.weekDays, todayKey, nowMin, true, POR_VENIR_LIMIT);
  const dayMinutes = week.weekDays.map((d) => ({
    dateStr: d.dateStr,
    date: dateFromKey(d.dateStr),
    minutes: minutesInRoom(d.appointments),
    isToday: d.isToday,
  }));
  const daysOff = [...libranzaDates].sort().map(dateFromKey);
  const weekRangeLabel = range(weekStartDate, weekEndDate);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleDayApptClick = (id: TCitaId): void => {
    setQuickEditAppt(day.appointments.find((a) => a.id === id) ?? null);
  };

  // Mi semana: search across every day's appointments. Break/non-cita rows are
  // never opened (the grid only wires real citas, but guard defensively).
  const handleWeekApptClick = (id: TCitaId): void => {
    const appt = weekAppointments.find((a) => a.id === id);
    if (appt && appt.evtVariant !== 'break') setQuickEditAppt(appt);
  };

  const controls = (
    <StyledSegmented role="group" aria-label={t('therapist.header.modeGroupAriaLabel')}>
      {DATE_MODES.map((m) => (
        <StyledSegment
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => {
            setMode(m);
          }}
        >
          {m === 'day' ? t('therapist.myDay') : t('therapist.myWeek')}
        </StyledSegment>
      ))}
    </StyledSegmented>
  );

  return (
    <StyledAgendaStack>
      {mode === 'day' ? (
        <TherapistHeroBanner
          titleId={headerTitleId}
          firstName={firstName}
          now={now}
          clientCount={todayCitas.length}
          nextStart={nextToday?.startTime ?? null}
          controls={controls}
        />
      ) : (
        <TherapistWeekBanner
          titleId={headerTitleId}
          firstName={firstName}
          weekStart={weekStartDate}
          weekEnd={weekEndDate}
          citas={weekCitas.length}
          minutesInRoom={minutesInRoom(weekAppointments)}
          daysOff={daysOff}
          controls={controls}
        />
      )}

      {mode === 'day' ? (
        <StyledAgendaLayout>
          <TherapistTimeline
            appointments={day.appointments}
            workingSpans={todaySpans}
            now={now}
            isLoading={day.isLoading}
            isError={day.isError}
            onAppointmentClick={handleDayApptClick}
          />
          <TherapistRail
            citasHechas={todayCitas.filter((a) => a.estado === 'completada').length}
            citasHoy={todayCitas.length}
            minutesToday={minutesInRoom(day.appointments)}
            weekMasajesCount={weekCitas.length}
            masajeMasRealizado={masajeMasRealizado}
            schedule={schedule}
            upcoming={upcomingDays}
            onSeeAgenda={() => {
              setMode('week');
            }}
          />
        </StyledAgendaLayout>
      ) : (
        <StyledAgendaLayout>
          <TherapistWeekGrid
            weekDays={week.weekDays}
            libranzaDates={libranzaDates}
            rangeLabel={weekRangeLabel}
            now={now}
            isLoading={week.isLoading}
            isError={week.isError}
            onAppointmentClick={handleWeekApptClick}
          />
          <TherapistWeekRail
            balance={{
              citas: weekCitas.length,
              completadas: weekCitas.filter((a) => a.estado === 'completada').length,
              minutesInRoom: minutesInRoom(weekAppointments),
              masajeMasRealizado,
            }}
            upcoming={porVenir}
            dayMinutes={dayMinutes}
          />
        </StyledAgendaLayout>
      )}

      {/* Quick-edit modal — shared by Mi día + Mi semana. Mounted only when a
          cita is selected. */}
      {quickEditAppt !== null && (
        <CitaQuickEditModal
          open
          appointment={quickEditAppt}
          onClose={() => {
            setQuickEditAppt(null);
          }}
        />
      )}
    </StyledAgendaStack>
  );
};
