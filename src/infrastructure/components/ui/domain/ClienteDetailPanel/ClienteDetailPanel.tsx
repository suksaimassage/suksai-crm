/**
 * ClienteDetailPanel — Detail panel for the selected client (Fase 3 redesign).
 *
 * Layout: dark brand header (avatar initials, display-font name, segment +
 * frequency chips, round close button) → 4 action cards (Agendar, Mensaje,
 * Editar, Eliminar | Reactivar) → accessible tabs Resumen / Historial / Notas.
 *
 * The same component is rendered inside the desktop side column and inside
 * the ≤1023px modal sheet owned by ClientesPage; it never assumes a container
 * width (the page resets `aside` sizing in the modal context).
 *
 * States: loading → skeleton · error → message + retry · ready → detail.
 *
 * Tabs: the DS `Tabs` (common/) was evaluated and not reused — it has no
 * arrow-key / Home / End navigation nor roving tabindex, and its ids are
 * global (`tab-${key}`), which would collide when the panel is rendered twice
 * (desktop column + mobile sheet) or next to other tab sets. The private tab
 * set below implements the WAI-ARIA Tabs pattern (automatic activation) with
 * `useId`-scoped ids.
 *
 * Accessibility:
 *   - Root is <aside role="complementary"> with aria-label (`panel.titulo`)
 *   - Close / action buttons expose accessible names
 *   - Tabs: role tablist/tab/tabpanel, aria-selected, aria-controls,
 *     ArrowLeft/ArrowRight/Home/End
 *   - Focus ring uses the mode-aware `intent.focusRing` token
 */

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@infra/components/ui/common/Button';
import { SegmentoBadge } from '@infra/components/ui/domain/SegmentoBadge';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import type { TEstadoCita } from '@domain/types';
import type { IClienteDetalle, ICitaEnriquecida } from '@infra/pages/ClientesPage/Clientes.types';
import * as S from './ClienteDetailPanel.styles';
import type { TActionTone, TPillTone } from './ClienteDetailPanel.styles';

// ── Constants ─────────────────────────────────────────────────────────────────

/** Max items shown in the Resumen «Historial reciente» block (design: 2). */
const RECENT_PREVIEW_LIMIT = 2;

const TAB_KEYS = ['resumen', 'historial', 'notas'] as const;
type TPanelTab = (typeof TAB_KEYS)[number];

/** Visual tone + i18n key for every appointment status. */
const ESTADO_PILL: Record<TEstadoCita, { readonly tone: TPillTone; readonly key: string }> = {
  sin_asignar: { tone: 'neutral', key: 'panel.estado.sin_asignar' },
  pendiente: { tone: 'gold', key: 'panel.estado.pendiente' },
  confirmada: { tone: 'jungle', key: 'panel.estado.confirmada' },
  en_curso: { tone: 'jungle', key: 'panel.estado.en_curso' },
  completada: { tone: 'neutral', key: 'panel.estado.completada' },
  cancelada: { tone: 'clay', key: 'panel.estado.cancelada' },
  no_presentado: { tone: 'clay', key: 'panel.estado.no_presentado' },
};

// ── Pure helpers ──────────────────────────────────────────────────────────────

/**
 * Frequency label key from visits/month. Mirrors the thresholds of
 * `FrequencyIndicator` (domain/FrequencyIndicator) so the chip in the header
 * shows the same label as the table column. Keep both in sync.
 */
function frequencyLabelKey(visitsPerMonth: number): string {
  if (visitsPerMonth >= 4) return 'frecuencia.semanal';
  if (visitsPerMonth >= 3) return 'frecuencia.frecuente';
  if (visitsPerMonth >= 2) return 'frecuencia.regular';
  if (visitsPerMonth >= 1) return 'frecuencia.mensual';
  if (visitsPerMonth > 0) return 'frecuencia.ocasional';
  return 'frecuencia.sinDatos';
}

