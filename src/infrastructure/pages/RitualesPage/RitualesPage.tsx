/**
 * RitualesPage — «Masajes & servicios.», the house treatment catalogue
 * (redesign · Masajes, route `/dashboard/rituales`, superadmin).
 *
 *   RitualesHeader         eyebrow · h1 · subtitle · Nuevo masaje
 *   RitualesKpiCards       Masajes activos · Precio medio · Categorías · Reservas / mes
 *   RitualesToolbar        Centro · Duración · orden · estado tabs · search (`/`)
 *   CategoryRail           categories + resumen (rail ≥ lg, chip row below)
 *   results                title · view toggle · active filters · cards / rows
 *   ComplementosSection    complement services + «Crear nuevo masaje»
 *
 * Data: `useCatalogoServicios()` loads the whole catalogue once; every filter,
 * counter and sort is client-side (`@infra/utils/rituales.list`). Estado
 * changes go through `useServicioEstado` hooks (they own the cache).
 */

import { useId, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useUserStore } from '@app/stores/useUserStore';
import { FeaturePermissionService } from '@domain/services/FeaturePermissionService';
import type { IServicioCatalogo } from '@domain/models';
import type { TServicioId } from '@domain/types';
import { ServicioModal } from '@infra/components/ui/domain/modals/ServicioModal';
import { ArchiveServicioDialog } from '@infra/components/ui/domain/ArchiveServicioDialog';
import { useToast } from '@infra/components/ui/common/Toast';
import { Container, PageLayout, Section } from '@infra/components/ui/core/Layout';
import { useCatalogoServicios } from '@infra/hooks/useCatalogoServicios';
import { useCentrosActivos } from '@infra/hooks/useCentrosActivos';
import { useReservasMes } from '@infra/hooks/useReservasMes';
import { useActivarServicio, useDesactivarServicio } from '@infra/hooks/useServicioEstado';
import {
  buildTipoNombreMap,
  countByCategoria,
  countByTab,
  filterServicios,
  separarPrincipalesComplementos,
  sortServicios,
} from '@infra/utils/rituales.list';
import { computeRitualesKPI } from '@infra/utils/rituales.stats';
import { useRitualesListState } from './useRitualesListState';
import { buildToneMap, resolveRitualesLocale, toneOf } from './components/rituales.utils';
import type { IServicioHandlers } from './components/servicio.actions';
import { RitualesHeader } from './components/RitualesHeader';
import { RitualesKpiCards } from './components/RitualesKpiCards';
import type { IKpiCategoriaSegment } from './components/RitualesKpiCards';
import { RitualesToolbar } from './components/RitualesToolbar';
import { CategoryRail } from './components/CategoryRail';
import { RitualesResultsHeader } from './components/RitualesResultsHeader';
import type { IActiveFilterChip } from './components/RitualesResultsHeader';
import { ServiciosCollection } from './components/ServiciosCollection';
import { ComplementosSection } from './components/ComplementosSection';
import {
  RitualesEmptyAbsolute,
  RitualesEmptyFiltered,
  RitualesError,
  RitualesLoading,
} from './components/RitualesStates';
import * as S from './RitualesPage.styles';

