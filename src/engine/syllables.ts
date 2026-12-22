// Splitting a word into syllables (the Syllables lessons' "## Syllable Split").
//
// A word is shown as its letters, each with its vowel, with a gap between each
// two; tapping a gap splits the word there. The rules the lessons teach:
// - every syllable starts with one letter and has one vowel, so a new syllable
//   starts at each letter with a vowel of its own (רֶ in הָאָרֶץ), or with a
//   Holam vav or Shuruk after it for its vowel (the א of הָאוֹר);
// - a letter with no vowel goes with the syllable before it. Either it closes
//   it (the ץ of רֶץ), or it's part of the vowel before it: a vowel letter (וֹ,
//   the Yod of ִי, a final ה) or a silent Alef (בָּרָא).
// A syllable that ends in a vowel is open (בָּ); one that ends in a letter with
// no vowel that's said is closed (רֶץ).
//
// The word comes read the way Sight Reading Vowels reads it
// (src/engine/pointedWords.ts): its letters each with their vowel, and how each
// is typed. A Shuruk at the start of a word (וּ "and") is a syllable of its own,
// the one syllable that starts with a vowel.

import { nfc, stripPoints } from './hebrew';
import type { WordItem } from './words';

/**
 * What a letter does in its syllable. 'vowel': it has a vowel that's said, so
 * it starts a syllable. 'vowel-letter': it's part of the vowel before it (וֹ,
 * the Yod of ִי, a final ה). 'silent': an Alef with no vowel. 'closing': a
 * letter with no vowel that's said, which closes the syllable before it.
 */
export type SplitRole = 'vowel' | 'vowel-letter' | 'silent' | 'closing';

export interface SplitPart {
  /** The letter with its vowel, as shown (בָּ). */
  form: string;
  /** How it's typed (`ba`); '' for a silent letter. */
  translit: string;
  role: SplitRole;
}

export interface SplitWord {
  /** NFC, as shown. */
  word: string;
  /** The whole word's transliteration. */
  translit: string;
  gloss?: string;
  /** Its letters in reading order, each with its vowel. */
  parts: SplitPart[];
  /** Where it splits: index i means a new syllable starts at parts[i]. Ascending, never 0. */
  breaks: number[];
}

export interface Syllable {
  parts: SplitPart[];
  form: string;
  translit: string;
  /** Ends in a letter with no vowel (רֶץ), rather than in a vowel (בָּ). */
  closed: boolean;
}

/** Vav as a vowel: Holam vav and Shuruk, as Sight Reading Vowels writes them. */
const VAV_VOWELS = new Set([nfc('וֹ'), nfc('וּ')]);

/** What each letter of a word read with its vowels does in its syllable, and where the word splits. */
export function splitWord(item: WordItem): SplitWord {
  const parts = item.pointed?.parts;
  if (!parts || item.pointed?.divine) throw new Error(`Word ${item.word} isn't read letter by letter with its vowels, so it can't be split`);
  const split: SplitPart[] = parts.map((p, i) => {
    const form = item.letters[i].letter;
    const translit = item.letters[i].translit;
    const bare = stripPoints(p.letter.letter);
    let role: SplitRole;
    const vavVowel = (j: number) => j < parts.length && VAV_VOWELS.has(nfc(parts[j].letter.letter));
    if (vavVowel(i)) role = i === 0 ? 'vowel' : 'vowel-letter';
    // A letter before Holam vav or Shuruk has that for its vowel (טוֹב, the א of הָאוֹר).
    else if ((p.vowel && !p.furtive) || vavVowel(i + 1)) role = 'vowel';
    else if (bare === 'א') role = 'silent';
    else if ((bare === 'י' || bare === 'ה') && translit === '') role = 'vowel-letter';
    else role = 'closing';
    return { form, translit, role };
  });
  if (split[0]?.role !== 'vowel') throw new Error(`Word ${item.word}: its first letter has no vowel, so its first syllable has none`);
  const breaks = split.flatMap((p, i) => (i > 0 && p.role === 'vowel' ? [i] : []));
  return { word: item.word, translit: item.translit, gloss: item.gloss, parts: split, breaks };
}

