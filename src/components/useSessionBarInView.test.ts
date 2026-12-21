import { describe, expect, it } from 'vitest';
import { barScrollTarget } from './useSessionBarInView';

describe('barScrollTarget', () => {
  it('leaves the page alone when the bar is in view', () => {
    expect(barScrollTarget({ barTop: 80, boxBottom: 390, viewTop: 0, viewHeight: 440 })).toBeNull();
    expect(barScrollTarget({ barTop: 80, boxBottom: 390, viewTop: 80, viewHeight: 440 })).toBeNull();
  });

  it('brings the bar back, with a little room above it, when the page slid past it', () => {
    // Safari slid the page 104px up to show the box; the bar is at 76.
    expect(barScrollTarget({ barTop: 76, boxBottom: 390, viewTop: 104, viewHeight: 440 })).toBe(68);
  });

  it('keeps the box in view above the keyboard when there is no room for both', () => {
    // A small phone: only 300px show above the keyboard.
    expect(barScrollTarget({ barTop: 76, boxBottom: 390, viewTop: 140, viewHeight: 300 })).toBe(98);
  });

  it("doesn't move when keeping the box in view leaves nowhere to go", () => {
    expect(barScrollTarget({ barTop: 76, boxBottom: 390, viewTop: 98, viewHeight: 300 })).toBeNull();
  });
});
