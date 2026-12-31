import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, EMPTY_VOCAB, type SavedState } from './storage';
import { localChanges, mergeRemote, parseRemote, sessionChanges } from './sync';

const state = (settingsUpdatedAt = 0, lessons: SavedState['lessons'] = {}): SavedState => ({
  lessons,
  practice: {},
  reader: {},
  onboarding: null,
  settings: { ...DEFAULT_SETTINGS },
  settingsUpdatedAt,
  sessions: {},
  vocab: EMPTY_VOCAB,
});

describe('session sync', () => {
  const s = (id: string, day: string) => ({ id, day, at: Date.parse(`${day}T10:00:00Z`), kind: 'round' as const, lessonId: 'bet' });
  const local = { ...state(), sessions: { a: s('a', '2026-12-01') } };

  it('adds remote sessions to the local log, and keeps local state when there are none new', () => {
    expect(Object.keys(mergeRemote(local, { sessions: { b: s('b', '2026-12-02') } }).sessions).sort()).toEqual(['a', 'b']);
    expect(mergeRemote(local, { sessions: { a: s('a', '2026-12-01') } })).toBe(local);
  });

  it('turns an old remote streak into sessions, once', () => {
    const merged = mergeRemote(local, { streak: { start: '2026-11-30', last: '2026-12-01' } });
    expect(Object.keys(merged.sessions).sort()).toEqual(['a', 'legacy-2026-11-30', 'legacy-2026-12-01']);
    expect(mergeRemote(merged, { streak: { start: '2026-11-30', last: '2026-12-01' } })).toBe(merged);
  });

  it('pushes sessions the remote log lacks by month, and nothing before the remote log has loaded', () => {
    expect(sessionChanges(local, { sessions: {} })).toEqual({ '2026-12': local.sessions });
    expect(sessionChanges(local, { sessions: { ...local.sessions } })).toBeNull();
    expect(sessionChanges(local, {})).toBeNull();
  });

  it('never writes the old streak field', () => {
    expect(localChanges(local, {})).toBeNull();
  });

  it('drops a malformed old streak', () => {
    const run = { start: '2026-12-01', last: '2026-12-03' };
    expect(parseRemote({ streak: run }).streak).toEqual(run);
    expect(parseRemote({ streak: { start: 'yesterday', last: '2026-12-03' } }).streak).toBeUndefined();
    expect(parseRemote({ streak: { start: '2026-12-05', last: '2026-12-03' } }).streak).toBeUndefined();
  });
});

describe('mergeRemote', () => {
  it('returns the same object when nothing remote is newer', () => {
    const local = state(100);
    expect(mergeRemote(local, {})).toBe(local);
    expect(mergeRemote(local, { settings: { ...DEFAULT_SETTINGS }, settingsUpdatedAt: 100 })).toBe(local);
  });

  it('settings: newer side wins', () => {
    const local = state(100);
    const remoteSettings = { ...DEFAULT_SETTINGS, speechRate: 1 };
    expect(mergeRemote(local, { settings: remoteSettings, settingsUpdatedAt: 200 }).settings.speechRate).toBe(1);
    expect(mergeRemote(local, { settings: remoteSettings, settingsUpdatedAt: 50 })).toBe(local);
  });

  it('ignores the card schedule kept by documents from before the flashcard decks were removed', () => {
    const local = state();
    const old = parseRemote({ progress: { a: { box: 1, due: 0, reps: 1, lapses: 0, updatedAt: 5 } } });
    expect(old).toEqual({});
    expect(mergeRemote(local, old)).toBe(local);
  });
});

describe('localChanges', () => {
  it('includes settings when newer, and returns null when in sync', () => {
    const local = state(400);
    expect(localChanges(local, { settingsUpdatedAt: 300 })).toEqual({
      settings: local.settings,
      settingsUpdatedAt: 400,
    });
    expect(localChanges(local, { settingsUpdatedAt: 400 })).toBeNull();
  });
});

