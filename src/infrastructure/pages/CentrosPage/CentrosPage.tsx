/**
 * CentrosPage — «Centros & salas»: network KPIs, toolbar (ciudad, orden,
 * pestañas, búsqueda), list of studios and the detail of the selected one.
 *
 *   < xl  single column: list on top, detail below.
 *   ≥ xl  list (380px) | detail.
 */

import { useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@tanstack/react-router';
import { useUserStore } from '@app/stores/useUserStore';
import { CentroModal } from '@infra/components/ui/domain/modals/CentroModal';
import { SalaModal } from '@infra/components/ui/domain/modals/SalaModal';
import type { TCentroId } from '@domain/types';
import { FeaturePermissionService } from '@domain/services/FeaturePermissionService';
import type { ICentro, ISala } from '@domain/models';
import { useCentrosPage } from '@infra/hooks/useCentrosPage';
import { Button } from '@infra/components/ui/common/Button';
import { Empty } from '@infra/components/ui/common/Empty';
import { Container, PageLayout, Section } from '@infra/components/ui/core/Layout';
import { StyledCentrosPage, StyledContentGrid } from './CentrosPage.styles';
import { CentrosPageHeader } from './components/CentrosPageHeader';
import { CentrosKPIStrip } from './components/CentrosKPIStrip';
import { CentrosToolbar } from './components/CentrosToolbar';
import { CenterList } from './components/CenterList';
import { DetailPanel } from './components/DetailPanel';
import { CentrosDetailEmpty } from './components/CentrosDetailEmpty';
import type { TCentroSortKey, TSalaViewMode, TTab } from './components/centros.types';
import {
  applyCentrosFilters,
  countTabs,
  foundingCentroId,
  listCiudades,
  matchesTab,
  sortCentros,
} from './centros.view';
import { useCentrosIsMobile, useNow } from './useCentrosViewport';

interface ISalaModalState {
  readonly centroId: TCentroId;
  readonly centroNombre: string;
  readonly sala?: ISala;
  readonly salaCode?: string;
}

export const CentrosPage = (): ReactElement => {
  const { t, i18n } = useTranslation(['dashboard']);
  const navigate = useNavigate();
  const user = useUserStore((s) => s.user);
  const roles = user?.roles ?? [];
  const canManage = FeaturePermissionService.canManageCentros(roles);

  const now = useNow();
  const isMobile = useCentrosIsMobile();

  const [activeTab, setActiveTab] = useState<TTab>('todos');
  const [ciudad, setCiudad] = useState('');
  const [sortKey, setSortKey] = useState<TCentroSortKey>('nombreAsc');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCentroId, setSelectedCentroId] = useState<TCentroId | null>(null);
  const [salaViewMode, setSalaViewMode] = useState<TSalaViewMode>('grid');

  const [isCreateCentroOpen, setIsCreateCentroOpen] = useState(false);
  const [editCentroData, setEditCentroData] = useState<ICentro | null>(null);
  const [salaModalState, setSalaModalState] = useState<ISalaModalState | null>(null);

  const { centros, networkKPIs, centroStats, isLoading, isError } = useCentrosPage(now);

  // ── Derived view ──────────────────────────────────────────────────────────
  const ciudades = listCiudades(centros, i18n.language);
  const filtered = applyCentrosFilters(centros, { ciudad, search: searchQuery });
  const tabCounts = countTabs(filtered, centroStats);
  const visible = sortCentros(
    filtered.filter((c) => matchesTab(activeTab, centroStats.get(c.id))),
    centroStats,
    sortKey,
    i18n.language,
  );
  const hasFilters = activeTab !== 'todos' || ciudad !== '' || searchQuery.trim() !== '';

  // Keep the selection while it stays visible; otherwise fall back to the first.
  const effectiveSelectedId =
    selectedCentroId !== null && visible.some((c) => c.id === selectedCentroId)
      ? selectedCentroId
      : (visible[0]?.id ?? null);
  const selectedCentro = visible.find((c) => c.id === effectiveSelectedId) ?? null;
  const foundingId = foundingCentroId(centros);
  const isAnyModalOpen = isCreateCentroOpen || editCentroData !== null || salaModalState !== null;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const openCreateCentro = (): void => {
    setIsCreateCentroOpen(true);
  };

  const clearFilters = (): void => {
    setActiveTab('todos');
    setCiudad('');
    setSearchQuery('');
  };

  const handleVerAgenda = (centroId: TCentroId): void => {
    void navigate({ to: '/dashboard/agenda', search: { centroId } });
  };

  // ── Early returns ─────────────────────────────────────────────────────────
  if (isError) {
    return (
      <PageLayout>
        <Section $py="2xl">
          <Container size="full" gutter="lg">
            <Empty
              preset="error"
              title={t('dashboard:centros.errorTitle')}
              description={t('dashboard:centros.errorDescription')}
            />
          </Container>
        </Section>
      </PageLayout>
    );
  }

  const renderContent = (): ReactElement => {
    if (!isLoading && centros.length === 0) {
      return (
        <Empty
          preset="no-data"
          title={t('dashboard:centros.emptyTitle')}
          description={t('dashboard:centros.emptyDescription')}
        />
      );
    }

    if (!isLoading && visible.length === 0) {
      return (
        <Empty
          preset="no-results"
          title={t('dashboard:centros.list.noResults')}
          description={t('dashboard:centros.list.noResultsHint')}
        >
          {hasFilters && (
            <Button variant="outlined" color="neutral" type="button" onClick={clearFilters}>
              {t('dashboard:centros.list.clearFilters')}
            </Button>
          )}
        </Empty>
      );
    }

    return (
      <StyledContentGrid>
        <CenterList
          centros={visible}
          centroStats={centroStats}
          selectedId={effectiveSelectedId}
          summary={{
            salas: networkKPIs.salasTotales,
            personal: networkKPIs.personal,
            franjas: networkKPIs.ocupacion.disponibles,
          }}
          isLoading={isLoading}
          onSelect={setSelectedCentroId}
          onAddCentro={canManage ? openCreateCentro : null}
        />
        {selectedCentro !== null ? (
          <DetailPanel
            centro={selectedCentro}
            roles={roles}
            isFounding={selectedCentro.id === foundingId}
            isOpenNow={centroStats.get(selectedCentro.id)?.abiertoAhora === true}
            now={now}
            isMobile={isMobile}
            salaViewMode={salaViewMode}
            onSalaViewModeChange={setSalaViewMode}
            onAddSala={() => {
              setSalaModalState({
                centroId: selectedCentro.id,
                centroNombre: selectedCentro.nombre,
              });
            }}
            onEditSala={(sala, code) => {
              setSalaModalState({
                centroId: selectedCentro.id,
                centroNombre: selectedCentro.nombre,
                sala,
                salaCode: code,
              });
            }}
            onEditCentro={() => {
              setEditCentroData(selectedCentro);
            }}
            onVerAgenda={() => {
              handleVerAgenda(selectedCentro.id);
            }}
          />
        ) : (
          <CentrosDetailEmpty />
        )}
      </StyledContentGrid>
    );
  };

  return (
    <PageLayout>
      <Section $py="xs">
        <Container size="full" gutter="lg">
          <StyledCentrosPage>
            <CentrosPageHeader
              centrosTotales={networkKPIs.centrosTotales}
              salasTotales={networkKPIs.salasTotales}
              isLoading={isLoading}
              canAdd={canManage}
              onAddCentro={openCreateCentro}
            />

            <CentrosKPIStrip kpis={networkKPIs} isLoading={isLoading} />

            <CentrosToolbar
              ciudades={ciudades}
              ciudad={ciudad}
              sortKey={sortKey}
              activeTab={activeTab}
              tabCounts={tabCounts}
              searchQuery={searchQuery}
              isMobile={isMobile}
              isLoading={isLoading}
              shortcutEnabled={!isAnyModalOpen}
              onCiudadChange={setCiudad}
              onSortChange={setSortKey}
              onTabChange={setActiveTab}
              onSearchChange={setSearchQuery}
            />

            {renderContent()}
          </StyledCentrosPage>
        </Container>
      </Section>

      {isCreateCentroOpen && (
        <CentroModal
          open
          mode="create"
          totalCentros={networkKPIs.centrosTotales}
          onClose={() => {
            setIsCreateCentroOpen(false);
          }}
          onSuccess={() => {
            setIsCreateCentroOpen(false);
          }}
        />
      )}

      {editCentroData !== null && (
        <CentroModal
          open
          mode="edit"
          centroId={editCentroData.id}
          initialData={editCentroData}
          onClose={() => {
            setEditCentroData(null);
          }}
          onSuccess={() => {
            setEditCentroData(null);
          }}
        />
      )}

      {salaModalState !== null && (
        <SalaModal
          open
          mode={salaModalState.sala !== undefined ? 'edit' : 'create'}
          centroId={salaModalState.centroId}
          centroNombre={salaModalState.centroNombre}
          salaId={salaModalState.sala?.id}
          initialData={salaModalState.sala}
          salaCode={salaModalState.salaCode}
          onClose={() => {
            setSalaModalState(null);
          }}
          onSuccess={() => {
            setSalaModalState(null);
          }}
        />
      )}
    </PageLayout>
  );
};
