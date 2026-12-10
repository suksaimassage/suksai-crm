/**
 * useDashboardData.ts — single data source of the redesigned Dashboard (Fase 1).
 *
 * One citas query per (scope, period window) plus the schedules in scope; every
 * block of the page is derived from them by the pure domain functions of
 * `dashboardMetrics` (KPIs with real-duration occupancy, density, «Agenda de
 * hoy», «Por confirmar», «Equipo hoy», masajista week + upcoming days).
 *
 * Scope:
 *   - centro    → superadmin / recepcionista: the selected centre's citas and
 *                 horarios, plus the centre's usuarios for team names.
 *   - terapeuta → masajista: only their own citas and horarios (RLS migration
 *                 20261206020000 lets them read their own horarios).
 *
 * `now` comes from the page (a minute ticker) so the derived blocks move with
 * the clock without refetching.
 */

import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SupabaseDashboardAdapter } from '@infra/adapters/SupabaseDashboardAdapter';
import type { IDashboardCitaRow, TDashboardScope } from '@infra/adapters/SupabaseDashboardAdapter';
import { SupabaseHorarioAdapter } from '@infra/adapters/SupabaseHorarioAdapter';
import { SupabaseUsuarioAdapter } from '@infra/adapters/SupabaseUsuarioAdapter';
import {
  computeDashboardKpis,
  computeDensity,
  computeTeamToday,
  computeWeekSummary,
  findNextCita,
  localDayKey,
  resolveFetchWindow,
  resolvePeriodRanges,
  selectAgendaHoy,
  selectPendientes,
  selectUpcomingDays,
} from '@domain/index';
import type {
  IDashboardCita,
  IDashboardKpis,
  IDensityResult,
  ITeamMemberToday,
  IUpcomingDay,
  IWeekSummary,
  TDashboardPeriod,
} from '@domain/index';
import type { IHorarioTrabajo } from '@domain/models';
import type { TEstadoCita, TUserId } from '@domain/types';

export type { TDashboardScope } from '@infra/adapters/SupabaseDashboardAdapter';

const dashboardAdapter = new SupabaseDashboardAdapter();
const horarioAdapter = new SupabaseHorarioAdapter();
const usuarioAdapter = new SupabaseUsuarioAdapter();

/** Days listed by the masajista's «Próximos días». */
export const UPCOMING_DAYS = 5;

// ── View model ───────────────────────────────────────────────────────────────

export interface IDashboardCitaView extends IDashboardCita {
  readonly clienteNombre: string | null;
  readonly terapeutaNombre: string | null;
  readonly salaNombre: string | null;
}

export interface ITeamMemberView extends ITeamMemberToday {
  readonly nombre: string;
}

export interface IUseDashboardDataResult {
  readonly kpis: IDashboardKpis | null;
  readonly density: IDensityResult | null;
  readonly agendaHoy: readonly IDashboardCitaView[];
  readonly pendientes: readonly IDashboardCitaView[];
  readonly nextCita: IDashboardCitaView | null;
  readonly team: readonly ITeamMemberView[];
  readonly weekSummary: IWeekSummary | null;
  readonly upcomingDays: readonly IUpcomingDay<IDashboardCitaView>[];
  readonly isLoading: boolean;
  readonly isError: boolean;
}

// ── Mapping ──────────────────────────────────────────────────────────────────

function fullName(
  person: { readonly nombre: string; readonly apellidos: string | null } | null,
): string | null {
  if (person === null) return null;
  return `${person.nombre} ${person.apellidos ?? ''}`.trim();
}

function toPrecio(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function toCitaView(row: IDashboardCitaRow): IDashboardCitaView {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    clienteId: row.cliente_id,
    inicio: new Date(row.fecha_inicio),
    fin: new Date(row.fecha_fin),
    estado: (row.estado ?? 'sin_asignar') as TEstadoCita,
    precio: toPrecio(row.servicios?.precio),
    servicioNombre: row.servicios?.nombre ?? null,
    clienteNombre: fullName(row.clientes),
    terapeutaNombre: fullName(row.usuarios),
    salaNombre: row.salas?.nombre ?? null,
  };
}

