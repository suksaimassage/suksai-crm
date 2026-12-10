/**
 * SalaCard — «Cuadrícula» card of one sala: code tile «01», serif name,
 * subtitle (description or type · plazas), ⋮ menu (managers only), «HOY x / N
 * franjas», the slot bar (libre / ocupada / bloqueada), status pill and the
 * «SA · 01» code. Also exports the pieces reused by the list / schedule views:
 * `SalaMenu`, `SalaSlotBar` and `AddSalaCard`.
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { DropdownMenu } from '@infra/components/ui/common/DropdownMenu';
import type { DropdownEntry } from '@infra/components/ui/common/Dropdown/Dropdown.types';
import type { ISala } from '@domain/models';
import type { ISalaDaySlots } from '@domain/services/centroOccupancy';
import { CENTRO_SLOTS_PER_DAY } from '@domain/services/centroOccupancy';
import { IcoDotsVertical, IcoPencil, IcoPlus, IcoPower, IcoTrash } from './centros.icons';
import type { TSalaStatus } from './centros.types';
import {
  StyledSlot,
  StyledSlotBar,
  StyledStatusPill,
  salaStatusTone,
} from './centros.shared.styles';
import { useSalaLabels } from './useSalaLabels';
import {
  StyledAddSalaCard,
  StyledAddSalaHint,
  StyledAddSalaIcon,
  StyledAddSalaLabel,
  StyledMenuButton,
  StyledSalaCard,
  StyledSalaCode,
  StyledSalaCodeTile,
  StyledSalaFooter,
  StyledSalaHead,
  StyledSalaName,
  StyledSalaSubtitle,
  StyledSalaText,
  StyledSalaToday,
  StyledSalaTodayLabel,
  StyledSalaTodayValue,
} from './SalaCard.styles';

// ── Slot bar ─────────────────────────────────────────────────────────────────

interface ISalaSlotBarProps {
  readonly slots: ISalaDaySlots | undefined;
  readonly label: string;
  readonly tall?: boolean;
}

export const SalaSlotBar = ({ slots, label, tall = false }: ISalaSlotBarProps): ReactElement => {
  const states =
    slots?.slots ?? Array.from({ length: CENTRO_SLOTS_PER_DAY }, () => 'libre' as const);
  return (
    <StyledSlotBar role="img" aria-label={label} $gap={tall ? 'xs' : 'sm'}>
      {states.map((state, i) => (
        <StyledSlot key={i} $state={state} $tall={tall} />
      ))}
    </StyledSlotBar>
  );
};

// ── ⋮ menu ───────────────────────────────────────────────────────────────────

export interface ISalaActions {
  readonly onEditSala: (sala: ISala) => void;
  readonly onToggleSala: (sala: ISala) => void;
  readonly onDeleteSala: (sala: ISala) => void;
}

interface ISalaMenuProps extends ISalaActions {
  readonly sala: ISala;
}

export const SalaMenu = ({
  sala,
  onEditSala,
  onToggleSala,
  onDeleteSala,
}: ISalaMenuProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);

  const entries: DropdownEntry[] = [
    {
      type: 'item',
      id: 'editar',
      label: t('dashboard:centros.sala.menu.editar'),
      icon: <IcoPencil />,
      onClick: () => {
        onEditSala(sala);
      },
    },
    {
      type: 'item',
      id: 'toggle',
      label: sala.activa
        ? t('dashboard:centros.sala.menu.deshabilitar')
        : t('dashboard:centros.sala.menu.habilitar'),
      icon: <IcoPower />,
      onClick: () => {
        onToggleSala(sala);
      },
    },
    { type: 'separator', id: 'sep-1' },
    {
      type: 'item',
      id: 'eliminar',
      label: t('dashboard:centros.sala.menu.eliminar'),
      icon: <IcoTrash />,
      danger: true,
      onClick: () => {
        onDeleteSala(sala);
      },
    },
  ];

  return (
    <DropdownMenu
      align="right"
      entries={entries}
      trigger={
        <StyledMenuButton
          type="button"
          aria-label={t('dashboard:centros.sala.menu.ariaLabel', { nombre: sala.nombre })}
        >
          <IcoDotsVertical />
        </StyledMenuButton>
      }
    />
  );
};

// ── Grid card ────────────────────────────────────────────────────────────────

interface ISalaCardProps extends ISalaActions {
  readonly sala: ISala;
  readonly code: string;
  readonly status: TSalaStatus;
  readonly slots: ISalaDaySlots | undefined;
  readonly canManage: boolean;
}

export const SalaCard = ({
  sala,
  code,
  status,
  slots,
  canManage,
  ...actions
}: ISalaCardProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);
  const labels = useSalaLabels();
  const subtitle = labels.subtitle(sala);

  return (
    <StyledSalaCard aria-label={sala.nombre} $inactive={!sala.activa}>
      <StyledSalaHead>
        <StyledSalaCodeTile aria-hidden="true">{code}</StyledSalaCodeTile>
        <StyledSalaText>
          <StyledSalaName>{sala.nombre}</StyledSalaName>
          <StyledSalaSubtitle title={subtitle}>{subtitle}</StyledSalaSubtitle>
        </StyledSalaText>
        {canManage && <SalaMenu sala={sala} {...actions} />}
      </StyledSalaHead>

      <StyledSalaToday>
        <StyledSalaTodayLabel>{t('dashboard:centros.sala.todayLabel')}</StyledSalaTodayLabel>
        <StyledSalaTodayValue>{labels.fraction(slots)}</StyledSalaTodayValue>
      </StyledSalaToday>
      <SalaSlotBar slots={slots} label={labels.barLabel(slots)} />

      <StyledSalaFooter>
        <StyledStatusPill $tone={salaStatusTone[status]}>{labels.status(status)}</StyledStatusPill>
        <StyledSalaCode>{labels.code(code)}</StyledSalaCode>
      </StyledSalaFooter>
    </StyledSalaCard>
  );
};

// ── Add card / row ───────────────────────────────────────────────────────────

interface IAddSalaCardProps {
  readonly onClick: () => void;
}

/** Grid tile «+ Añadir sala · Nueva sala en este estudio». */
export const AddSalaCard = ({ onClick }: IAddSalaCardProps): ReactElement => {
  const { t } = useTranslation(['dashboard']);

  return (
    <StyledAddSalaCard type="button" onClick={onClick}>
      <StyledAddSalaIcon aria-hidden="true">
        <IcoPlus />
      </StyledAddSalaIcon>
      <StyledAddSalaLabel>{t('dashboard:centros.sala.addLabel')}</StyledAddSalaLabel>
      <StyledAddSalaHint>{t('dashboard:centros.sala.addHint')}</StyledAddSalaHint>
    </StyledAddSalaCard>
  );
};
