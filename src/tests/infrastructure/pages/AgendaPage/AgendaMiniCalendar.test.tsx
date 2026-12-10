/**
 * AgendaMiniCalendar.test.tsx
 *
 * Month card of the studio agenda rail (Fase 2). Verifies:
 *   - Monday-first weekday header,
 *   - leading/trailing days of the adjacent months fill the first/last week,
 *   - days with citas announce the count (the visual dot is aria-hidden),
 *   - clicking a day calls onDayNavigate(dateStr),
 *   - ‹ › change the shown month (and re-query its data),
 *   - today carries aria-current="date"; the active day aria-pressed="true",
 *   - the card follows the agenda when its active date moves to another month.
 *
 * `useAdminMonthData` is mocked. Date faked (Date only) → today = 2026-12-09.
 * December 2026 starts on a Tuesday and ends on a Thursday.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import esAgenda from '@infra/i18n/locales/es/agenda.json';
import type { IAgendaMonthCell } from '@domain/models/agenda.models';

vi.mock('@infra/hooks/useAdminMonthData', () => ({
  useAdminMonthData: vi.fn(),
}));

import { useAdminMonthData } from '@infra/hooks/useAdminMonthData';
import { AgendaMiniCalendar } from '@infra/pages/AgendaPage/components/admin/AgendaMiniCalendar';

const testI18n = i18n.createInstance();
void testI18n.use(initReactI18next).init({
  lng: 'es',
  fallbackLng: 'es',
  ns: ['agenda'],
  defaultNS: 'agenda',
  resources: { es: { agenda: esAgenda } },
  interpolation: { escapeValue: false },
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nextProvider i18n={testI18n}>
    <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
  </I18nextProvider>
);

function makeCell(dateStr: string, citaCount: number): IAgendaMonthCell {
  return {
    dateStr,
    dateNumber: Number(dateStr.slice(8)),
    isCurrentMonth: true,
    isToday: false,
    citaCount,
    densityLevel: citaCount > 0 ? 1 : 0,
    chips: [],
    overflowCount: 0,
  };
}

const DECEMBER_CELLS: IAgendaMonthCell[] = [makeCell('2026-12-15', 3), makeCell('2026-12-16', 1)];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0));
  vi.mocked(useAdminMonthData).mockReset();
  vi.mocked(useAdminMonthData).mockImplementation((_centroId, _year, month) => ({
    cells: month === 12 ? DECEMBER_CELLS : [],
    footerKpis: { totalCitas: 0, monthLabel: '', ocupacionPct: null, peakDays: [] },
    colorMap: {},
    isLoading: false,
    isError: false,
  }));
});

afterEach(() => {
  vi.useRealTimers();
});

function renderCalendar(
  overrides: Partial<React.ComponentProps<typeof AgendaMiniCalendar>> = {},
): ReturnType<typeof render> {
  return render(
    <AgendaMiniCalendar
      centroId={1}
      activeDate="2026-12-09"
      dateMode="day"
      titleId="mini-cal-title"
      onDayNavigate={vi.fn()}
      {...overrides}
    />,
    { wrapper: Wrapper },
  );
}

/** All day buttons (excludes the ‹ › month arrows). */
const dayButtons = (): HTMLElement[] =>
  screen
    .getAllByRole('button')
    .filter((b) => !['Mes anterior', 'Mes siguiente'].includes(b.getAttribute('aria-label') ?? ''));

describe('AgendaMiniCalendar — grid', () => {
  it('shows the capitalised month title', () => {
    renderCalendar();
    expect(screen.getByText('Diciembre 2026')).toHaveAttribute('id', 'mini-cal-title');
  });

  it('the table is labelled by the month title', () => {
    renderCalendar();
    expect(screen.getByRole('table', { name: 'Diciembre 2026' })).toBeInTheDocument();
  });

  it('the weekday header is Monday-first', () => {
    renderCalendar();
    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(7);
    expect(headers[0]).toHaveAttribute('abbr', 'lunes');
    expect(headers[6]).toHaveAttribute('abbr', 'domingo');
  });

  it('renders whole weeks: 35 day cells for December 2026', () => {
    renderCalendar();
    expect(dayButtons()).toHaveLength(35);
  });

  it('the first cell is the previous month’s Monday (30 nov)', () => {
    renderCalendar();
    expect(dayButtons()[0]).toHaveAccessibleName('lunes, 30 de noviembre');
  });

  it('the trailing cells belong to the next month (1–3 ene)', () => {
    renderCalendar();
    const buttons = dayButtons();
    expect(buttons[buttons.length - 3]).toHaveAccessibleName('viernes, 1 de enero');
    expect(buttons[buttons.length - 1]).toHaveAccessibleName('domingo, 3 de enero');
  });
});