export const RitualesPage = (): ReactElement => {
  const { t, i18n } = useTranslation('rituales');
  const roles = useUserStore((s) => s.user?.roles) ?? [];
  const canManage = FeaturePermissionService.canManageRituales(roles);
  const locale = resolveRitualesLocale(i18n.language);
  const resultsTitleId = useId();

  const list = useRitualesListState();
  const { filtros } = list;

  const { servicios, tipoServicios, isLoading, isError, refetch } = useCatalogoServicios();
  const centrosQuery = useCentrosActivos();
  const reservasQuery = useReservasMes(filtros.centroId);
  const desactivar = useDesactivarServicio();
  const activar = useActivarServicio();
  const { success: toastSuccess, error: toastError } = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<IServicioCatalogo | null>(null);
  // «Eliminar» (archive) target — consumed by ArchiveServicioDialog.
  const [archiveTarget, setArchiveTarget] = useState<IServicioCatalogo | null>(null);
  const [busyId, setBusyId] = useState<TServicioId | null>(null);

  // ── Derived (pure list logic) ─────────────────────────────────────────────
  const centros = centrosQuery.data ?? [];
  const tipoNombres = buildTipoNombreMap(tipoServicios);
  const toneMap = buildToneMap(tipoServicios);
  const filtered = sortServicios(filterServicios(servicios, filtros, tipoNombres), list.sortKey);
  const { principales, complementos } = separarPrincipalesComplementos(filtered);
  const tabCounts = countByTab(servicios, filtros, tipoNombres);
  const categoriaCounts = countByCategoria(servicios, tipoServicios, filtros, tipoNombres);
  const kpi = computeRitualesKPI(servicios, tipoServicios);
  const kpiSegments: readonly IKpiCategoriaSegment[] = kpi.categorias.map((tipo) => ({
    id: tipo.id,
    tone: toneOf(toneMap, tipo.id),
    count: servicios.filter((s) => s.estado === 'activo' && s.tipoServicioId === tipo.id).length,
  }));
  const isModalOpen = isCreateOpen || editTarget !== null || archiveTarget !== null;

  // ── Active filter chips ───────────────────────────────────────────────────
  const chip = (filtro: string, valor: string): string =>
    t('page.activeFilters.chip', { filtro, valor });
  const chips: IActiveFilterChip[] = [];
  if (filtros.tab !== 'todos') {
    chips.push({
      id: 'estado',
      label: chip(t('page.activeFilters.estado'), t(`filters.tabs.${filtros.tab}`)),
      onRemove: () => {
        list.setTab('todos');
      },
    });
  }
  if (filtros.tipoServicioId !== null) {
    chips.push({
      id: 'categoria',
      label: chip(
        t('page.activeFilters.categoria'),
        tipoNombres.get(filtros.tipoServicioId) ?? t('card.sinCategoria'),
      ),
      onRemove: () => {
        list.setCategoria(null);
      },
    });
  }
  if (filtros.centroId !== null) {
    const centroId = filtros.centroId;
    chips.push({
      id: 'centro',
      label: chip(
        t('filters.centro'),
        centros.find((c) => c.id === centroId)?.nombre ?? t('filters.centroDesconocido'),
      ),
      onRemove: () => {
        list.setCentro(null);
      },
    });
  }
  if (filtros.duracion !== 'todas') {
    chips.push({
      id: 'duracion',
      label: chip(t('filters.duracion'), t(`filters.duracionOpciones.${filtros.duracion}`)),
      onRemove: () => {
        list.setDuracion('todas');
      },
    });
  }
  if (filtros.busqueda.trim() !== '') {
    chips.push({
      id: 'busqueda',
      label: chip(t('page.activeFilters.busqueda'), filtros.busqueda.trim()),
      onRemove: () => {
        list.setBusqueda('');
      },
    });
  }

  // ── Handlers ──────────────────────────────────────────────────────────────
  const openCreate = (): void => {
    setIsCreateOpen(true);
  };

  const changeEstado = async (
    servicio: IServicioCatalogo,
    target: 'activo' | 'inactivo',
  ): Promise<void> => {
    const mutation = target === 'activo' ? activar : desactivar;
    const successKey =
      target === 'inactivo'
        ? 'page.toast.desactivado'
        : servicio.estado === 'archivado'
          ? 'page.toast.restaurado'
          : 'page.toast.activado';
    setBusyId(servicio.id);
    try {
      await mutation.mutateAsync(servicio.id);
      toastSuccess(t(successKey, { nombre: servicio.nombre }));
    } catch (err) {
      toastError(t('page.toast.error'), {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlers: IServicioHandlers = {
    busyId,
    onEdit: (servicio) => {
      setEditTarget(servicio);
    },
    onDesactivar: (servicio) => {
      void changeEstado(servicio, 'inactivo');
    },
    onActivar: (servicio) => {
      void changeEstado(servicio, 'activo');
    },
    onEliminar: (servicio) => {
      setArchiveTarget(servicio);
    },
  };

  // ── Results body (state machine) ──────────────────────────────────────────
  const renderResultsBody = (): ReactElement => {
    if (isLoading) return <RitualesLoading />;
    if (servicios.length === 0) {
      return <RitualesEmptyAbsolute onCreate={canManage ? openCreate : undefined} />;
    }
    if (principales.length === 0) return <RitualesEmptyFiltered onClear={list.clearFilters} />;
    return (
      <ServiciosCollection
        servicios={principales}
        view={list.view}
        label={t(`page.sectionTitle.${filtros.tab}`)}
        tipoNombres={tipoNombres}
        toneMap={toneMap}
        locale={locale}
        canManage={canManage}
        handlers={handlers}
      />
    );
  };

  return (
    <PageLayout>
      <Section $py="xs">
        <Container size="full" gutter="lg">
          <S.StyledRitualesPage>
            <RitualesHeader canCreate={canManage} onCreate={openCreate} />

            {isError ? (
              <RitualesError
                onRetry={() => {
                  void refetch();
                }}
              />
            ) : (
              <>
                <RitualesKpiCards
                  kpi={kpi}
                  segments={kpiSegments}
                  reservasMes={reservasQuery.data ?? null}
                  isReservasLoading={reservasQuery.isLoading}
                  isLoading={isLoading}
                  locale={locale}
                />

                <RitualesToolbar
                  filtros={filtros}
                  sortKey={list.sortKey}
                  centros={centros}
                  tabCounts={tabCounts}
                  isLoading={isLoading}
                  shortcutEnabled={!isModalOpen}
                  onTabChange={list.setTab}
                  onCentroChange={list.setCentro}
                  onDuracionChange={list.setDuracion}
                  onSortChange={list.setSortKey}
                  onSearchChange={list.setBusqueda}
                />

                <S.StyledWorkspace>
                  <CategoryRail
                    tipos={tipoServicios}
                    toneMap={toneMap}
                    counts={categoriaCounts}
                    selectedId={filtros.tipoServicioId}
                    kpi={kpi}
                    isLoading={isLoading}
                    locale={locale}
                    onSelect={list.setCategoria}
                  />

                  <S.StyledResults
                    aria-labelledby={resultsTitleId}
                    aria-busy={isLoading || undefined}
                  >
                    <RitualesResultsHeader
                      titleId={resultsTitleId}
                      tab={filtros.tab}
                      sectionCount={principales.length}
                      totalCount={filtered.length}
                      chips={chips}
                      canClear={list.hasCustomFilters}
                      isLoading={isLoading}
                      view={list.view}
                      onViewChange={list.setView}
                      onClear={list.clearFilters}
                    />
                    {renderResultsBody()}
                  </S.StyledResults>
                </S.StyledWorkspace>

                {!isLoading && servicios.length > 0 && (
                  <ComplementosSection
                    complementos={complementos}
                    view={list.view}
                    tipoNombres={tipoNombres}
                    toneMap={toneMap}
                    locale={locale}
                    canManage={canManage}
                    handlers={handlers}
                    onCreate={openCreate}
                  />
                )}
              </>
            )}
          </S.StyledRitualesPage>
        </Container>
      </Section>

      {isCreateOpen && (
        <ServicioModal
          open
          mode="create"
          onClose={() => {
            setIsCreateOpen(false);
          }}
        />
      )}

      {editTarget !== null && (
        <ServicioModal
          open
          mode="edit"
          servicioId={editTarget.id}
          initialData={editTarget}
          onClose={() => {
            setEditTarget(null);
          }}
        />
      )}

      <ArchiveServicioDialog
        open={archiveTarget !== null}
        servicio={archiveTarget}
        onClose={() => {
          setArchiveTarget(null);
        }}
      />
    </PageLayout>
  );
};
