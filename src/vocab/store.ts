// Which words the learner has, and when each comes back, saved apart from
// their real progress, so nothing here touches it (finishing something does count toward their streak: VocabApp.tsx). `daysAhead` is the prototype's clock: how many
// days "Skip ahead a day" has moved it on, to try a review without waiting.

import type { CardState, Progress } from '../engine/srs';
import { dayKey } from '../engine/streak';

export const STORE_KEY = 'hebrew-flashcards:prototype-vocab';

/** The last step of the writing system: whoever has done it reads Hebrew without transliteration. */
export const READS_AFTER = 'full-sight-reading';
/** Whoever has done this knows every letter, so they can type a word by its letters. */
export const LETTERS_AFTER = 'sight-reading-letters';

/** How far through the course the prototype treats the learner as being, chosen in its controls. `own` is as far as they really are. */
export const STAGES = ['own', 'learning', 'letters', 'reads'] as const;
export type Stage = (typeof STAGES)[number];

/**
 * Days a word waits before each review, a step longer each time it goes well.
 * `box` in its record is the step it's on, from 1. The last ones are long, so
 * words the learner knows well take up hardly any of a review.
 */
export const WAIT_DAYS = [1, 3, 7, 14, 30, 60, 120];

/** The step of a sticky word: one to review again the same day, this long after, before it goes on to its 1-day wait. */
export const STICKY = 0;
const STICKY_WAIT_MS = 60 * 60 * 1000;

/** How well a word is known, as its card shows it (VocabCard.tsx). There are fewer of these than steps in WAIT_DAYS, which the learner never sees. */
export const LEVELS = ['new', 'learning', 'familiar', 'known'] as const;
export type Level = (typeof LEVELS)[number];

/** The shortest wait, in days, of a familiar word and of a known one. */
const FAMILIAR_DAYS = 7;
const KNOWN_DAYS = 30;

/** A word's level, from the wait it's on. One that isn't learned yet is new. */
export function levelOf(state: VocabState, id: string): Level {
  const card = state.words[id];
  if (!card) return 'new';
  const days = card.box === STICKY ? 0 : WAIT_DAYS[card.box - 1];
  return days >= KNOWN_DAYS ? 'known' : days >= FAMILIAR_DAYS ? 'familiar' : 'learning';
}

export interface VocabState {
  words: Progress;
  daysAhead: number;
  /** The same for "Skip ahead an hour". */
  hoursAhead: number;
  stage: Stage;
  /**
   * Words collected (in the verse of the day) and not learned yet: there to
   * learn, with their word lesson, but not reviewed until they are (`words`).
   */
  collected: string[];
  /** The days they've done the verse of the day, by the prototype's clock (verseDay). */
  verses: string[];
}

export const EMPTY: VocabState = { words: {}, daysAhead: 0, hoursAhead: 0, stage: 'own', collected: [], verses: [] };

/** Whether Hebrew shows with its transliteration: until Full Sight Reading is done. `lessons`: the lessons they've really completed. */
export const needsTranslit = (stage: Stage, lessons: Record<string, unknown>): boolean => (stage === 'own' ? !lessons[READS_AFTER] : stage !== 'reads');

/** How a word is asked to be read: by its letters, or in full, with its vowels (ReadWord.tsx). */
export type Reading = 'letters' | 'full';

/** The reading question the learner is ready for, if any. Reading in full takes the place of reading by letters. */
export function readingFor(stage: Stage, lessons: Record<string, unknown>): Reading | null {
  if (!needsTranslit(stage, lessons)) return 'full';
  return (stage === 'own' ? lessons[LETTERS_AFTER] : stage === 'letters') ? 'letters' : null;
}

const isCard = (c: unknown): c is CardState => {
  const card = c as Partial<CardState> | null;
  return typeof card === 'object' && card !== null && [card.box, card.due, card.reps, card.lapses].every(Number.isFinite);
};

const ahead = (n: unknown): number => (Number.isInteger(n) ? Math.max(0, n as number) : 0);

const strings = (list: unknown): string[] => (Array.isArray(list) ? list.filter((s): s is string => typeof s === 'string') : []);

/** What was saved, leaving out anything that isn't a word's record. */
export function parseVocab(raw: string | null): VocabState {
  try {
    const saved = JSON.parse(raw ?? 'null') as Partial<VocabState> | null;
    return {
      words: Object.fromEntries(Object.entries(saved?.words ?? {}).filter(([, c]) => isCard(c))),
      daysAhead: ahead(saved?.daysAhead),
      hoursAhead: ahead(saved?.hoursAhead),
      stage: STAGES.find((s) => s === saved?.stage) ?? 'own',
      collected: strings(saved?.collected),
      verses: strings(saved?.verses),
    };
  } catch {
    return EMPTY;
  }
}

/** What's saved in this browser. */
export function loadVocab(): VocabState {
  try {
    return parseVocab(localStorage.getItem(STORE_KEY));
  } catch {
    return EMPTY;
  }
}