/** A word's syllables, split at `breaks` (the right ones by default). */
export function syllablesIn(word: SplitWord, breaks: number[] = word.breaks): Syllable[] {
  const starts = [0, ...[...new Set(breaks)].filter((b) => b > 0 && b < word.parts.length).sort((a, b) => a - b)];
  return starts.map((start, i) => {
    const parts = word.parts.slice(start, starts[i + 1] ?? word.parts.length);
    return {
      parts,
      form: parts.map((p) => p.form).join(''),
      translit: parts.map((p) => p.translit).join(''),
      closed: parts.at(-1)!.role === 'closing',
    };
  });
}

/** How a word reads with a dash between its syllables: `ha-'a-rets`. */
export const splitTranslit = (word: SplitWord, breaks?: number[]) =>
  syllablesIn(word, breaks)
    .map((s) => s.translit)
    .join('-');

/** How a split fits: right, one split off (a near miss), or further off. */
export type SplitMark = 'right' | 'close' | 'miss';

/**
 * Something a split got wrong, to teach: 'missing', no split before a letter
 * with a vowel of its own; 'extra', a split before one with none.
 */
export interface SplitNote {
  kind: 'missing' | 'extra';
  /** Where: the split goes (or doesn't) before parts[at]. */
  at: number;
  part: SplitPart;
}

export interface SplitResult {
  mark: SplitMark;
  /** In reading order. */
  notes: SplitNote[];
}

/**
 * How `picked` splits `word`, against the right splits. Close when it's one
 * split off: one missing, one too many, or one a letter away from where it goes.
 */
export function markSplit(word: SplitWord, picked: number[]): SplitResult {
  const chosen = new Set(picked);
  const right = new Set(word.breaks);
  const missing = word.breaks.filter((b) => !chosen.has(b));
  const extra = [...chosen].filter((b) => !right.has(b));
  const notes: SplitNote[] = [
    ...missing.map((at) => ({ kind: 'missing' as const, at, part: word.parts[at] })),
    ...extra.map((at) => ({ kind: 'extra' as const, at, part: word.parts[at] })),
  ].sort((a, b) => a.at - b.at);
  if (notes.length === 0) return { mark: 'right', notes };
  const moved = missing.length === 1 && extra.length === 1 && Math.abs(missing[0] - extra[0]) === 1;
  return { mark: notes.length === 1 || moved ? 'close' : 'miss', notes };
}

/**
 * Whether a split looks like the task wasn't understood rather than the word:
 * nothing split at all in a word of more than one syllable, before the learner
 * has split anything in the practice. They get a note on how to split, and
 * another try.
 */
export const isUntouched = (word: SplitWord, picked: number[], everSplit: boolean) => !everSplit && picked.length === 0 && word.breaks.length > 0;

/** How a word's syllables were marked open or closed: right, one syllable off (a near miss), or further off. */
export interface OpenClosedResult {
  mark: SplitMark;
  /** The syllables marked wrong, by index in reading order. */
  wrong: number[];
}

/** Each syllable marked closed (true) or open (false), against the word's own. */
export function markOpenClosed(word: SplitWord, closed: boolean[]): OpenClosedResult {
  const wrong = syllablesIn(word).flatMap((s, i) => (closed[i] === s.closed ? [] : [i]));
  return { mark: wrong.length === 0 ? 'right' : wrong.length === 1 && closed.length > 1 ? 'close' : 'miss', wrong };
}

/** Why a syllable is open or closed: it ends in its vowel, a silent letter, a vowel letter, or a letter with no vowel. */
export const syllableEnd = (s: Syllable): SplitRole => s.parts.at(-1)!.role;

/** A split practice (or an open or closed one): the words left to ask, the current one first. */
export interface SplitPractice {
  queue: SplitWord[];
  correct: number;
  missed: number;
}

export const startSplitPractice = (words: SplitWord[]): SplitPractice => ({ queue: [...words], correct: 0, missed: 0 });

/** Past the current word. A miss sends it back `gap` words later. */
export function advanceSplit(practice: SplitPractice, right: boolean, gap: number): SplitPractice {
  const [current, ...rest] = practice.queue;
  if (!current) return practice;
  if (right) return { ...practice, queue: rest, correct: practice.correct + 1 };
  const at = Math.min(gap, rest.length);
  return { queue: [...rest.slice(0, at), current, ...rest.slice(at)], correct: practice.correct, missed: practice.missed + 1 };
}
