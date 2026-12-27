import { describe, expect, it } from 'vitest';
import manifest from '../../../public/audio/manifest.json';
import { PHRASE_VERSES } from '../../data/phrases';
import { nfc } from '../../engine/hebrew';
import { asInText, verseText as textOf } from '../../engine/phraseReading';
import { parseTrueFalse } from '../../engine/quiz';
import { protoCopy } from './copy';
import { lessonsIn, buildCourse } from '../../engine/lessons';
import { courseLetters, vowels } from '../../data/alphabet';
import { course } from '../../data/course';
import { answerWord, clock, dueWords, EMPTY, grade, learn, needsTranslit, parseVocab, READS_AFTER, whenDue } from './store';
import { choiceById, ELOHIM_QUESTIONS, OTHER_WORDS, REVIEW_CHOICES, reviewQuestions, verseText, wordById, WORDS } from './words';
import { dayVerse, DAY_ONE, stopAt } from './verseOfTheDay';
import verseTimes from '../../data/verseTimes.json';

const NOW = new Date(2026, 11, 27, 11).getTime();
const later = (state: typeof EMPTY, days: number) => ({ ...state, daysAhead: state.daysAhead + days });

describe('vocab prototype: words', () => {
  it('has a recording for everything it plays', () => {
    const recorded = new Set(Object.keys(manifest).map(nfc));
    for (const text of [...WORDS, ...OTHER_WORDS].map((w) => w.hebrew).concat(WORDS.map((w) => verseText(w.verse)))) expect(recorded.has(nfc(text)), text).toBe(true);
  });

  it('asks only questions with an answer', () => {
    const quiz = parseTrueFalse(protoCopy('elohim', 'Quiz').text);
    for (const q of ELOHIM_QUESTIONS) {
      if (q.kind === 'true-false') expect(quiz[q.index]).toBeDefined();
      else if (q.kind !== 'verse') {
        expect(q.options).toContain(q.word);
        expect(q.options.every(choiceById)).toBe(true);
      }
    }
  });
});

describe('vocab prototype: verses', () => {
  const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'reading-genesis-1')!;
  const translitOf = new Map((lesson as { words: { word: string; translit: string }[] }).words.map((w) => [asInText(w.word), w.translit]));

  it.each(WORDS.map((w) => [w.id, w] as const))('has %s in its verse, as the text and the app have it', (_, word) => {
    const text = PHRASE_VERSES.find((v) => v.ref === word.verse.reference)!;
    expect(nfc(verseText(word.verse))).toBe(textOf(text));
    for (const w of word.verse.words) expect(w.translit, w.hebrew).toBe(translitOf.get(asInText(w.hebrew)));
    const found = word.verse.words.filter((w) => w.hebrew === word.hebrew);
    expect(found.length).toBeGreaterThan(0);
    // Asked for by its meaning, so nothing else in the verse can mean the same.
    expect(word.verse.words.filter((w) => w.meaning === word.meaning)).toEqual(found);
  });
});

