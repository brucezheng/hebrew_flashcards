import { describe, expect, it } from 'vitest';
import { keyTakesOver, nextStep } from './autoPlay';

describe('nextStep', () => {
  it('moves on one step at a time', () => {
    expect(nextStep(0, 9)).toBe(1);
    expect(nextStep(7, 9)).toBe(8);
  });

  it('stops after the last step', () => {
    expect(nextStep(8, 9)).toBeNull();
  });

  it('goes back to the first step when it loops', () => {
    expect(nextStep(8, 9, true)).toBe(0);
    expect(nextStep(3, 9, true)).toBe(4);
  });

  it('has nowhere to go with one step or none', () => {
    expect(nextStep(0, 1, true)).toBeNull();
    expect(nextStep(0, 0)).toBeNull();
  });
});

describe('keyTakesOver', () => {
  it('counts any key on a control', () => {
    expect(keyTakesOver('ArrowDown', true)).toBe(true);
    expect(keyTakesOver('Enter', true)).toBe(true);
  });

  it("doesn't count scrolling the page with nothing focused", () => {
    expect(keyTakesOver('ArrowDown', false)).toBe(false);
    expect(keyTakesOver('PageDown', false)).toBe(false);
    expect(keyTakesOver(' ', false)).toBe(false);
  });

  it('counts other keys with nothing focused', () => {
    expect(keyTakesOver('Tab', false)).toBe(true);
    expect(keyTakesOver('a', false)).toBe(true);
  });
});
