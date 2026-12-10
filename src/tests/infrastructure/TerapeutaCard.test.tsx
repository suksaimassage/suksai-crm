/**
 * TerapeutaCard.test.tsx
 *
 * Component tests for the TerapeutaCard compound component (redesign Fase 5):
 * header (2-letter initials avatar, name, role, «Top semana», estado pill, ⋮
 * menu Editar / Horario de trabajo), ESPECIALIDADES (max 2 chips + «+N»),
 * SEMANA (hours + L–D list, today marked), «Próxima» strip and the footer
 * figures — or the reception variant («no realiza sesiones»).
 *
 * NOTE: this project does NOT depend on @testing-library/user-event; the suite
 * uses fireEvent. DropdownMenu renders its panel into document.body via a portal.
 *
 * Mocks:
 *   - react-i18next → t() returns the key, plus `(k=v,…)` when options are
 *     passed, so interpolated values are assertable without real catalogs.
 *   - styled-components → wrapped in ThemeProvider with light theme
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { theme } from '@infra/styles/themes/light.theme';
import { TerapeutaCard } from '@infra/components/ui/domain/TerapeutaCard/TerapeutaCard';
import type { ITerapeutaAggregate } from '@infra/hooks/useTerapeutas';
import type { IHorarioRaw } from '@infra/adapters/SupabaseTerapeutasAdapter';
import type { TTerapeutaEstado } from '@domain/types';

// ── i18n mock ──────────────────────────────────────────────────────────────────

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (opts === undefined) return key;
      const args = Object.entries(opts)
        .map(([k, v]) => `${k}=${String(v)}`)
        .join(',');
      return `${key}(${args})`;
    },
    i18n: { language: 'es' },
  }),
}));

// ── ThemeProvider wrapper ──────────────────────────────────────────────────────

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ThemeProvider theme={theme}>{children}</ThemeProvider>
);

// ── Fixture factory ────────────────────────────────────────────────────────────

function makeHorario(overrides: Partial<IHorarioRaw> = {}): IHorarioRaw {
  return {
    id: 1,
    usuario_id: 1,
    tipo: 'recurrente',
    dia_semana: 1, // Monday
    fecha: null,
    hora_inicio: '09:00',
    hora_fin: '17:00',
    ...overrides,
  };
}

function makeAggregate(overrides: Partial<ITerapeutaAggregate> = {}): ITerapeutaAggregate {
  return {
    usuarioId: 1,
    nombre: 'Ana García',
    apellidos: '',
    email: '',
    telefono: null,
    activo: true,
    createdAt: new Date('2023-03-15'),
    estadoActual: 'disponible',
    salaActual: null,
    proximaCita: null,
    proximaCitaSala: null,
    horariosSemanales: [],
    totalHorasSemana: 8,
    sesionesEstaSemana: 3,
    ingresosSemana: 180,
    valoracionMedia: null,
    especialidades: [],
    roles: ['masajista'],
    servicioMasRealizado: null,
    ...overrides,
  };
}

// 2026-05-20 is a Wednesday (ISO 3) → week Mon 18 … Sun 24 May 2026.
const WEDNESDAY = new Date(2026, 4, 20, 12, 0);

interface IRenderOptions {
  readonly onEdit?: () => void;
  readonly onManageSchedule?: () => void;
  readonly isTopSemana?: boolean;
  readonly maxIngresosEquipo?: number;
  readonly today?: Date;
}

function renderCard(agg: ITerapeutaAggregate, o: IRenderOptions = {}) {
  return render(
    <TerapeutaCard
      aggregate={agg}
      onEdit={o.onEdit ?? vi.fn()}
      onManageSchedule={o.onManageSchedule ?? vi.fn()}
      isTopSemana={o.isTopSemana}
      maxIngresosEquipo={o.maxIngresosEquipo}
      today={o.today ?? WEDNESDAY}
    />,
    { wrapper },
  );
}

// ── Root card rendering ────────────────────────────────────────────────────────

describe('TerapeutaCard — root rendering', () => {
  it('renders an article labelled by the therapist name', () => {
    renderCard(makeAggregate({ nombre: 'Ana García' }));
    expect(screen.getByRole('article', { name: 'Ana García' })).toBeInTheDocument();
  });

  it('joins nombre + apellidos in the heading', () => {
    renderCard(makeAggregate({ nombre: 'Carlos', apellidos: 'Ruiz' }));
    expect(screen.getByRole('heading', { name: 'Carlos Ruiz' })).toBeInTheDocument();
  });

  it('the card root is NOT a button (no global click-to-edit affordance)', () => {
    renderCard(makeAggregate({ nombre: 'Ana García' }));
    const article = screen.getByRole('article', { name: 'Ana García' });
    expect(article).not.toHaveAttribute('role', 'button');
    expect(article.tagName.toLowerCase()).not.toBe('button');
  });

  it('shows the masajista role label', () => {
    renderCard(makeAggregate({ roles: ['masajista'] }));
    expect(screen.getByText('roles.masajista')).toBeInTheDocument();
  });

  it('masajista wins when the therapist also has recepcionista', () => {
    renderCard(makeAggregate({ roles: ['recepcionista', 'masajista'] }));
    expect(screen.getByText('roles.masajista')).toBeInTheDocument();
    expect(screen.queryByText('roles.recepcionista')).not.toBeInTheDocument();
  });

  it('shows no role label when neither visible role is present', () => {
    renderCard(makeAggregate({ roles: ['superadmin'] }));
    expect(screen.queryByText(/^roles\./)).not.toBeInTheDocument();
  });

  it('shows the «Top semana» badge only when isTopSemana', () => {
    const { unmount } = renderCard(makeAggregate(), { isTopSemana: true });
    expect(screen.getByText('card.top_semana')).toBeInTheDocument();
    unmount();
    renderCard(makeAggregate());
    expect(screen.queryByText('card.top_semana')).not.toBeInTheDocument();
  });
});

// ── Actions menu (3-dots) ────────────────────────────────────────────────────

describe('TerapeutaCard — Actions menu', () => {
  it('renders a menu trigger named with the therapist', () => {
    renderCard(makeAggregate({ nombre: 'Ana García' }));
    expect(
      screen.getByRole('button', { name: 'card.menu.ariaLabel(nombre=Ana García)' }),
    ).toBeInTheDocument();
  });

  it('trigger advertises a popup menu (aria-haspopup="menu")', () => {
    renderCard(makeAggregate());
    const trigger = screen.getByRole('button', { name: /card\.menu\.ariaLabel/ });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
  });

  it('opens the menu and shows Editar + Horario entries on trigger click', () => {
    renderCard(makeAggregate());

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /card\.menu\.ariaLabel/ }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /card\.menu\.editar/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /card\.menu\.horario/ })).toBeInTheDocument();
  });

  it('invokes onEdit when the Editar entry is selected', () => {
    const onEdit = vi.fn();
    renderCard(makeAggregate(), { onEdit });

    fireEvent.click(screen.getByRole('button', { name: /card\.menu\.ariaLabel/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /card\.menu\.editar/ }));

    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('invokes onManageSchedule when the Horario entry is selected', () => {
    const onManageSchedule = vi.fn();
    renderCard(makeAggregate(), { onManageSchedule });

    fireEvent.click(screen.getByRole('button', { name: /card\.menu\.ariaLabel/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: /card\.menu\.horario/ }));

    expect(onManageSchedule).toHaveBeenCalledOnce();
  });

  it('stops click propagation from the actions zone to any ancestor handler', () => {
    const ancestorClick = vi.fn();
    render(
      <div onClick={ancestorClick}>
        <TerapeutaCard
          aggregate={makeAggregate()}
          onEdit={vi.fn()}
          onManageSchedule={vi.fn()}
          today={WEDNESDAY}
        />
      </div>,
      { wrapper },
    );

    fireEvent.click(screen.getByRole('button', { name: /card\.menu\.ariaLabel/ }));
    expect(ancestorClick).not.toHaveBeenCalled();
  });

  it('exposes Actions as a compound sub-component', () => {
    expect(TerapeutaCard.Actions).toBeDefined();
  });
});

// ── StatusPill ─────────────────────────────────────────────────────────────────

describe('TerapeutaCard — StatusPill', () => {
  const estados: TTerapeutaEstado[] = ['en_sala', 'disponible', 'descanso', 'inactivo', 'ausente'];

  for (const estado of estados) {
    it(`renders the translated estado label for "${estado}" (text, not a live region)`, () => {
      renderCard(makeAggregate({ estadoActual: estado }));
      const pill = screen.getByText(`status.${estado}`);
      expect(pill).toBeInTheDocument();
      // The pill is static text: a role="status" per card would spam AT.
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  }
});

// ── Especialidades ─────────────────────────────────────────────────────────────

describe('TerapeutaCard — especialidades', () => {
  it('renders specialty chips as a list when especialidades is non-empty', () => {
    renderCard(makeAggregate({ especialidades: ['Masaje Tailandés', 'Reflexología'] }));
    expect(screen.getByText('Masaje Tailandés')).toBeInTheDocument();
    expect(screen.getByText('Reflexología')).toBeInTheDocument();
    expect(screen.getByText('Masaje Tailandés').closest('ul')).not.toBeNull();
  });

  it('shows at most 2 chips and a «+N» chip carrying the hidden ones for AT', () => {
    renderCard(makeAggregate({ especialidades: ['A', 'B', 'C', 'D'] }));
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.queryByText('C')).not.toBeInTheDocument();
    // Visual «+2» is aria-hidden; the AT text lists the hidden ones.
    expect(screen.getByText('card.mas_especialidades(count=2)')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(
      screen.getByText('card.mas_especialidades_aria(count=2,lista=C, D)'),
    ).toBeInTheDocument();
  });

  it('shows no «+N» chip with exactly 2 especialidades', () => {
    renderCard(makeAggregate({ especialidades: ['A', 'B'] }));
    expect(screen.queryByText(/card\.mas_especialidades/)).not.toBeInTheDocument();
  });

  it('shows the empty text when a masajista has no especialidades', () => {
    renderCard(makeAggregate({ especialidades: [] }));
    expect(screen.getByText('card.sin_especialidades')).toBeInTheDocument();
  });

  it('shows the reception empty text for reception-only staff', () => {
    renderCard(makeAggregate({ especialidades: [], roles: ['recepcionista'] }));
    expect(screen.getByText('card.sin_especialidades_recepcion')).toBeInTheDocument();
  });
});

// ── Próxima ──────────────────────────────────────────────────────────────────

describe('TerapeutaCard — próxima cita', () => {
  it('shows "card.sin_proxima" when proximaCita is null', () => {
    renderCard(makeAggregate({ proximaCita: null }));
    expect(screen.getByText('card.sin_proxima')).toBeInTheDocument();
  });

  it('shows the local time of the next appointment', () => {
    renderCard(makeAggregate({ proximaCita: new Date(2026, 4, 20, 14, 30) }));
    expect(screen.getByText('card.proxima(time=14:30)')).toBeInTheDocument();
  });

  it('appends the sala with « · » when known', () => {
    renderCard(
      makeAggregate({
        proximaCita: new Date(2026, 4, 20, 9, 5),
        proximaCitaSala: 'Sala Loto',
      }),
    );
    expect(screen.getByText('card.proxima(time=09:05) · Sala Loto')).toBeInTheDocument();
  });

  it('omits an empty sala', () => {
    renderCard(makeAggregate({ proximaCita: new Date(2026, 4, 20, 9, 5), proximaCitaSala: '' }));
    expect(screen.getByText('card.proxima(time=09:05)')).toBeInTheDocument();
  });
});

// ── Footer ───────────────────────────────────────────────────────────────────

describe('TerapeutaCard — FootStats', () => {
  it('renders sesionesEstaSemana count', () => {
    renderCard(makeAggregate({ sesionesEstaSemana: 7 }));
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('renders the top service, or the no-data fallback', () => {
    const { unmount } = renderCard(makeAggregate({ servicioMasRealizado: 'Masaje tailandés' }));
    expect(screen.getByText('Masaje tailandés')).toBeInTheDocument();
    unmount();
    renderCard(makeAggregate({ servicioMasRealizado: null }));
    expect(screen.getByText('kpi.no_data')).toBeInTheDocument();
  });

  it('renders ingresosSemana as whole euros in the es locale («250 €»)', () => {
    renderCard(makeAggregate({ ingresosSemana: 250 }));
    expect(screen.getByText(/^250\s€$/)).toBeInTheDocument();
  });

  it('renders ingresosSemana of 0 as «0 €»', () => {
    renderCard(makeAggregate({ ingresosSemana: 0 }));
    expect(screen.getByText(/^0\s€$/)).toBeInTheDocument();
  });

  it('rounds fractional ingresos to whole euros', () => {
    renderCard(makeAggregate({ ingresosSemana: 99.9 }));
    expect(screen.getByText(/^100\s€$/)).toBeInTheDocument();
  });

  it('reception-only staff get the «no realiza sesiones» footer instead of figures', () => {
    renderCard(makeAggregate({ roles: ['recepcionista'], sesionesEstaSemana: 7 }));
    expect(screen.getByText('card.recepcion_footer')).toBeInTheDocument();
    expect(screen.queryByText('card.sesiones_label')).not.toBeInTheDocument();
    expect(screen.queryByText('7')).not.toBeInTheDocument();
  });
});

// ── WeekBar ────────────────────────────────────────────────────────────────────

describe('TerapeutaCard — WeekBar', () => {
  const weekList = () => screen.getByRole('list', { name: 'card.semana_aria' });

  it('renders a labelled list with 7 days (L–D)', () => {
    renderCard(makeAggregate());
    expect(within(weekList()).getAllByRole('listitem')).toHaveLength(7);
  });

  it('shows the weekly hours', () => {
    renderCard(makeAggregate({ totalHorasSemana: 32 }));
    expect(screen.getByText('card.horas_semana(hours=32)')).toBeInTheDocument();
  });

  it('announces a recurrente day as «con horario» and the rest as «sin horario»', () => {
    renderCard(makeAggregate({ horariosSemanales: [makeHorario({ dia_semana: 1 })] }));
    const list = weekList();
    expect(within(list).getByText('card.dia_con_horario(dia=weekdays_long.1)')).toBeInTheDocument();
    expect(within(list).getAllByText(/card\.dia_sin_horario/)).toHaveLength(6);
  });

  it('marks today (Wednesday) in its accessible text', () => {
    renderCard(makeAggregate());
    expect(
      screen.getByText('card.dia_sin_horario(dia=card.dia_hoy(dia=weekdays_long.3))'),
    ).toBeInTheDocument();
  });

  it('counts an especifico shift only when its fecha is in the current week', () => {
    renderCard(
      makeAggregate({
        horariosSemanales: [
          makeHorario({ id: 2, tipo: 'especifico', dia_semana: null, fecha: '2026-05-22' }),
          makeHorario({ id: 3, tipo: 'especifico', dia_semana: null, fecha: '2026-05-29' }),
        ],
      }),
    );
    // Friday 22 is in the week; Friday 29 is next week → only one «con horario».
    expect(screen.getAllByText(/card\.dia_con_horario/)).toHaveLength(1);
    expect(screen.getByText('card.dia_con_horario(dia=weekdays_long.5)')).toBeInTheDocument();
  });

  it('day letters are decorative (aria-hidden)', () => {
    renderCard(makeAggregate());
    expect(within(weekList()).getByText('days.1')).toHaveAttribute('aria-hidden', 'true');
  });
});

// ── Avatar ───────────────────────────────────────────────────────────────────

describe('TerapeutaCard — avatar', () => {
  it('uses nombre + apellidos initials', () => {
    renderCard(makeAggregate({ nombre: 'Ana', apellidos: 'García' }));
    expect(screen.getByText('AG')).toBeInTheDocument();
  });

  it('falls back to the first two words of nombre', () => {
    renderCard(makeAggregate({ nombre: 'Ana García', apellidos: '' }));
    expect(screen.getByText('AG')).toBeInTheDocument();
  });

  it('uses two letters for a single-word nombre', () => {
    renderCard(makeAggregate({ nombre: 'Bruno', apellidos: '' }));
    expect(screen.getByText('BR')).toBeInTheDocument();
  });

  it('avatar is aria-hidden="true" (the heading names the card)', () => {
    renderCard(makeAggregate({ nombre: 'Ana García' }));
    expect(screen.getByText('AG')).toHaveAttribute('aria-hidden', 'true');
  });
});

// ── Compound subcomponents exposed on TerapeutaCard ────────────────────────────

describe('TerapeutaCard — compound component structure', () => {
  it('exposes StatusPill as a sub-component', () => {
    expect(TerapeutaCard.StatusPill).toBeDefined();
  });

  it('exposes WeekBar as a sub-component', () => {
    expect(TerapeutaCard.WeekBar).toBeDefined();
  });

  it('exposes FootStats as a sub-component', () => {
    expect(TerapeutaCard.FootStats).toBeDefined();
  });
});
