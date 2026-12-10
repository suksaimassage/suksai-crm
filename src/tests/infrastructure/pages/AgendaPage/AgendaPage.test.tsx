/**
 * AgendaPage.test.tsx
 *
 * Route-level component of the agenda (Fase 2 — rediseño). The Administración /
 * Terapeuta selector is GONE: the view is decided by role only.
 *   - superadmin or recepcionista (even if also masajista) → AdminAgendaView
 *   - masajista only (or no studio role / no user)        → TherapistAgendaView
 *
 * Both views are stubbed — they have their own suites (AdminAgendaView*.test,
 * TherapistAgendaView.test). This file only proves the role routing.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';

vi.mock('@app/stores/useUserStore', () => ({
  useUserStore: vi.fn(),
}));

vi.mock('@infra/pages/AgendaPage/views/AdminAgendaView', () => ({
  AdminAgendaView: () => <div data-testid="admin-agenda-view" />,
}));

vi.mock('@infra/pages/AgendaPage/views/TherapistAgendaView', () => ({
  TherapistAgendaView: () => <div data-testid="therapist-agenda-view" />,
}));

import { useUserStore } from '@app/stores/useUserStore';
import { AgendaPage } from '@infra/pages/AgendaPage/AgendaPage';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
);

function mockUserWithRoles(roles: string[]): void {
  vi.mocked(useUserStore).mockImplementation((selector) =>
    selector({ user: { roles, nombre: 'Test', id: 1 } } as unknown as Parameters<
      typeof selector
    >[0]),
  );
}

function mockNoUser(): void {
  vi.mocked(useUserStore).mockImplementation((selector) =>
    selector({ user: null } as unknown as Parameters<typeof selector>[0]),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AgendaPage — vista por rol (sin selector)', () => {
  it.each<[string, string[]]>([
    ['superadmin', ['superadmin']],
    ['recepcionista', ['recepcionista']],
    ['superadmin + masajista', ['superadmin', 'masajista']],
    ['recepcionista + masajista', ['recepcionista', 'masajista']],
  ])('%s → studio agenda (AdminAgendaView)', (_label, roles) => {
    mockUserWithRoles(roles);
    render(<AgendaPage />, { wrapper: Wrapper });
    expect(screen.getByTestId('admin-agenda-view')).toBeInTheDocument();
    expect(screen.queryByTestId('therapist-agenda-view')).not.toBeInTheDocument();
  });

  it('masajista only → own agenda (TherapistAgendaView)', () => {
    mockUserWithRoles(['masajista']);
    render(<AgendaPage />, { wrapper: Wrapper });
    expect(screen.getByTestId('therapist-agenda-view')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-agenda-view')).not.toBeInTheDocument();
  });

  it('a user with no roles falls back to TherapistAgendaView', () => {
    mockUserWithRoles([]);
    render(<AgendaPage />, { wrapper: Wrapper });
    expect(screen.getByTestId('therapist-agenda-view')).toBeInTheDocument();
  });

  it('a null user falls back to TherapistAgendaView', () => {
    mockNoUser();
    render(<AgendaPage />, { wrapper: Wrapper });
    expect(screen.getByTestId('therapist-agenda-view')).toBeInTheDocument();
  });

  it('a stale non-canonical role (propietario) is not a studio role', () => {
    mockUserWithRoles(['propietario']);
    render(<AgendaPage />, { wrapper: Wrapper });
    expect(screen.getByTestId('therapist-agenda-view')).toBeInTheDocument();
  });

  it('renders no Administración / Terapeuta toggle', () => {
    mockUserWithRoles(['recepcionista', 'masajista']);
    render(<AgendaPage />, { wrapper: Wrapper });
    expect(screen.queryByText('Administración')).not.toBeInTheDocument();
    expect(screen.queryByText('Terapeuta')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });
});