/** The time by the prototype's clock. By the calendar, so a daylight saving change doesn't shift the day. */
export function clock(state: VocabState, now: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + state.daysAhead);
  return d.getTime() + state.hoursAhead * 3_600_000;
}

/** Today, by the prototype's clock. */
export const verseDay = (state: VocabState, now: number): string => dayKey(clock(state, now));

/**
 * Which day of the verse of the day (src/vocab/days.ts) is the learner's today, and whether it's done: the day done
 * today if there is one, or else the one after the last day done, so a day missed doesn't skip a verse. Each day done
 * is a calendar day in `verses`, so the days done before today are the days before it.
 */
export function verseToday(state: VocabState, now: number): { day: number; done: boolean } {
  const today = verseDay(state, now);
  return { day: new Set(state.verses.filter((d) => d < today)).size + 1, done: state.verses.includes(today) };
}

/** Day `day` of the verse of the day is done, today. Only today's day is recorded (verseToday): another, opened to check it, isn't. */
export function finishVerse(state: VocabState, day: number, now: number): VocabState {
  const today = verseDay(state, now);
  if (day !== verseToday(state, now).day || state.verses.includes(today)) return state;
  return { ...state, verses: [...state.verses, today] };
}

/** On a step: due at the start of the day, that many days on. By the calendar, like the clock. A sticky word is due the same day. */
function onStep(step: number, now: number): Pick<CardState, 'box' | 'due' | 'updatedAt'> {
  if (step === STICKY) return { box: STICKY, due: now + STICKY_WAIT_MS, updatedAt: now };
  const box = Math.min(WAIT_DAYS.length, Math.max(1, step));
  const due = new Date(now);
  due.setHours(0, 0, 0, 0);
  due.setDate(due.getDate() + WAIT_DAYS[box - 1]);
  return { box, due: due.getTime(), updatedAt: now };
}

/** Collected: there to learn. A word already collected or learned stays as it is. */
export function collect(state: VocabState, id: string): VocabState {
  if (state.words[id] || state.collected.includes(id)) return state;
  return { ...state, collected: [...state.collected, id] };
}

/** Learned: due tomorrow, and no longer just collected. A word they already have keeps its schedule. */
export function learn(state: VocabState, ids: string[], now: number): VocabState {
  const fresh = ids.filter((id) => !state.words[id]);
  if (fresh.length === 0) return state;
  const at = clock(state, now);
  return {
    ...state,
    words: { ...state.words, ...Object.fromEntries(fresh.map((id) => [id, { ...onStep(1, at), reps: 1, lapses: 0 }])) },
    // Learned now, not just collected.
    collected: state.collected.filter((id) => !fresh.includes(id)),
  };
}

/**
 * A word's review is over, with this many of its two questions about knowing it
 * (what it means, and finding it in a verse) missed on the first try: a step on with none missed, a step back with one, two with both.
 * It never goes back past the 1-day wait. But with both missed after that wait
 * (or when it's already sticky), getting it right by the end of the review says
 * little, since by then it may be the only word left. So it's sticky: it doesn't
 * start its 1-day wait until a fresh review goes better.
 */
export function reviewed(state: VocabState, id: string, missed: number, now: number): VocabState {
  const card = state.words[id];
  const step = missed > 1 && card.box <= 1 ? STICKY : Math.max(1, missed === 0 ? card.box + 1 : card.box - missed);
  const after = { ...onStep(step, clock(state, now)), reps: card.reps + 1, lapses: card.lapses + (missed > 1 ? 1 : 0) };
  return { ...state, words: { ...state.words, [id]: after } };
}

/** The fewest words in a review that has a sticky one, if the learner has that many. */
export const STICKY_COMPANY = 3;

/**
 * Words to ask along with a review's sticky ones, so they aren't asked on their
 * own, when the answer would be obvious: ones the learner knows best. How those
 * go doesn't count.
 */
export function companyFor(state: VocabState, queue: string[]): string[] {
  if (!queue.some((id) => state.words[id].box === STICKY)) return [];
  return Object.keys(state.words)
    .filter((id) => !queue.includes(id))
    .sort((a, b) => state.words[b].box - state.words[a].box)
    .slice(0, Math.max(0, STICKY_COMPANY - queue.length));
}

/** The words due now, longest waiting first. */
export function dueWords(state: VocabState, now: number): string[] {
  const at = clock(state, now);
  return Object.keys(state.words)
    .filter((id) => state.words[id].due <= at)
    .sort((a, b) => state.words[a].due - state.words[b].due);
}

/** When a word comes back: "now", "later today", "tomorrow", "in 3 days". */
export function whenDue(state: VocabState, id: string, now: number): string {
  const { due } = state.words[id];
  const at = clock(state, now);
  if (due <= at) return 'now';
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(due) - midnight(at)) / 86_400_000);
  return days === 0 ? 'later today' : days === 1 ? 'tomorrow' : `in ${days} days`;
}
