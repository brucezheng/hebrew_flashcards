// How a line of words is kept on one row, in Reading Practice
// (src/components/PhraseReading.tsx): a little smaller when that's all it
// takes, and past that at full size, moving sideways under the reader.

/** The smallest a line's Hebrew gets where there's room, as a share of its size: any smaller and it's easier to read at full size, a word at a time. */
export const MIN_SCALE = 0.6;
/** And on a phone, where a small line is hard to read: it stays close to the size of a word on its own. */
export const MIN_SCALE_NARROW = 0.85;

/** One word of the line, in pixels: its Hebrew at full size, and what's under it, which doesn't shrink with it. */
export interface WordWidth {
  hebrew: number;
  /** The least the word takes up, whatever size its Hebrew is: how it reads, or its smallest width. */
  least: number;
  /** The space around it that's always there: its padding. */
  around: number;
}

/** How a line is shown (lineFit). */
export interface LineFit {
  /** The size of its Hebrew, up to 1. */
  scale: number;
  /** It doesn't fit, even at its smallest: it's at full size, wider than the screen, and moves sideways. */
  pans: boolean;
}

/**
 * How the words go on one row `room` wide, `gap` apart: as they are when they
 * fit, or as much smaller as it takes, down to `least` (MIN_SCALE). A line
 * that would have to be smaller than that is at full size and pans.
 */
export function lineFit(words: WordWidth[], room: number, gap: number, least = MIN_SCALE): LineFit {
  const width = (scale: number) => words.reduce((sum, w) => sum + Math.max(w.hebrew * scale, w.least) + w.around, gap * (words.length - 1));
  if (width(1) <= room) return { scale: 1, pans: false };
  const smallest = Math.min(1, Math.max(0, least));
  if (width(smallest) > room) return { scale: 1, pans: true };
  let [fits, over] = [smallest, 1];
  for (let i = 0; i < 12; i++) {
    const half = (fits + over) / 2;
    if (width(half) <= room) fits = half;
    else over = half;
  }
  return { scale: fits, pans: false };
}

/**
 * How far to move a panning line so a word is where it's read: in the middle
 * of what shows, or, for a word wider than that, with its right edge (where
 * its reading starts) `edge` in from the right. In pixels, more than 0 to see
 * further right. `word` and `view` are where each is on screen now.
 */
export function panTo(word: { left: number; right: number }, view: { left: number; right: number }, edge: number): number {
  if (word.right - word.left > view.right - view.left - 2 * edge) return word.right - (view.right - edge);
  return (word.left + word.right) / 2 - (view.left + view.right) / 2;
}