describe('lessons', () => {
  const done = (completedAt: number) => ({ completedAt });

  it('a lesson finished on either device counts as finished on both', () => {
    let phone = state(0, { 'alphabet-1': done(100) });
    let laptop = state(0, { 'alphabet-2': done(200) });
    const cloud: { lessons?: SavedState['lessons'] } = {};
    for (const device of [phone, laptop]) cloud.lessons = { ...cloud.lessons, ...localChanges(device, cloud)?.lessons };
    phone = mergeRemote(phone, cloud);
    laptop = mergeRemote(laptop, cloud);
    expect(phone.lessons).toEqual({ 'alphabet-1': done(100), 'alphabet-2': done(200) });
    expect(laptop.lessons).toEqual(phone.lessons);
  });

  it('keeps the first finish when both devices finished the same lesson', () => {
    const local = state(0, { 'alphabet-1': done(100) });
    expect(mergeRemote(local, { lessons: { 'alphabet-1': done(500) } })).toBe(local);
    expect(localChanges(local, { lessons: { 'alphabet-1': done(500) } })).toBeNull();
  });

  it('documents written before lessons existed merge cleanly', () => {
    const local = state(0, { 'alphabet-1': done(100) });
    expect(mergeRemote(local, {})).toBe(local);
    expect(localChanges(local, {})).toEqual({ lessons: { 'alphabet-1': done(100) } });
  });
});

describe('practice rounds', () => {
  const rounds = (n: number, updatedAt: number, missed: string[] = []) => ({ rounds: n, missed, updatedAt });
  const practicing = (record: ReturnType<typeof rounds>): SavedState => ({ ...state(), practice: { transliteration: record } });

  it('the newer record wins, in either direction', () => {
    const local = practicing(rounds(2, 200, ['טוב']));
    const remote = { practice: { transliteration: rounds(3, 300) } };
    expect(mergeRemote(local, remote).practice).toEqual({ transliteration: rounds(3, 300) });
    expect(localChanges(local, remote)).toBeNull();

    const older = { practice: { transliteration: rounds(1, 100, ['ארץ']) } };
    expect(mergeRemote(local, older)).toBe(local);
    expect(localChanges(local, older)).toEqual({ practice: { transliteration: rounds(2, 200, ['טוב']) } });
  });

  it('is read from the cloud only when well formed', () => {
    expect(
      parseRemote({
        practice: { a: rounds(1, 5, ['טוב']), b: { rounds: 1, updatedAt: 5, missed: [3] }, c: { rounds: '2' }, d: null },
      }).practice,
    ).toEqual({ a: rounds(1, 5, ['טוב']) });
  });

  it('keeps reading totals with their record, dropping malformed ones but not the record', () => {
    const reading = { words: 20, letters: 70, best: [40, 30] };
    const parsed = parseRemote({
      practice: { a: { ...rounds(2, 5), reading }, b: { ...rounds(1, 5), reading: { words: 'many' } } },
    }).practice;
    expect(parsed).toEqual({ a: { ...rounds(2, 5), reading }, b: rounds(1, 5) });
    // The newer record brings its totals with it.
    const local = practicing(rounds(1, 100));
    expect(mergeRemote(local, { practice: { transliteration: { ...rounds(2, 200), reading } } }).practice.transliteration.reading).toEqual(reading);
  });
});

describe('onboarding', () => {
  const onboarded = (version: number, local = state()): SavedState => ({ ...local, onboarding: { version, at: version * 100 } });

  it('the higher version wins, in either direction', () => {
    expect(mergeRemote(state(), { onboarding: { version: 1, at: 5 } }).onboarding).toEqual({ version: 1, at: 5 });
    const local = onboarded(2);
    expect(mergeRemote(local, { onboarding: { version: 1, at: 5 } })).toBe(local);
    expect(localChanges(local, { onboarding: { version: 1, at: 5 } })).toEqual({
      onboarding: { version: 2, at: 200 },
    });
    expect(localChanges(onboarded(1), { onboarding: { version: 1, at: 5 } })).toBeNull();
  });

  it('is read from the cloud only when well formed', () => {
    expect(parseRemote({ onboarding: { version: 1, at: 2 } }).onboarding).toEqual({ version: 1, at: 2 });
    expect(parseRemote({ onboarding: { version: 'x' } }).onboarding).toBeUndefined();
  });
});