function scopeKey(scope: TDashboardScope | null): readonly unknown[] {
  if (scope === null) return ['none'];
  return scope.kind === 'centro' ? ['centro', scope.centroId] : ['terapeuta', scope.usuarioId];
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export const useDashboardData = (
  scope: TDashboardScope | null,
  period: TDashboardPeriod,
  now: Date,
): IUseDashboardDataResult => {
  const fetchWindow = resolveFetchWindow(period, now);
  const fromKey = localDayKey(fetchWindow.from);
  const toKey = localDayKey(fetchWindow.to);
  const enabled = scope !== null;

  const citasQuery = useQuery({
    queryKey: ['dashboard', 'citas', ...scopeKey(scope), fromKey, toKey],
    queryFn: async (): Promise<readonly IDashboardCitaView[]> => {
      if (scope === null) return [];
      const rows = await dashboardAdapter.fetchDashboardCitas(
        scope,
        fetchWindow.from,
        fetchWindow.to,
      );
      return rows.map(toCitaView);
    },
    enabled,
    staleTime: 60_000,
    // Switching Hoy/Semana/Mes keeps the previous numbers on screen while loading.
    placeholderData: keepPreviousData,
  });

  const horariosQuery = useQuery({
    queryKey: ['dashboard', 'horarios', ...scopeKey(scope)],
    queryFn: async (): Promise<readonly IHorarioTrabajo[]> => {
      if (scope === null) return [];
      return scope.kind === 'centro'
        ? horarioAdapter.findByCentro(scope.centroId)
        : horarioAdapter.findByUsuario(scope.usuarioId);
    },
    enabled,
    staleTime: 300_000,
  });

  const centroId = scope?.kind === 'centro' ? scope.centroId : null;
  const usuariosQuery = useQuery({
    queryKey: ['dashboard', 'usuarios-centro', centroId],
    queryFn: async (): Promise<ReadonlyMap<TUserId, string>> => {
      if (centroId === null) return new Map();
      const usuarios = await usuarioAdapter.findByCentro(centroId);
      return new Map(usuarios.map((u) => [u.id, `${u.nombre} ${u.apellidos}`.trim()]));
    },
    enabled: centroId !== null,
    staleTime: 600_000,
  });

  const citas = citasQuery.data;
  const horarios = horariosQuery.data;
  const nombres = usuariosQuery.data;
  // Recompute once per minute, not per render: `now` is a fresh Date each render.
  const minuteKey = Math.floor(now.getTime() / 60_000);

  // Deliberate memo (React Compiler is off): the derivations walk every cita of
  // a two-month window several times and feed memo'd panels.
  const derived = useMemo(() => {
    if (citas === undefined || horarios === undefined) return null;
    const at = new Date(minuteKey * 60_000);
    const ranges = resolvePeriodRanges(period, at);
    const nameOf = (id: TUserId): string =>
      nombres?.get(id) ?? citas.find((c) => c.usuarioId === id)?.terapeutaNombre ?? '—';
    return {
      kpis: computeDashboardKpis(citas, horarios, period, at),
      density: computeDensity(citas, ranges.current),
      agendaHoy: selectAgendaHoy(citas, at),
      pendientes: selectPendientes(citas, at),
      nextCita: findNextCita(citas, at),
      team: computeTeamToday(citas, horarios, at).map((m) => ({
        ...m,
        nombre: nameOf(m.usuarioId),
      })),
      weekSummary: computeWeekSummary(citas, at),
      upcomingDays: selectUpcomingDays(citas, at, UPCOMING_DAYS),
    };
  }, [citas, horarios, nombres, period, minuteKey]);

  return {
    kpis: derived?.kpis ?? null,
    density: derived?.density ?? null,
    agendaHoy: derived?.agendaHoy ?? [],
    pendientes: derived?.pendientes ?? [],
    nextCita: derived?.nextCita ?? null,
    team: derived?.team ?? [],
    weekSummary: derived?.weekSummary ?? null,
    upcomingDays: derived?.upcomingDays ?? [],
    isLoading: enabled && (citasQuery.isLoading || horariosQuery.isLoading),
    isError: citasQuery.isError || horariosQuery.isError,
  };
};
