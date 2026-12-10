/**
 * DetailPanel — selected centre: dark banner, today's mini KPIs (Salas /
 * Ocupación / Sesiones hoy / Ingreso hoy — revenue only for `canSeeRevenue`)
 * and «Salas del estudio» with the legend and the Cuadrícula / Lista / Horario
 * views. Sala actions (Editar / Activar-Desactivar / Eliminar) are managers
 * only: edit opens SalaModal (page), toggle uses useUpdateSala, delete goes
 * through useSalaDeletion + the shared EntityDelete* dialogs.
 */

import { useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { Empty } from '@infra/components/ui/common/Empty';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import { useToast } from '@infra/components/ui/common/Toast';
import {
  EntityDeleteBlockedDialog,
  EntityDeleteConfirmDialog,
} from '@infra/components/ui/domain/modals/CentroSalaModal.parts';
import { useCentroDetail } from '@infra/hooks/useCentroDetail';
import { useUpdateSala } from '@infra/hooks/useUpdateSala';
import { useSalaDeletion } from '@infra/hooks/useSalaDeletion';
import type { ICentro, ISala } from '@domain/models';
import type { TNombreRol } from '@domain/types';
import { FeaturePermissionService } from '@domain/services/FeaturePermissionService';
import { CENTRO_SLOT_MINUTES, SLOT_STATES } from '@domain/services/centroOccupancy';
import { salaCode } from '../centros.view';
import { deriveSalaStatus } from './centros.types';
import type { TSalaViewMode } from './centros.types';
import { IcoClock, IcoCalendar, IcoDoor, IcoEuro } from './centros.icons';
import { CentroBanner } from './CentroBanner';
import { AddSalaCard, SalaCard } from './SalaCard';
import { StyledSalaGrid } from './SalaCard.styles';
import { SalaListView } from './SalaListView';
import { SalaScheduleView } from './SalaScheduleView';
import { SalaViewToggle } from './SalaViewToggle';
import {
  StyledDetailPanel,
  StyledLegend,
  StyledLegendItem,
  StyledLegendSwatch,
  StyledMiniKpiCell,
  StyledMiniKpiIcon,
  StyledMiniKpiLabel,
  StyledMiniKpiText,
  StyledMiniKpiValue,
  StyledMiniKpis,
  StyledSalasHeader,
  StyledSalasHeading,
  StyledSalasSection,
  StyledSalasSubtitle,
  StyledSalasTitle,
} from './DetailPanel.styles';

const LEGEND_KEY = { libre: 'libre', ocupada: 'ocupada', bloqueada: 'bloqueada' } as const;

interface IDetailPanelProps {
  readonly centro: ICentro;
  readonly roles: readonly TNombreRol[];
  readonly isFounding: boolean;
  readonly isOpenNow: boolean;
  readonly now: Date;
  readonly isMobile: boolean;
  readonly salaViewMode: TSalaViewMode;
  readonly onSalaViewModeChange: (mode: TSalaViewMode) => void;
  readonly onAddSala: () => void;
  /** `code` = the sala's two-digit code («01») shown in the edit modal. */
  readonly onEditSala: (sala: ISala, code: string) => void;
  readonly onEditCentro: () => void;
  readonly onVerAgenda: () => void;
}

export const DetailPanel = ({
  centro,
  roles,
  isFounding,
  isOpenNow,
  now,
  isMobile,
  salaViewMode,
  onSalaViewModeChange,
  onAddSala,
  onEditSala,
  onEditCentro,
  onVerAgenda,
}: IDetailPanelProps): ReactElement => {
  const { t, i18n } = useTranslation(['dashboard']);
  const { success: toastSuccess, error: toastError } = useToast();
  const canEdit = FeaturePermissionService.canManageCentros(roles);
  const showRevenue = FeaturePermissionService.canSeeRevenue(roles);

  const { salas, salaSlots, detailKPIs, isLoading, isError } = useCentroDetail(centro.id, {
    centroActivo: centro.activo,
    now,
  });

  const updateSala = useUpdateSala(centro.id);
  const deletion = useSalaDeletion(centro.id);
  const [deleteSalaName, setDeleteSalaName] = useState('');

  // ── Sala actions ────────────────────────────────────────────────────────────

  const codeOf = (sala: ISala): string => salaCode(salas.findIndex((s) => s.id === sala.id));

  const handleEditSala = (sala: ISala): void => {
    onEditSala(sala, codeOf(sala));
  };

  const handleToggleSala = (sala: ISala): void => {
    updateSala.mutate(
      { id: sala.id, dto: { activa: !sala.activa } },
      {
        onSuccess: () => {
          toastSuccess(
            sala.activa
              ? t('dashboard:centros.sala.toast.disabled')
              : t('dashboard:centros.sala.toast.enabled'),
          );
        },
        onError: (err: unknown) => {
          toastError(err instanceof Error ? err.message : t('dashboard:centros.sala.toast.error'));
        },
      },
    );
  };

  const handleDeleteSala = (sala: ISala): void => {
    setDeleteSalaName(sala.nombre);
    void deletion.requestDelete(sala.id);
  };

  const handleConfirmDeleteSala = async (): Promise<void> => {
    const ok = await deletion.confirmDelete();
    if (ok) toastSuccess(t('dashboard:salas.toast.deleted'));
    else toastError(t('dashboard:salas.toast.errorDelete'));
  };

  const salaActions = {
    onEditSala: handleEditSala,
    onToggleSala: handleToggleSala,
    onDeleteSala: handleDeleteSala,
  };

  // ── Mini KPIs ───────────────────────────────────────────────────────────────

  const integer = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const euros = new Intl.NumberFormat(i18n.language, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const kpiCells = [
    {
      key: 'salas',
      icon: <IcoDoor />,
      label: t('dashboard:centros.detail.kpi.salas'),
      value: integer.format(detailKPIs.salaCount),
    },
    {
      key: 'ocupacion',
      icon: <IcoClock />,
      label: t('dashboard:centros.detail.kpi.ocupacion'),
      value: percent.format(detailKPIs.ocupacion.pct / 100),
    },
    {
      key: 'sesiones',
      icon: <IcoCalendar />,
      label: t('dashboard:centros.detail.kpi.sesionesHoy'),
      value: integer.format(detailKPIs.sesionesHoy),
    },
    ...(showRevenue
      ? [
          {
            key: 'ingreso',
            icon: <IcoEuro />,
            label: t('dashboard:centros.detail.kpi.ingresoHoy'),
            value: euros.format(detailKPIs.ingresoHoyEuros),
          },
        ]
      : []),
  ];

  // ── Salas content ───────────────────────────────────────────────────────────

  const addSala = canEdit ? onAddSala : null;

  const salaContent = ((): ReactElement => {
    if (isError) {
      return (
        <Empty
          preset="error"
          size="sm"
          title={t('dashboard:centros.sala.errorTitle')}
          description={t('dashboard:centros.sala.errorDescription')}
        />
      );
    }
    if (isLoading) {
      return (
        <StyledSalaGrid aria-busy="true" aria-label={t('dashboard:centros.sala.loading')}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rectangular" height="150px" />
          ))}
        </StyledSalaGrid>
      );
    }
    if (salas.length === 0 && !canEdit) {
      return (
        <Empty
          preset="no-data"
          size="sm"
          title={t('dashboard:centros.sala.emptyTitle')}
          description={t('dashboard:centros.sala.emptyDescription')}
        />
      );
    }
    if (salaViewMode === 'list') {
      return (
        <SalaListView
          salas={salas}
          salaSlots={salaSlots}
          centroNombre={centro.nombre}
          canManage={canEdit}
          isMobile={isMobile}
          onAddSala={addSala}
          {...salaActions}
        />
      );
    }
    if (salaViewMode === 'schedule') {
      return (
        <SalaScheduleView
          salas={salas}
          salaSlots={salaSlots}
          now={now}
          isMobile={isMobile}
          onAddSala={addSala}
        />
      );
    }
    return (
      <StyledSalaGrid>
        {salas.map((sala, idx) => {
          const slots = salaSlots.get(sala.id);
          return (
            <SalaCard
              key={sala.id}
              sala={sala}
              code={salaCode(idx)}
              status={deriveSalaStatus(sala.activa, slots)}
              slots={slots}
              canManage={canEdit}
              {...salaActions}
            />
          );
        })}
        {addSala !== null && <AddSalaCard onClick={addSala} />}
      </StyledSalaGrid>
    );
  })();

  return (
    <StyledDetailPanel>
      <CentroBanner
        centro={centro}
        isFounding={isFounding}
        isOpenNow={isOpenNow}
        canEdit={canEdit}
        onVerAgenda={onVerAgenda}
        onEditCentro={onEditCentro}
      />

      <StyledMiniKpis
        $count={kpiCells.length}
        aria-label={t('dashboard:centros.detail.kpi.ariaLabel')}
      >
        {kpiCells.map((cell) => (
          <StyledMiniKpiCell key={cell.key}>
            <StyledMiniKpiIcon aria-hidden="true">{cell.icon}</StyledMiniKpiIcon>
            <StyledMiniKpiText>
              <StyledMiniKpiLabel>{cell.label}</StyledMiniKpiLabel>
              <StyledMiniKpiValue>
                {isLoading ? <Skeleton variant="text" width="48px" height="24px" /> : cell.value}
              </StyledMiniKpiValue>
            </StyledMiniKpiText>
          </StyledMiniKpiCell>
        ))}
      </StyledMiniKpis>

      <StyledSalasSection aria-labelledby="centro-salas-title">
        <StyledSalasHeader>
          <StyledSalasHeading>
            <StyledSalasTitle id="centro-salas-title">
              {t('dashboard:centros.sala.sectionTitle')}
            </StyledSalasTitle>
            <StyledSalasSubtitle>
              {t('dashboard:centros.sala.sectionSubtitle', { minutes: CENTRO_SLOT_MINUTES })}
            </StyledSalasSubtitle>
          </StyledSalasHeading>
          <StyledLegend aria-label={t('dashboard:centros.sala.legend.ariaLabel')}>
            {SLOT_STATES.map((state) => (
              <StyledLegendItem key={state}>
                <StyledLegendSwatch $state={state} aria-hidden="true" />
                {t(`dashboard:centros.sala.legend.${LEGEND_KEY[state]}`)}
              </StyledLegendItem>
            ))}
          </StyledLegend>
          <SalaViewToggle value={salaViewMode} onChange={onSalaViewModeChange} />
        </StyledSalasHeader>
        {salaContent}
      </StyledSalasSection>

      <EntityDeleteConfirmDialog
        open={deletion.confirmOpen}
        title={t('dashboard:salas.deleteDialog.title')}
        message={
          deleteSalaName !== ''
            ? t('dashboard:salas.deleteDialog.messageNamed', { nombre: deleteSalaName })
            : t('dashboard:salas.deleteDialog.message')
        }
        cancelLabel={t('dashboard:salas.deleteDialog.cancel')}
        confirmLabel={t('dashboard:salas.deleteDialog.confirm')}
        confirmingLabel={t('dashboard:salas.deleteDialog.confirming')}
        isDeleting={deletion.isDeleting}
        onCancel={deletion.cancelConfirm}
        onConfirm={() => {
          void handleConfirmDeleteSala();
        }}
      />
      <EntityDeleteBlockedDialog
        open={deletion.guardOpen}
        title={t('dashboard:salas.guard.title')}
        message={
          deleteSalaName !== ''
            ? t('dashboard:salas.guard.messageNamed', {
                nombre: deleteSalaName,
                count: deletion.guardCount,
              })
            : t('dashboard:salas.guard.description', { count: deletion.guardCount })
        }
        okLabel={t('dashboard:salas.guard.ok')}
        onClose={deletion.closeGuard}
      />
    </StyledDetailPanel>
  );
};
