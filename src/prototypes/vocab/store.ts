// Which words the learner has, and when each comes back, saved apart from
// their real progress, so nothing here touches it. `daysAhead` is the prototype's clock: how many
// days "Skip ahead a day" has moved it on, to try a review without waiting.

import type { CardState, Progress } from '../../engine/srs';

export const STORE_KEY = 'hebrew-flashcards:prototype-vocab';

/** The last step of the writing system: whoever has done it reads Hebrew without transliteration. */
export const READS_AFTER = 'full-sight-reading';

/** How far through the course the prototype treats the learner as being, chosen in its controls. `own` is as far as they really are. */
export const STAGES = ['own', 'learning', 'reads'] as const;
export type Stage = (typeof STAGES)[number];

/**
 * Days a word waits before each review, a step longer each time it goes well.
 * `box` in its record is the step it's on, from 1. The last ones are long, so
 * words the learner knows well take up hardly any of a review.
 */
export const WAIT_DAYS = [1, 3, 7, 14, 30, 60, 120];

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

/** On a step (from 1): due at the start of the day, that many days on. By the calendar, like the clock. */
function onStep(step: number, now: number): Pick<CardState, 'box' | 'due' | 'updatedAt'> {
  const box = Math.min(WAIT_DAYS.length, Math.max(1, step));
  const due = new Date(now);
  due.setHours(0, 0, 0, 0);
  due.setDate(due.getDate() + WAIT_DAYS[box - 1]);
  return { box, due: due.getTime(), updatedAt: now };
}

/** Learned: due tomorrow. A word they already have keeps its schedule. */
export function learn(state: VocabState, ids: string[], now: number): VocabState {
  const fresh = ids.filter((id) => !state.words[id]);
  if (fresh.length === 0) return state;
  const at = clock(state, now);
  return { ...state, words: { ...state.words, ...Object.fromEntries(fresh.map((id) => [id, { ...onStep(1, at), reps: 1, lapses: 0 }])) } };
}

/**
 * A word's review is over, with this many of its two questions missed on the
 * first try. None: a step longer. One: the same wait again, since they still
 * half know it. Both: a step shorter. A slip never sends a word back to the start.
 */
export function reviewed(state: VocabState, id: string, missed: number, now: number): VocabState {
  const card = state.words[id];
  const after = { ...onStep(card.box + 1 - missed, clock(state, now)), reps: card.reps + 1, lapses: card.lapses + (missed > 1 ? 1 : 0) };
  return { ...state, words: { ...state.words, [id]: after } };
}

/** The words due now, longest waiting first. */
export function dueWords(state: VocabState, now: number): string[] {
  const at = clock(state, now);
  return Object.keys(state.words)
    .filter((id) => state.words[id].due <= at)
    .sort((a, b) => state.words[a].due - state.words[b].due);
}

/** When a word comes back: "today", "tomorrow", "in 3 days". */
export function whenDue(state: VocabState, id: string, now: number): string {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(state.words[id].due) - midnight(clock(state, now))) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
}