function getInitials(nombre: string, apellidos: string): string {
  const words = `${nombre} ${apellidos}`
    .trim()
    .split(/\s+/)
    .filter((w) => w !== '');
  const first = words.at(0) ?? '';
  const last = words.length > 1 ? (words.at(-1) ?? '') : '';
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

/** Local calendar-day comparison (never via toISOString — UTC shifts the day). */
function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

interface IPanelFormatters {
  /** «jue 3 dic» (adds the year when it is not the current one). */
  readonly day: (d: Date) => string;
  /** «17:30» */
  readonly time: (d: Date) => string;
  /** «560 €» / «€560» — amount already in EUROS. */
  readonly euros: (amount: number) => string;
}

function buildFormatters(locale: string): IPanelFormatters {
  const currentYear = new Date().getFullYear();
  const dayFmt = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const dayYearFmt = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeFmt = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  const euroFmt = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return {
    day: (d) => {
      const fmt = d.getFullYear() === currentYear ? dayFmt : dayYearFmt;
      // Drop locale punctuation («jue, 3 dic» → «jue 3 dic») for the compact design.
      return fmt
        .formatToParts(d)
        .filter((p) => p.type !== 'literal')
        .map((p) => p.value.replace(/\.$/, ''))
        .join(' ');
    },
    time: (d) => timeFmt.format(d),
    euros: (amount) => euroFmt.format(amount),
  };
}

// ── Inline SVG icons (decorative) ─────────────────────────────────────────────

interface IIconProps {
  readonly children: ReactNode;
}

const Icon = ({ children }: IIconProps) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

const IcoCalendar = () => (
  <Icon>
    <rect x="3" y="4" width="18" height="17" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Icon>
);

const IcoMessage = () => (
  <Icon>
    <path d="M4 5h16v11H9l-5 4V5z" />
  </Icon>
);

const IcoEdit = () => (
  <Icon>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M14 6l4 4" />
  </Icon>
);

const IcoTrash = () => (
  <Icon>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
  </Icon>
);

const IcoRestore = () => (
  <Icon>
    <path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6" />
    <path d="M4 4v4.6h4.6" />
  </Icon>
);

const IcoMail = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 7l9 6 9-6" />
  </Icon>
);

const IcoPhone = () => (
  <Icon>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </Icon>
);

const IcoClose = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

// ── Private: StatusPill ───────────────────────────────────────────────────────

interface IStatusPillProps {
  readonly estado: TEstadoCita;
}

const StatusPill = ({ estado }: IStatusPillProps) => {
  const { t } = useTranslation('clientes');
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime guard: estado comes from an unchecked DB string cast in the adapter
  const config = ESTADO_PILL[estado] ?? ESTADO_PILL.pendiente;
  return <S.StyledStatusPill $tone={config.tone}>{t(config.key)}</S.StyledStatusPill>;
};

// ── Private: Timeline (Historial reciente + Historial tab) ────────────────────

interface ITimelineProps {
  readonly citas: readonly ICitaEnriquecida[];
  readonly fmt: IPanelFormatters;
  readonly detailed: boolean;
}

const Timeline = ({ citas, fmt, detailed }: ITimelineProps) => {
  const { t } = useTranslation('clientes');
  return (
    <S.StyledTimeline>
      {citas.map((cita) => (
        <S.StyledTimelineItem key={cita.citaId}>
          <S.StyledTimelineNode aria-hidden="true" />
          <S.StyledTimelineContent>
            <S.StyledTimelineDate>
              {fmt.day(cita.fechaHoraInicio)} · {fmt.time(cita.fechaHoraInicio)}
            </S.StyledTimelineDate>
            <S.StyledTimelineSub>{cita.servicioNombre}</S.StyledTimelineSub>
            {detailed && (
              <S.StyledTimelineSub>
                {t('panel.conTerapeuta', {
                  terapeuta: cita.terapeutaNombre,
                  sala: cita.salaNombre,
                })}
              </S.StyledTimelineSub>
            )}
          </S.StyledTimelineContent>
          <StatusPill estado={cita.estado} />
        </S.StyledTimelineItem>
      ))}
    </S.StyledTimeline>
  );
};

