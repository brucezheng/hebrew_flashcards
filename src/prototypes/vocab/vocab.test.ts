import { describe, expect, it } from 'vitest';
import manifest from '../../../public/audio/manifest.json';
import { nfc } from '../../engine/hebrew';
import { parseTrueFalse } from '../../engine/quiz';
import { protoCopy } from './copy';
import { askOf, clock, dueWords, EMPTY, grade, learn, parseVocab, whenDue } from './store';
import { ELOHIM_QUESTIONS, VERSE, VERSE_TEXT, wordById, WORDS } from './words';

const NOW = new Date(2026, 11, 27, 11).getTime();
const later = (state: typeof EMPTY, days: number) => ({ ...state, daysAhead: state.daysAhead + days });

describe('vocab prototype: words', () => {
  it('has a recording for everything it plays', () => {
    const recorded = new Set(Object.keys(manifest).map(nfc));
    for (const text of [...WORDS.map((w) => w.hebrew), ...VERSE.words.map((w) => w.hebrew), VERSE_TEXT]) expect(recorded.has(nfc(text)), text).toBe(true);
  });

  it('asks only questions with an answer', () => {
    const quiz = parseTrueFalse(protoCopy('elohim', 'Quiz').text);
    for (const q of ELOHIM_QUESTIONS) {
      if (q.kind === 'true-false') expect(quiz[q.index]).toBeDefined();
      else if (q.kind === 'verse') expect(VERSE.words.filter((w) => w.hebrew === wordById(q.word)!.hebrew)).toHaveLength(1);
      else {
        expect(q.options).toContain(q.word);
        expect(q.options.every(wordById)).toBe(true);
      }
    }
  });
});

describe('vocab prototype: review', () => {
  it('brings a learned word back tomorrow, then further apart', () => {
    let s = learn(EMPTY, ['elohim'], NOW);
    expect(dueWords(s, NOW)).toEqual([]);
    expect(whenDue(s, 'elohim', NOW)).toBe('tomorrow');
    s = later(s, 1);
    expect(dueWords(s, NOW)).toEqual(['elohim']);
    s = grade(s, 'elohim', 'good', NOW);
    expect(whenDue(s, 'elohim', NOW)).toBe('in 3 days');
    expect(askOf(s.words.elohim)).toBe('meaning');
    s = grade(later(s, 3), 'elohim', 'good', NOW);
    expect(whenDue(s, 'elohim', NOW)).toBe('in 7 days');
    expect(askOf(s.words.elohim)).toBe('word');
  });

  it('brings a word still being learned back the next day once it is remembered', () => {
    let s = later(learn(EMPTY, ['elohim'], NOW), 1);
    s = grade(s, 'elohim', 'again', NOW);
    expect(dueWords(s, NOW)).toEqual(['elohim']);
    s = grade(s, 'elohim', 'good', NOW);
    expect(whenDue(s, 'elohim', NOW)).toBe('tomorrow');
  });

  it("keeps a word's schedule when its lesson is done again", () => {
    const s = grade(later(learn(EMPTY, ['elohim'], NOW), 1), 'elohim', 'good', NOW);
    expect(learn(s, ['elohim'], NOW)).toBe(s);
  });

  it('loads whatever was saved', () => {
    for (const raw of [null, '', '{', 'null', '[]', '{"words":{"elohim":null,"or":{"box":"x"}},"daysAhead":"2"}']) expect(parseVocab(raw)).toEqual(EMPTY);
    const s = later(learn(EMPTY, ['elohim'], NOW), 2);
    expect(parseVocab(JSON.stringify(s))).toEqual(s);
    expect(new Date(clock(s, NOW)).getDate()).toBe(29);
  });
});