describe('vocab prototype: transliteration', () => {
  it('shows until Full Sight Reading is done, by their own progress or the stage chosen', () => {
    expect(lessonsIn(buildCourse(course, courseLetters, vowels)).map((l) => l.id)).toContain(READS_AFTER);
    const done = { [READS_AFTER]: { completedAt: NOW } };
    expect([needsTranslit('own', {}), needsTranslit('own', done)]).toEqual([true, false]);
    expect([needsTranslit('learning', done), needsTranslit('reads', {})]).toEqual([true, false]);
    expect(parseVocab('{"stage":"reads"}').stage).toBe('reads');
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
    s = grade(later(s, 3), 'elohim', 'good', NOW);
    expect(whenDue(s, 'elohim', NOW)).toBe('in 7 days');
  });

  it('brings a word still being learned back the next day once it is remembered', () => {
    let s = later(learn(EMPTY, ['elohim'], NOW), 1);
    s = grade(s, 'elohim', 'again', NOW);
    expect(dueWords(s, NOW)).toEqual(['elohim']);
    s = grade(s, 'elohim', 'good', NOW);
    expect(whenDue(s, 'elohim', NOW)).toBe('tomorrow');
  });

  it('asks what each word means, then to find each in its verse', () => {
    const mine = ['elohim', 'or', 'tov', 'yom', 'erev'];
    const questions = reviewQuestions(['or', 'elohim'], mine);
    expect(questions.map((q) => [q.kind, q.word])).toEqual([
      ['meaning', 'or'],
      ['meaning', 'elohim'],
      ['verse', 'or'],
      ['verse', 'elohim'],
    ]);
    for (const q of questions) if (q.kind === 'meaning') expect([q.options.includes(q.word), new Set(q.options).size, q.options.every((o) => mine.includes(o))]).toEqual([true, REVIEW_CHOICES, true]);
    // With few words of their own, the rest are others'.
    const [only] = reviewQuestions(['elohim'], ['elohim', 'or']);
    expect(only.kind === 'meaning' && [only.options.length, only.options.includes('or')]).toEqual([REVIEW_CHOICES, true]);
  });

  it('moves a word along once both its questions are right, and grades its first miss at once', () => {
    const run = (answers: boolean[]) => {
      let word = { left: 2, missed: false };
      return answers.map((right) => {
        const after = answerWord(word, right);
        word = after.word;
        return after.grade;
      });
    };
    expect(run([true, true])).toEqual([null, 'good']);
    expect(run([true, false, false, true])).toEqual([null, 'again', null, 'good']);
    expect(run([false, true, true])).toEqual(['again', null, 'good']);
  });

  it("keeps a word's schedule when its lesson is done again", () => {
    const s = grade(later(learn(EMPTY, ['elohim'], NOW), 1), 'elohim', 'good', NOW);
    expect(learn(s, ['elohim'], NOW)).toBe(s);
  });

  it('loads whatever was saved', () => {
    for (const raw of [null, '', '{', 'null', '[]', '{"words":{"elohim":null,"or":{"box":"x"}},"daysAhead":"2","stage":"x"}']) expect(parseVocab(raw)).toEqual(EMPTY);
    const s = later(learn(EMPTY, ['elohim'], NOW), 2);
    expect(parseVocab(JSON.stringify(s))).toEqual(s);
    expect(new Date(clock(s, NOW)).getDate()).toBe(29);
  });
});

describe('vocab prototype: verse of the day', () => {
  const { line, whole } = dayVerse(DAY_ONE);

  it("is day one's verse, as Reading Practice: Genesis 1 reads it", () => {
    expect(line.ref).toBe('Genesis 1:3');
    expect(line.words.map((w) => w.item.word)).toEqual(['וַיֹּאמֶר', 'אֱלֹהִים', 'יְהִי', 'אוֹר'].map(nfc));
    expect(line.words.every((w) => w.item.translit)).toBe(true);
    expect(line.english.map((e) => e.text).join(' ')).toBe('And God said, “Let there be light,”');
  });

  it('plays from the whole verse, stopping in the pause after its first half', () => {
    expect(Object.keys(manifest).map(nfc)).toContain(nfc(textOf(whole)));
    const starts = (verseTimes as Record<string, number[]>)[Object.keys(verseTimes).find((k) => nfc(k) === nfc(textOf(whole)))!];
    const stop = stopAt(whole, line.words.length)!;
    expect(stop).toBeGreaterThan(starts[line.words.length - 1]);
    expect(stop).toBeLessThan(starts[line.words.length]);
    expect(stopAt(whole, whole.words.length)).toBeNull();
  });

  it("teaches a word that's in it and has a word lesson", () => {
    const word = wordById(DAY_ONE.word)!;
    expect(line.words.map((w) => w.item.word)).toContain(nfc(word.hebrew));
  });
});