// ── Private: PanelHeader ──────────────────────────────────────────────────────

interface IPanelHeaderProps {
  readonly detalle: IClienteDetalle;
  readonly frecuenciaVisitas: number | undefined;
  readonly onClose: () => void;
  readonly isScrolled: boolean;
  readonly titleId: string;
}

const PanelHeader = ({
  detalle,
  frecuenciaVisitas,
  onClose,
  isScrolled,
  titleId,
}: IPanelHeaderProps) => {
  const { t } = useTranslation('clientes');
  const { cliente, segmento, plan } = detalle;
  const fullName = `${cliente.nombre} ${cliente.apellidos}`.trim();

  return (
    <S.StyledPanelHeader data-scrolled={isScrolled}>
      <S.StyledHeaderAvatar aria-hidden="true">
        {getInitials(cliente.nombre, cliente.apellidos)}
      </S.StyledHeaderAvatar>
      <S.StyledNameBlock>
        <S.StyledClientName id={titleId}>{fullName}</S.StyledClientName>
        <S.StyledChipRow>
          <SegmentoBadge segment={segmento} surface="dark" />
          {frecuenciaVisitas !== undefined && (
            <S.StyledHeaderChip>
              <VisuallyHidden>{`${t('filter.frecuencia')}: `}</VisuallyHidden>
              {t(frequencyLabelKey(frecuenciaVisitas))}
            </S.StyledHeaderChip>
          )}
          {plan !== null && <S.StyledHeaderChip>{plan}</S.StyledHeaderChip>}
        </S.StyledChipRow>
      </S.StyledNameBlock>
      <S.StyledCloseButton type="button" onClick={onClose} aria-label={t('panel.cerrar')}>
        <IcoClose />
      </S.StyledCloseButton>
    </S.StyledPanelHeader>
  );
};

// ── Private: PanelActions ─────────────────────────────────────────────────────

interface IPanelActionsProps {
  readonly email: string | null;
  readonly clienteName: string;
  readonly isInactive: boolean;
  readonly isReactivatePending: boolean;
  readonly onSchedule: () => void;
  readonly onMessage: (() => void) | undefined;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onReactivate: () => void;
}

interface IActionDef {
  readonly key: string;
  readonly tone: TActionTone;
  readonly label: string;
  readonly ariaLabel: string;
  readonly icon: ReactNode;
  readonly onClick: () => void;
  readonly disabled: boolean;
  readonly busy?: boolean;
}

