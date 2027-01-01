import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSectionChoices, loadState, saveSectionChoices, saveState } from './storage';

/** A stand-in for the browser's localStorage. */
function fakeStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
    items,
  };
}

describe('saved sessions', () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    storage = fakeStorage();
    Object.assign(globalThis, { localStorage: storage });
  });
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('keeps the log apart from the rest, and loads it back', () => {
    const session = { id: 'a', day: '2026-12-01', at: Date.parse('2026-12-01T10:00:00Z'), kind: 'round' as const, lessonId: 'bet' };
    saveState({ ...loadState(), sessions: { a: session } });
    expect(JSON.parse(storage.items.get('hebrew-flashcards:v1')!)).not.toHaveProperty('sessions');
    expect(loadState().sessions).toEqual({ a: session });
  });

  it('still loads with a streak saved before the session log, and stops saving it', () => {
    storage.setItem('hebrew-flashcards:v1', JSON.stringify({ lessons: { bet: { completedAt: 1 } }, streak: { start: '2026-12-01', last: '2026-12-02' } }));
    const state = loadState();
    expect(state.lessons).toEqual({ bet: { completedAt: 1 } });
    expect(state.sessions).toEqual({});
    saveState(state);
    expect(JSON.parse(storage.items.get('hebrew-flashcards:v1')!)).not.toHaveProperty('streak');
  });

  it('still loads with garbage where the log should be', () => {
    storage.setItem('hebrew-flashcards:v1', JSON.stringify({ progress: {} }));
    storage.setItem('hebrew-flashcards:sessions', '{not json');
    expect(loadState().sessions).toEqual({});
    storage.setItem('hebrew-flashcards:sessions', JSON.stringify({ a: { id: 'a' }, b: 7 }));
    expect(loadState().sessions).toEqual({});
  });
});

describe('saved state from before the flashcard decks were removed', () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    storage = fakeStorage();
    Object.assign(globalThis, { localStorage: storage });
  });
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it("still loads, and stops saving the cards' schedule", () => {
    const card = { box: 1, due: 0, reps: 1, lapses: 0 };
    storage.setItem('hebrew-flashcards:v1', JSON.stringify({ progress: { a: card }, lessons: { welcome: { completedAt: 5 } }, settings: { newPerSession: 10, speechRate: 1 } }));
    const state = loadState();
    expect(state.lessons).toEqual({ welcome: { completedAt: 5 } });
    expect(state.settings.speechRate).toBe(1);
    saveState(state);
    expect(JSON.parse(storage.items.get('hebrew-flashcards:v1')!)).not.toHaveProperty('progress');
  });
});

describe('sections shown or hidden by hand', () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    storage = fakeStorage();
    Object.assign(globalThis, { localStorage: storage });
  });
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('are saved on their own, apart from the synced record', () => {
    saveSectionChoices({ letters: true, 'vowel-marks': false });
    expect(loadSectionChoices()).toEqual({ letters: true, 'vowel-marks': false });
    expect(storage.items.has('hebrew-flashcards:v1')).toBe(false);
  });

  it('load as none when missing or not what was saved', () => {
    expect(loadSectionChoices()).toEqual({});
    storage.setItem('hebrew-flashcards:sections', 'not json');
    expect(loadSectionChoices()).toEqual({});
    storage.setItem('hebrew-flashcards:sections', JSON.stringify({ letters: 'yes', welcome: false }));
    expect(loadSectionChoices()).toEqual({ welcome: false });
  });
});

describe('vocab in the saved state', () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    storage = fakeStorage();
    Object.assign(globalThis, { localStorage: storage });
  });
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('is saved with the rest, and loads empty from before it was', () => {
    storage.setItem('hebrew-flashcards:v1', JSON.stringify({ lessons: { welcome: { completedAt: 5 } } }));
    expect(loadState().vocab).toEqual({ words: {}, collected: {}, verseDays: {} });
    const vocab = { words: { or: { box: 1, due: 2, reps: 1, lapses: 0, updatedAt: 1 } }, collected: { elohim: { at: 1 } }, verseDays: { 1: { at: 1, on: '2026-12-01' } } };
    saveState({ ...loadState(), vocab });
    expect(loadState().vocab).toEqual(vocab);
  });
});
