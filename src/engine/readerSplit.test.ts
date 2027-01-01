import { describe, expect, it } from 'vitest';
import { panelLimits, panelWidth, slideOf } from './readerSplit';

describe('panelWidth', () => {
  it('is as drawn at the widths it was drawn at, and in between them elsewhere', () => {
    expect([1024, 1280, 1600].map((total) => panelWidth(total))).toEqual([430, 520, 762]);
    expect(panelWidth(1152)).toBe(475);
    expect(panelWidth(1920)).toBe(Math.round((1920 * 762) / 1600));
  });

  it('goes where it is dragged, within its limits', () => {
    expect(panelWidth(1280, 600)).toBe(600);
    expect(panelWidth(1280, 100)).toBe(410);
    expect(panelWidth(1280, 1200)).toBe(704);
    // Dragged wide in a wide window, then the window made narrower.
    expect(panelWidth(1024, 900)).toBe(544);
  });

  it('leaves the text 480px, and the round 380px, in any window the two are shown in', () => {
    for (let total = 960; total <= 3000; total += 20) {
      const { min, max } = panelLimits(total);
      expect(min, `${total}`).toBeGreaterThanOrEqual(380);
      expect(total - max, `${total}`).toBeGreaterThanOrEqual(480);
      expect(max).toBeGreaterThanOrEqual(min);
      expect(panelWidth(total)).toBeGreaterThanOrEqual(min);
      expect(panelWidth(total)).toBeLessThanOrEqual(max);
    }
  });
});

describe('slideOf', () => {
  const page = '/practice/bible/genesis/1-1';

  it("is in from a section's page to its round, and out on the way back", () => {
    expect(slideOf(page, `${page}/read`)).toBe('in');
    expect(slideOf(`${page}/read`, page)).toBe('out');
  });

  it('is neither for the next round in the same panel, or anywhere else', () => {
    expect(slideOf(`${page}/read`, `${page}/read`)).toBeNull();
    expect(slideOf(`${page}/read`, '/practice/bible/genesis/part-1')).toBeNull();
    expect(slideOf('/lessons', `${page}/read`)).toBeNull();
    expect(slideOf(page, '/practice/bible/genesis/2-4/read')).toBeNull();
  });
});