const PanelActions = ({
  email,
  clienteName,
  isInactive,
  isReactivatePending,
  onSchedule,
  onMessage,
  onEdit,
  onDelete,
  onReactivate,
}: IPanelActionsProps) => {
  const { t } = useTranslation('clientes');
  const canMessage = onMessage !== undefined || email !== null;

  const handleMessage = () => {
    if (onMessage !== undefined) {
      onMessage();
      return;
    }
    if (email !== null) window.location.href = `mailto:${email}`;
  };

  const actions: readonly IActionDef[] = [
    {
      key: 'agendar',
      tone: 'primary',
      label: t('actions.agendar'),
      ariaLabel: t('actions.agendar'),
      icon: <IcoCalendar />,
      onClick: onSchedule,
      disabled: false,
    },
    {
      key: 'mensaje',
      tone: 'neutral',
      label: t('actions.mensaje'),
      ariaLabel: canMessage
        ? t('actions.mensaje')
        : `${t('actions.mensaje')} — ${t('actions.sinEmail')}`,
      icon: <IcoMessage />,
      onClick: handleMessage,
      disabled: !canMessage,
    },
    {
      key: 'editar',
      tone: 'neutral',
      label: t('actions.editar'),
      ariaLabel: `${t('actions.editar')} ${clienteName}`,
      icon: <IcoEdit />,
      onClick: onEdit,
      disabled: isReactivatePending,
    },
    isInactive
      ? {
          key: 'reactivar',
          tone: 'success',
          label: t('actions.reactivar'),
          ariaLabel: `${t('actions.reactivar')} ${clienteName}`,
          icon: <IcoRestore />,
          onClick: onReactivate,
          disabled: isReactivatePending,
          busy: isReactivatePending,
        }
      : {
          key: 'eliminar',
          tone: 'danger',
          label: t('actions.eliminar'),
          ariaLabel: `${t('actions.eliminar')} ${clienteName}`,
          icon: <IcoTrash />,
          onClick: onDelete,
          disabled: false,
        },
  ];

  return (
    <S.StyledActionGrid role="group" aria-label={t('panel.acciones')}>
      {actions.map((action) => (
        <S.StyledActionCard
          key={action.key}
          type="button"
          $tone={action.tone}
          onClick={action.onClick}
          disabled={action.disabled}
          aria-label={action.ariaLabel}
          aria-busy={action.busy === true ? true : undefined}
        >
          {action.icon}
          <span>{action.label}</span>
        </S.StyledActionCard>
      ))}
    </S.StyledActionGrid>
  );
};

// ── Private: tab panels ───────────────────────────────────────────────────────

interface ISummaryTabProps {
  readonly detalle: IClienteDetalle;
  readonly fmt: IPanelFormatters;
  readonly onShowHistory: () => void;
}

