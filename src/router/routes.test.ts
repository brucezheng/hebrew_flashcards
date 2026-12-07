import { describe, expect, it } from 'vitest';
import { parentOf, resolveRoute, routePath, type Known, type Route } from './routes';

const known: Known = {
  isLesson: (id) => ['welcome', 'alphabet-1', 'sight-reading-letters'].includes(id),
  deckGroups: (id) => ({ letters: [], 'verbs:qal.perf': ['קטל', 'שמר'], nouns: [] })[id],
};

/** Resolve a URL as the browser splits it. */
const at = (url: string) => {
  const u = new URL(url, 'https://example.test');
  return resolveRoute(u.pathname, u.search, known);
};

describe('routePath and resolveRoute', () => {
  const routes: Route[] = [
    { name: 'lessons' },
    { name: 'reference', tab: 'alphabet' },
    { name: 'reference', tab: 'verbs' },
    { name: 'legacy' },
    { name: 'deck', deckId: 'letters', group: null },
    { name: 'deck', deckId: 'verbs:qal.perf', group: 'קטל' },
    { name: 'session', deckId: 'nouns', mode: 'study', group: null },
    { name: 'session', deckId: 'verbs:qal.perf', mode: 'practice', group: 'שמר' },
    { name: 'lesson', lessonId: 'welcome' },
  ];

  it('round-trips every kind of screen', () => {
    for (const route of routes) expect(at(routePath(route))).toEqual(route);
  });

  it('gives each screen a clean, readable path', () => {
    expect(routes.map(routePath)).toEqual([
      '/',
      '/reference',
      '/reference/verbs',
      '/legacy',
      '/legacy/letters',
      `/legacy/verbs:qal.perf?group=${encodeURIComponent('קטל')}`,
      '/legacy/nouns/study',
      `/legacy/verbs:qal.perf/practice?group=${encodeURIComponent('שמר')}`,
      '/lessons/welcome',
    ]);
  });
});

describe('resolveRoute: addresses that name nothing real', () => {
  it('sends an unknown or removed lesson home', () => {
    expect(at('/lessons/an-old-lesson')).toEqual({ name: 'lessons' });
    expect(at('/lessons')).toEqual({ name: 'lessons' });
  });

  it('keeps the lesson when the rest of the path is extra', () => {
    expect(at('/lessons/alphabet-1/3')).toEqual({ name: 'lesson', lessonId: 'alphabet-1' });
  });

  it('sends an unknown reference table to the alphabet', () => {
    expect(at('/reference/adverbs')).toEqual({ name: 'reference', tab: 'alphabet' });
    expect(at('/reference/verbs/extra')).toEqual({ name: 'reference', tab: 'alphabet' });
    expect(routePath(at('/reference/alphabet'))).toBe('/reference');
  });

  it('sends an unknown deck to the deck list, and an unknown deck screen to the deck', () => {
    expect(at('/legacy/adjectives')).toEqual({ name: 'legacy' });
    expect(at('/legacy/letters/quiz')).toEqual({ name: 'deck', deckId: 'letters', group: null });
  });

  it('drops a group the deck does not have', () => {
    expect(at('/legacy/verbs:qal.perf?group=xyz')).toEqual({ name: 'deck', deckId: 'verbs:qal.perf', group: null });
    expect(at('/legacy/letters/study?group=קטל')).toEqual({ name: 'session', deckId: 'letters', mode: 'study', group: null });
  });

  it('finds a group typed in another Unicode normalization', () => {
    const nfd = 'קטל'.normalize('NFD');
    expect(at(`/legacy/verbs:qal.perf?group=${encodeURIComponent(nfd)}`)).toMatchObject({ group: 'קטל' });
  });

  it('sends paths the app has no screen for home, including the old Flashcards tab', () => {
    expect(at('/flashcards')).toEqual({ name: 'lessons' });
    expect(at('/nowhere/at/all')).toEqual({ name: 'lessons' });
  });

  it('tidies trailing slashes and index.html', () => {
    expect(routePath(at('/legacy/'))).toBe('/legacy');
    expect(routePath(at('/index.html'))).toBe('/');
    expect(routePath(at('/lessons/welcome/'))).toBe('/lessons/welcome');
  });

  it('survives a malformed escape', () => {
    expect(at('/lessons/%E0%A4%A')).toEqual({ name: 'lessons' });
  });
});

describe('parentOf', () => {
  it('goes up one level', () => {
    expect(parentOf({ name: 'lessons' })).toBeNull();
    expect(parentOf({ name: 'reference', tab: 'nouns' })).toBeNull();
    expect(parentOf({ name: 'lesson', lessonId: 'welcome' })).toEqual({ name: 'lessons' });
    expect(parentOf({ name: 'legacy' })).toEqual({ name: 'lessons' });
    expect(parentOf({ name: 'deck', deckId: 'letters', group: null })).toEqual({ name: 'legacy' });
  });

  it('takes a session back to its deck with the same drill chip', () => {
    expect(parentOf({ name: 'session', deckId: 'verbs:qal.perf', mode: 'study', group: 'קטל' })).toEqual({
      name: 'deck',
      deckId: 'verbs:qal.perf',
      group: 'קטל',
    });
  });
});
