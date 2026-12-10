/**
 * TerapeutasPage — «Terapeutas», the team directory + work schedules
 * (redesign Fase 5, route `/dashboard/terapeutas`).
 *
 *   TerapeutasHeader     eyebrow · h1 · description · Exportar (CSV) · Nuevo terapeuta
 *   TerapeutasKpiStrip   Equipo activo · En sala · Horas semana · Horas mes avg
 *   TerapeutasToolbar    Centro · Especialidad · orden · estado tabs · search (`/`)
 *   page tabs            Directorio (filtered count) · Horarios (shift-days this week)
 *     Directorio         title row · cards / rows · «Sumar una nueva mano»
 *     Horarios           WorkScheduleSection (restricted to the filtered ids)
 *
 * Data: `useTerapeutas(centroId)` loads the aggregates of the active centro;
 * filters / counters are client-side (`useTerapeutasFilter`); colour, «Top
 * semana», KPI figures and the CSV are pure derivations
 * (`@infra/utils/terapeutas.directory`, `@infra/utils/terapeutas.csv`).
 */

import { useEffect, useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useActiveCentroStore } from '@app/stores/useActiveCentroStore';
import type { TTerapeutaEstado } from '@domain/types';
import { useCentrosActivos } from '@infra/hooks/useCentrosActivos';
import { useTerapeutas } from '@infra/hooks/useTerapeutas';
import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';
import { useTerapeutasFilter } from '@infra/hooks/useTerapeutasFilter';
import { TerapeutaCard } from '@infra/components/ui/domain/TerapeutaCard/TerapeutaCard';
import { TerapeutaAddCard } from '@infra/components/ui/domain/TerapeutaCard/TerapeutaAddCard';
import { IcoCalendar, IcoUser } from '@infra/components/ui/domain/TerapeutaCard/terapeuta.icons';
import { TerapeutaModal } from '@infra/components/ui/domain/modals/TerapeutaModal';
import { TerapeutasKpiStrip } from '@infra/components/ui/domain/TerapeutasKpiStrip/TerapeutasKpiStrip';
import type { ITerapeutasKpiMiembro } from '@infra/components/ui/domain/TerapeutasKpiStrip/TerapeutasKpiStrip';
import { Tabs } from '@infra/components/ui/common/Tabs';
import { Container, PageLayout, Section } from '@infra/components/ui/core/Layout';
import { downloadCsv } from '@infra/utils/csv.download';
import { buildTerapeutasCsv, terapeutasCsvFilename } from '@infra/utils/terapeutas.csv';
import {
  buildTerapeutaToneMap,
  computeTerapeutasKpi,
  countByRol,
  countTurnosSemana,
  findTopSemanaId,
  maxIngresosSemana,
  terapeutaInitials,
  toneForId,
} from '@infra/utils/terapeutas.directory';
import { WorkScheduleSection } from './components/WorkScheduleSection';
import { TerapeutasHeader } from './components/TerapeutasHeader';
import { TerapeutasToolbar } from './components/TerapeutasToolbar';
import { DirectorioHeader } from './components/DirectorioHeader';
import type { TDirectorioView } from './components/DirectorioHeader';
import { TerapeutaRow } from './components/TerapeutaRow';
import { TerapeutasEmpty, TerapeutasError, TerapeutasLoading } from './components/TerapeutasStates';
import * as S from './TerapeutasPage.styles';

type TPageTab = 'directorio' | 'horarios';

const ESTADOS: readonly TTerapeutaEstado[] = [
  'en_sala',
  'disponible',
  'descanso',
  'inactivo',
  'ausente',
];

