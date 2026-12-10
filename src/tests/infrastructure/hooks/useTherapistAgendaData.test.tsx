/**
 * useTherapistAgendaData.test.tsx
 *
 * Therapist day agenda hook: today's enriched citas (+ therapistCount / sala)
 * and, since the Fase 2 redesign, the therapist's own horarios with a
 * `horariosLoaded` flag. The horarios read shares the Dashboard's masajista
 * cache entry `['dashboard', 'horarios', 'terapeuta', id]`.
 *
 * Mock strategy: both adapters mocked as real classes (module-level singletons
 * in the hook); the REAL AgendaEnrichmentService runs.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mockFetchTherapistDayCitas = vi.fn();
const mockFindByUsuario = vi.fn();

vi.mock('@infra/adapters/SupabaseAgendaAdapter', () => ({
  SupabaseAgendaAdapter: class {
    fetchTherapistDayCitas(...a: unknown[]): unknown {
      return mockFetchTherapistDayCitas(...a);
    }
  },
}));
vi.mock('@infra/adapters/SupabaseHorarioAdapter', () => ({
  SupabaseHorarioAdapter: class {
    findByUsuario(...a: unknown[]): unknown {
      return mockFindByUsuario(...a);
    }
  },
}));

import { useTherapistAgendaData } from '@infra/hooks/useTherapistAgendaData';
import type { IAgendaRawCita } from '@domain/models/agenda.models';
import type { IHorarioTrabajo } from '@domain/models';

function createClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function createWrapper(qc: QueryClient = createClient()) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

function makeRawCita(overrides: Partial<IAgendaRawCita> = {}): IAgendaRawCita {
  return {
    id: 1,
    therapistId: 5,
    startIso: '2026-05-18T10:00:00',
    endIso: '2026-05-18T11:00:00',
    durationMin: 60,
    clientName: 'Cliente',
    serviceName: 'Masaje',
    sala: 'Sala 1',
    salaId: 1,
    centroId: 1,
    centroName: 'Centro Test',
    estado: 'confirmada',
    precio: 5000,
    ...overrides,
  };
}

const HORARIO: IHorarioTrabajo = {
  id: 1,
  usuarioId: 5,
  centroId: 1,
  tipo: 'recurrente',
  diaSemana: 1,
  fecha: null,
  horaInicio: '10:00',
  horaFin: '19:00',
  activo: true,
};

const DATE = '2026-05-18';

beforeEach(() => {
  vi.clearAllMocks();
  mockFindByUsuario.mockResolvedValue([HORARIO]);
});

describe('useTherapistAgendaData — userId=null guard', () => {
  it('returns empty appointments and therapistCount=0 without fetching', () => {
    const { result } = renderHook(() => useTherapistAgendaData(null, DATE), {
      wrapper: createWrapper(),
    });
    expect(result.current.appointments).toEqual([]);
    expect(result.current.therapistCount).toBe(0);
    expect(result.current.sala).toBe('—');
    expect(mockFetchTherapistDayCitas).not.toHaveBeenCalled();
  });

  it('returns no horarios, not loaded, without reading them', () => {
    const { result } = renderHook(() => useTherapistAgendaData(null, DATE), {
      wrapper: createWrapper(),
    });
    expect(result.current.horarios).toEqual([]);
    expect(result.current.horariosLoaded).toBe(false);
    expect(mockFindByUsuario).not.toHaveBeenCalled();
  });
});

describe('useTherapistAgendaData — successful load', () => {
  it('therapistCount equals the real cita count (matches stats.citasTotal)', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([
      makeRawCita({ id: 1, serviceName: 'Masaje' }),
      makeRawCita({ id: 2, serviceName: 'Reflexología' }),
      makeRawCita({ id: 3, serviceName: 'Libranza' }), // not a real cita
    ]);
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.therapistCount).toBe(2);
    expect(result.current.therapistCount).toBe(result.current.stats.citasTotal);
  });

  it('passes the therapist userId and the local-midnight date to the adapter', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([]);
    renderHook(() => useTherapistAgendaData(5, DATE), { wrapper: createWrapper() });
    await waitFor(() => {
      expect(mockFetchTherapistDayCitas).toHaveBeenCalled();
    });
    const [userId, date] = mockFetchTherapistDayCitas.mock.calls[0] as [number, Date];
    expect(userId).toBe(5);
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 4, 18, 0,
    ]);
  });

  it('derives the sala from the earliest cita', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([
      makeRawCita({ id: 1, startIso: '2026-05-18T12:00:00', sala: 'Sala Tarde' }),
      makeRawCita({ id: 2, startIso: '2026-05-18T09:00:00', sala: 'Sala Mañana' }),
    ]);
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(result.current.sala).toBe('Sala Mañana');
  });

  it('returns the enriched appointments', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([makeRawCita({ id: 7, clientName: 'Nuria' })]);
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.appointments).toHaveLength(1);
    });
    expect(result.current.appointments[0]).toMatchObject({
      id: 7,
      clientName: 'Nuria',
      startTime: '10:00',
      endTime: '11:00',
    });
  });
});

describe('useTherapistAgendaData — horarios', () => {
  it('returns the therapist’s horarios once loaded', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([]);
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.horariosLoaded).toBe(true);
    });
    expect(result.current.horarios).toEqual([HORARIO]);
    expect(mockFindByUsuario).toHaveBeenCalledWith(5);
  });

  it('is not loaded before the horarios resolve', () => {
    mockFetchTherapistDayCitas.mockResolvedValue([]);
    mockFindByUsuario.mockReturnValue(new Promise(() => undefined));
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });
    expect(result.current.horariosLoaded).toBe(false);
    expect(result.current.horarios).toEqual([]);
  });

  it('a failed horarios read leaves them unknown without failing the agenda', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([makeRawCita()]);
    mockFindByUsuario.mockRejectedValue(new Error('rls'));
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.appointments).toHaveLength(1);
    });
    await waitFor(() => {
      expect(mockFindByUsuario).toHaveBeenCalled();
    });
    expect(result.current.horariosLoaded).toBe(false);
    expect(result.current.horarios).toEqual([]);
    expect(result.current.isError).toBe(false);
  });

  it('an empty schedule is loaded (known «no schedule»), not unknown', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([]);
    mockFindByUsuario.mockResolvedValue([]);
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.horariosLoaded).toBe(true);
    });
    expect(result.current.horarios).toEqual([]);
  });

  it('reuses the Dashboard masajista cache entry (no extra read)', async () => {
    mockFetchTherapistDayCitas.mockResolvedValue([]);
    const qc = createClient();
    qc.setQueryData(['dashboard', 'horarios', 'terapeuta', 5], [HORARIO]);
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(qc),
    });
    expect(result.current.horariosLoaded).toBe(true);
    expect(result.current.horarios).toEqual([HORARIO]);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });
    expect(mockFindByUsuario).not.toHaveBeenCalled();
  });
});

describe('useTherapistAgendaData — error state', () => {
  it('isError=true and therapistCount falls back to 0 when the fetch rejects', async () => {
    mockFetchTherapistDayCitas.mockRejectedValue(new Error('network'));
    const { result } = renderHook(() => useTherapistAgendaData(5, DATE), {
      wrapper: createWrapper(),
    });
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(result.current.therapistCount).toBe(0);
    expect(result.current.appointments).toEqual([]);
  });
});
