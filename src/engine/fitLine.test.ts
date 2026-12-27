import { describe, expect, it } from 'vitest';
import { lineScale, MIN_HEBREW_PX, MIN_SCALE } from './fitLine';

const word = (hebrew: number, least = 0) => ({ hebrew, least, around: 10 });
/** Four words, 440 wide with their padding, and 30 between them. */
const four = [word(100), word(100), word(100), word(100)];

describe('lineScale', () => {
  it('leaves a line that fits alone', () => {
    expect(lineScale(four, 470, 10, 60)).toBe(1);
    expect(lineScale([], 470, 10, 60)).toBe(1);
  });

  it('shrinks a line that nearly fits, only as much as it has to', () => {
    const scale = lineScale(four, 390, 10, 60);
    expect(scale).toBeLessThanOrEqual(0.8);
    expect(scale).toBeGreaterThan(0.79);
  });

  it('counts what is under a word, which stays its size', () => {
    // The first word's reading is as wide as its Hebrew: the others make up the difference.
    const scale = lineScale([word(100, 100), ...four.slice(1)], 390, 10, 60);
    expect(100 + 3 * 100 * scale + 70).toBeLessThanOrEqual(390);
    expect(scale).toBeLessThan(0.75);
  });

  it('lets a line wrap at full size rather than get too small to read', () => {
    expect(lineScale(four, 70 + 400 * MIN_SCALE - 1, 10, 60)).toBe(1);
    // On a phone the Hebrew is small already, so there's less to give.
    expect(lineScale(four, 390, 10, 30)).toBe(1);
    expect(lineScale(four, 70 + 400 * (MIN_HEBREW_PX / 30) + 1, 10, 30)).toBeLessThan(1);
  });
});
