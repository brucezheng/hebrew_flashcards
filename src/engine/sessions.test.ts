import { describe, expect, it } from 'vitest';
import {
  dayCounts,
  legacySessions,
  MAX_SESSION_MS,
  mergeSessions,
  missingSessions,
  monthOf,
  newSessionId,
  parseSession,
  parseSessions,
  type Session,
  type SessionLog,
} from './sessions';

const session = (id: string, day: string, kind: Session['kind'] = 'round'): Session => ({ id, day, at: Date.parse(`${day}T10:00:00Z`), kind, lessonId: 'bet' });
const log = (...sessions: Session[]): SessionLog => Object.fromEntries(sessions.map((s) => [s.id, s]));

describe('mergeSessions', () => {
  const a = log(session('a', '2026-12-01'), session('b', '2026-12-02'));
  const b = log(session('b', '2026-12-02'), session('c', '2026-12-03'));
  const c = log(session('d', '2027-01-01', 'lesson'));

  it('is the union of both logs', () => {
    expect(Object.keys(mergeSessions(a, b)).sort()).toEqual(['a', 'b', 'c']);
  });

  it('gives the same log whatever the order or grouping', () => {
    expect(mergeSessions(a, b)).toEqual(mergeSessions(b, a));
    expect(mergeSessions(mergeSessions(a, b), c)).toEqual(mergeSessions(a, mergeSessions(b, c)));
  });

  it('returns the first log itself when the second adds nothing', () => {
    expect(mergeSessions(a, a)).toBe(a);
    expect(mergeSessions(a, {})).toBe(a);
    expect(mergeSessions(a, log(session('a', '2026-12-01')))).toBe(a);
  });
});

describe('missingSessions', () => {
  it('groups what the remote lacks by month document', () => {
    const local = log(session('a', '2026-12-31'), session('b', '2027-01-01'), session('c', '2027-01-02'));
    expect(missingSessions(local, log(session('a', '2026-12-31')))).toEqual({
      '2027-01': log(session('b', '2027-01-01'), session('c', '2027-01-02')),
    });
    expect(missingSessions(local, local)).toBeNull();
  });

  it('puts a session in the month of its day', () => {
    expect(monthOf('2026-12-31')).toBe('2026-12');
  });
});

describe('parseSession', () => {
  const good = session('a1', '2026-12-16');

  it('keeps a well-formed session and its details', () => {
    expect(parseSession({ ...good, durationMs: 90_000, words: 12 })).toEqual({ ...good, durationMs: 90_000, words: 12 });
  });

  it('drops a malformed session', () => {
    expect(parseSession({ ...good, day: 'today' })).toBeNull();
    expect(parseSession({ ...good, kind: 'quiz' })).toBeNull();
    expect(parseSession({ ...good, id: 'a.b' })).toBeNull();
    expect(parseSession({ ...good, at: -1 })).toBeNull();
    expect(parseSession(null)).toBeNull();
  });

  it('drops details that do not fit, and caps a long duration', () => {
    expect(parseSession({ ...good, words: 'many', durationMs: Number.NaN })).toEqual(good);
    expect(parseSession({ ...good, durationMs: 10 * MAX_SESSION_MS })?.durationMs).toBe(MAX_SESSION_MS);
  });

  it('keeps the rest of a log when some of it is malformed', () => {
    expect(parseSessions({ a1: good, b: { id: 'b' }, c: 'junk', wrong: good })).toEqual({ a1: good });
    expect(parseSessions('junk')).toEqual({});
  });
});

describe('dayCounts', () => {
  it('counts lessons and rounds by day', () => {
    expect(dayCounts(log(session('a', '2026-12-01', 'lesson'), session('b', '2026-12-01'), session('c', '2026-12-01'), session('d', '2026-12-02')))).toEqual({
      '2026-12-01': { lessons: 1, rounds: 2 },
      '2026-12-02': { lessons: 0, rounds: 1 },
    });
  });
});

describe('legacySessions', () => {
  it('turns each day of an old streak into a session', () => {
    const sessions = legacySessions({ start: '2026-12-30', last: '2027-01-01' });
    expect(Object.values(sessions).map((s) => s.day)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
    expect(Object.values(sessions).every((s) => parseSession(s) !== null)).toBe(true);
  });

  it('gives the same sessions every time, so two devices converting the same record agree', () => {
    const s = { start: '2026-12-01', last: '2026-12-03' };
    expect(legacySessions(s)).toEqual(legacySessions(s));
    expect(legacySessions(null)).toEqual({});
  });
});

describe('newSessionId', () => {
  it('makes ids that parse and differ', () => {
    const ids = new Set(Array.from({ length: 50 }, newSessionId));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(parseSession({ ...session(id, '2026-12-16') })).not.toBeNull();
  });
});
