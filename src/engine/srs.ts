// A word's place in spaced repetition (the vocab prototype keeps one per word),
// and shuffling.

export interface CardState {
  /** Which wait it's on. */
  box: number;
  /** Epoch ms when the card is next due. */
  due: number;
  reps: number;
  lapses: number;
  /** Epoch ms of the last change. */
  updatedAt?: number;
}

export type Progress = Record<string, CardState>;

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
