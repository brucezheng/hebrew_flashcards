// Vowel marks on letters, for the Vowel Marks lesson's demos: which vowel marks
// there are (the vowel points, not vowel letters like ִי or וֹ), which letters
// each one goes on, and how a letter with a vowel mark reads.

import { ALPHABET } from './chart';
import { DAGESH, nfc, SHEWA, SHIN_DOT, SIN_DOT } from './hebrew';
import type { LetterEntry, VowelEntry } from './types';

/** The letters made in the throat. The hateph vowels go (almost) only under these. */
export const GUTTURALS = ['א', 'ה', 'ח', 'ע'];
/** The silent letters: at the start of a word their `'` isn't written (TRANSLITERATION.md), so אַ is `a`. */
const SILENT = ['א', 'ע'];
const HATEPH = ['ֱ', 'ֲ', 'ֳ'];
const HOLEM = 'ֹ';
const SEGOL = '\u05B6';
const PATAH = '\u05B7';

/**
 * What the Hebrew voice says for a reduced vowel: the full vowel it sounds like.
 * Said on its own, Shewa is often silent (on Alef, nothing at all), and a hateph
 * vowel can be cut short, so Shewa is said as Segol (its `e`), Hateph patah as
 * Patah, Hateph segol as Segol and Hateph qamets as Holem (its `o`).
 */
const SPOKEN_AS: Record<string, string> = {
  [SHEWA]: SEGOL,
  '\u05B2': PATAH,
  '\u05B1': SEGOL,
  '\u05B3': HOLEM,
};

/** A pointed form as the Hebrew voice should say it: its reduced vowels said as full ones. */
export function spoken(form: string): string {
  return nfc(Array.from(nfc(form), (c) => SPOKEN_AS[c] ?? c).join(''));
}

/** The vowel marks: every vowel but those written with a vowel letter (ִי, וֹ, וּ, ָה…). */
export function vowelMarks(vowels: VowelEntry[]): VowelEntry[] {
  return vowels.filter((v) => v.kind !== 'vowel letter');
}

/**
 * Whether a vowel mark goes on a letter (one of the 22): the hateph vowels only
 * on the throat letters, and any other on any letter, except Holem on Vav,
 * which is Holem vav, a vowel letter.
 */
export function takesVowel(letter: string, vowel: VowelEntry): boolean {
  if (HATEPH.includes(vowel.sign)) return GUTTURALS.includes(letter);
  if (vowel.sign === HOLEM && letter === 'ו') return false;
  return true;
}

/** The letters a vowel mark goes on, in alphabet order. */
export function lettersFor(vowel: VowelEntry): string[] {
  return ALPHABET.filter((letter) => takesVowel(letter, vowel));
}

export interface LetterOptions {
  /** With a dagesh: only for a letter that has a dagesh form. */
  dagesh?: boolean;
  /** Which dot ש has (ignored for other letters). */
  dot?: 'shin' | 'sin';
}

/** A letter with its dagesh or Shin/Sin dot, as asked, and a vowel mark if given (NFC). */
export function pointed(letter: string, { dagesh = false, dot = 'shin' }: LetterOptions, vowel?: VowelEntry): string {
  const dotMark = letter === 'ש' ? (dot === 'sin' ? SIN_DOT : SHIN_DOT) : '';
  return nfc(letter + (dagesh ? DAGESH : '') + dotMark + (vowel?.sign ?? ''));
}

export interface Syllable {
  /** The letter with its marks and the vowel mark: בַּ. */
  form: string;
  /** What to have the Hebrew voice say for it (see `spoken`): בְּ is said as בֶּ. */
  speech: string;
  /** The letter as written, without the vowel: בּ. */
  letterForm: string;
  /** The letter's own card: Bet, for בּ. */
  card: LetterEntry;
  /** The letter's transliteration here: empty for a silent letter at the start. */
  consonant: string;
  /** The two together: `ba`. */
  translit: string;
  /** With Shewa, which can also be silent: the reading then (`b`). Not for a silent letter, which would read as nothing. */
  silent?: string;
}

/** A letter with a vowel mark, and how it reads as a syllable on its own. */
export function syllable(letter: string, options: LetterOptions, vowel: VowelEntry, byLetter: Map<string, LetterEntry>): Syllable {
  const letterForm = pointed(letter, options);
  const card = byLetter.get(letterForm);
  if (!card) throw new Error(`No letter ${letterForm} in the alphabet data`);
  const consonant = SILENT.includes(letter) ? '' : card.translit;
  return {
    form: pointed(letter, options, vowel),
    speech: spoken(pointed(letter, options, vowel)),
    letterForm,
    card,
    consonant,
    translit: consonant + vowel.translit,
    silent: vowel.sign === SHEWA && consonant ? consonant : undefined,
  };
}
