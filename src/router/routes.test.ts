import { describe, expect, it } from 'vitest';
import { resolveRoute, routePath, upTargets, type Known, type Route } from './routes';

const known: Known = {
  lessonPages: (id) => ({ welcome: 4, 'alphabet-1': 6, 'sight-reading-letters': 1 })[id],
  vocab: true,
  // Genesis only, in two sections: 1-1 (chapter 1) and 2-4 (chapters 2 and 3).
  bible: (book, place) => {
    if (book !== 'genesis') return undefined;
    if (place === undefined) return {};
    if (place === 'part-1') return { part: 1 };
    const section = { 1: '1-1', 2: '2-4', 3: '2-4' }[place.split('-')[0]];
    return section ? { section, part: 1 } : undefined;
  },
};

/** Resolve a URL as the browser splits it. */
const at = (url: string) => {
  const u = new URL(url, 'https://example.test');
  return resolveRoute(u.pathname, known);
};

describe('routePath and resolveRoute', () => {
  const routes: Route[] = [
    { name: 'home' },
    { name: 'lessons' },
    { name: 'practice' },
    { name: 'vocab', screen: '' },
    { name: 'vocab', screen: 'elohim/card' },
    { name: 'streak' },
    { name: 'lesson', lessonId: 'welcome', page: 1 },
    { name: 'lesson', lessonId: 'welcome', page: 3 },
    { name: 'lesson', lessonId: 'alphabet-1', page: 6 },
  ];

  it('round-trips every kind of screen', () => {
    for (const route of routes) expect(at(routePath(route))).toEqual(route);
  });

  it('gives each screen a clean, readable path', () => {
    expect(routes.map(routePath)).toEqual([
      '/',
      '/lessons',
      '/practice',
      '/vocab',
      '/vocab/elohim/card',
      '/streak',
      '/lessons/welcome',
      '/lessons/welcome/3',
      '/lessons/alphabet-1/6',
    ]);
  });
});

describe('the Bible reader', () => {
  const routes: Route[] = [
    { name: 'bible' },
    { name: 'bible', book: 'genesis' },
    { name: 'bible', book: 'genesis', part: 1 },
    { name: 'bible', book: 'genesis', part: 1, section: '2-4' },
    { name: 'bible', book: 'genesis', part: 1, section: '2-4', read: true },
  ];

  it('has an address for the books, a book, a part, a section and reading it', () => {
    for (const route of routes) expect(at(routePath(route))).toEqual(route);
    expect(routes.map(routePath)).toEqual(['/practice/bible', '/practice/bible/genesis', '/practice/bible/genesis/part-1', '/practice/bible/genesis/2-4', '/practice/bible/genesis/2-4/read']);
  });

  it('sends a verse to the section it is in, and anything else to the nearest screen', () => {
    expect(routePath(at('/practice/bible/genesis/3-16'))).toBe('/practice/bible/genesis/2-4');
    expect(routePath(at('/practice/bible/genesis/99-1'))).toBe('/practice/bible/genesis');
    expect(routePath(at('/practice/bible/genesis/part-9'))).toBe('/practice/bible/genesis');
    expect(routePath(at('/practice/bible/exodus/1-1'))).toBe('/practice/bible');
    expect(routePath(at('/practice/bible/genesis/2-4/nowhere'))).toBe('/practice/bible/genesis/2-4');
    expect(routePath(at('/practice/letters'))).toBe('/practice');
  });

  it('goes up from reading to the section, its part, its book, then Practice', () => {
    expect(routes.map((r) => routePath(upTargets(r)[0]))).toEqual(['/practice', '/practice', '/practice/bible/genesis', '/practice/bible/genesis/part-1', '/practice/bible/genesis/2-4']);
    // A book that isn't in parts.
    expect(routePath(upTargets({ name: 'bible', book: 'psalms', section: '1-1' })[0])).toBe('/practice/bible/psalms');
  });
});

describe('resolveRoute: addresses that name nothing real', () => {
  it('sends an unknown or removed lesson to the list of lessons', () => {
    expect(at('/lessons/an-old-lesson')).toEqual({ name: 'lessons' });
    expect(at('/lessons')).toEqual({ name: 'lessons' });
  });

  it('sends a page the lesson does not have to its intro', () => {
    const intro = { name: 'lesson', lessonId: 'alphabet-1', page: 1 };
    expect(at('/lessons/alphabet-1/7')).toEqual(intro);
    expect(at('/lessons/alphabet-1/0')).toEqual(intro);
    expect(at('/lessons/alphabet-1/bet')).toEqual(intro);
    expect(at('/lessons/alphabet-1/3/extra')).toEqual(intro);
    expect(at('/lessons/sight-reading-letters/2')).toEqual({ name: 'lesson', lessonId: 'sight-reading-letters', page: 1 });
  });

  it('writes page 1 as the bare lesson address, and drops leading zeros', () => {
    expect(routePath(at('/lessons/welcome/1'))).toBe('/lessons/welcome');
    expect(routePath(at('/lessons/welcome/02'))).toBe('/lessons/welcome/2');
  });

  it('sends paths the app has no screen for home, including the old Flashcards, Reference and decks', () => {
    expect(at('/flashcards')).toEqual({ name: 'home' });
    expect(at('/reference/verbs')).toEqual({ name: 'home' });
    expect(at('/legacy/letters/study')).toEqual({ name: 'home' });
    expect(at('/nowhere/at/all')).toEqual({ name: 'home' });
  });

  it('sends Vocab home where there is no Vocab section (the live site, for now)', () => {
    const live = (url: string) => resolveRoute(url, { ...known, vocab: false });
    expect(live('/vocab')).toEqual({ name: 'home' });
    expect(live('/vocab/elohim')).toEqual({ name: 'home' });
    expect(routePath(at('/vocab/'))).toBe('/vocab');
  });

  it('tidies trailing slashes and index.html', () => {
    expect(routePath(at('/practice/'))).toBe('/practice');
    expect(routePath(at('/lessons/'))).toBe('/lessons');
    expect(routePath(at('/index.html'))).toBe('/');
    expect(routePath(at('/lessons/welcome/'))).toBe('/lessons/welcome');
    expect(routePath(at('/lessons/welcome/3/'))).toBe('/lessons/welcome/3');
  });

  it('survives a malformed escape', () => {
    expect(at('/lessons/%E0%A4%A')).toEqual({ name: 'lessons' });
  });
});

describe('upTargets', () => {
  it('goes up one level, and nowhere from home', () => {
    expect(upTargets({ name: 'home' })).toEqual([]);
    expect(upTargets({ name: 'lessons' })).toEqual([{ name: 'home' }]);
    expect(upTargets({ name: 'practice' })).toEqual([{ name: 'home' }]);
    expect(upTargets({ name: 'streak' })).toEqual([{ name: 'home' }]);
    expect(upTargets({ name: 'vocab', screen: '' })).toEqual([{ name: 'home' }]);
    expect(upTargets({ name: 'vocab', screen: 'review' })).toEqual([{ name: 'vocab', screen: '' }, { name: 'home' }]);
    expect(upTargets({ name: 'vocab', screen: 'verse' })).toEqual([{ name: 'home' }, { name: 'vocab', screen: '' }]);
  });

  it('takes a lesson to Lessons, or back to Home or Practice when it was opened from there', () => {
    expect(upTargets({ name: 'lesson', lessonId: 'welcome', page: 3 })).toEqual([{ name: 'lessons' }, { name: 'home' }, { name: 'practice' }]);
  });

});
