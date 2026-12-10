/**
 * ShiftModals.test.tsx
 *
 * «Añadir horario» (CreateShiftModal) and «Editar turno» (EditShiftModal) of
 * the redesigned WorkScheduleCalendar (Fase 5).
 *
 * Covers:
 *   - REGRESSION: both modals open without throwing «Modal must include a
 *     Modal.Header» (the common Modal checks the header as a DIRECT child), both
 *     standalone and through the real calendar (toolbar «Añadir horario» and a
 *     click on an editable especifico shift).
 *   - The therapist selector never offers inactive employees (isActive=false),
 *     except the shift owner when editing.
 *   - The etiqueta input is capped at 60 chars (DB CHECK check_horario_etiqueta_len).
 *   - A rejected write ('overlap' | 'invalid') keeps the modal open with the
 *     inline alert; editing a field clears it.
 *   - Colour chips toggle (aria-pressed) and pressing the chosen colour clears it.
 *
 * Mounted with the REAL ES `terapeutas` + `common` catalogs and the light theme.
 * user-event is not installed in this project → fireEvent.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, within, cleanup } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import { theme } from '@infra/styles/themes/light.theme';
import esTerapeutas from '@infra/i18n/locales/es/terapeutas.json';
import esCommon from '@infra/i18n/locales/es/common.json';
import { WorkScheduleCalendar } from '@infra/components/ui/shared/WorkScheduleCalendar';
import {
  CreateShiftModal,
  EditShiftModal,
} from '@infra/components/ui/shared/WorkScheduleCalendar/ShiftModals';
import type {
  Employee,
  EmployeeTone,
  Shift,
  ShiftDraft,
  TShiftWriteOutcome,
} from '@infra/components/ui/shared/WorkScheduleCalendar/WorkScheduleCalendar.types';

// ── i18n (real ES catalogs) ────────────────────────────────────────────────────

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['terapeutas', 'common'],
  defaultNS: 'terapeutas',
  resources: { es: { terapeutas: esTerapeutas, common: esCommon } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <ThemeProvider theme={theme}>{children}</ThemeProvider>
  </I18nextProvider>
);

// ── Fixtures ───────────────────────────────────────────────────────────────────

const EMPLOYEES: Employee[] = [
  { id: '1', name: 'Ana', role: 'Masaje' },
  { id: '2', name: 'Bruno', role: 'Masaje', isActive: false },
  { id: '3', name: 'Carla', role: 'Masaje', isActive: true },
];

const TONES: ReadonlyMap<string, EmployeeTone> = new Map<string, EmployeeTone>([
  ['1', 'a'],
  ['2', 'b'],
  ['3', 'c'],
]);

const DRAFT: ShiftDraft = {
  employeeId: '1',
  date: '2026-05-18',
  startTime: '10:00',
  endTime: '12:00',
};

const SHIFT: Shift = {
  id: 'esp:42',
  employeeId: '1',
  date: '2026-05-18',
  startTime: '10:00',
  endTime: '12:00',
};

const ADD_TITLE = 'Añadir horario';
const EDIT_TITLE = 'Editar turno';
const OVERLAP_TITLE = 'El turno se solapa';
const INVALID_TITLE = 'Horario no válido';

type TCreateFn = (draft: ShiftDraft) => TShiftWriteOutcome;
type TSaveFn = (shift: Shift) => TShiftWriteOutcome;

const renderCreate = (
  overrides: { draft?: ShiftDraft; onCreate?: TCreateFn; onClose?: () => void } = {},
) =>
  render(
    <CreateShiftModal
      draft={overrides.draft ?? DRAFT}
      open
      employees={EMPLOYEES}
      toneById={TONES}
      contextLabel="Suksai Centro"
      onClose={overrides.onClose ?? vi.fn()}
      onCreate={overrides.onCreate ?? vi.fn<TCreateFn>(() => 'accepted')}
    />,
    { wrapper: Wrapper },
  );

const renderEdit = (
  overrides: { shift?: Shift; onSave?: TSaveFn; onClose?: () => void; canDelete?: boolean } = {},
) =>
  render(
    <EditShiftModal
      shift={overrides.shift ?? SHIFT}
      open
      employees={EMPLOYEES}
      toneById={TONES}
      locale="es"
      canDelete={overrides.canDelete ?? false}
      onClose={overrides.onClose ?? vi.fn()}
      onSave={overrides.onSave ?? vi.fn<TSaveFn>(() => 'accepted')}
      onDelete={vi.fn()}
    />,
    { wrapper: Wrapper },
  );

const optionNames = (select: HTMLElement): string[] =>
  within(select)
    .getAllByRole('option')
    .map((o) => o.textContent);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// ════════════════════════════════════════════════════════════════════════════
// Regression — Modal.Header must be a direct child
// ════════════════════════════════════════════════════════════════════════════

describe('ShiftModals — open without the «Modal must include a Modal.Header» error', () => {
  it('CreateShiftModal renders a dialog named «Añadir horario»', () => {
    expect(() => renderCreate()).not.toThrow();
    expect(screen.getByRole('dialog', { name: ADD_TITLE })).toBeInTheDocument();
  });

  it('EditShiftModal renders a dialog named «Editar turno»', () => {
    expect(() => renderEdit()).not.toThrow();
    expect(screen.getByRole('dialog', { name: EDIT_TITLE })).toBeInTheDocument();
  });

  it('CreateShiftModal shows the centro context in the eyebrow', () => {
    renderCreate();
    expect(screen.getByText('Horarios · Suksai Centro')).toBeInTheDocument();
  });

  it('renders nothing until a draft / shift is provided', () => {
    render(
      <CreateShiftModal
        draft={null}
        open
        employees={EMPLOYEES}
        toneById={TONES}
        contextLabel={undefined}
        onClose={vi.fn()}
        onCreate={vi.fn<TCreateFn>(() => 'accepted')}
      />,
      { wrapper: Wrapper },
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens «Añadir horario» from the real calendar toolbar', () => {
    render(
      <WorkScheduleCalendar
        employees={EMPLOYEES}
        shifts={[SHIFT]}
        initialDate={new Date(2026, 4, 18)}
        initialView="week"
        onShiftCreate={() => 'accepted'}
      />,
      { wrapper: Wrapper },
    );
    // Toolbar + mobile bar both render the pill (jsdom ignores @media).
    const [addBtn] = screen.getAllByRole('button', { name: ADD_TITLE, hidden: true });

    fireEvent.click(addBtn);
    expect(screen.getByRole('dialog', { name: ADD_TITLE })).toBeInTheDocument();
  });

  it('opens «Editar turno» from the real calendar when an especifico shift is clicked', () => {
    render(
      <WorkScheduleCalendar
        employees={EMPLOYEES}
        shifts={[SHIFT]}
        initialDate={new Date(2026, 4, 18)}
        initialView="week"
        onShiftUpdate={() => 'accepted'}
      />,
      { wrapper: Wrapper },
    );
    fireEvent.click(screen.getByRole('button', { name: /Ana.*10:00 – 12:00/ }));
    expect(screen.getByRole('dialog', { name: EDIT_TITLE })).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Therapist selector — inactive employees
// ════════════════════════════════════════════════════════════════════════════

describe('ShiftModals — therapist selector excludes inactive employees', () => {
  it('Create offers only active therapists (isActive omitted counts as active)', () => {
    renderCreate();
    expect(optionNames(screen.getByLabelText('Terapeuta'))).toEqual(['Ana', 'Carla']);
  });

  it('Create falls back to the first active therapist when the draft preselects an inactive one', () => {
    const onCreate = vi.fn<TCreateFn>(() => 'accepted');
    renderCreate({ draft: { ...DRAFT, employeeId: '2' }, onCreate });

    expect(screen.getByLabelText('Terapeuta')).toHaveValue('1');
    fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));
    expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ employeeId: '1' }));
  });

  it('Edit of an active owner does not offer inactive therapists', () => {
    renderEdit();
    expect(optionNames(screen.getByLabelText('Terapeuta'))).toEqual(['Ana', 'Carla']);
  });

  it('Edit keeps the inactive OWNER of the shift selectable (and selected)', () => {
    renderEdit({ shift: { ...SHIFT, employeeId: '2' } });
    const select = screen.getByLabelText('Terapeuta');
    expect(optionNames(select)).toEqual(['Ana', 'Bruno', 'Carla']);
    expect(select).toHaveValue('2');
  });

  it('Edit saves the reassigned therapist', () => {
    const onSave = vi.fn<TSaveFn>(() => 'accepted');
    renderEdit({ onSave });
    fireEvent.change(screen.getByLabelText('Terapeuta'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ id: 'esp:42', employeeId: '3' }));
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Etiqueta / colour / notes
// ════════════════════════════════════════════════════════════════════════════

describe('EditShiftModal — etiqueta, color y notas', () => {
  it('caps the etiqueta input at 60 characters', () => {
    renderEdit();
    expect(screen.getByLabelText('Etiqueta')).toHaveAttribute('maxLength', '60');
  });

  it('saves etiqueta and notas typed by the user', () => {
    const onSave = vi.fn<TSaveFn>(() => 'accepted');
    renderEdit({ onSave });
    fireEvent.change(screen.getByLabelText('Etiqueta'), { target: { value: 'Turno de mañana' } });
    fireEvent.change(screen.getByLabelText('Notas'), { target: { value: 'Cubre la sala 2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Turno de mañana', note: 'Cubre la sala 2' }),
    );
  });

  it('clearing etiqueta / notas sends undefined (not an empty string)', () => {
    const onSave = vi.fn<TSaveFn>(() => 'accepted');
    renderEdit({ shift: { ...SHIFT, label: 'Mañana', note: 'x' }, onSave });
    fireEvent.change(screen.getByLabelText('Etiqueta'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Notas'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    const saved = onSave.mock.calls[0][0];
    expect(saved.label).toBeUndefined();
    expect(saved.note).toBeUndefined();
  });

  it('a colour chip toggles aria-pressed and is saved', () => {
    const onSave = vi.fn<TSaveFn>(() => 'accepted');
    renderEdit({ onSave });
    const chip = screen.getByRole('button', { name: 'Éxito' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ color: 'success' }));
  });

  it('pressing the chosen colour again returns the shift to the therapist tone', () => {
    const onSave = vi.fn<TSaveFn>(() => 'accepted');
    renderEdit({ shift: { ...SHIFT, color: 'warning' }, onSave });
    const chip = screen.getByRole('button', { name: 'Aviso' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onSave.mock.calls[0][0].color).toBeUndefined();
  });

  it('only one colour chip is pressed at a time', () => {
    renderEdit({ shift: { ...SHIFT, color: 'primary' } });
    fireEvent.click(screen.getByRole('button', { name: 'Error' }));
    const group = screen.getByRole('group', { name: 'Color' });
    const pressed = within(group)
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed.map((b) => b.textContent)).toEqual(['Error']);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Rejected writes — inline alert, modal stays open
// ════════════════════════════════════════════════════════════════════════════

describe('ShiftModals — rejected writes', () => {
  it('Create: an overlap keeps the modal open and shows the inline alert', () => {
    const onClose = vi.fn();
    renderCreate({ onCreate: vi.fn<TCreateFn>(() => 'overlap'), onClose });
    fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));

    expect(screen.getByRole('alert')).toHaveTextContent(OVERLAP_TITLE);
    expect(screen.getByRole('dialog', { name: ADD_TITLE })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Create: an invalid range shows the «Horario no válido» alert', () => {
    renderCreate({ onCreate: vi.fn<TCreateFn>(() => 'invalid') });
    fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));
    expect(screen.getByRole('alert')).toHaveTextContent(INVALID_TITLE);
  });

  it('Create: an accepted write shows no alert', () => {
    const onCreate = vi.fn<TCreateFn>(() => 'accepted');
    renderCreate({ onCreate });
    fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('Create: editing a field clears the alert', () => {
    renderCreate({ onCreate: vi.fn<TCreateFn>(() => 'overlap') });
    fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Hora fin'), { target: { value: '13:00' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('Edit: an overlap shows the alert; «Cerrar aviso» dismisses it', () => {
    renderEdit({ onSave: vi.fn<TSaveFn>(() => 'overlap') });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(screen.getByRole('alert')).toHaveTextContent(OVERLAP_TITLE);

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: EDIT_TITLE })).toBeInTheDocument();
  });

  it('Edit: editing a field clears the alert', () => {
    renderEdit({ onSave: vi.fn<TSaveFn>(() => 'invalid') });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(screen.getByRole('alert')).toHaveTextContent(INVALID_TITLE);

    fireEvent.change(screen.getByLabelText('Etiqueta'), { target: { value: 'Tarde' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// Closing
// ════════════════════════════════════════════════════════════════════════════

describe('ShiftModals — closing', () => {
  it('Create closes via ✕ and via Cancelar', () => {
    const onClose = vi.fn();
    renderCreate({ onClose });
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('Escape does not close the modal (CRUD convention)', () => {
    const onClose = vi.fn();
    renderEdit({ onClose });
    fireEvent.keyDown(screen.getByRole('dialog', { name: EDIT_TITLE }), { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Edit shows «Eliminar» only when canDelete', () => {
    renderEdit({ canDelete: false });
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
    cleanup();
    renderEdit({ canDelete: true });
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
  });
});
