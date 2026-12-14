// Words for the `letter-sounds` demo (`demo:letter-sounds?word=yom`): a word's
// letters over how it was said, with an arrow from each letter to its sound,
// step by step: the letters, their sounds, then the word at each point in time.
// The letters stay put; the sounds move. That's two steps (the letters, then
// their sounds alone) and one for each point in time, so a word with two points
// in time needs four items in the numbered list after its demo (a test checks).
//
// Each sound is `[what it's written as, the letter that writes it]`: the letter's
// index in the spelling, in reading order (י of יום is 0), or null for a vowel no
// letter writes, which is grey. Every letter needs exactly one sound at each
// point in time (a test checks). How the demo knows what became what is in
// src/engine/letterSounds.ts.

import type { LetterSoundsWord } from '../engine/letterSounds';

/** יום, "day": once yawm, with ו for the w; the aw smoothed out into an o. */
const YOM: LetterSoundsWord = {
  id: 'yom',
  spelling: 'יום',
  red: 1,
  gloss: 'day',
  stages: [
    {
      id: 'yawm',
      sounds: [
        ['y', 0],
        ['a', null],
        ['w', 1],
        ['m', 2],
      ],
    },
    {
      id: 'yom',
      sounds: [
        ['y', 0],
        ['o', 1],
        ['m', 2],
      ],
    },
  ],
};

/**
 * ובכל, "and over all" (וּבְכָל, Genesis 1:26): ו "and", said we, on בְּכָל
 * bekhol. Two vocal shevas can't come in a row, so the first dropped out, leaving
 * wvekhol (a step worked out, never written), and since a Hebrew word can't start
 * with two consonants, the w became a u. ב is v after a vowel either way.
 */
const UVEKHOL: LetterSoundsWord = {
  id: 'uvekhol',
  spelling: 'ובכל',
  red: 0,
  gloss: 'and over all',
  stages: [
    {
      id: 'wevekhol',
      sounds: [
        ['w', 0],
        ['e', null],
        ['v', 1],
        ['e', null],
        ['kh', 2],
        ['o', null],
        ['l', 3],
      ],
    },
    {
      id: 'wvekhol',
      sounds: [
        ['w', 0],
        ['v', 1],
        ['e', null],
        ['kh', 2],
        ['o', null],
        ['l', 3],
      ],
    },
    {
      id: 'uvekhol',
      sounds: [
        ['u', 0],
        ['v', 1],
        ['e', null],
        ['kh', 2],
        ['o', null],
        ['l', 3],
      ],
    },
  ],
};

export const LETTER_SOUNDS: Record<string, LetterSoundsWord> = { yom: YOM, uvekhol: UVEKHOL };
