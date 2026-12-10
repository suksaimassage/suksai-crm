/**
 * ClientesPage — client list of the studio (redesign Fase 3 · bloque B).
 *
 *   ClientesHeader      eyebrow · «Clientes.» · summary · Exportar · Nuevo cliente
 *   ClientesKpiCards    Total · Nuevos (30 días) · Recurrencia · Gasto medio
 *   ClientesToolbar     segment chips · search (`/`) · sort · list / grid
 *   list card           ClientesTable (≥ md, list view) | ClientesCards (grid view, mobile)
 *                       + ClientesPagination
 *   detail panel        docked right ≥ xl; ClientesDetailSheet (portal) below
 *
 * Data: `useClientes()` loads every client once; segment / search / sort /
 * pagination are client-side (`useClientesListState`). No role gating here:
 * superadmin and recepcionista see the same page (RLS is the real barrier).
 */

import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@tanstack/react-router';
import { useUserStore } from '@app/stores/useUserStore';
import { useClientes } from '@infra/hooks/useClientes';
import { useClienteDetalle } from '@infra/hooks/useClienteDetalle';
import { useReactivateCliente } from '@infra/hooks/useReactivateCliente';
import { useToast } from '@infra/components/ui/common/Toast';
import { Dialog } from '@infra/components/ui/common/Dialog';
import { ClienteDetailPanel } from '@infra/components/ui/domain/ClienteDetailPanel';
import { ClienteModal } from '@infra/components/ui/domain/modals/ClienteModal';
import { DeactivateClienteDialog } from '@infra/components/ui/domain/DeactivateClienteDialog';
import { Container, PageLayout, Section } from '@infra/components/ui/core/Layout';
import { buildClientesCsv } from '@infra/utils/clientes.csv';
import type { IClientesCsvLabels } from '@infra/utils/clientes.csv';
import { downloadCsv } from '@infra/utils/csv.download';
import type { TClienteId } from '@domain/types';
import type { IClienteTableRow } from './Clientes.types';
import { buildCsvFilename } from './clientes.view';
import { useClientesListState } from './useClientesListState';
import { useClientesViewport } from './useClientesViewport';
import { ClientesHeader } from './components/ClientesHeader';
import { ClientesKpiCards } from './components/ClientesKpiCards';
import { ClientesToolbar } from './components/ClientesToolbar';
import { ClientesTable } from './components/ClientesTable';
import { ClientesCards } from './components/ClientesCards';
import { ClientesPagination } from './components/ClientesPagination';
import { ClientesDetailSheet } from './components/ClientesDetailSheet';
import {
  ClientesEmptyAbsolute,
  ClientesEmptyFiltered,
  ClientesError,
  ClientesLoading,
} from './components/ClientesStates';
import * as S from './ClientesPage.styles';

interface IDeleteTarget {
  readonly id: TClienteId;
  readonly name: string;
}

/** Stable no-op: ClienteModal shows its own toast; the cache refresh is the hooks' job. */
const noop = (): void => undefined;