export const TerapeutasPage = (): ReactElement => {
  const { t, i18n } = useTranslation('terapeutas');
  const directorioTitleId = useId();
  const { data: centros = [], isLoading: centrosIsLoading } = useCentrosActivos();
  const { centroId, setCentroId } = useActiveCentroStore();

  // Auto-select the first active centro when none is stored, or if the stored one
  // no longer exists in the active list (e.g. centro was deactivated).
  useEffect(() => {
    if (centros.length === 0) return;
    // centros[0] is guaranteed non-undefined by the length guard above
    const first = centros[0];
    const isValid = centros.some((c) => c.id === centroId);
    if (centroId === null || !isValid) {
      setCentroId(first.id);
    }
  }, [centroId, centros, setCentroId]);

  // Use the persisted centroId, falling back to the first centro while the effect hasn't fired yet.
  // centros[0] may be undefined at runtime (empty array); cast clarifies this for ESLint.
  const effectiveCentroId = centroId ?? (centros[0] as (typeof centros)[0] | undefined)?.id ?? null;

  const {
    data,
    isLoading: terapeutasIsLoading,
    isError,
    refetch,
  } = useTerapeutas(effectiveCentroId);
  const isLoading = centrosIsLoading || terapeutasIsLoading;
  const {
    filtered,
    filterState,
    setTab,
    setSearch,
    setEspecialidad,
    setSort,
    clearFilters,
    counts,
    allEspecialidades,
  } = useTerapeutasFilter(data);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editAggregate, setEditAggregate] = useState<ITerapeutaAggregate | null>(null);
  const [view, setView] = useState<TDirectorioView>('grid');
  // Page-level tab. Controlled so the card menu can switch tabs.
  const [activeTab, setActiveTab] = useState<TPageTab>('directorio');
  // True only when the schedule tab was opened via a card menu (not a direct tab
  // click) — drives the one-shot focus move in WorkScheduleSection (WCAG 3.2.2).
  const [scheduleAutoFocus, setScheduleAutoFocus] = useState(false);

  // ── Derived (pure) ────────────────────────────────────────────────────────
  const today = new Date();
  const toneMap = buildTerapeutaToneMap(data);
  const toneOf = (a: ITerapeutaAggregate) => toneMap.get(a.usuarioId) ?? toneForId(a.usuarioId);
  const kpi = computeTerapeutasKpi(data);
  const miembros: readonly ITerapeutasKpiMiembro[] = data
    .filter((a) => a.activo)
    .slice()
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map((a) => ({
      id: a.usuarioId,
      nombre: `${a.nombre} ${a.apellidos}`.trim(),
      initials: terapeutaInitials(a.nombre, a.apellidos),
      tone: toneOf(a),
      horasSemana: a.totalHorasSemana,
    }));
  const topSemanaId = findTopSemanaId(data);
  const maxIngresos = maxIngresosSemana(data);
  const rolCounts = countByRol(filtered);
  const turnosSemana = countTurnosSemana(filtered, today);
  const sortLabel = t(`toolbar.sort_${filterState.sort}`);
  const isModalOpen = isCreateModalOpen || editAggregate !== null;

  // Stable Set for WorkScheduleSection: rebuilt only when the filtered ids
  // change (the calendar memoizes on its props; a fresh Set every render
  // would defeat that).
  const visibleKey = filtered.map((a) => a.usuarioId).join(',');
  const visibleUsuarioIds = useMemo<ReadonlySet<number>>(
    () => new Set(visibleKey === '' ? [] : visibleKey.split(',').map(Number)),
    [visibleKey],
  );

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleAddClick = (): void => {
    setIsCreateModalOpen(true);
  };

  // Card menu "Horario de trabajo" → switch to the schedule tab. The schedule
  // section moves focus to itself on mount (the originating card unmounts under
  // destroyOnHide, so focus must not be returned to a detached node).
  const handleManageSchedule = (): void => {
    setScheduleAutoFocus(true);
    setActiveTab('horarios');
  };

  const handleModalSuccess = (_action: 'created' | 'updated' | 'deleted' | 'reactivated'): void => {
    // cache invalidation and toasts owned by TerapeutaModal mutation hooks
  };

  const handleEditModalClose = (): void => {
    setEditAggregate(null);
  };

  const centroNombre = centros.find((c) => c.id === effectiveCentroId)?.nombre ?? '';

  const handleExport = (): void => {
    const estados = Object.fromEntries(
      ESTADOS.map((estado) => [estado, t(`status.${estado}`)]),
    ) as Record<TTerapeutaEstado, string>;
    const csv = buildTerapeutasCsv(filtered, {
      headers: {
        nombre: t('csv.headers.nombre'),
        apellidos: t('csv.headers.apellidos'),
        roles: t('csv.headers.roles'),
        estado: t('csv.headers.estado'),
        centro: t('csv.headers.centro'),
        horasSemana: t('csv.headers.horasSemana'),
        sesionesSemana: t('csv.headers.sesionesSemana'),
        topServicio: t('csv.headers.topServicio'),
        ingresosSemana: t('csv.headers.ingresosSemana'),
      },
      estados,
      rol: (rol) => (rol === 'masajista' || rol === 'recepcionista' ? t(`roles.${rol}`) : rol),
      centro: centroNombre,
      decimalSeparator: i18n.language.startsWith('en') ? '.' : ',',
    });
    downloadCsv(terapeutasCsvFilename(new Date()), csv);
  };

  // ── Directorio body (state machine) ───────────────────────────────────────
  const renderDirectorioBody = (): ReactElement => {
    if (isError) {
      return (
        <TerapeutasError
          onRetry={() => {
            void refetch();
          }}
        />
      );
    }
    if (isLoading) return <TerapeutasLoading />;
    if (filtered.length === 0) {
      return (
        <TerapeutasEmpty
          isFiltered={data.length > 0}
          onClearFilters={clearFilters}
          onCreate={handleAddClick}
        />
      );
    }
    if (view === 'list') {
      return (
        <S.StyledRowList aria-label={t('directorio.listLabel')}>
          {filtered.map((aggregate) => (
            <li key={aggregate.usuarioId}>
              <TerapeutaRow
                aggregate={aggregate}
                tone={toneOf(aggregate)}
                isTopSemana={aggregate.usuarioId === topSemanaId}
                onEdit={() => {
                  setEditAggregate(aggregate);
                }}
                onManageSchedule={handleManageSchedule}
              />
            </li>
          ))}
        </S.StyledRowList>
      );
    }
    return (
      <S.StyledCardGrid aria-label={t('directorio.listLabel')}>
        {filtered.map((aggregate) => (
          <S.StyledCardItem key={aggregate.usuarioId}>
            <TerapeutaCard
              aggregate={aggregate}
              tone={toneOf(aggregate)}
              isTopSemana={aggregate.usuarioId === topSemanaId}
              maxIngresosEquipo={maxIngresos}
              today={today}
              onEdit={() => {
                setEditAggregate(aggregate);
              }}
              onManageSchedule={handleManageSchedule}
            />
          </S.StyledCardItem>
        ))}
      </S.StyledCardGrid>
    );
  };

  const showAddBand = !isError && !isLoading && data.length > 0;

  return (
    <PageLayout>
      <Section $py="xs">
        <Container size="full" gutter="lg">
          <S.StyledTerapeutasPage>
            <TerapeutasHeader
              canExport={!isLoading && filtered.length > 0}
              onExport={handleExport}
              onCreate={handleAddClick}
            />

            <TerapeutasKpiStrip
              totalActivos={kpi.totalActivos}
              totalEquipo={kpi.totalEquipo}
              enSalaAhora={kpi.enSalaAhora}
              horasSemana={kpi.horasSemana}
              avgHorasAlMes={kpi.avgHorasAlMes}
              miembros={miembros}
              isLoading={isLoading}
            />

            <TerapeutasToolbar
              centros={centros}
              centroId={effectiveCentroId}
              especialidades={allEspecialidades}
              especialidad={filterState.especialidad}
              sort={filterState.sort}
              tab={filterState.tab}
              counts={counts}
              search={filterState.search}
              isLoading={isLoading}
              shortcutEnabled={!isModalOpen}
              onCentroChange={setCentroId}
              onEspecialidadChange={setEspecialidad}
              onSortChange={setSort}
              onTabChange={setTab}
              onSearchChange={setSearch}
            />

            {/* Page tabs — controlled so the card menu can switch to Horarios;
                destroyOnHide keeps the heavy calendar unmounted until needed. */}
            <S.StyledPageTabs>
              <Tabs
                variant="line"
                size="md"
                activeKey={activeTab}
                onChange={(key) => {
                  // A direct tab click must NOT steal focus into the panel (WCAG 3.2.2).
                  setScheduleAutoFocus(false);
                  setActiveTab(key as TPageTab);
                }}
                destroyOnHide
                tabs={[
                  {
                    key: 'directorio',
                    label: t('tabs.directorio'),
                    icon: <IcoUser />,
                    badge: isLoading ? undefined : filtered.length,
                    content: (
                      <S.StyledDirectorio
                        aria-labelledby={directorioTitleId}
                        aria-busy={isLoading || undefined}
                      >
                        <DirectorioHeader
                          titleId={directorioTitleId}
                          rolCounts={rolCounts}
                          total={filtered.length}
                          sortLabel={sortLabel}
                          isLoading={isLoading || isError}
                          view={view}
                          onViewChange={setView}
                        />
                        {renderDirectorioBody()}
                        {showAddBand && (
                          <TerapeutaAddCard
                            onAddClick={handleAddClick}
                            label={t('card.add_label')}
                            description={t('card.add_description')}
                            actionLabel={t('actions.add')}
                          />
                        )}
                      </S.StyledDirectorio>
                    ),
                  },
                  {
                    key: 'horarios',
                    label: t('tabs.horarios'),
                    icon: <IcoCalendar />,
                    badge: isLoading ? undefined : turnosSemana,
                    content: (
                      <WorkScheduleSection
                        centroId={effectiveCentroId}
                        autoFocus={scheduleAutoFocus}
                        visibleUsuarioIds={visibleUsuarioIds}
                        centroNombre={centroNombre}
                      />
                    ),
                  },
                ]}
              />
            </S.StyledPageTabs>
          </S.StyledTerapeutasPage>
        </Container>
      </Section>

      {isCreateModalOpen && (
        <TerapeutaModal
          open
          onClose={() => {
            setIsCreateModalOpen(false);
          }}
          onSuccess={handleModalSuccess}
          mode="create"
        />
      )}

      {editAggregate !== null && (
        <TerapeutaModal
          open
          onClose={handleEditModalClose}
          onSuccess={handleModalSuccess}
          mode="edit"
          usuarioId={editAggregate.usuarioId}
          initialRol={editAggregate.roles.find((r) => r !== 'superadmin')}
          initialData={{
            id: editAggregate.usuarioId,
            nombre: editAggregate.nombre,
            apellidos: editAggregate.apellidos,
            email: editAggregate.email,
            telefono: editAggregate.telefono,
            activo: editAggregate.activo,
            createdAt: editAggregate.createdAt,
            updatedAt: editAggregate.createdAt,
          }}
        />
      )}
    </PageLayout>
  );
};
