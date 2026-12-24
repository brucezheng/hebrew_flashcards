import { describe, expect, it } from 'vitest';
import { SYLLABLE_TIMES } from '../audio/syllableTimes';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import READING_WORDS from '../data/syllableReadingWords.json';
import { nfc } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import { findShevaSlip, isUnsplit, markSyllables, readSplit, typedSyllables } from './syllableReading';
import { isSettled, splitTranslit, splitWord, syllablesIn, through } from './syllables';
import { startWordPractice } from './words';

const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'sight-reading-syllables')!;
const item = (word: string) => {
  const found = lesson.words.find((w) => w.word === nfc(word));
  if (!found) throw new Error(`${word} isn't in the practice`);
  return found;
};
const split = (word: string, answer: string) => readSplit(item(word), splitWord(item(word)), answer);

describe('Sight Reading Syllables', () => {
  it('asks every word it has a recording for, written with every mark, once a round', () => {
    expect(lesson.words.map((w) => w.word).sort()).toEqual(Object.keys(READING_WORDS).map(nfc).sort());
    expect(lesson.words).toHaveLength(25);
    expect(lesson.rounds).toMatchObject({ bySyllable: true, size: 25 });
    expect(startWordPractice(lesson.words, Math.random, lesson.rounds!.size).words).toHaveLength(25);
    expect(new Set(startWordPractice(lesson.words, Math.random, lesson.rounds!.size).words).size).toBe(25);
  });

  it('asks only words the rules split, each with a meaning', () => {
    for (const w of lesson.words) {
      expect(isSettled(splitWord(w)), w.word).toBe(true);
      expect(w.gloss, w.word).toBeTruthy();
    }
  });

  it('takes the answer it shows for each word, which is the one the word list gives', () => {
    for (const [word, answer] of Object.entries(READING_WORDS)) {
      expect(splitTranslit(splitWord(item(word))), word).toBe(answer);
      expect(split(word, answer), word).toMatchObject({ right: true, notes: [] });
      expect(markSyllables(item(word), splitWord(item(word)), answer), word).toEqual(answer.split('-').map(() => null));
    }
  });

  it('has a time for each syllable of each word, so they light up as they are said', () => {
    for (const w of lesson.words) expect(SYLLABLE_TIMES.get(w.word), w.word).toHaveLength(syllablesIn(splitWord(w)).length);
  });
});

describe('typedSyllables', () => {
  it('takes a hyphen, whatever dash was typed for one, or a space', () => {
    for (const answer of ['be-re-shit', 'Be–re—shit', 'be re shit', ' be - re - shit ', '-be-re--shit-', 'be־re·shit']) expect(typedSyllables(answer), answer).toEqual(['be', 're', 'shit']);
  });
});

describe('readSplit', () => {
  it('is right for letters that can be typed or left out', () => {
    for (const answer of ['e-lo-him', 'e-lo-hiym', "'e-lo-him"]) expect(split('אֱלֹהִים', answer)?.right, answer).toBe(true);
    expect(split('בְּרֵאשִׁית', "be-re'-shit")?.right).toBe(true);
    expect(split('הָאָרֶץ', 'ha-a-rets')?.right).toBe(true);
  });

  it('is null when a sound is off', () => {
    expect(split('מַבְדִּיל', 'mav-del')).toBeNull();
    expect(split('מַבְדִּיל', 'ma-ve-dil')).toBeNull();
  });

  it('says which letter a split is off by', () => {
    expect(split('מַבְדִּיל', 'ma-vdil')).toMatchObject({ right: false, whole: true, picked: [1], notes: [{ kind: 'extra', at: 1 }, { kind: 'missing', at: 2 }] });
    expect(split('אֱלֹהִים', 'e-lohim')).toMatchObject({ right: false, notes: [{ kind: 'missing', at: 2 }] });
  });

  it('splits a doubled letter only when it is typed twice', () => {
    expect(split('הַמַּיִם', 'ham-ma-yim')).toMatchObject({ right: true, picked: [through(1), 2] });
    expect(split('הַמַּיִם', 'ha-ma-yim')).toMatchObject({ right: false, notes: [{ kind: 'beside-doubled', at: 1 }] });
    expect(split('הַמַּיִם', 'ha-mma-yim')).toMatchObject({ right: false, notes: [{ kind: 'beside-doubled', at: 1 }] });
    expect(split('הַמַּיִם', 'ham-a-yim')).toMatchObject({ right: false, whole: false, notes: [{ kind: 'missing-doubled', at: 1 }] });
  });

  it('is never right with a hyphen between a letter and its vowel', () => {
    expect(split('מַבְדִּיל', 'mavd-il')).toMatchObject({ right: false, whole: false, notes: [{ kind: 'missing', at: 2 }] });
    expect(split('מַבְדִּיל', 'mav-d-il')).toMatchObject({ right: false, whole: false, notes: [] });
  });
});

describe('isUnsplit', () => {
  it('is a word read right in one piece', () => {
    const word = splitWord(item('אֱלֹהִים'));
    expect(isUnsplit(item('אֱלֹהִים'), word, 'elohim')).toBe(true);
    expect(isUnsplit(item('אֱלֹהִים'), word, 'elohem')).toBe(false);
    expect(isUnsplit(item('אֱלֹהִים'), word, 'elo-him')).toBe(false);
  });
});

describe('findShevaSlip', () => {
  const slip = (word: string, answer: string) => findShevaSlip(item(word), splitWord(item(word)), answer);
  it('finds a silent Sheva said, and a vocal one left out', () => {
    expect(slip('מַבְדִּיל', 'ma-ve-dil')).toEqual({ at: 1, vocal: false });
    expect(slip('בְּרֵאשִׁית', 'bre-shit')).toEqual({ at: 0, vocal: true });
    expect(slip('הַמְּאֹרֹת', "ham-'o-rot")).toEqual({ at: 1, vocal: true });
  });
  it('is null for anything else', () => {
    expect(slip('מַבְדִּיל', 'mav-dil')).toBeNull();
    expect(slip('מַבְדִּיל', 'ma-ve-del')).toBeNull();
    expect(slip('בָּרָא', 'be-ra')).toBeNull();
  });
});

describe('markSyllables', () => {
  const marks = (word: string, answer: string) => markSyllables(item(word), splitWord(item(word)), answer);
  it('puts what was typed on each syllable that is off', () => {
    expect(marks('הַמְּאֹרֹת', "ham-ma-'o-rot")).toEqual([null, 'ma', null, null]);
  });
  it('is null when the syllables do not line up', () => {
    expect(marks('מַבְדִּיל', 'ma-ve-dil')).toBeNull();
  });
});