const SummaryTab = ({ detalle, fmt, onShowHistory }: ISummaryTabProps) => {
  const { t } = useTranslation('clientes');
  const { cliente, proximaCita, citasRecientes } = detalle;
  const nota = detalle.notaEstudio ?? cliente.observaciones;
  const hasNota = nota !== null && nota.trim() !== '';
  const recent = citasRecientes.slice(0, RECENT_PREVIEW_LIMIT);

  const nextWhen = (cita: ICitaEnriquecida): string => {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const start = cita.fechaHoraInicio;
    const dayLabel = isSameLocalDay(start, now)
      ? t('panel.hoy')
      : isSameLocalDay(start, tomorrow)
        ? t('panel.manana')
        : fmt.day(start);
    return `${dayLabel} · ${fmt.time(start)} – ${fmt.time(cita.fechaHoraFin)}`;
  };

  return (
    <>
      <S.StyledContactList aria-label={t('panel.contacto')}>
        <S.StyledContactItem>
          <IcoMail />
          {cliente.email !== null ? (
            <S.StyledContactLink
              href={`mailto:${cliente.email}`}
              aria-label={t('panel.enviarCorreo', { email: cliente.email })}
            >
              {cliente.email}
            </S.StyledContactLink>
          ) : (
            <S.StyledMutedText>{t('panel.sinEmail')}</S.StyledMutedText>
          )}
        </S.StyledContactItem>
        <S.StyledContactItem>
          <IcoPhone />
          {cliente.telefono.trim() !== '' ? (
            <S.StyledContactLink
              href={`tel:${cliente.telefono.replace(/\s+/g, '')}`}
              aria-label={t('panel.llamar', { telefono: cliente.telefono })}
            >
              {cliente.telefono}
            </S.StyledContactLink>
          ) : (
            <S.StyledMutedText>{t('panel.sinTelefono')}</S.StyledMutedText>
          )}
        </S.StyledContactItem>
      </S.StyledContactList>

      <S.StyledStatsGrid>
        <S.StyledStatCard>
          <S.StyledStatLabel>{t('panel.visitas')}</S.StyledStatLabel>
          <S.StyledStatValue>{detalle.totalVisitasAnio}</S.StyledStatValue>
        </S.StyledStatCard>
        <S.StyledStatCard>
          <S.StyledStatLabel>{t('panel.gastoAnio')}</S.StyledStatLabel>
          <S.StyledStatValue>{fmt.euros(detalle.gastoAnio)}</S.StyledStatValue>
        </S.StyledStatCard>
      </S.StyledStatsGrid>

      <S.StyledSection>
        <S.StyledSectionTitle>{t('panel.proximaCita')}</S.StyledSectionTitle>
        {proximaCita !== null ? (
          <S.StyledNextCard>
            <S.StyledNextAccent aria-hidden="true" />
            <S.StyledNextBody>
              <S.StyledNextTopRow>
                <S.StyledNextWhen>{nextWhen(proximaCita)}</S.StyledNextWhen>
                <StatusPill estado={proximaCita.estado} />
              </S.StyledNextTopRow>
              <S.StyledNextService>{proximaCita.servicioNombre}</S.StyledNextService>
              <S.StyledNextMeta>
                {t('panel.conTerapeuta', {
                  terapeuta: proximaCita.terapeutaNombre,
                  sala: proximaCita.salaNombre,
                })}
              </S.StyledNextMeta>
            </S.StyledNextBody>
          </S.StyledNextCard>
        ) : (
          <S.StyledMutedText>{t('panel.sinProximaCita')}</S.StyledMutedText>
        )}
      </S.StyledSection>

      <S.StyledSection>
        <S.StyledSectionHeaderRow>
          <S.StyledSectionTitle>{t('panel.historialReciente')}</S.StyledSectionTitle>
          {citasRecientes.length > 0 && (
            <S.StyledLinkButton
              type="button"
              onClick={onShowHistory}
              aria-label={t('panel.verTodoAria')}
            >
              {t('panel.verTodo')}
            </S.StyledLinkButton>
          )}
        </S.StyledSectionHeaderRow>
        {recent.length > 0 ? (
          <Timeline citas={recent} fmt={fmt} detailed={false} />
        ) : (
          <S.StyledMutedText>{t('panel.sinCitas')}</S.StyledMutedText>
        )}
      </S.StyledSection>

      <S.StyledSection>
        <S.StyledSectionTitle>{t('panel.notaEstudio')}</S.StyledSectionTitle>
        <S.StyledNoteBox>
          <S.StyledNoteText>{hasNota ? nota : t('panel.sinNota')}</S.StyledNoteText>
        </S.StyledNoteBox>
      </S.StyledSection>
    </>
  );
};

interface IHistoryTabProps {
  readonly citas: readonly ICitaEnriquecida[];
  readonly fmt: IPanelFormatters;
}

const HistoryTab = ({ citas, fmt }: IHistoryTabProps) => {
  const { t } = useTranslation('clientes');
  return (
    <S.StyledSection>
      <S.StyledSectionTitle>{t('panel.citas')}</S.StyledSectionTitle>
      {citas.length > 0 ? (
        <Timeline citas={citas} fmt={fmt} detailed />
      ) : (
        <S.StyledMutedText>{t('panel.sinCitas')}</S.StyledMutedText>
      )}
    </S.StyledSection>
  );
};

interface INotesTabProps {
  readonly nota: string | null;
  readonly clienteName: string;
  readonly onEdit: () => void;
  readonly isReactivatePending: boolean;
}

const NotesTab = ({ nota, clienteName, onEdit, isReactivatePending }: INotesTabProps) => {
  const { t } = useTranslation('clientes');
  const hasNota = nota !== null && nota.trim() !== '';
  return (
    <S.StyledSection>
      <S.StyledSectionTitle>{t('panel.notaEstudio')}</S.StyledSectionTitle>
      <S.StyledNoteBox>
        <S.StyledNoteText>{hasNota ? nota : t('panel.sinNota')}</S.StyledNoteText>
      </S.StyledNoteBox>
      <S.StyledNoteEditButton
        type="button"
        onClick={onEdit}
        disabled={isReactivatePending}
        aria-label={t('panel.editarNotaAria', { name: clienteName })}
      >
        {t('panel.editarNota')}
      </S.StyledNoteEditButton>
    </S.StyledSection>
  );
};

