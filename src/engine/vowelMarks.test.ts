import { describe, expect, it } from 'vitest';
import { letters, vowels } from '../data/alphabet';
import { nfc } from './hebrew';
import { GUTTURALS, lettersFor, pointed, spoken, syllable, takesVowel, vowelMarks } from './vowelMarks';

const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
const marks = vowelMarks(vowels);
const vowel = (name: string) => marks.find((v) => v.name === name)!;

describe('vowel marks', () => {
  it('are the vowel points, without the vowel letters', () => {
    expect(marks.map((v) => v.name)).toEqual([
      'Qamets', 'Patah', 'Tsere', 'Segol', 'Hireq', 'Holem', 'Qibbuts', 'Shewa', 'Hateph patah', 'Hateph segol', 'Hateph qamets',
    ]);
  });

  it('go on every letter, except the hateph vowels (throat letters only) and Holem on Vav', () => {
    expect(lettersFor(vowel('Patah'))).toHaveLength(22);
    expect(lettersFor(vowel('Hateph patah'))).toEqual(GUTTURALS);
    expect(takesVowel('ו', vowel('Holem'))).toBe(false);
    expect(takesVowel('ו', vowel('Hireq'))).toBe(true);
  });

  it('read as the letter, as written, then the vowel', () => {
    expect(syllable('ב', { dagesh: true }, vowel('Patah'), byLetter)).toMatchObject({ form: nfc('בַּ'), translit: 'ba' });
    expect(syllable('ב', {}, vowel('Patah'), byLetter)).toMatchObject({ form: nfc('בַ'), translit: 'va' });
    expect(syllable('ש', { dot: 'sin' }, vowel('Holem'), byLetter)).toMatchObject({ form: nfc('שֹׂ'), translit: 'so' });
    expect(syllable('ש', {}, vowel('Hireq'), byLetter).translit).toBe('shi');
    expect(syllable('ח', {}, vowel('Hateph patah'), byLetter).translit).toBe('ẖa');
  });

  it('leave out a silent letter, which starts the word', () => {
    expect(syllable('א', {}, vowel('Segol'), byLetter).translit).toBe('e');
    expect(syllable('ע', {}, vowel('Qamets'), byLetter).translit).toBe('a');
  });

  it('give Shewa its silent reading too, unless the letter is silent', () => {
    expect(syllable('מ', {}, vowel('Shewa'), byLetter)).toMatchObject({ translit: 'me', silent: 'm' });
    expect(syllable('א', {}, vowel('Shewa'), byLetter).silent).toBeUndefined();
    expect(syllable('מ', {}, vowel('Patah'), byLetter).silent).toBeUndefined();
  });

  it('have the voice say Shewa and the hateph vowels as the full vowels they sound like', () => {
    expect(spoken('אְ')).toBe(nfc('אֶ'));
    expect(syllable('ב', { dagesh: true }, vowel('Shewa'), byLetter).speech).toBe(nfc('בֶּ'));
    expect(spoken('חֲ')).toBe(nfc('חַ'));
    expect(spoken('אֱ')).toBe(nfc('אֶ'));
    expect(spoken('עֳ')).toBe(nfc('עֹ'));
    expect(spoken('שִׂ')).toBe(nfc('שִׂ'));
  });

  it('can be written on every letter they go on', () => {
    for (const v of marks)
      for (const l of lettersFor(v))
        for (const dot of ['shin', 'sin'] as const) expect(() => syllable(l, { dot }, v, byLetter), `${l} ${v.name}`).not.toThrow();
    expect(pointed('כ', { dagesh: true })).toBe(nfc('כּ'));
  });
});
