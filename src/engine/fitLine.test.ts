import { describe, expect, it } from 'vitest';
import { lineFit, MIN_SCALE, MIN_SCALE_NARROW, panTo } from './fitLine';

const word = (hebrew: number, least = 0) => ({ hebrew, least, around: 10 });
/** Four words, 440 wide with their padding, and 30 between them. */
const four = [word(100), word(100), word(100), word(100)];

describe('lineFit', () => {
  it('leaves a line that fits alone', () => {
    expect(lineFit(four, 470, 10)).toEqual({ scale: 1, pans: false });
    expect(lineFit([], 470, 10)).toEqual({ scale: 1, pans: false });
  });

  it('shrinks a line that nearly fits, only as much as it has to', () => {
    const { scale, pans } = lineFit(four, 390, 10);
    expect(pans).toBe(false);
    expect(scale).toBeLessThanOrEqual(0.8);
    expect(scale).toBeGreaterThan(0.79);
  });

  it('counts what is under a word, which stays its size', () => {
    // The first word's reading is as wide as its Hebrew: the others make up the difference.
    const { scale } = lineFit([word(100, 100), ...four.slice(1)], 390, 10);
    expect(100 + 3 * 100 * scale + 70).toBeLessThanOrEqual(390);
    expect(scale).toBeLessThan(0.75);
  });

  it('pans a line at full size rather than make it too small to read', () => {
    expect(lineFit(four, 70 + 400 * MIN_SCALE - 1, 10)).toEqual({ scale: 1, pans: true });
    expect(lineFit(four, 70 + 400 * MIN_SCALE + 1, 10).pans).toBe(false);
  });

  it('gives up less of its size on a phone', () => {
    // The line that shrank to 80% above: a phone keeps it big, and pans.
    expect(lineFit(four, 390, 10, MIN_SCALE_NARROW)).toEqual({ scale: 1, pans: true });
    const close = lineFit(four, 70 + 400 * 0.9, 10, MIN_SCALE_NARROW);
    expect(close.pans).toBe(false);
    expect(close.scale).toBeGreaterThan(0.89);
  });
});

describe('panTo', () => {
  const view = { left: 0, right: 400 };

  it('puts a word in the middle of what shows', () => {
    expect(panTo({ left: 150, right: 250 }, view, 16)).toBe(0);
    // Off to the left, as the next word is: the view moves left to it.
    expect(panTo({ left: -50, right: 50 }, view, 16)).toBe(-200);
    expect(panTo({ left: 300, right: 500 }, view, 16)).toBe(200);
  });

  it('starts a word wider than the screen at its right edge', () => {
    expect(panTo({ left: -100, right: 380 }, view, 16)).toBe(-4);
    expect(panTo({ left: 100, right: 600 }, view, 16)).toBe(216);
  });
});
