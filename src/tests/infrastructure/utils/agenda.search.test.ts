/**
 * agenda.search.test.ts — pure helpers of the studio agenda text search.
 *
 * normalizeSearchText: lower-case + strip diacritics + trim.
 * matchesAgendaSearch: empty query = everything; otherwise a substring match on
 * client, service, therapist (looked up by id) or room, accent/case-insensitive.
 */

import { describe, it, expect } from 'vitest';
import type { IAgendaAppointment } from '@domain/models/agenda.models';
import type { TUserId } from '@domain/types';
import { matchesAgendaSearch, normalizeSearchText } from '@infra/utils/agenda.search';
import { MOCK_APPOINTMENTS_ADMIN } from '../../fixtures/agenda.fixtures';

// id 102: therapist 1 (Naree Anongphan) · Lucía Reyes · Reflexología + Espalda · Sala Loto
// Non-null: id 102 is a fixed entry of the shared fixture (asserted by every test below).
const BASE: IAgendaAppointment = MOCK_APPOINTMENTS_ADMIN.find((a) => a.id === 102)!;

const NAMES: ReadonlyMap<TUserId, string> = new Map([
  [1, 'Naree Anongphan'],
  [2, 'Som Ongkham'],
]);

const matches = (query: string, appt: IAgendaAppointment = BASE): boolean =>
  matchesAgendaSearch(appt, normalizeSearchText(query), NAMES);

describe('normalizeSearchText', () => {
  it('lower-cases', () => {
    expect(normalizeSearchText('LUCÍA')).toBe('lucia');
  });

  it('strips diacritics («Jazmín» → «jazmin», «Iruña» → «iruna»)', () => {
    expect(normalizeSearchText('Jazmín')).toBe('jazmin');
    expect(normalizeSearchText('Iruña')).toBe('iruna');
    expect(normalizeSearchText('Yagüe')).toBe('yague');
  });

  it('trims surrounding whitespace', () => {
    expect(normalizeSearchText('  loto  ')).toBe('loto');
  });

  it('returns an empty string for a blank query', () => {
    expect(normalizeSearchText('   ')).toBe('');
  });
});

describe('matchesAgendaSearch', () => {
  it('an empty query matches every cita', () => {
    expect(matchesAgendaSearch(BASE, '', NAMES)).toBe(true);
    expect(matches('   ')).toBe(true);
  });

  it('matches the client name', () => {
    expect(matches('reyes')).toBe(true);
  });

  it('matches the service name', () => {
    expect(matches('reflexo')).toBe(true);
  });

  it('matches the therapist name looked up by therapistId', () => {
    expect(matches('naree')).toBe(true);
    expect(matches('anongphan')).toBe(true);
  });

  it('does not match another therapist', () => {
    expect(matches('ongkham')).toBe(false);
  });

  it('matches the room (sala) name', () => {
    expect(matches('loto')).toBe(true);
  });

  it('is case-insensitive', () => {
    expect(matches('LUCÍA REYES')).toBe(true);
  });

  it('is accent-insensitive in both directions', () => {
    expect(matches('lucia')).toBe(true);
    const plain = { ...BASE, clientName: 'Lucia Reyes' };
    expect(matches('Lucía', plain)).toBe(true);
  });

  it('returns false when no field contains the query', () => {
    expect(matches('xyz-no-existe')).toBe(false);
  });

  it('ignores a null client (unassigned cita) without throwing', () => {
    const noClient = { ...BASE, clientName: null };
    expect(matches('reyes', noClient)).toBe(false);
    expect(matches('loto', noClient)).toBe(true);
  });

  it('an unassigned cita (therapistId null) never matches by therapist name', () => {
    const unassigned = { ...BASE, therapistId: null };
    expect(matches('naree', unassigned)).toBe(false);
  });

  it('a therapist id missing from the lookup does not match by therapist', () => {
    const unknown = { ...BASE, therapistId: 99 };
    expect(matches('naree', unknown)).toBe(false);
  });

  it('an empty sala does not match an arbitrary query', () => {
    const noSala = { ...BASE, sala: '' };
    expect(matches('loto', noSala)).toBe(false);
  });
});
