// Reading a word a syllable at a time (Sight Reading Syllables): the answer is its
// transliteration with a hyphen between syllables, `be-re-shit` for בְּרֵאשִׁית.
//
// An answer is read in two steps. Its sounds are what's left without the hyphens,
// right or not as in Sight Reading Vowels. When they're right, each hyphen is put
// where it falls among the word's letters, which gives a split to mark the way the
// syllable split practices do (src/engine/syllables.ts). So a word read right but
// split wrong is told apart from one read wrong.

import { markSplit, syllablesIn, through, type SplitNote, type SplitPart, type SplitWord } from './syllables';
import { isRight, normalizeAnswer, readingsOf, type WordItem } from './words';

/** What can go between two syllables: a hyphen (or a dash or maqaf typed for one), a dot, or a space. */
const BETWEEN = /[\s\-‐‑‒–—−־·.]+/;

/** An answer's syllables as typed, tidied up: ['be', 're', 'shit']. */
export const typedSyllables = (answer: string): string[] =>
  answer
    .split(BETWEEN)
    .map(normalizeAnswer)
    .filter((s) => s !== '');

/** An answer without its hyphens, to compare the way Sight Reading Vowels does. */
export const withoutHyphens = (answer: string): string => typedSyllables(answer).join('');

/** Every way each letter of `item` can be typed so that together they make `typed`. */
function waysToRead(item: WordItem, typed: string): string[][] {
  const from = (i: number, at: number): string[][] => {
    if (i === item.letters.length) return at === typed.length ? [[]] : [];
    return readingsOf(item.letters[i])
      .filter((r) => typed.startsWith(r, at))
      .flatMap((r) => from(i + 1, at + r.length).map((rest) => [r, ...rest]));
  };
  return from(0, 0);
}

export interface SplitReading {
  right: boolean;
  /** Where the hyphens split the word, as in SplitWord.breaks. */
  picked: number[];
  /** Every hyphen falls beside a letter (or through a doubled one). One inside a letter and its vowel (`mavd-il`) can't be shown on the Hebrew. */
  whole: boolean;
  /** What's off about the split, in reading order. */
  notes: SplitNote[];
}

/** How a doubled letter is typed on its own (`m` for מַּ), or undefined for one that isn't doubled. */
const doubledLetter = (part: SplitPart): string | undefined => (part.dagesh?.doubles ? part.dagesh.halves[0].translit : undefined);

/** Where the hyphens fall when the letters are typed as `ways`. */
function splitAt(word: SplitWord, syllables: string[], ways: string[]): SplitReading {
  const starts = ways.map((_, i) => ways.slice(0, i).join('').length);
  const picked: number[] = [];
  let whole = true;
  let at = 0;
  for (const syllable of syllables.slice(0, -1)) {
    at += syllable.length;
    // A silent letter is typed as nothing, so a hyphen can be on either side of it: the right side, when one of them is.
    const beside = starts.flatMap((start, i) => (i > 0 && start === at ? [i] : []));
    const inside = starts.findIndex((start, i) => {
      const once = doubledLetter(word.parts[i]);
      return once !== undefined && ways[i].startsWith(once + once) && at === start + once.length;
    });
    if (inside >= 0) picked.push(through(inside));
    else if (beside.length > 0) picked.push(beside.find((i) => word.breaks.includes(i)) ?? beside.at(-1)!);
    else whole = false;
  }
  const { mark, notes } = markSplit(word, picked);
  return { right: whole && mark === 'right', picked, whole, notes };
}

/** How an answer whose sounds are right splits the word; null when they aren't right. */
export function readSplit(item: WordItem, word: SplitWord, answer: string): SplitReading | null {
  const syllables = typedSyllables(answer);
  const splits = waysToRead(item, syllables.join('')).map((ways) => splitAt(word, syllables, ways));
  // Letters that can be typed more than one way can line up more than one way too: the one that fits best.
  return splits.sort((a, b) => Number(b.right) - Number(a.right) || Number(b.whole) - Number(a.whole) || a.notes.length - b.notes.length)[0] ?? null;
}

/** Read right, but in one piece (`bereshit`): the hyphens were missed, not the Hebrew. A word of one syllable has none to type. */
export const isUnsplit = (item: WordItem, word: SplitWord, answer: string): boolean =>
  word.breaks.length > 0 && typedSyllables(answer).length === 1 && isRight(item, withoutHyphens(answer));

/** A Sheva read as the other kind: a silent one said (`ma-ve-dil`), or a vocal one left out (`bre-shit`). */
export interface ShevaSlip {
  /** Which of the word's letters it's under. */
  at: number;
  /** Whether that Sheva is vocal. */
  vocal: boolean;
}

/** The first Sheva an answer read as the other kind, when that's all its sounds got wrong. Null otherwise. */
export function findShevaSlip(item: WordItem, word: SplitWord, answer: string): ShevaSlip | null {
  const typed = withoutHyphens(answer);
  if (isRight(item, typed)) return null;
  const parts = item.pointed?.parts ?? [];
  const either: WordItem = {
    ...item,
    letters: item.letters.map((l, i) => (word.parts[i].sheva ? { ...l, also: [...readingsOf(parts[i].letter), ...readingsOf(parts[i].letter).map((r) => `${r}e`)] } : l)),
  };
  const ways = waysToRead(either, typed)[0];
  const at = ways?.findIndex((r, i) => !readingsOf(item.letters[i]).includes(r)) ?? -1;
  return at < 0 ? null : { at, vocal: word.parts[at].sheva!.said !== 'silent' };
}

/**
 * Each of the word's syllables against what was typed for it: null when it's
 * right, otherwise what was typed. Null altogether when the answer doesn't have
 * as many syllables as the word, as there's no saying which was typed for which.
 */
export function markSyllables(item: WordItem, word: SplitWord, answer: string): (string | null)[] | null {
  const typed = typedSyllables(answer);
  const syllables = syllablesIn(word);
  if (typed.length !== syllables.length) return null;
  // The word's own letters, by part, for every way each can be typed. Half of a doubled letter is typed once.
  const waysOf = new Map<SplitPart, string[]>();
  word.parts.forEach((part, i) => {
    const ways = readingsOf(item.letters[i]);
    const once = doubledLetter(part);
    if (once === undefined) return waysOf.set(part, ways);
    waysOf.set(part.dagesh!.halves[0], [once]);
    waysOf.set(part.dagesh!.halves[1], ways.filter((r) => !r.startsWith(once + once)));
  });
  return syllables.map((s, i) => {
    const ways = s.parts.reduce<string[]>((all, p) => all.flatMap((a) => waysOf.get(p)!.map((r) => a + r)), ['']);
    return ways.includes(typed[i]) ? null : typed[i];
  });
}
