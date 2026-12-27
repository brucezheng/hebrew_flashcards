// Which words the learner has, and when each comes back: the app's own
// spaced repetition (src/engine/srs.ts), saved apart from their real progress,
// so nothing here touches it. `daysAhead` is the prototype's clock: how many
// days "Skip ahead a day" has moved it on, to try a review without waiting.

import { schedule, type CardState, type Grade, type Progress } from '../../engine/srs';

export const STORE_KEY = 'hebrew-flashcards:prototype-vocab';

export interface VocabState {
  words: Progress;
  daysAhead: number;
}

export const EMPTY: VocabState = { words: {}, daysAhead: 0 };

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

/** Which way a word is asked: from the Hebrew at first, then, once it has come back a few times, from the English. */
export type Ask = 'meaning' | 'word';
export const RECALL_BOX = 3;
export const askOf = (card: CardState | undefined): Ask => ((card?.box ?? 0) >= RECALL_BOX ? 'word' : 'meaning');

/** When a word comes back: "today", "tomorrow", "in 3 days". */
export function whenDue(state: VocabState, id: string, now: number): string {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(state.words[id].due) - midnight(clock(state, now))) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
}
