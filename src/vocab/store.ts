// Which words the learner has, when each comes back, and the verse days
// they've done. That much is their progress (VocabProgress), saved with the
// rest of it and synced to their account (src/engine/storage.ts, sync.ts).
// The dev tools' controls are kept on this device only (VocabDev): `daysAhead`
// is Vocab's clock, how many days "Skip ahead a day" has moved it on, to try a
// review without waiting.

import { DEV_TOOLS } from '../components/DevChips';
import type { CardState } from '../engine/srs';
import { EMPTY_VOCAB, type VocabProgress } from '../engine/storage';
import { dayKey } from '../engine/streak';

/** The dev tools' controls (VocabDev), in this browser only. */
export const DEV_KEY = 'hebrew-flashcards:vocab-dev';
/** Where Vocab was saved before it was synced. What's there is dropped. */
const OLD_KEY = 'hebrew-flashcards:prototype-vocab';

/** The last step of the writing system: whoever has done it reads Hebrew without transliteration. */
export const READS_AFTER = 'full-sight-reading';
/** Whoever has done this knows every letter, so they can type a word by its letters. */
export const LETTERS_AFTER = 'sight-reading-letters';

/** How far through the course Vocab treats the learner as being, chosen in the dev controls. `own` is as far as they really are. The rest are in the order they're reached. */
export const STAGES = ['own', 'learning', 'letters', 'words', 'variants', 'vowels', 'reads'] as const;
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

/** Dev tools only, and on this device only. */
export interface VocabDev {
  daysAhead: number;
  /** The same for "Skip ahead an hour". */
  hoursAhead: number;
  stage: Stage;
}

/** Their words and verse days (saved and synced), with the dev tools' clock to read them by. */
export type VocabState = VocabProgress & VocabDev;

export const EMPTY_DEV: VocabDev = { daysAhead: 0, hoursAhead: 0, stage: 'own' };
export const EMPTY: VocabState = { ...EMPTY_VOCAB, ...EMPTY_DEV };

/** Just the progress, to save. */
export const progressOf = ({ words, collected, verseDays }: VocabState): VocabProgress => ({ words, collected, verseDays });

/**
 * Words collected (in the verse of the day) and not learned yet, the newest
 * first: there to learn, with their word lesson, but not reviewed
 * until they are (`words`).
 */
export function toLearn(state: VocabProgress): string[] {
  return Object.entries(state.collected)
    .filter(([id]) => !state.words[id])
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id]) => id);
}

/** Whether Hebrew shows with its transliteration: until Full Sight Reading is done. `lessons`: the lessons they've really completed. */
export const needsTranslit = (stage: Stage, lessons: Record<string, unknown>): boolean => (stage === 'own' ? !lessons[READS_AFTER] : stage !== 'reads');

/** How a word is asked to be read: by its letters, or in full, with its vowels (ReadWord.tsx). */
export type Reading = 'letters' | 'full';

/** The reading question the learner is ready for, if any. Reading in full takes the place of reading by letters. */
export function readingFor(stage: Stage, lessons: Record<string, unknown>): Reading | null {
  if (!needsTranslit(stage, lessons)) return 'full';
  return (stage === 'own' ? lessons[LETTERS_AFTER] : stage !== 'learning') ? 'letters' : null;
}

/**
 * How the verse of the day asks about its word once it asks before the verse is heard (ReadWord.tsx): bare letters, with
 * the marks of its letter variants, with its vowel marks too, or in full.
 */
export type VerseAsk = Reading | 'variants' | 'vowels';

/** The practice each comes after, the furthest along first. */
export const VERSE_ASKS: readonly { ask: VerseAsk; after: string; stage: Stage }[] = [
  { ask: 'full', after: READS_AFTER, stage: 'reads' },
  { ask: 'vowels', after: 'sight-reading-vowels', stage: 'vowels' },
  { ask: 'variants', after: 'sight-reading-variants', stage: 'variants' },
  { ask: 'letters', after: 'transliteration', stage: 'words' },
];

/**
 * The reading question the verse of the day asks first, from the furthest sight reading practice they've done. Null
 * until they've read whole words (Sight Reading Words): then they hear the verse first, and pick the word from four.
 */
export const verseAskFor = (stage: Stage, lessons: Record<string, unknown>): VerseAsk | null =>
  VERSE_ASKS.find((a) => (stage === 'own' ? lessons[a.after] : stage === a.stage))?.ask ?? null;

const ahead = (n: unknown): number => (Number.isInteger(n) ? Math.max(0, n as number) : 0);

