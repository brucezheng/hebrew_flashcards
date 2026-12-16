import { describe, expect, it } from 'vitest';
import type { CardState } from './srs';
import { DEFAULT_SETTINGS, type SavedState } from './storage';
import { localChanges, mergeRemote, parseRemote, sessionChanges } from './sync';

const card = (box: number, updatedAt?: number): CardState => ({ box, due: 0, reps: box, lapses: 0, updatedAt });
const state = (progress: SavedState['progress'], settingsUpdatedAt = 0, lessons: SavedState['lessons'] = {}): SavedState => ({
  progress,
  lessons,
  practice: {},
  onboarding: null,
  settings: { ...DEFAULT_SETTINGS },
  settingsUpdatedAt,
  sessions: {},
});

describe('session sync', () => {
  const s = (id: string, day: string) => ({ id, day, at: Date.parse(`${day}T10:00:00Z`), kind: 'round' as const, lessonId: 'bet' });
  const local = { ...state({}), sessions: { a: s('a', '2026-12-01') } };

  it('adds remote sessions to the local log, and keeps local state when there are none new', () => {
    expect(Object.keys(mergeRemote(local, { progress: {}, sessions: { b: s('b', '2026-12-02') } }).sessions).sort()).toEqual(['a', 'b']);
    expect(mergeRemote(local, { progress: {}, sessions: { a: s('a', '2026-12-01') } })).toBe(local);
  });

  it('turns an old remote streak into sessions, once', () => {
    const merged = mergeRemote(local, { progress: {}, streak: { start: '2026-11-30', last: '2026-12-01' } });
    expect(Object.keys(merged.sessions).sort()).toEqual(['a', 'legacy-2026-11-30', 'legacy-2026-12-01']);
    expect(mergeRemote(merged, { progress: {}, streak: { start: '2026-11-30', last: '2026-12-01' } })).toBe(merged);
  });

  it('pushes sessions the remote log lacks by month, and nothing before the remote log has loaded', () => {
    expect(sessionChanges(local, { progress: {}, sessions: {} })).toEqual({ '2026-12': local.sessions });
    expect(sessionChanges(local, { progress: {}, sessions: { ...local.sessions } })).toBeNull();
    expect(sessionChanges(local, { progress: {} })).toBeNull();
  });

  it('never writes the old streak field', () => {
    expect(localChanges(local, { progress: {} })).toBeNull();
  });

  it('drops a malformed old streak', () => {
    const run = { start: '2026-12-01', last: '2026-12-03' };
    expect(parseRemote({ streak: run }).streak).toEqual(run);
    expect(parseRemote({ streak: { start: 'yesterday', last: '2026-12-03' } }).streak).toBeUndefined();
    expect(parseRemote({ streak: { start: '2026-12-05', last: '2026-12-03' } }).streak).toBeUndefined();
  });
});

describe('mergeRemote', () => {
  it('takes remote cards that are newer or missing locally, keeps newer local ones', () => {
    const local = state({ a: card(1, 100), b: card(3, 300) });
    const merged = mergeRemote(local, { progress: { a: card(2, 200), b: card(1, 50), c: card(4, 10) } });
    expect(merged.progress).toEqual({ a: card(2, 200), b: card(3, 300), c: card(4, 10) });
  });

  it('returns the same object when nothing remote is newer', () => {
    const local = state({ a: card(2, 200) });
    expect(mergeRemote(local, { progress: { a: card(1, 100) } })).toBe(local);
    expect(mergeRemote(local, { progress: { a: card(2, 200) } })).toBe(local);
  });

  it('settings: newer side wins', () => {
    const local = state({}, 100);
    const remoteSettings = { ...DEFAULT_SETTINGS, newPerSession: 25 };
    expect(mergeRemote(local, { progress: {}, settings: remoteSettings, settingsUpdatedAt: 200 }).settings.newPerSession).toBe(25);
    expect(mergeRemote(local, { progress: {}, settings: remoteSettings, settingsUpdatedAt: 50 })).toBe(local);
  });

  it('cards from before timestamps existed count as oldest', () => {
    const local = state({ a: card(3) });
    expect(mergeRemote(local, { progress: { a: card(1, 1) } }).progress.a.box).toBe(1);
  });
});

describe('localChanges', () => {
  it('lists only cards the remote lacks or has older', () => {
    const local = state({ a: card(1, 100), b: card(2, 200), c: card(3, 300) });
    const diff = localChanges(local, { progress: { a: card(1, 100), b: card(5, 500) } });
    expect(diff).toEqual({ progress: { c: card(3, 300) } });
  });

  it('includes settings when newer, and returns null when in sync', () => {
    const local = state({ a: card(1, 100) }, 400);
    expect(localChanges(local, { progress: { a: card(1, 100) }, settingsUpdatedAt: 300 })).toEqual({
      progress: {},
      settings: local.settings,
      settingsUpdatedAt: 400,
    });
    expect(localChanges(local, { progress: { a: card(1, 100) }, settingsUpdatedAt: 400 })).toBeNull();
  });

  it('two devices converge after exchanging changes', () => {
    let phone = state({ a: card(1, 100), b: card(2, 210) });
    let laptop = state({ a: card(3, 300), b: card(1, 110), c: card(1, 120) });
    const cloud = { progress: {} };
    for (const device of [phone, laptop, phone]) Object.assign(cloud.progress, localChanges(device, cloud)?.progress);
    phone = mergeRemote(phone, cloud);
    laptop = mergeRemote(laptop, cloud);
    expect(phone.progress).toEqual(laptop.progress);
    expect(phone.progress).toEqual({ a: card(3, 300), b: card(2, 210), c: card(1, 120) });
  });
});

