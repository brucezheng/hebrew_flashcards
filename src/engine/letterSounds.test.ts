import { describe, expect, it } from 'vitest';
import { LETTER_SOUNDS } from '../data/letterSounds';
import { checkLetterSounds, letterSoundsSteps, placeSounds, shift, soundsAtStep, type LetterSoundsWord } from './letterSounds';

/** A made-up word, like בית bayt → bet: the a merges into the y. */
const BAYT: LetterSoundsWord = {
  id: 'bayt',
  spelling: 'בית',
  red: 1,
  gloss: 'house',
  stages: [
    {
      id: 'bayt',
      sounds: [
        ['b', 0],
        ['a', null],
        ['y', 1],
        ['t', 2],
      ],
    },
    {
      id: 'bet',
      sounds: [
        ['b', 0],
        ['e', 1],
        ['t', 2],
      ],
    },
  ],
};

describe('letter sounds', () => {
  it('has every word written right', () => {
    for (const word of Object.values(LETTER_SOUNDS)) expect(checkLetterSounds(word), word.id).toEqual([]);
  });

  it('flags a letter with no sound, or two', () => {
    const word: LetterSoundsWord = {
      ...BAYT,
      stages: [
        BAYT.stages[0],
        {
          id: 'bad',
          sounds: [
            ['b', 0],
            ['e', 0],
            ['t', 2],
          ],
        },
      ],
    };
    expect(checkLetterSounds(word)).toEqual(['bad: letter 0 has 2 sounds, not 1', 'bad: letter 1 has 0 sounds, not 1']);
  });

  it('has the letters, their sounds alone, then each point in time', () => {
    expect(letterSoundsSteps(BAYT)).toBe(4);
    const said = (step: number) => soundsAtStep(BAYT, step).map(([text]) => text).join('');
    expect([0, 1, 2, 3].map(said)).toEqual(['byt', 'byt', 'bayt', 'bet']);
  });

  it('knows a sound by its letter, and a vowel no letter writes by the letter before it', () => {
    expect(placeSounds(BAYT.stages[0].sounds).map((s) => s.id)).toEqual(['l0', 'v0', 'l1', 'l2']);
    expect(
      placeSounds([
        ['a', null],
        ['m', 0],
        ['e', null],
        ['i', null],
      ]).map((s) => s.id),
    ).toEqual(['vs', 'l0', 'v0', 'v0-2']);
  });

  it('keeps the vowels after one that drops out as they were, and lets it fall away with no changed sound next to it', () => {
    const [then, now] = LETTER_SOUNDS.uvekhol.stages;
    expect(shift(then.sounds, now.sounds).dropped).toEqual([{ id: 'v0', into: undefined }]);
    expect(shift(then.sounds, now.sounds).kept).toEqual([
      { id: 'l0', changed: false },
      { id: 'l1', changed: false },
      { id: 'v1', changed: false },
      { id: 'l2', changed: false },
      { id: 'v2', changed: false },
      { id: 'l3', changed: false },
    ]);
  });

  it('merges a dropped vowel into the changed sound before it when the one after it stays the same, and splits it back out', () => {
    const [then, , now] = LETTER_SOUNDS.uvekhol.stages;
    expect(shift(then.sounds, now.sounds).dropped).toEqual([{ id: 'v0', into: 'l0' }]);
    expect(shift(now.sounds, then.sounds).added).toEqual([{ id: 'v0', from: 'l0' }]);
  });

  it('turns a sound into what it became, and merges a dropped vowel into the sound after it', () => {
    expect(shift(BAYT.stages[0].sounds, BAYT.stages[1].sounds)).toEqual({
      kept: [
        { id: 'l0', changed: false },
        { id: 'l1', changed: true },
        { id: 'l2', changed: false },
      ],
      added: [],
      dropped: [{ id: 'v0', into: 'l1' }],
    });
  });

  it('splits it back out of that sound going the other way', () => {
    expect(shift(BAYT.stages[1].sounds, BAYT.stages[0].sounds).added).toEqual([{ id: 'v0', from: 'l1' }]);
  });

  it('lets a vowel at the end of a word fall away', () => {
    expect(
      shift(
        [
          ['m', 0],
          ['u', null],
        ],
        [['m', 0]],
      ).dropped,
    ).toEqual([{ id: 'v0', into: undefined }]);
  });
});
