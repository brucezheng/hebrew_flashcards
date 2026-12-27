// Which words the learner has, and when each comes back: the app's own
// spaced repetition (src/engine/srs.ts), saved apart from their real progress,
// so nothing here touches it. `daysAhead` is the prototype's clock: how many
// days "Skip ahead a day" has moved it on, to try a review without waiting.

import { schedule, type CardState, type Grade, type Progress } from '../../engine/srs';

export const STORE_KEY = 'hebrew-flashcards:prototype-vocab';

/** The last step of the writing system: whoever has done it reads Hebrew without transliteration. */
export const READS_AFTER = 'full-sight-reading';

/** How far through the course the prototype treats the learner as being, chosen in its controls. `own` is as far as they really are. */
export const STAGES = ['own', 'learning', 'reads'] as const;
export type Stage = (typeof STAGES)[number];

export interface VocabState {
  words: Progress;
  daysAhead: number;
  stage: Stage;
}

export const EMPTY: VocabState = { words: {}, daysAhead: 0, stage: 'own' };

/** Whether Hebrew shows with its transliteration: until Full Sight Reading is done. `lessons`: the lessons they've really completed. */
export const needsTranslit = (stage: Stage, lessons: Record<string, unknown>): boolean => (stage === 'own' ? !lessons[READS_AFTER] : stage === 'learning');

const isCard = (c: unknown): c is CardState => {
  const card = c as Partial<CardState> | null;
  return typeof card === 'object' && card !== null && [card.box, card.due, card.reps, card.lapses].every(Number.isFinite);
};

/** What was saved, leaving out anything that isn't a word's record. */
export function parseVocab(raw: string | null): VocabState {
  try {
    const saved = JSON.parse(raw ?? 'null') as Partial<VocabState> | null;
    return {
      words: Object.fromEntries(Object.entries(saved?.words ?? {}).filter(([, c]) => isCard(c))),
      daysAhead: Number.isInteger(saved?.daysAhead) ? Math.max(0, saved!.daysAhead!) : 0,
      stage: STAGES.find((s) => s === saved?.stage) ?? 'own',
    };
  } catch {
    return EMPTY;
  }
}

/** The time by the prototype's clock. By the calendar, so a daylight saving change doesn't shift the day. */
export function clock(state: VocabState, now: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + state.daysAhead);
  return d.getTime();
}

/** Learned: due tomorrow. A word they already have keeps its schedule. */
export function learn(state: VocabState, ids: string[], now: number): VocabState {
  const fresh = ids.filter((id) => !state.words[id]);
  if (fresh.length === 0) return state;
  const at = clock(state, now);
  return { ...state, words: { ...state.words, ...Object.fromEntries(fresh.map((id) => [id, schedule(undefined, 'good', at)])) } };
}

export function grade(state: VocabState, id: string, g: Grade, now: number): VocabState {
  return { ...state, words: { ...state.words, [id]: schedule(state.words[id], g, clock(state, now)) } };
}

/** The words due now, longest waiting first. */
export function dueWords(state: VocabState, now: number): string[] {
  const at = clock(state, now);
  return Object.keys(state.words)
    .filter((id) => state.words[id].due <= at)
    .sort((a, b) => state.words[a].due - state.words[b].due);
}

/** A word in the middle of a review: how many of its questions are still to get right, and whether one has been missed. */
export interface Reviewing {
  left: number;
  missed: boolean;
}

/**
 * An answer about a word in a review, and the grade it earns, if any. Its first
 * miss counts at once, so it's kept however the review ends; it's done once
 * every question about it is right. So a word missed on the way is back
 * tomorrow, and one that wasn't moves a step along.
 */
export function answerWord({ left, missed }: Reviewing, right: boolean): { word: Reviewing; grade: Grade | null } {
  if (!right) return { word: { left, missed: true }, grade: missed ? null : 'again' };
  return { word: { left: left - 1, missed }, grade: left === 1 ? 'good' : null };
}

/** When a word comes back: "today", "tomorrow", "in 3 days". */
export function whenDue(state: VocabState, id: string, now: number): string {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(state.words[id].due) - midnight(clock(state, now))) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
}
