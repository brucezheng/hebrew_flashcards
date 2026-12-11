import { describe, expect, it } from 'vitest';
import { keyUsesControl, nextStep } from './autoPlay';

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

describe('keyUsesControl', () => {
  it('counts keys that work a control', () => {
    expect(keyUsesControl('Enter')).toBe(true);
    expect(keyUsesControl(' ')).toBe(true);
    expect(keyUsesControl('ArrowDown')).toBe(true);
  });

  it("doesn't count tabbing past a control, or scrolling the page from one", () => {
    expect(keyUsesControl('Tab')).toBe(false);
    expect(keyUsesControl('Shift')).toBe(false);
    expect(keyUsesControl('PageDown')).toBe(false);
  });
});
