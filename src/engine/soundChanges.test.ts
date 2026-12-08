import { describe, expect, it } from 'vitest';
import { SOUND_HISTORIES } from '../data/soundChanges';
import { changeSince, checkHistory, ipaText, keyTarget, symbolKeys, transition, type SoundStage, type WordHistory } from './soundChanges';

const stage = (id: string, sounds: SoundStage['sounds']): SoundStage => ({ id, era: id, date: '', spelling: id, sounds, soundsLike: id });

/** A made-up word: a and i merge, then split again; b is added; c drops out. */
const WORD: WordHistory = {
  id: 'test',
  stages: [
    stage('one', [
      { id: 'a', ipa: 'a' },
      { id: 'i', ipa: 'i' },
      { id: 'c', ipa: 'c' },
    ]),
    stage('two', [{ id: 'a', ipa: 'aː', merges: ['i'] }, { id: 'b', ipa: 'b' }]),
    stage('three', [{ id: 'a', ipa: 'eː' }, { id: 'b', ipa: 'b', moved: true }]),
  ],
};

describe('sound changes', () => {
  it('writes a stage as IPA in brackets', () => {
    expect(ipaText(SOUND_HISTORIES.reason.stages[0])).toBe('[ratiˈoːnem]');
    expect(ipaText(SOUND_HISTORIES.reason.stages.at(-1)!)).toBe('[ˈriːzən]');
  });

  it('says how a sound differs from the stage before', () => {
    const [one, two, three] = WORD.stages;
    expect(changeSince(undefined, one.sounds[0])).toBeUndefined();
    expect(changeSince(one, two.sounds[0])).toBe('changed');
    expect(changeSince(one, two.sounds[1])).toBe('added');
    expect(changeSince(two, three.sounds[1])).toBe('moved');
  });

  it('pairs each sound with what it became, going forward', () => {
    expect(transition(WORD, 0, 1)).toEqual({
      kept: [{ id: 'a', changed: true }],
      added: [{ id: 'b', from: undefined }],
      dropped: [
        { id: 'i', into: 'a' },
        { id: 'c', into: undefined },
      ],
    });
  });

  it('splits a merged sound back out, going back', () => {
    expect(transition(WORD, 1, 0).added).toEqual([
      { id: 'i', from: 'a' },
      { id: 'c', from: undefined },
    ]);
  });

  it('remembers a merge across a jump of several stages', () => {
    expect(transition(WORD, 2, 0).added).toContainEqual({ id: 'i', from: 'a' });
    expect(transition(WORD, 0, 2).dropped).toContainEqual({ id: 'i', into: 'a' });
  });

  it('grows a split-off sound out of its parent, and merges it back going the other way', () => {
    const split: WordHistory = {
      id: 'split',
      stages: [
        stage('one', [{ id: 'k', ipa: 'k' }, { id: 'v', ipa: 'iː' }]),
        stage('two', [{ id: 'k', ipa: 'k' }, { id: 'v', ipa: 'ə' }, { id: 'g', ipa: 'i', splitFrom: 'v' }]),
      ],
    };
    expect(transition(split, 0, 1).added).toEqual([{ id: 'g', from: 'v' }]);
    expect(transition(split, 1, 0).dropped).toEqual([{ id: 'g', into: 'v' }]);
    expect(changeSince(split.stages[0], split.stages[1].sounds[2])).toBe('added');
  });

  it('keeps the stress mark as one sound that moves to the front of reason', () => {
    const reason = SOUND_HISTORIES.reason;
    const french = reason.stages.findIndex((s) => s.id === 'old-french');
    const english = reason.stages.findIndex((s) => s.id === 'middle-english');
    expect(transition(reason, french, english).kept).toContainEqual({ id: 'stress', changed: false });
    expect(reason.stages[english].sounds[0]).toMatchObject({ id: 'stress', moved: true });
  });

  it('refuses a history it could not show', () => {
    expect(() => checkHistory({ id: 'x', stages: [] })).toThrow(/no stages/);
    expect(() => checkHistory({ id: 'x', stages: [stage('one', [])] })).toThrow(/no sounds/);
    expect(() =>
      checkHistory({
        id: 'x',
        stages: [
          stage('one', [
            { id: 'a', ipa: 'a' },
            { id: 'a', ipa: 'b' },
          ]),
        ],
      }),
    ).toThrow(/twice/);
  });

  it('splits a sound into the symbols it is written with', () => {
    expect(symbolKeys('oː')).toEqual(['o', 'ː']);
    expect(symbolKeys('ç')).toEqual(['ç']);
    expect(symbolKeys('ˈ')).toEqual(['ˈ']);
  });

  it('has histories it can show', () => {
    for (const word of Object.values(SOUND_HISTORIES)) expect(() => checkHistory(word)).not.toThrow();
  });
});

describe('timeline keys', () => {
  it('moves back with Up or Left and forward with Down or Right, whichever way the timeline runs', () => {
    expect(keyTarget('ArrowUp', 2, 5)).toBe(1);
    expect(keyTarget('ArrowLeft', 2, 5)).toBe(1);
    expect(keyTarget('ArrowDown', 2, 5)).toBe(3);
    expect(keyTarget('ArrowRight', 2, 5)).toBe(3);
  });

  it('stops at either end instead of wrapping', () => {
    expect(keyTarget('ArrowUp', 0, 5)).toBe(0);
    expect(keyTarget('ArrowDown', 4, 5)).toBe(4);
  });

  it('jumps to the first and last time with Home and End', () => {
    expect(keyTarget('Home', 3, 5)).toBe(0);
    expect(keyTarget('End', 1, 5)).toBe(4);
  });

  it('leaves other keys alone', () => {
    expect(keyTarget('Enter', 2, 5)).toBeUndefined();
    expect(keyTarget('Tab', 2, 5)).toBeUndefined();
    expect(keyTarget('a', 2, 5)).toBeUndefined();
  });
});
