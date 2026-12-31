// Every screen's address: what a path shows, and the path for a screen.
// Pure functions, no browser: the History API side is in router.tsx.
//
//   /                               Home: the next lesson and practice (sign-in, when signed out)
//   /lessons                        The course: every lesson, by section
//   /vocab                          Vocab: the learner's words, and their word lessons and reviews (dev tools only, for now)
//   /vocab/:screen…                 One of its screens: a word lesson's parts, a review (src/vocab/VocabApp.tsx)
//   /practice                       Practice: the practices the learner has unlocked
//   /practice/bible                 The Bible reader: all 24 books
//   /practice/bible/:book           A book's map: its sections, or its parts when it's in parts
//   /practice/bible/:book/part-1    One of its parts: that part's sections
//   /practice/bible/:book/2-4       A section, by the chapter and verse it starts at
//   /practice/bible/:book/2-4/read  Reading it: a round of a few verses
//   /settings                       Home, with the settings dialog open (openSettingsLink in router.tsx). From the streak email.
//   /unsubscribe                    Not a screen of the app: the streak email's Unsubscribe link (UnsubscribePage.tsx, from main.tsx).
//   /streak                         The streak: today's fire, the longest streak, recent weeks. From the streak flame.
//   /lessons/:lessonId              A lesson's intro (page 1)
//   /lessons/:lessonId/:page        Its page 2 on: a reading page, a letter's page, the summary
//
// A path that names nothing real resolves to the nearest real screen, and the
// router replaces it in the address bar, so Back never comes back to it.

export type Route =
  | { name: 'home' }
  | { name: 'lessons' }
  | { name: 'practice' }
  /** `screen`: the path after /vocab/, which the Vocab section reads itself; '' for the tab. */
  | { name: 'vocab'; screen: string }
  /**
   * The Bible reader: all the books, a book's map, one of its parts (from 1), one
   * of its sections (by the verse it starts at: "2-4"), or reading that section.
   * A section has the part it's in too, for going up; its address doesn't say it.
   */
  | { name: 'bible'; book?: string; part?: number; section?: string; read?: boolean }
  | { name: 'streak' }
  /** `page` counts from 1, the intro, as the lesson shows it ("Page 2 of 4"). See lessonPageCount. */
  | { name: 'lesson'; lessonId: string; page: number };

/** What exists, to tell a real lesson from a stale link. */
export interface Known {
  /** How many pages a lesson has, or undefined if there's no such lesson. */
  lessonPages(id: string): number | undefined;
  /** Whether there's a Vocab section: in `npm run dev` and the PR previews only, for now. */
  vocab?: boolean;
  /** What a book of the Bible reader has at a place in it: a part ("part-1"), or the section a verse is in ("2-4") and its part. With no place, {} if the book has a map. Undefined if there's no such thing. */
  bible?(book: string, place?: string): { part?: number; section?: string } | undefined;
}

const HOME: Route = { name: 'home' };
const LESSONS: Route = { name: 'lessons' };
const PRACTICE: Route = { name: 'practice' };
const BIBLE: Route = { name: 'bible' };
const VOCAB: Route = { name: 'vocab', screen: '' };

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
      return route.screen ? `/vocab/${route.screen.split('/').map(encodeURIComponent).join('/')}` : '/vocab';
    case 'bible':
      return `/practice/bible${[route.book, route.section ?? (route.part && `part-${route.part}`), route.section && route.read ? 'read' : undefined].filter((p) => p !== undefined).map((p) => `/${encodeURIComponent(p)}`).join('')}`;
    case 'streak':
      return '/streak';
    case 'lesson':
      return `/lessons/${encodeURIComponent(route.lessonId)}${route.page > 1 ? `/${route.page}` : ''}`;
  }
}

function decode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/**
 * The screen an address shows. Anything that names nothing real (a removed
 * lesson, a typo, extra segments) gives the nearest real screen instead:
 * routePath of the result is then the address to replace it with.
 */
export function resolveRoute(pathname: string, known: Known): Route {
  const [first, second, third, ...rest] = pathname
    .replace(/\/index\.html$/, '/')
    .split('/')
    .filter(Boolean)
    .map(decode);
  if (!first) return HOME;

  if (first === 'practice') {
    if (second !== 'bible') return PRACTICE;
    // A book with no map yet: all the books. A verse the book doesn't have: its map.
    if (third === undefined || known.bible?.(third) === undefined) return BIBLE;
    const at = rest[0] === undefined ? undefined : known.bible(third, rest[0]);
    const route: Route = { name: 'bible', book: third, ...at };
    return at?.section && rest[1] === 'read' ? { ...route, read: true } : route;
  }

  if (first === 'vocab') return known.vocab ? { name: 'vocab', screen: [second, third, ...rest].filter((s) => s !== undefined).join('/') } : HOME;

  if (first === 'streak') return { name: 'streak' };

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
    case 'streak':
      return [HOME];
    case 'bible': {
      // Up through the part and the book to Practice, stopping at whichever of them it was opened from.
      const book: Route = { name: 'bible', book: route.book };
      const map: Route[] = route.part ? [{ ...book, part: route.part }, book] : [book];
      if (route.read) return [{ ...book, part: route.part, section: route.section }, ...map, BIBLE, PRACTICE, HOME];
      if (route.section) return [...map, BIBLE, PRACTICE];
      if (route.part) return [book, BIBLE, PRACTICE];
      return route.book ? [PRACTICE, BIBLE] : [PRACTICE];
    }
    case 'vocab':
      // The verse of the day opens from Home, and the rest from Vocab.
      return route.screen === 'verse' ? [HOME, VOCAB] : route.screen ? [VOCAB, HOME] : [HOME];
    case 'lesson':
      return [LESSONS, HOME, PRACTICE];
  }
}