describe('parseRemote', () => {
  it('drops malformed entries and missing documents', () => {
    expect(parseRemote(undefined)).toEqual({});
    expect(parseRemote({ lessons: { x: { completedAt: 5 }, y: { completedAt: 'soon' }, z: null } })).toEqual({
      lessons: { x: { completedAt: 5 } },
    });
  });
});

describe('vocab', () => {
  const card = (updatedAt: number, box = 1) => ({ box, due: updatedAt + 86_400_000, reps: box, lapses: 0, updatedAt });
  const withVocab = (vocab: Partial<SavedState['vocab']>): SavedState => ({ ...state(), vocab: { ...EMPTY_VOCAB, ...vocab } });

  it("a word learned again on a device that hadn't synced keeps its reviews", () => {
    const local = withVocab({ words: { elohim: card(20, 1) } });
    const remote = { vocab: { words: { elohim: card(10, 6) } } };
    expect(mergeRemote(local, remote).vocab.words.elohim).toEqual(card(10, 6));
    expect(localChanges(local, remote)).toBeNull();
  });

  it('the newer of two records reviewed as often wins, in either direction', () => {
    const local = withVocab({ words: { elohim: card(10, 2), or: card(5, 3) } });
    const remote = { vocab: { words: { elohim: card(8, 2), or: card(9, 3) } } };
    expect(mergeRemote(local, remote).vocab.words).toEqual({ elohim: card(10, 2), or: card(9, 3) });
    expect(localChanges(local, remote)).toEqual({ vocab: { words: { elohim: card(10, 2) } } });
  });

  it('a word collected or a verse day done on either device counts on both', () => {
    const local = withVocab({ collected: { elohim: { at: 1 } }, verseDays: { 1: { at: 1, on: '2026-12-01' } } });
    const remote = { vocab: { collected: { tov: { at: 2 } }, verseDays: { 1: { at: 5, on: '2026-12-03' }, 2: { at: 6, on: '2026-12-04' } } } };
    const merged = mergeRemote(local, remote);
    expect(merged.vocab.collected).toEqual({ elohim: { at: 1 }, tov: { at: 2 } });
    // The first finish of a day is kept.
    expect(merged.vocab.verseDays).toEqual({ 1: { at: 1, on: '2026-12-01' }, 2: { at: 6, on: '2026-12-04' } });
    expect(localChanges(local, remote)).toEqual({ vocab: { collected: { elohim: { at: 1 } }, verseDays: { 1: { at: 1, on: '2026-12-01' } } } });
    // The other way round, the device with the later finish takes the first.
    expect(mergeRemote(withVocab(remote.vocab), { vocab: local.vocab }).vocab).toEqual(merged.vocab);
    expect(localChanges(merged, { vocab: { ...merged.vocab } })).toBeNull();
    expect(mergeRemote(merged, remote)).toBe(merged);
  });

  it('documents written before vocab was synced merge cleanly', () => {
    const local = withVocab({ collected: { elohim: { at: 1 } } });
    expect(mergeRemote(local, parseRemote({ lessons: {} }))).toBe(local);
    expect(localChanges(local, parseRemote({ lessons: {} }))).toEqual({ vocab: { collected: { elohim: { at: 1 } } } });
  });

  it('is read from the cloud only when well formed', () => {
    const remote = parseRemote({ vocab: { words: { elohim: card(1), or: { box: 'x' } }, collected: { tov: { at: 'x' } }, verseDays: { one: { at: 1, on: '2026-12-01' }, 3: { at: 1, on: '2026-12-01' } } } });
    expect(remote.vocab).toEqual({ words: { elohim: card(1) }, collected: {}, verseDays: { 3: { at: 1, on: '2026-12-01' } } });
  });
});
