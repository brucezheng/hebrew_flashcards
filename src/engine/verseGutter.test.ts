import { describe, expect, it } from 'vitest';
import { pieceAlong, verseGutter, type TextRect } from './verseGutter';

const page = { width: 300, lineHeight: 40 };
/** Text on a line (from 0), from `right` to `left`. */
const on = (line: number, right: number, left: number): TextRect => ({ right, left, top: line * 40 + 8, bottom: line * 40 + 32 });

describe('verseGutter', () => {
  it('starts a piece as far down its line as the verse starts along it, and ends it at the next', () => {
    const pieces = verseGutter([[on(0, 300, 0), on(1, 300, 150)], [on(1, 150, 0), on(2, 300, 0)]], page);
    expect(pieces).toEqual([
      { y: 1.5, height: 57 },
      { y: 61.5, height: 57 },
    ]);
  });

  it('starts at the top of the line when the verse starts at the line’s start, or nearly', () => {
    expect(verseGutter([[on(0, 300, 0)], [on(1, 290, 0)]], page).map((p) => p.y)).toEqual([1.5, 41.5]);
  });

  it('gives verses that share a line a piece each', () => {
    const pieces = verseGutter([[on(0, 300, 200)], [on(0, 200, 100)], [on(0, 100, 0)]], page);
    expect(pieces.map((p) => Math.round(p.y + p.height))).toEqual([12, 25, 39]);
  });

  it('passes over the empty rect a line break can leave', () => {
    expect(verseGutter([[on(0, 300, 5)], [on(0, 5, 5), on(1, 300, 0)]], page)[1]).toEqual({ y: 41.5, height: 37 });
  });

  it('always draws something', () => {
    expect(Math.min(...verseGutter([[on(0, 300, 296)], [on(0, 285, 0)]], page).map((p) => p.height))).toBe(3);
  });
});

describe('pieceAlong', () => {
  const pieces = [
    { y: 1, height: 20 },
    { y: 24, height: 30 },
    { y: 57, height: 10 },
  ];

  it('is one piece from the first verse to the last', () => {
    expect(pieceAlong(pieces, [0, 1, 2])).toEqual({ y: 1, height: 66 });
    expect(pieceAlong(pieces, [1])).toEqual(pieces[1]);
  });

  it('is nothing with no verses, or before they are drawn', () => {
    expect(pieceAlong(pieces, [])).toBeNull();
    expect(pieceAlong([], [0, 1])).toBeNull();
  });
});
