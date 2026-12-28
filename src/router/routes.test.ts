import { describe, expect, it } from 'vitest';
import { resolveRoute, routePath, upTargets, type Known, type Route } from './routes';

const known: Known = {
  lessonPages: (id) => ({ welcome: 4, 'alphabet-1': 6, 'sight-reading-letters': 1 })[id],
  vocab: true,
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