/** The dev controls as saved, each left at its default when it isn't one. */
export function parseVocabDev(raw: string | null): VocabDev {
  try {
    const saved = JSON.parse(raw ?? 'null') as Partial<VocabDev> | null;
    return { daysAhead: ahead(saved?.daysAhead), hoursAhead: ahead(saved?.hoursAhead), stage: STAGES.find((s) => s === saved?.stage) ?? 'own' };
  } catch {
    return EMPTY_DEV;
  }
}

/** The dev controls saved in this browser. Always the defaults outside dev tools. */
export function loadVocabDev(): VocabDev {
  if (!DEV_TOOLS) return EMPTY_DEV;
  try {
    localStorage.removeItem(OLD_KEY);
    return parseVocabDev(localStorage.getItem(DEV_KEY));
  } catch {
    return EMPTY_DEV;
  }
}

export function saveVocabDev(dev: VocabDev): void {
  if (!DEV_TOOLS) return;
  try {
    localStorage.setItem(DEV_KEY, JSON.stringify(dev));
  } catch {
    // not remembered across reloads
  }
}

/** The time by Vocab's clock. By the calendar, so a daylight saving change doesn't shift the day. */
export function clock(state: VocabState, now: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + state.daysAhead);
  return d.getTime() + state.hoursAhead * 3_600_000;
}

/** Today, by Vocab's clock. */
export const verseDay = (state: VocabState, now: number): string => dayKey(clock(state, now));

/**
 * Which verse day is today's, and whether it's done: the day done today, if
 * there is one, or else the day after the last one done. So a new day's verse
 * comes on each new calendar day they come back, and a missed day doesn't skip
 * one. Days are numbered from 1 (day 1 is Genesis 1:3).
 */
export function verseToday(state: VocabState, now: number): { day: number; done: boolean } {
  const today = verseDay(state, now);
  let last = 0;
  let doneToday = 0;
  for (const [key, record] of Object.entries(state.verseDays)) {
    const day = Number(key);
    last = Math.max(last, day);
    if (record.on === today) doneToday = Math.max(doneToday, day);
  }
  return doneToday ? { day: doneToday, done: true } : { day: last + 1, done: false };
}

/** Verse day `day` is done, today. Done once, it stays done. */
export function finishVerse(state: VocabState, day: number, now: number): VocabState {
  if (state.verseDays[day]) return state;
  return { ...state, verseDays: { ...state.verseDays, [day]: { at: now, on: verseDay(state, now) } } };
}

/**
 * On a step: due at the start of the day, that many days on, by the calendar
 * like the clock (`at`, the time by it). A sticky word is due the same day.
 * `now` is the real time, which says which record is newer when syncing, whatever the clock says.
 */
function onStep(step: number, at: number, now: number): Pick<CardState, 'box' | 'due' | 'updatedAt'> {
  if (step === STICKY) return { box: STICKY, due: at + STICKY_WAIT_MS, updatedAt: now };
  const box = Math.min(WAIT_DAYS.length, Math.max(1, step));
  const due = new Date(at);
  due.setHours(0, 0, 0, 0);
  due.setDate(due.getDate() + WAIT_DAYS[box - 1]);
  return { box, due: due.getTime(), updatedAt: now };
}

/** Collected: there to learn. A word already collected or learned stays as it is. */
export function collect(state: VocabState, id: string, now = Date.now()): VocabState {
  if (state.words[id] || state.collected[id]) return state;
  return { ...state, collected: { ...state.collected, [id]: { at: now } } };
}

/** Learned: due tomorrow, and so no longer just collected (toLearn). A word they already have keeps its schedule. */
export function learn(state: VocabState, ids: string[], now: number): VocabState {
  const fresh = ids.filter((id) => !state.words[id]);
  if (fresh.length === 0) return state;
  const at = clock(state, now);
  return { ...state, words: { ...state.words, ...Object.fromEntries(fresh.map((id) => [id, { ...onStep(1, at, now), reps: 1, lapses: 0 }])) } };
}

/**
 * A word's review is over, with this many of its two questions about knowing it
 * (what it means, and finding it in a verse) missed on the first try: a step on with none missed, a step back with one, two with both.
 * It never goes back past the 1-day wait. But with both missed after that wait
 * (or when it's already sticky), getting it right by the end of the review says
 * little, since by then it may be the only word left. So it's sticky: it doesn't
 * start its 1-day wait until a fresh review goes better.
 * A word they no longer have (signed out part way) stays gone.
 */
export function reviewed(state: VocabState, id: string, missed: number, now: number): VocabState {
  const card = state.words[id];
  if (!card) return state;
  const step = missed > 1 && card.box <= 1 ? STICKY : Math.max(1, missed === 0 ? card.box + 1 : card.box - missed);
  const after = { ...onStep(step, clock(state, now), now), reps: card.reps + 1, lapses: card.lapses + (missed > 1 ? 1 : 0) };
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
