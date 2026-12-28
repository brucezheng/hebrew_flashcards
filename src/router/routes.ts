// Every screen's address: what a path shows, and the path for a screen.
// Pure functions, no browser: the History API side is in router.tsx.
//
//   /                               Home: the next lesson and practice (sign-in, when signed out)
//   /lessons                        The course: every lesson, by section
//   /vocab                          Vocab: the learner's words, and their word lessons and reviews (dev tools only, for now)
//   /vocab/:screen…                 One of its screens: a word lesson's parts, a review (src/prototypes/vocab/VocabApp.tsx)
//   /practice                       Practice: the practices the learner has unlocked
//   /reference, /reference/:tab     Reference (Alphabet, or another table). Not in the top bar.
//   /streak                         The streak: today's fire, the longest streak, recent weeks. From the streak flame.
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
  | { name: 'home' }
  | { name: 'lessons' }
  | { name: 'practice' }
  /** `screen`: the path after /vocab/, which the Vocab section reads itself; '' for the tab. */
  | { name: 'vocab'; screen: string }
  | { name: 'reference'; tab: ReferenceTab }
  | { name: 'streak' }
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
  /** Whether there's a Vocab section: in `npm run dev` and the PR previews only, for now. */
  vocab?: boolean;
}

const HOME: Route = { name: 'home' };
const LESSONS: Route = { name: 'lessons' };
const PRACTICE: Route = { name: 'practice' };
const VOCAB: Route = { name: 'vocab', screen: '' };

// Colons are fine in a path, and deck IDs have them (verbs:qal.perf).
const segment = (s: string) => encodeURIComponent(s).replaceAll('%3A', ':');
const groupQuery = (group: string | null) => (group === null ? '' : `?${new URLSearchParams({ group })}`);

/** The address of a screen: path and query, as it shows in the address bar. */
export function routePath(route: Route): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'lessons':
      return '/lessons';
    case 'practice':
      return '/practice';
    case 'vocab':
      return route.screen ? `/vocab/${route.screen.split('/').map(segment).join('/')}` : '/vocab';
    case 'reference':
      return route.tab === 'alphabet' ? '/reference' : `/reference/${route.tab}`;
    case 'streak':
      return '/streak';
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

  if (first === 'practice') return PRACTICE;

  if (first === 'vocab') return known.vocab ? { name: 'vocab', screen: [second, third, ...rest].filter((s) => s !== undefined).join('/') } : HOME;

  if (first === 'streak') return { name: 'streak' };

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

  if (first === 'lessons') {
    // A lesson that isn't there (renamed, removed, a typo): the list of lessons.
    const pages = second === undefined ? undefined : known.lessonPages(second);
    if (second === undefined || pages === undefined) return LESSONS;
    // A page the lesson doesn't have, or anything after it: the lesson's intro.
    const page = third !== undefined && /^\d+$/.test(third) && rest.length === 0 ? Number(third) : 1;
    return { name: 'lesson', lessonId: second, page: page >= 1 && page <= pages ? page : 1 };
  }

  return HOME;
}

/**
 * Where going up from a screen leads (Esc, and a Link with `up` like the brand
 * or the top bar's Lessons): the screens it may go back to, the first being the
 * one it opens when the screen wasn't opened from any of them. A lesson goes
 * back to Home or Practice when that's where it was opened from, and to Lessons otherwise.
 * Nothing from Home.
 */
export function upTargets(route: Route): Route[] {
  switch (route.name) {
    case 'home':
      return [];
    case 'lessons':
    case 'practice':
    case 'reference':
    case 'streak':
    case 'legacy':
      return [HOME];
    case 'vocab':
      // The verse of the day opens from Home, and the rest from Vocab.
      return route.screen === 'verse' ? [HOME, VOCAB] : route.screen ? [VOCAB, HOME] : [HOME];
    case 'lesson':
      return [LESSONS, HOME, PRACTICE];
    case 'deck':
      return [{ name: 'legacy' }];
    case 'session':
      return [{ name: 'deck', deckId: route.deckId, group: route.group }];
  }
}
