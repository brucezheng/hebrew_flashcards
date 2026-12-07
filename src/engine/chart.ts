// The alphabet chart: the 22 letters, each with its name and sound, laid out
// left to right (the same order as the family tree). Lessons put it on a page
// with `![…](demo:alphabet-chart)`, and can
// mark some letters in red with `?letters=כלמנ`; Play then says only those.

import { nfc } from './hebrew';
import { taughtLetter, type TaughtLetter } from './lessons';
import type { LetterEntry } from './types';

/** The 22 letters, in order. Final forms aren't letters of their own here. */
export const ALPHABET = Array.from('אבגדהוזחטיכלמנסעפצקרשת');

/** Every letter of the alphabet, as the lessons teach it. */
export function alphabetChart(letters: LetterEntry[]): TaughtLetter[] {
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  return ALPHABET.map((letter) => {
    const taught = taughtLetter(letter, byLetter);
    if (!taught) throw new Error(`No letter ${letter} in the alphabet data`);
    return taught;
  });
}

/** What a chart shows under a letter's name: "silent" for Alef and Ayin, else its transliterations ("b/v"). */
export function soundLabel(letter: Pick<TaughtLetter, 'translit' | 'also' | 'sound'>): string {
  return letter.sound === 'silent' ? 'silent' : [letter.translit, ...letter.also].join('/');
}

/**
 * The letters a chart marks, from its `letters` parameter ("כלמנ"; spaces are
 * ignored). Throws on anything that isn't one of the 22 letters, so a typo in a
 * lesson fails the content tests instead of quietly marking nothing.
 */
export function chartMarks(param: string | undefined): string[] {
  const marks = Array.from(nfc(param ?? '')).filter((c) => c.trim());
  const unknown = marks.filter((c) => !ALPHABET.includes(c));
  if (unknown.length) throw new Error(`Not letters of the alphabet chart: ${unknown.join(' ')}`);
  return marks;
}