// ── Private: PanelBody (tabs) ─────────────────────────────────────────────────

interface IPanelBodyProps {
  readonly detalle: IClienteDetalle;
  readonly fmt: IPanelFormatters;
  readonly clienteName: string;
  readonly onEdit: () => void;
  readonly isReactivatePending: boolean;
}

const PanelBody = ({ detalle, fmt, clienteName, onEdit, isReactivatePending }: IPanelBodyProps) => {
  const { t } = useTranslation('clientes');
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<TPanelTab>('resumen');
  const tabRefs = useRef<Partial<Record<TPanelTab, HTMLButtonElement | null>>>({});

  const tabId = (key: TPanelTab): string => `${baseId}-tab-${key}`;
  const panelId = (key: TPanelTab): string => `${baseId}-panel-${key}`;

  const selectTab = (key: TPanelTab, moveFocus: boolean) => {
    setActiveTab(key);
    if (moveFocus) tabRefs.current[key]?.focus();
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TAB_KEYS.indexOf(activeTab);
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % TAB_KEYS.length;
        break;
      case 'ArrowLeft':
        next = (index - 1 + TAB_KEYS.length) % TAB_KEYS.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = TAB_KEYS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    selectTab(TAB_KEYS[next], true);
  };

  const nota = detalle.notaEstudio ?? detalle.cliente.observaciones;

  const panels: Record<TPanelTab, ReactNode> = {
    resumen: (
      <SummaryTab
        detalle={detalle}
        fmt={fmt}
        onShowHistory={() => {
          selectTab('historial', true);
        }}
      />
    ),
    historial: <HistoryTab citas={detalle.citasRecientes} fmt={fmt} />,
    notas: (
      <NotesTab
        nota={nota}
        clienteName={clienteName}
        onEdit={onEdit}
        isReactivatePending={isReactivatePending}
      />
    ),
  };

  return (
    <>
      <S.StyledTabList role="tablist" aria-label={t('panel.tabs.label')}>
        {TAB_KEYS.map((key) => {
          const isActive = key === activeTab;
          return (
            <S.StyledTab
              key={key}
              ref={(el) => {
                tabRefs.current[key] = el;
              }}
              type="button"
              role="tab"
              id={tabId(key)}
              aria-controls={panelId(key)}
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              $active={isActive}
              onClick={() => {
                selectTab(key, false);
              }}
              onKeyDown={handleTabKeyDown}
            >
              {t(`panel.tabs.${key}`)}
            </S.StyledTab>
          );
        })}
      </S.StyledTabList>

      {TAB_KEYS.map((key) => (
        <S.StyledTabPanel
          key={key}
          role="tabpanel"
          id={panelId(key)}
          aria-labelledby={tabId(key)}
          tabIndex={0}
          hidden={key !== activeTab}
        >
          {key === activeTab && panels[key]}
        </S.StyledTabPanel>
      ))}
    </>
  );
};

// ── Private: PanelSkeleton ────────────────────────────────────────────────────

const PanelSkeleton = () => (
  <div aria-hidden="true">
    <S.StyledSkeletonHeader>
      <S.StyledSkeletonOnDark $w="56px" $h="56px" $round />
      <S.StyledNameBlock>
        <S.StyledSkeletonOnDark $w="60%" $h="22px" />
        <S.StyledSkeletonOnDark $w="40%" $h="16px" $round />
      </S.StyledNameBlock>
    </S.StyledSkeletonHeader>
    <S.StyledSkeletonStack>
      <S.StyledSkeletonBlock $h="56px" />
      <S.StyledSkeletonBlock $w="80%" />
      <S.StyledSkeletonBlock $w="60%" />
      <S.StyledSkeletonBlock $h="72px" />
      <S.StyledSkeletonBlock $h="88px" />
    </S.StyledSkeletonStack>
  </div>
);

