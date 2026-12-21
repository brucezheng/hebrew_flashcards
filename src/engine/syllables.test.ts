import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { VOWEL_WORDS } from '../data/vowelWords';
import { nfc } from './hebrew';
import { pointedWordItem } from './pointedWords';
import { advanceSplit, isUntouched, markOpenClosed, markSplit, syllableEnd, splitWord, startSplitPractice, syllablesIn, type SplitWord } from './syllables';
import { letterTable } from './words';

const table = letterTable(courseLetters, new Set(['ב', 'כ', 'פ']));
/** A word from Sight Reading Vowels' bank, ready to split. */
const word = (w: string): SplitWord => {
  const entry = VOWEL_WORDS.find((x) => nfc(x.word) === nfc(w));
  if (!entry) throw new Error(`${w} isn't in the bank`);
  return splitWord(pointedWordItem(entry, table, vowels));
};
/** A word's syllables as `ha·'a·rets`, and open or closed as `o o c`. */
const reads = (w: SplitWord, breaks?: number[]) => syllablesIn(w, breaks).map((s) => s.translit).join('·');
const kinds = (w: SplitWord) => syllablesIn(w).map((s) => (s.closed ? 'c' : 'o')).join(' ');

describe('splitting a word into syllables', () => {
  it('starts a syllable at every letter with a vowel', () => {
    expect(reads(word('הָאָרֶץ'))).toBe("ha·'a·rets");
    expect(kinds(word('הָאָרֶץ'))).toBe('o o c');
    expect(reads(word('אָדָם'))).toBe('a·dam');
    expect(reads(word('עֶרֶב'))).toBe('e·rev');
    expect(reads(word('הָרֹמֶשֶׂת'))).toBe('ha·ro·me·set');
    expect(kinds(word('הָרֹמֶשֶׂת'))).toBe('o o o c');
  });

  it('keeps a silent Alef in the syllable before it, which stays open', () => {
    expect(reads(word('בָּרָא'))).toBe('ba·ra');
    expect(kinds(word('בָּרָא'))).toBe('o o');
    expect(word('בָּרָא').parts[2].role).toBe('silent');
  });

  it('reads a vowel letter as part of its syllable, and the letter before Holam vav or Shuruk as starting one', () => {
    expect(reads(word('טוֹב'))).toBe('tov');
    expect(kinds(word('טוֹב'))).toBe('c');
    expect(reads(word('הָאוֹר'))).toBe("ha·'or");
    expect(reads(word('תֹהוּ'))).toBe('to·hu');
    expect(kinds(word('תֹהוּ'))).toBe('o o');
    expect(reads(word('שֵׁנִי'))).toBe('she·ni');
    expect(kinds(word('שֵׁנִי'))).toBe('o o');
    expect(reads(word('גוֹיִם'))).toBe('go·yim');
    expect(reads(word('עָשָׂה'))).toBe('a·sa');
    expect(kinds(word('עָשָׂה'))).toBe('o o');
  });

  it('gives וּ "and" at the start of a word a syllable of its own', () => {
    expect(reads(word('וּבֵין'))).toBe('u·ven');
  });

  it('splits only where a split was picked', () => {
    expect(reads(word('הָאָרֶץ'), [])).toBe("ha'arets");
    expect(reads(word('הָאָרֶץ'), [3, 1])).toBe("ha·'are·ts");
  });
});

describe('marking a split', () => {
  const haarets = word('הָאָרֶץ'); // splits at 1 and 2

  it('is right with every split and no others', () => {
    expect(markSplit(haarets, [2, 1])).toEqual({ mark: 'right', notes: [] });
  });

  it('is close with one split missing, one too many, or one a letter off', () => {
    expect(markSplit(haarets, [1]).mark).toBe('close');
    expect(markSplit(haarets, [1, 2, 3]).mark).toBe('close');
    expect(markSplit(haarets, [1, 3]).mark).toBe('close');
  });

  it('is a miss further off than that', () => {
    expect(markSplit(haarets, []).mark).toBe('miss');
    expect(markSplit(word('הָרֹמֶשֶׂת'), [1]).mark).toBe('miss');
  });

  it('says why each split is off, in reading order', () => {
    const { notes } = markSplit(haarets, [1, 3]);
    expect(notes.map((n) => [n.kind, n.at, n.part.role])).toEqual([
      ['missing', 2, 'vowel'],
      ['extra', 3, 'closing'],
    ]);
    expect(markSplit(word('טוֹב'), [1]).notes[0].part.role).toBe('vowel-letter');
    expect(markSplit(word('בָּרָא'), [1, 2]).notes[0].part.role).toBe('silent');
  });

  it('takes nothing split, before anything has been, as the task misread', () => {
    expect(isUntouched(haarets, [], false)).toBe(true);
    expect(isUntouched(haarets, [], true)).toBe(false);
    expect(isUntouched(word('טוֹב'), [], false)).toBe(false);
  });
});

describe('marking syllables open or closed', () => {
  it('is right when every syllable is, close with one of several off, and says how each ends', () => {
    const mayim = word('מַיִם'); // מַ open, יִם closed
    expect(markOpenClosed(mayim, [false, true])).toEqual({ mark: 'right', wrong: [] });
    expect(markOpenClosed(mayim, [true, true])).toEqual({ mark: 'close', wrong: [0] });
    expect(markOpenClosed(mayim, [true, false])).toEqual({ mark: 'miss', wrong: [0, 1] });
    expect(markOpenClosed(word('יוֹם'), [false]).mark).toBe('miss');
    expect(syllablesIn(word('לֹא')).map(syllableEnd)).toEqual(['silent']);
    expect(syllablesIn(word('תֹהוּ')).map(syllableEnd)).toEqual(['vowel', 'vowel-letter']);
    expect(syllablesIn(mayim).map(syllableEnd)).toEqual(['vowel', 'closing']);
  });
});

describe('a split practice', () => {
  it('sends a missed word back a few words later', () => {
    const words = ['טוֹב', 'עֶרֶב', 'בָּרָא', 'אָדָם', 'הָאָרֶץ'].map(word);
    const missed = advanceSplit(startSplitPractice(words), false, 3);
    expect(missed.queue.map((w) => w.word)).toEqual([words[1], words[2], words[3], words[0], words[4]].map((w) => w.word));
    expect(missed.missed).toBe(1);
    const right = advanceSplit(missed, true, 3);
    expect(right.queue).toHaveLength(4);
    expect(right.correct).toBe(1);
  });
});