describe('AgendaMiniCalendar — days with citas', () => {
  it('a day with citas announces the count (plural)', () => {
    renderCalendar();
    expect(
      screen.getByRole('button', { name: 'martes, 15 de diciembre, 3 citas' }),
    ).toBeInTheDocument();
  });

  it('a day with one cita uses the singular', () => {
    renderCalendar();
    expect(
      screen.getByRole('button', { name: 'miércoles, 16 de diciembre, 1 cita' }),
    ).toBeInTheDocument();
  });

  it('a day without citas has no count', () => {
    renderCalendar();
    expect(screen.getByRole('button', { name: 'jueves, 17 de diciembre' })).toBeInTheDocument();
  });

  it('the dot under a day with citas is decorative (aria-hidden)', () => {
    renderCalendar();
    const day = screen.getByRole('button', { name: 'martes, 15 de diciembre, 3 citas' });
    const hidden = day.querySelectorAll('[aria-hidden="true"]');
    expect(hidden).toHaveLength(1);
    const plain = screen.getByRole('button', { name: 'jueves, 17 de diciembre' });
    expect(plain.querySelectorAll('[aria-hidden="true"]')).toHaveLength(0);
  });
});

describe('AgendaMiniCalendar — interaction', () => {
  it('clicking a day calls onDayNavigate with its YYYY-MM-DD', () => {
    const onDayNavigate = vi.fn();
    renderCalendar({ onDayNavigate });
    fireEvent.click(screen.getByRole('button', { name: 'jueves, 17 de diciembre' }));
    expect(onDayNavigate).toHaveBeenCalledWith('2026-12-17');
  });

  it('clicking an adjacent-month day navigates to that date', () => {
    const onDayNavigate = vi.fn();
    renderCalendar({ onDayNavigate });
    fireEvent.click(screen.getByRole('button', { name: 'lunes, 30 de noviembre' }));
    expect(onDayNavigate).toHaveBeenCalledWith('2026-11-30');
  });

  it('› shows the next month and queries its data', () => {
    renderCalendar();
    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(screen.getByText('Enero 2027')).toBeInTheDocument();
    expect(useAdminMonthData).toHaveBeenLastCalledWith(1, 2027, 1, true);
  });

  it('‹ shows the previous month', () => {
    renderCalendar();
    fireEvent.click(screen.getByRole('button', { name: 'Mes anterior' }));
    expect(screen.getByText('Noviembre 2026')).toBeInTheDocument();
    expect(useAdminMonthData).toHaveBeenLastCalledWith(1, 2026, 11, true);
  });

  it('changing the month does not navigate the agenda', () => {
    const onDayNavigate = vi.fn();
    renderCalendar({ onDayNavigate });
    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(onDayNavigate).not.toHaveBeenCalled();
  });

  it('follows the agenda when the active date moves to another month', () => {
    const { rerender } = renderCalendar();
    rerender(
      <AgendaMiniCalendar
        centroId={1}
        activeDate="2027-02-10"
        dateMode="day"
        titleId="mini-cal-title"
        onDayNavigate={vi.fn()}
      />,
    );
    expect(screen.getByText('Febrero 2027')).toBeInTheDocument();
  });
});

describe('AgendaMiniCalendar — today / active day', () => {
  it('today carries aria-current="date"', () => {
    renderCalendar({ activeDate: '2026-12-15' });
    expect(screen.getByRole('button', { name: 'miércoles, 9 de diciembre' })).toHaveAttribute(
      'aria-current',
      'date',
    );
  });

  it('only one day is marked as today', () => {
    renderCalendar();
    expect(dayButtons().filter((b) => b.getAttribute('aria-current') === 'date')).toHaveLength(1);
  });

  it('the active date is aria-pressed="true" and the others false', () => {
    renderCalendar({ activeDate: '2026-12-15' });
    const pressed = dayButtons().filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(1);
    expect(pressed[0]).toHaveAccessibleName('martes, 15 de diciembre, 3 citas');
  });

  it('no day is marked today when showing another month', () => {
    renderCalendar();
    fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    expect(dayButtons().some((b) => b.getAttribute('aria-current') === 'date')).toBe(false);
  });
});