describe('lessons', () => {
  const done = (completedAt: number) => ({ completedAt });

  it('a lesson finished on either device counts as finished on both', () => {
    let phone = state({}, 0, { 'alphabet-1': done(100) });
    let laptop = state({}, 0, { 'alphabet-2': done(200) });
    const cloud: { progress: SavedState['progress']; lessons?: SavedState['lessons'] } = { progress: {} };
    for (const device of [phone, laptop]) cloud.lessons = { ...cloud.lessons, ...localChanges(device, cloud)?.lessons };
    phone = mergeRemote(phone, cloud);
    laptop = mergeRemote(laptop, cloud);
    expect(phone.lessons).toEqual({ 'alphabet-1': done(100), 'alphabet-2': done(200) });
    expect(laptop.lessons).toEqual(phone.lessons);
  });

  it('keeps the first finish when both devices finished the same lesson', () => {
    const local = state({}, 0, { 'alphabet-1': done(100) });
    expect(mergeRemote(local, { progress: {}, lessons: { 'alphabet-1': done(500) } })).toBe(local);
    expect(localChanges(local, { progress: {}, lessons: { 'alphabet-1': done(500) } })).toBeNull();
  });

  it('documents written before lessons existed merge cleanly', () => {
    const local = state({ a: card(1, 100) }, 0, { 'alphabet-1': done(100) });
    expect(mergeRemote(local, { progress: { a: card(1, 100) } })).toBe(local);
    expect(localChanges(local, { progress: { a: card(1, 100) } })).toEqual({
      progress: {},
      lessons: { 'alphabet-1': done(100) },
    });
  });
});

describe('practice rounds', () => {
  const rounds = (n: number, updatedAt: number, missed: string[] = []) => ({ rounds: n, missed, updatedAt });
  const practicing = (record: ReturnType<typeof rounds>): SavedState => ({ ...state({}), practice: { transliteration: record } });

  it('the newer record wins, in either direction', () => {
    const local = practicing(rounds(2, 200, ['טוב']));
    const remote = { progress: {}, practice: { transliteration: rounds(3, 300) } };
    expect(mergeRemote(local, remote).practice).toEqual({ transliteration: rounds(3, 300) });
    expect(localChanges(local, remote)).toBeNull();

    const older = { progress: {}, practice: { transliteration: rounds(1, 100, ['ארץ']) } };
    expect(mergeRemote(local, older)).toBe(local);
    expect(localChanges(local, older)).toEqual({ progress: {}, practice: { transliteration: rounds(2, 200, ['טוב']) } });
  });

  it('is read from the cloud only when well formed', () => {
    expect(
      parseRemote({
        progress: {},
        practice: { a: rounds(1, 5, ['טוב']), b: { rounds: 1, updatedAt: 5, missed: [3] }, c: { rounds: '2' }, d: null },
      }).practice,
    ).toEqual({ a: rounds(1, 5, ['טוב']) });
  });

  it('keeps reading totals with their record, dropping malformed ones but not the record', () => {
    const reading = { words: 20, letters: 70, best: [40, 30] };
    const parsed = parseRemote({
      progress: {},
      practice: { a: { ...rounds(2, 5), reading }, b: { ...rounds(1, 5), reading: { words: 'many' } } },
    }).practice;
    expect(parsed).toEqual({ a: { ...rounds(2, 5), reading }, b: rounds(1, 5) });
    // The newer record brings its totals with it.
    const local = practicing(rounds(1, 100));
    expect(mergeRemote(local, { progress: {}, practice: { transliteration: { ...rounds(2, 200), reading } } }).practice.transliteration.reading).toEqual(reading);
  });
});

describe('onboarding', () => {
  const onboarded = (version: number, local = state({})): SavedState => ({ ...local, onboarding: { version, at: version * 100 } });

  it('the higher version wins, in either direction', () => {
    expect(mergeRemote(state({}), { progress: {}, onboarding: { version: 1, at: 5 } }).onboarding).toEqual({ version: 1, at: 5 });
    const local = onboarded(2);
    expect(mergeRemote(local, { progress: {}, onboarding: { version: 1, at: 5 } })).toBe(local);
    expect(localChanges(local, { progress: {}, onboarding: { version: 1, at: 5 } })).toEqual({
      progress: {},
      onboarding: { version: 2, at: 200 },
    });
    expect(localChanges(onboarded(1), { progress: {}, onboarding: { version: 1, at: 5 } })).toBeNull();
  });

  it('is read from the cloud only when well formed', () => {
    expect(parseRemote({ progress: {}, onboarding: { version: 1, at: 2 } }).onboarding).toEqual({ version: 1, at: 2 });
    expect(parseRemote({ progress: {}, onboarding: { version: 'x' } }).onboarding).toBeUndefined();
  });
});

describe('parseRemote', () => {
  it('drops malformed entries and missing documents', () => {
    expect(parseRemote(undefined)).toEqual({ progress: {} });
    expect(parseRemote({ progress: { a: card(1, 1), b: { box: 'x' }, c: null } })).toEqual({ progress: { a: card(1, 1) } });
    expect(parseRemote({ progress: {}, lessons: { x: { completedAt: 5 }, y: { completedAt: 'soon' }, z: null } })).toEqual({
      progress: {},
      lessons: { x: { completedAt: 5 } },
    });
  });
});
