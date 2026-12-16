import { describe, expect, it } from 'vitest';
import { HET_TIP_CHANCE, hasHet, hasHetShortcut, shouldShowHetTip, typeHetShortcut } from './hetShortcut';
import { TRANSLIT_SOUNDS } from '../copy/translit';
import { normalizeAnswer } from './words';

describe('the x shortcut for ẖ', () => {
  it('turns every x, in either case, into ẖ', () => {
    expect(typeHetShortcut('xyh')).toBe('ẖyh');
    expect(typeHetShortcut('ruaX')).toBe('ruaẖ');
    expect(typeHetShortcut('hxshkh')).toBe('hẖshkh');
    expect(hasHetShortcut('yom')).toBe(false);
  });

  it('keeps the length, so the cursor stays put', () => {
    expect(typeHetShortcut('xyx')).toHaveLength(3);
  });

  it("can't stand for anything else: no letter or vowel is written with an x", () => {
    expect([...TRANSLIT_SOUNDS].some((sound) => sound.includes('x'))).toBe(false);
  });
});

describe('the tip for it', () => {
  const show = (over: Partial<Parameters<typeof shouldShowHetTip>[0]>) =>
    shouldShowHetTip({ het: true, desktop: true, off: false, roll: 0, ...over });

  it('shows now and then after an answer with Het in it, on a computer', () => {
    expect(show({ roll: 0.01 })).toBe(true);
    expect(show({ roll: HET_TIP_CHANCE })).toBe(false);
    expect(show({ roll: 0.5 })).toBe(false);
    expect(HET_TIP_CHANCE).toBe(0.05);
  });

  it('never shows without Het, on a phone, or once turned off', () => {
    expect(show({ het: false })).toBe(false);
    expect(show({ desktop: false })).toBe(false);
    expect(show({ off: true })).toBe(false);
  });

  it('finds Het in an answer, however it was typed', () => {
    expect(hasHet('ẖyh')).toBe(true);
    expect(hasHet('ẖyh')).toBe(true); // h + combining macron below
    expect(hasHet(normalizeAnswer('ḥyh'))).toBe(true); // the scholarly ḥ
    expect(hasHet('hyh')).toBe(false);
  });
});
