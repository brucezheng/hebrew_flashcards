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

export const LETTER_SOUNDS: Record<string, LetterSoundsWord> = { yom: YOM };