export const ClientesPage = (): ReactElement => {
  const { t, i18n } = useTranslation('clientes');
  const user = useUserStore((s) => s.user);
  const navigate = useNavigate();
  const { isMobile, isWide } = useClientesViewport();

  const { rows, kpi, isLoading, isError, refetch } = useClientes();
  const list = useClientesListState(rows);

  const [selectedClienteId, setSelectedClienteId] = useState<TClienteId | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editClienteId, setEditClienteId] = useState<TClienteId | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IDeleteTarget | null>(null);
  const [isReactivateDialogOpen, setIsReactivateDialogOpen] = useState(false);

  const {
    detalle,
    isLoading: isDetailLoading,
    isError: isDetailError,
    refetch: refetchDetalle,
  } = useClienteDetalle(selectedClienteId);
  const reactivateMutation = useReactivateCliente();
  const { success: toastSuccess, error: toastError } = useToast();

  // Return focus to the row / card that opened the panel once it closes.
  const prevSelectedIdRef = useRef<TClienteId | null>(null);
  useEffect(() => {
    if (prevSelectedIdRef.current !== null && selectedClienteId === null) {
      document
        .querySelector<HTMLElement>(`[data-cliente-trigger="${String(prevSelectedIdRef.current)}"]`)
        ?.focus();
    }
    prevSelectedIdRef.current = selectedClienteId;
  }, [selectedClienteId]);

  // ── Derived ───────────────────────────────────────────────────────────────
  const now = new Date();
  const selectedRow: IClienteTableRow | undefined =
    selectedClienteId === null ? undefined : rows.find((r) => r.clienteId === selectedClienteId);
  const findName = (id: TClienteId): string =>
    rows.find((r) => r.clienteId === id)?.nombreCompleto ?? '';
  const detalleName =
    detalle !== null
      ? `${detalle.cliente.nombre} ${detalle.cliente.apellidos}`.trim()
      : (selectedRow?.nombreCompleto ?? '');
  const isModalOpen =
    isCreateModalOpen || editClienteId !== null || deleteTarget !== null || isReactivateDialogOpen;
  const showDocked = selectedClienteId !== null && isWide;
  const showSheet = selectedClienteId !== null && !isWide;
  const { pageData } = list;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleSelect = (id: TClienteId): void => {
    setSelectedClienteId(id);
  };
  const handleClosePanel = (): void => {
    setSelectedClienteId(null);
  };
  const scheduleCliente = (clienteId: TClienteId): void => {
    void navigate({ to: '/dashboard/agenda', search: { clienteId } });
  };
  const handleExport = (): void => {
    const labels: IClientesCsvLabels = {
      headers: {
        nombre: t('csv.headers.nombre'),
        email: t('csv.headers.email'),
        telefono: t('csv.headers.telefono'),
        estado: t('csv.headers.estado'),
        frecuencia: t('csv.headers.frecuencia'),
        ultimaVisita: t('csv.headers.ultimaVisita'),
        proximaCita: t('csv.headers.proximaCita'),
        servicioFavorito: t('csv.headers.servicioFavorito'),
        visitasAnio: t('csv.headers.visitasAnio'),
        gastoAnio: t('csv.headers.gastoAnio'),
      },
      segmentos: {
        vip: t('segmento.vip'),
        activo: t('segmento.activo'),
        nuevo: t('segmento.nuevo'),
        en_riesgo: t('segmento.en_riesgo'),
        inactivo: t('segmento.inactivo'),
      },
      decimalSeparator: i18n.language.toLowerCase().startsWith('en') ? '.' : ',',
    };
    downloadCsv(
      buildCsvFilename(t('csv.filename'), new Date()),
      buildClientesCsv(list.visibleRows, labels),
    );
  };
  const handleRequestDeleteFromEdit = (): void => {
    if (editClienteId === null) return;
    const id = editClienteId;
    setEditClienteId(null);
    setDeleteTarget({ id, name: findName(id) });
  };
  const handleDeleteFromPanel = (): void => {
    if (selectedClienteId === null) return;
    setDeleteTarget({ id: selectedClienteId, name: detalleName });
  };
  const handleDeactivateSuccess = (): void => {
    if (deleteTarget !== null && deleteTarget.id === selectedClienteId) {
      setSelectedClienteId(null);
    }
    setDeleteTarget(null);
  };
  const handleReactivate = async (): Promise<void> => {
    if (selectedClienteId === null) return;
    try {
      await reactivateMutation.mutateAsync(selectedClienteId);
      toastSuccess(t('toast.reactivated'));
      setIsReactivateDialogOpen(false);
      setSelectedClienteId(null);
    } catch (err) {
      toastError(err instanceof Error ? err.message : t('error.description'));
    }
  };

  // ── List body (state machine) ─────────────────────────────────────────────
  const renderListBody = (): ReactElement => {
    if (isLoading) return <ClientesLoading />;
    if (isError) {
      return (
        <ClientesError
          onRetry={() => {
            refetch();
          }}
        />
      );
    }
    if (rows.length === 0) {
      return (
        <ClientesEmptyAbsolute
          onCreate={() => {
            setIsCreateModalOpen(true);
          }}
        />
      );
    }
    if (pageData.total === 0) return <ClientesEmptyFiltered onClear={list.clearFilters} />;

    const body =
      isMobile || list.view === 'cuadricula' ? (
        <ClientesCards
          rows={pageData.rows}
          variant={isMobile ? 'rows' : 'grid'}
          selectedId={selectedClienteId}
          now={now}
          onSelect={handleSelect}
        />
      ) : (
        <ClientesTable
          rows={pageData.rows}
          selectedId={selectedClienteId}
          sortKey={list.sortKey}
          now={now}
          onSelect={handleSelect}
          onSchedule={scheduleCliente}
          onSortChange={list.setSortKey}
        />
      );

    return (
      <>
        {body}
        <ClientesPagination
          page={pageData.page}
          totalPages={pageData.totalPages}
          total={pageData.total}
          pageSize={list.pageSize}
          compact={isMobile}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </>
    );
  };

  const panel =
    selectedClienteId !== null ? (
      <ClienteDetailPanel
        detalle={detalle}
        isOpen
        isLoading={isDetailLoading}
        isError={isDetailError}
        onClose={handleClosePanel}
        onSchedule={() => {
          scheduleCliente(selectedClienteId);
        }}
        onEdit={() => {
          setEditClienteId(selectedClienteId);
        }}
        onDelete={handleDeleteFromPanel}
        onReactivate={() => {
          setIsReactivateDialogOpen(true);
        }}
        isReactivatePending={reactivateMutation.isPending}
        currentUserName={user?.nombre ?? ''}
        onRetry={refetchDetalle}
        frecuenciaVisitas={selectedRow?.frecuenciaVisitas}
      />
    ) : null;

  return (
    <PageLayout>
      <Section $py="xs">
        <Container size="full" gutter="lg">
          <S.StyledClientesPage>
            <ClientesHeader
              totalClientes={kpi.totalClientes}
              nuevos30Dias={kpi.nuevos30Dias}
              isLoading={isLoading}
              isMobile={isMobile}
              canExport={!isLoading && !isError && list.visibleRows.length > 0}
              onExport={handleExport}
              onCreate={() => {
                setIsCreateModalOpen(true);
              }}
            />

            <S.StyledWorkspace $withPanel={showDocked}>
              <S.StyledMain>
                <ClientesKpiCards kpi={kpi} isLoading={isLoading} />

                <ClientesToolbar
                  segment={list.segment}
                  counts={list.counts}
                  search={list.search}
                  sortKey={list.sortKey}
                  view={list.view}
                  isMobile={isMobile}
                  longPlaceholder={!isMobile && !isWide}
                  isLoading={isLoading}
                  shortcutEnabled={!isModalOpen && !showSheet}
                  onSegmentChange={list.setSegment}
                  onSearchChange={list.setSearch}
                  onSortChange={list.setSortKey}
                  onViewChange={list.setView}
                />

                <S.StyledListCard aria-label={t('list.label')} aria-busy={isLoading || undefined}>
                  {renderListBody()}
                </S.StyledListCard>
              </S.StyledMain>

              {showDocked && <S.StyledPanelDock>{panel}</S.StyledPanelDock>}
            </S.StyledWorkspace>
          </S.StyledClientesPage>
        </Container>
      </Section>

      {showSheet && (
        <ClientesDetailSheet
          label={t('panel.titulo')}
          suspended={isModalOpen}
          onClose={handleClosePanel}
        >
          {panel}
        </ClientesDetailSheet>
      )}

      {isCreateModalOpen && (
        <ClienteModal
          open
          mode="create"
          onClose={() => {
            setIsCreateModalOpen(false);
          }}
          onSuccess={noop}
        />
      )}

      {editClienteId !== null && (
        <ClienteModal
          open
          mode="edit"
          clienteId={editClienteId}
          onClose={() => {
            setEditClienteId(null);
          }}
          onSuccess={noop}
          onRequestDelete={handleRequestDeleteFromEdit}
        />
      )}

      <DeactivateClienteDialog
        open={deleteTarget !== null}
        onClose={() => {
          setDeleteTarget(null);
        }}
        clienteId={deleteTarget?.id ?? null}
        clienteName={deleteTarget?.name ?? ''}
        onSuccess={handleDeactivateSuccess}
      />

      <Dialog
        open={isReactivateDialogOpen}
        onClose={() => {
          setIsReactivateDialogOpen(false);
        }}
        type="success"
        showCancel
        title={t('actions.reactivar')}
        message={
          detalleName !== ''
            ? t('reactivate.message', { name: detalleName })
            : t('reactivate.messageFallback')
        }
        confirmText={t('actions.reactivar')}
        cancelText={t('modal.cancel')}
        loading={reactivateMutation.isPending}
        onConfirm={() => {
          void handleReactivate();
        }}
        onCancel={() => {
          setIsReactivateDialogOpen(false);
        }}
      />
    </PageLayout>
  );
};