// ── Root component ────────────────────────────────────────────────────────────

export interface IClienteDetailPanelProps {
  readonly detalle: IClienteDetalle | null;
  readonly isOpen: boolean;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly onClose: () => void;
  readonly onSchedule: () => void;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onReactivate: () => void;
  readonly isReactivatePending: boolean;
  readonly currentUserName: string;
  readonly onRetry: () => void;
  /**
   * Optional. Average visits per month of the client (same value the table
   * row's `frecuenciaVisitas` uses). When provided, the header shows the
   * frequency chip («Ocasional», «Mensual»…); `IClienteDetalle` does not carry
   * it, so the page passes it from the selected table row.
   */
  readonly frecuenciaVisitas?: number;
  /**
   * Optional. Handler for the «Mensaje» action. When omitted the action falls
   * back to opening `mailto:` with the client's email (disabled without email).
   */
  readonly onMessage?: () => void;
}

export const ClienteDetailPanel = ({
  detalle,
  isOpen,
  isLoading,
  isError,
  onClose,
  onSchedule,
  onEdit,
  onDelete,
  onReactivate,
  isReactivatePending,
  onRetry,
  frecuenciaVisitas,
  onMessage,
}: IClienteDetailPanelProps) => {
  const { t, i18n } = useTranslation('clientes');
  const panelRef = useRef<HTMLElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const el = panelRef.current;
    if (el === null) return;
    const handleScroll = () => {
      setIsScrolled(el.scrollTop > 0);
    };
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      panelRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- runtime guard: resolvedLanguage is undefined before i18next init completes
  const locale = i18n.resolvedLanguage ?? i18n.language ?? 'es';
  const fmt = buildFormatters(locale);
  const isReady = !isLoading && !isError && detalle !== null;
  const clienteName =
    detalle !== null ? `${detalle.cliente.nombre} ${detalle.cliente.apellidos}`.trim() : '';

  return (
    <S.StyledPanel
      ref={panelRef}
      tabIndex={-1}
      role="complementary"
      aria-label={t('panel.titulo')}
      aria-busy={isLoading || undefined}
    >
      {isLoading && <PanelSkeleton />}

      {!isLoading && !isReady && (
        <S.StyledStateCloseRow>
          <S.StyledCloseButton type="button" onClick={onClose} aria-label={t('panel.cerrar')}>
            <IcoClose />
          </S.StyledCloseButton>
        </S.StyledStateCloseRow>
      )}

      {isError && !isLoading && (
        <S.StyledErrorState role="alert" aria-live="assertive">
          <S.StyledErrorMessage>{t('panel.error')}</S.StyledErrorMessage>
          <Button variant="outlined" color="primary" onClick={onRetry}>
            {t('error.retry')}
          </Button>
        </S.StyledErrorState>
      )}

      {isReady && (
        <>
          <PanelHeader
            detalle={detalle}
            frecuenciaVisitas={frecuenciaVisitas}
            onClose={onClose}
            isScrolled={isScrolled}
            titleId={titleId}
          />
          <PanelActions
            email={detalle.cliente.email}
            clienteName={clienteName}
            isInactive={!detalle.cliente.activo}
            isReactivatePending={isReactivatePending}
            onSchedule={onSchedule}
            onMessage={onMessage}
            onEdit={onEdit}
            onDelete={onDelete}
            onReactivate={onReactivate}
          />
          {/* key → tab state resets to «Resumen» whenever another client is shown */}
          <PanelBody
            key={detalle.cliente.id}
            detalle={detalle}
            fmt={fmt}
            clienteName={clienteName}
            onEdit={onEdit}
            isReactivatePending={isReactivatePending}
          />
        </>
      )}
    </S.StyledPanel>
  );
};
