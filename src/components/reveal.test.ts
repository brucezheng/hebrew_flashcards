import { describe, expect, it } from 'vitest';
import { toReveal } from './Question';

describe('toReveal', () => {
  const view = { top: 56, bottom: 800 };

  it('scrolls as far as it takes to show all of a card under the screen', () => {
    expect(toReveal({ top: 820, bottom: 1100 }, view)).toBe(312);
  });

  it('counts a card with only its edge showing as out of sight', () => {
    expect(toReveal({ top: 790, bottom: 1100 }, view)).toBe(312);
  });

  it("stays put when it's in sight, or partly", () => {
    expect(toReveal({ top: 400, bottom: 700 }, view)).toBe(0);
    expect(toReveal({ top: 700, bottom: 1100 }, view)).toBe(0);
  });

  it('shows the top of one taller than the screen', () => {
    expect(toReveal({ top: 900, bottom: 2000 }, view)).toBe(900 - 12 - 56);
  });
});
