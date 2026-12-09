// Every screen's address: what a path shows, and the path for a screen.
// Pure functions, no browser: the History API side is in router.tsx.
//
//   /                               Home: Lessons
//   /reference, /reference/:tab     Reference (Alphabet, or another table)
//   /legacy                         The flashcard decks from an earlier version. Not in the top bar.
//   /legacy/:deckId?group=…         A deck; ?group= is the drill chip
//   /legacy/:deckId/study|practice  A study session, or Practice all
//   /lessons/:lessonId              A lesson's intro (page 1)
//   /lessons/:lessonId/:page        Its page 2 on: a reading page, a letter's page, the summary
//
// A path that names nothing real resolves to the nearest real screen, and the
// router replaces it in the address bar, so Back never comes back to it.

export const REFERENCE_TABS = ['alphabet', 'nouns', 'verbs', 'possessive', 'object'] as const;
export type ReferenceTab = (typeof REFERENCE_TABS)[number];

export type StudyMode = 'study' | 'practice';

export type Route =
  | { name: 'lessons' }
  | { name: 'reference'; tab: ReferenceTab }
  | { name: 'legacy' }
  | { name: 'deck'; deckId: string; group: string | null }
  | { name: 'session'; deckId: string; mode: StudyMode; group: string | null }
  /** `page` counts from 1, the intro, as the lesson shows it ("Page 2 of 4"). See lessonPageCount. */
  | { name: 'lesson'; lessonId: string; page: number };

/** What exists, to tell a real lesson or deck from a stale link. */
export interface Known {
  /** How many pages a lesson has, or undefined if there's no such lesson. */
  lessonPages(id: string): number | undefined;
  /** A deck's drill groups, or undefined if there's no such deck. */
  deckGroups(id: string): readonly string[] | undefined;
}

const HOME: Route = { name: 'lessons' };

// Colons are fine in a path, and deck IDs have them (verbs:qal.perf).
const segment = (s: string) => encodeURIComponent(s).replaceAll('%3A', ':');
const groupQuery = (group: string | null) => (group === null ? '' : `?${new URLSearchParams({ group })}`);

/** The address of a screen: path and query, as it shows in the address bar. */
export function routePath(route: Route): string {
  switch (route.name) {
    case 'lessons':
      return '/';
    case 'reference':
      return route.tab === 'alphabet' ? '/reference' : `/reference/${route.tab}`;
    case 'legacy':
      return '/legacy';
    case 'deck':
      return `/legacy/${segment(route.deckId)}${groupQuery(route.group)}`;
    case 'session':
      return `/legacy/${segment(route.deckId)}/${route.mode}${groupQuery(route.group)}`;
    case 'lesson':
      return `/lessons/${segment(route.lessonId)}${route.page > 1 ? `/${route.page}` : ''}`;
  }
}

function decode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const isReferenceTab = (s: string | undefined): s is ReferenceTab => (REFERENCE_TABS as readonly string[]).includes(s ?? '');

/**
 * The screen an address shows. Anything that names nothing real (a removed
 * lesson, a typo, extra segments) gives the nearest real screen instead:
 * routePath of the result is then the address to replace it with.
 */
export function resolveRoute(pathname: string, search: string, known: Known): Route {
  const [first, second, third, ...rest] = pathname
    .replace(/\/index\.html$/, '/')
    .split('/')
    .filter(Boolean)
    .map(decode);
  if (!first) return HOME;

  if (first === 'reference') {
    return { name: 'reference', tab: isReferenceTab(second) && !third ? second : 'alphabet' };
  }

  if (first === 'legacy') {
    const groups = second === undefined ? undefined : known.deckGroups(second);
    if (second === undefined || !groups) return { name: 'legacy' };
    const asked = new URLSearchParams(search).get('group')?.normalize('NFC');
    const group = asked !== undefined && groups.includes(asked) ? asked : null;
    if ((third === 'study' || third === 'practice') && rest.length === 0) {
      return { name: 'session', deckId: second, mode: third, group };
    }
    return { name: 'deck', deckId: second, group };
  }

  const pages = first === 'lessons' && second !== undefined ? known.lessonPages(second) : undefined;
  if (second !== undefined && pages !== undefined) {
    // A page the lesson doesn't have, or anything after it: the lesson's intro.
    const page = third !== undefined && /^\d+$/.test(third) && rest.length === 0 ? Number(third) : 1;
    return { name: 'lesson', lessonId: second, page: page >= 1 && page <= pages ? page : 1 };
  }

  return HOME;
}

/** One level up, where Esc goes (and a Link with `up`, like the top bar's Lessons). None from Lessons or Reference. */
export function parentOf(route: Route): Route | null {
  switch (route.name) {
    case 'lessons':
    case 'reference':
      return null;
    case 'legacy':
    case 'lesson':
      return HOME;
    case 'deck':
      return { name: 'legacy' };
    case 'session':
      return { name: 'deck', deckId: route.deckId, group: route.group };
  }
}
