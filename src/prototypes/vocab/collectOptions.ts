// Ways the verse of the day can have its word collected, to compare them. Its
// debug panel (CollectPanel.tsx) picks one, kept in this browser. Once one is
// chosen, the others go, and this with them.

import { useSyncExternalStore } from 'react';

/** How the verse marks the word to collect. Each has its name in verse.md (`mark-…`). */
export const MARKS = ['corner', 'beside', 'under', 'highlight'] as const;
export type Mark = (typeof MARKS)[number];

/** What pressing it does (`then-…` in verse.md): the question and then the word's card, only the card, or just a check where the plus was. */
export const THENS = ['question', 'card', 'check'] as const;
export type Then = (typeof THENS)[number];

export interface CollectOptions {
  mark: Mark;
  then: Then;
}

const KEY = 'hebrew-flashcards:votd-collect';
const DEFAULT: CollectOptions = { mark: 'corner', then: 'question' };
const listeners = new Set<() => void>();
let current: CollectOptions | undefined;

/** What was saved, with the default for anything that isn't one of the options. */
export function parseCollect(raw: string | null): CollectOptions {
  try {
    const saved = JSON.parse(raw ?? 'null') as Partial<CollectOptions> | null;
    return { mark: MARKS.find((m) => m === saved?.mark) ?? DEFAULT.mark, then: THENS.find((t) => t === saved?.then) ?? DEFAULT.then };
  } catch {
    return DEFAULT;
  }
}

function get(): CollectOptions {
  if (!current) {
    try {
      current = parseCollect(localStorage.getItem(KEY));
    } catch {
      current = DEFAULT;
    }
  }
  return current;
}

export function setCollect(patch: Partial<CollectOptions>): void {
  current = { ...get(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // not remembered across reloads
  }
  for (const l of listeners) l();
}

export const useCollectOptions = (): CollectOptions =>
  useSyncExternalStore((l) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  }, get);
