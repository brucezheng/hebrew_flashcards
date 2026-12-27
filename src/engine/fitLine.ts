// How much smaller a line of words has to be to stay on one row, in Reading
// Practice (src/components/PhraseReading.tsx).

/** The smallest a line's Hebrew gets, as a share of its size: any smaller and it's easier to read on two rows. */
export const MIN_SCALE = 0.6;
/** And in pixels, for a phone, where it's small to begin with. */
export const MIN_HEBREW_PX = 27;

/** One word of the line, in pixels: its Hebrew at full size, and what's under it, which doesn't shrink with it. */
export interface WordWidth {
  hebrew: number;
  /** The least the word takes up, whatever size its Hebrew is: how it reads, or its smallest width. */
  least: number;
  /** The space around it that's always there: its padding. */
  around: number;
}

/**
 * The size, up to 1, that puts the words on one row `room` wide, `gap` apart.
 * 1 when they fit as they are, and when they'd have to be too small to fit:
 * then they wrap at full size.
 */
export function lineScale(words: WordWidth[], room: number, gap: number, hebrewPx: number): number {
  const width = (scale: number) => words.reduce((sum, w) => sum + Math.max(w.hebrew * scale, w.least) + w.around, gap * (words.length - 1));
  if (width(1) <= room) return 1;
  const smallest = Math.min(1, Math.max(MIN_SCALE, MIN_HEBREW_PX / hebrewPx));
  if (width(smallest) > room) return 1;
  let [fits, over] = [smallest, 1];
  for (let i = 0; i < 12; i++) {
    const half = (fits + over) / 2;
    if (width(half) <= room) fits = half;
    else over = half;
  }
  return fits;
}
