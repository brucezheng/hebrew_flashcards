import { describe, expect, it } from 'vitest';
import { letters, vowels } from '../data/alphabet';
import { groupLayout, placement, VOWEL_GROUPS } from '../data/vowelGroups';
import { PRONUNCIATIONS, stepPronunciations, VOWEL_RECORDINGS, VOWEL_SOUNDS } from '../data/vowelSounds';
import { nfc } from './hebrew';
import { GUTTURALS, lettersFor, pointed, syllable, takesVowel, vowelMarks } from './vowelMarks';

const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
const marks = vowelMarks(vowels);
const vowel = (name: string) => marks.find((v) => v.name === name)!;

describe('vowel marks', () => {
  it('are the vowel points, without the vowel letters', () => {
    expect(marks.map((v) => v.name)).toEqual([
      'Kamats', 'Patah', 'Tsere', 'Seggol', 'Hirik', 'Holam', 'Kubbuts', 'Sheva', 'Hataf patah', 'Hataf seggol', 'Hataf kamats',
    ]);
  });

  it('go on every letter, except the hataf vowels (throat letters only) and Holam on Vav', () => {
    expect(lettersFor(vowel('Patah'))).toHaveLength(22);
    expect(lettersFor(vowel('Hataf patah'))).toEqual(GUTTURALS);
    expect(takesVowel('ו', vowel('Holam'))).toBe(false);
    expect(takesVowel('ו', vowel('Hirik'))).toBe(true);
  });

  it('read as the letter, as written, then the vowel', () => {
    expect(syllable('ב', { dagesh: true }, vowel('Patah'), byLetter)).toMatchObject({ form: nfc('בַּ'), translit: 'ba' });
    expect(syllable('ב', {}, vowel('Patah'), byLetter)).toMatchObject({ form: nfc('בַ'), translit: 'va' });
    expect(syllable('ש', { dot: 'sin' }, vowel('Holam'), byLetter)).toMatchObject({ form: nfc('שֹׂ'), translit: 'so' });
    expect(syllable('ש', {}, vowel('Hirik'), byLetter).translit).toBe('shi');
    expect(syllable('ח', {}, vowel('Hataf patah'), byLetter).translit).toBe('ẖa');
  });

  it('leave out a silent letter, which starts the word', () => {
    expect(syllable('א', {}, vowel('Seggol'), byLetter).translit).toBe('e');
    expect(syllable('ע', {}, vowel('Kamats'), byLetter).translit).toBe('a');
  });

  it('give Sheva its silent reading too, unless the letter is silent', () => {
    expect(syllable('מ', {}, vowel('Sheva'), byLetter)).toMatchObject({ translit: 'me', silent: 'm' });
    expect(syllable('א', {}, vowel('Sheva'), byLetter).silent).toBeUndefined();
    expect(syllable('מ', {}, vowel('Patah'), byLetter).silent).toBeUndefined();
  });

  it('can be written on every letter they go on', () => {
    for (const v of marks)
      for (const l of lettersFor(v))
        for (const dot of ['shin', 'sin'] as const) expect(() => syllable(l, { dot }, v, byLetter), `${l} ${v.name}`).not.toThrow();
    expect(pointed('כ', { dagesh: true })).toBe(nfc('כּ'));
  });

  it('have a sound in each pronunciation, and every recording is in public/audio', () => {
    for (const id of PRONUNCIATIONS) expect(Object.keys(VOWEL_SOUNDS[id]).sort(), id).toEqual(marks.map((v) => v.name).sort());
    const inPublic = Object.keys(import.meta.glob('../../public/audio/vowels/*', { query: '?url', eager: true }));
    for (const { file } of Object.values(VOWEL_RECORDINGS)) expect(inPublic, file).toContain(`../../public/audio/${file}`);
  });

  it("take each chart step's pronunciation from the demo's parameter", () => {
    expect(stepPronunciations('tiberian, Tiberian,modern', 3)).toEqual(['tiberian', 'tiberian', 'modern']);
    expect(stepPronunciations('tiberian,modern', 4)).toEqual(['tiberian', 'modern', 'modern', 'modern']);
    expect(stepPronunciations(undefined, 2)).toEqual(['modern', 'modern']);
    expect(stepPronunciations('tiberian', 0)).toEqual(['tiberian']);
    expect(() => stepPronunciations('ashkenazi', 1)).toThrow();
  });

  it('each have a quality and a length, and sort into a grid with one mark to a cell', () => {
    const names = marks.map((v) => v.name);
    expect(Object.keys(VOWEL_GROUPS).sort()).toEqual([...names].sort());
    for (const quality of [false, true])
      for (const length of [false, true]) {
        const { cells } = groupLayout(names, { quality, length });
        const spots = names.map((n) => `${cells[n].row},${cells[n].col}`);
        expect(new Set(spots).size, `quality ${quality}, length ${length}`).toBe(names.length);
      }
    const both = groupLayout(names, { quality: true, length: true });
    expect(both.rows.map((r) => r.quality)).toEqual(['a', 'e', 'i', 'o', 'u', 'none']);
    expect(both.cols.map((c) => c.length)).toEqual(['long', 'short', 'reduced']);
    // Kamats: the a row (2, under the labels) and the long column (2, after the labels).
    expect(both.cells.Kamats).toEqual({ row: 2, col: 2 });
    expect(both.cells.Sheva).toEqual({ row: 7, col: 4 });
    const byQuality = groupLayout(names, { quality: true, length: false });
    expect(byQuality.cells.Hirik).toEqual({ row: 3, col: 2 });
    expect(byQuality.width).toBe(3);
    const byLength = groupLayout(names, { quality: false, length: true });
    expect(byLength.cells['Hataf kamats']).toEqual({ row: 4, col: 3 });
  });

  it('tell a placing in the chart right, close (right row or column) or a miss', () => {
    expect(placement('Seggol', 'e', 'short')).toBe('right');
    expect(placement('Seggol', 'e', 'long')).toBe('close');
    expect(placement('Seggol', 'a', 'short')).toBe('close');
    expect(placement('Seggol', 'o', 'reduced')).toBe('miss');
    expect(placement('Sheva', 'none', 'reduced')).toBe('right');
    expect(placement('Sheva', 'a', 'reduced')).toBe('close');
    expect(() => placement('Shuruk', 'u', 'long')).toThrow();
  });
});
