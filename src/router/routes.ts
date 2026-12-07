// Every screen's address: what a path shows, and the path for a screen.
// Pure functions, no browser: the History API side is in router.tsx.
//
//   /                               Home, Lessons tab
//   /reference, /reference/:tab     Home, Reference tab (Alphabet, or another table)
//   /legacy                         The flashcard decks from an earlier version. Not in the tab bar.
//   /legacy/:deckId?group=…         A deck; ?group= is the drill chip
//   /legacy/:deckId/study|practice  A study session, or Practice all
//   /lessons/:lessonId              A lesson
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
  | { name: 'lesson'; lessonId: string };

/** What exists, to tell a real lesson or deck from a stale link. */
export interface Known {
  isLesson(id: string): boolean;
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
      return `/lessons/${segment(route.lessonId)}`;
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

  if (first === 'lessons' && second !== undefined && known.isLesson(second)) {
    return { name: 'lesson', lessonId: second };
  }

  return HOME;
}

/** One level up, where the header's ← Back and Esc go. None from the home tabs. */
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
