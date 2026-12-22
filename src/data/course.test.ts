import { describe, expect, it } from 'vitest';
import type { Copy } from '../engine/types';
import { introQuiz, pageHeadingProblem, readingPages, reviewChart } from './course';

const file = 'lessons/test.md';
const intro = (text: string): Copy => ({ text, file, section: null });
const section = (heading: string, text: string): Copy => ({ text, file, section: heading });
const questions = (n: number) => Array.from({ length: n }, (_, i) => `- True: Statement ${i + 1}.`).join('\n');

describe('readingPages', () => {
  it('gives each page the quiz section that follows it', () => {
    const { pages, exercises, introHeading } = readingPages(file, intro('Page one.'), [
      section('Quiz: one', questions(2)),
      section('Two', 'Page two.'),
      section('Three', 'Page three.'),
      section('Quiz', questions(3)),
    ]);
    expect(pages.map((p) => p.section)).toEqual([null, 'Two', 'Three']);
    expect(introHeading).toBeUndefined();
    expect(exercises.map((page) => page.map((q) => (q.kind === 'quiz' ? q.questions.length : null)))).toEqual([[2], [], [3]]);
  });

  it('makes the first section page 1 when there is no text before it', () => {
    const { pages, exercises, introHeading } = readingPages(file, intro(''), [
      section('One', 'Page one.'),
      section('Quiz: One', questions(1)),
    ]);
    expect(introHeading).toBe('One');
    expect(pages).toHaveLength(1);
    expect(exercises[0][0]?.kind === 'quiz' && exercises[0][0].questions).toHaveLength(1);
  });

  it('treats a heading that only starts with "Quiz" as a page', () => {
    const { pages } = readingPages(file, intro('Page one.'), [section('Quizzing yourself', 'Page two.')]);
    expect(pages.map((p) => p.section)).toEqual([null, 'Quizzing yourself']);
  });

  it('refuses a quiz with no page before it, or a second quiz for one page', () => {
    expect(() => readingPages(file, intro(''), [section('Quiz', questions(1))])).toThrow(/no page before it/);
    expect(() =>
      readingPages(file, intro('Page one.'), [section('Quiz: a', questions(1)), section('Quiz: b', questions(1))]),
    ).toThrow(/same kind/);
  });

  it('reads a practice section as letters and a sight reading section as words, in turn after their page', () => {
    const { pages, exercises } = readingPages(file, intro('Page one.'), [
      section('Practice: Shin or Sin', '- שׁ\n- שׂ'),
      section('Sight Reading', '- שׁמים\n\n- עשׂה'),
      section('Two', 'Page two.'),
    ]);
    expect(pages.map((p) => p.section)).toEqual([null, 'Two']);
    expect(exercises.map((page) => page.length)).toEqual([2, 0]);
    expect(exercises[0][0]).toMatchObject({ kind: 'letters', letters: ['שׁ', 'שׂ'].map((l) => l.normalize('NFC')) });
    // Each word's meaning is its unpointed spelling's.
    expect(exercises[0][1]).toMatchObject({
      kind: 'words',
      words: [
        { word: 'שׁמים'.normalize('NFC'), gloss: 'heavens' },
        { word: 'עשׂה'.normalize('NFC'), gloss: 'making; he made' },
      ],
    });
  });

  it('refuses a practice or sight reading line that is not a list item, and two sections of a kind in a row', () => {
    expect(() => readingPages(file, intro('Page one.'), [section('Sight Reading', 'שׁמים')])).toThrow(/Sight Reading: "שׁמים" isn't a list item/);
    expect(() => readingPages(file, intro('Page one.'), [section('Practice', '- שׁ')])).toThrow(/at least two letters/);
    expect(() => readingPages(file, intro('Page one.'), [section('Practice', '- שׁ\n- שׂ\n- שׁ')])).toThrow(/listed twice/);
    expect(() =>
      readingPages(file, intro('Page one.'), [section('Sight Reading: a', '- שׁמים'), section('Sight Reading: b', '- עשׂה')]),
    ).toThrow(/same kind/);
  });

  it('reads a syllable split as pointed words, with their Shevas and meanings from the bank', () => {
    const { exercises } = readingPages(file, intro('Page one.'), [section('Syllable Split', '- הָאָרֶץ\n- וַיְהִי')]);
    const [split] = exercises[0];
    if (split?.kind !== 'split') throw new Error('expected a syllable split');
    expect(split.words.map((w) => [w.word, w.shevas, w.gloss])).toEqual([
      ['הָאָרֶץ'.normalize('NFC'), '', 'the earth'],
      ['וַיְהִי'.normalize('NFC'), 's', 'and there was'],
    ]);
    expect(() => readingPages(file, intro('Page one.'), [section('Syllable Split', '- אָדָם\n- אָדָם')])).toThrow(/listed twice/);
    // Open or Closed, straight after it, reads the same kind of list.
    const both = readingPages(file, intro('Page one.'), [section('Syllable Split', '- אָדָם'), section('Open or Closed', '- מַיִם')]).exercises[0];
    expect(both.map((e) => e.kind)).toEqual(['split', 'open-closed']);
  });

  it('reads Doubled or Not as the same words, each with the letter it names', () => {
    const { exercises } = readingPages(file, intro('Page one.'), [section('Doubled or Not', '- הַמַּיִם\n- בַּיּוֹם: י')]);
    const [doubled] = exercises[0];
    if (doubled?.kind !== 'doubled') throw new Error('expected a doubled or not');
    expect(doubled.words.map((w) => [w.word, w.letter, w.gloss])).toEqual([
      ['הַמַּיִם'.normalize('NFC'), undefined, 'the water'],
      ['בַּיּוֹם'.normalize('NFC'), 'י', 'on the day'],
    ]);
  });

  it('reads a sounds section as letters, and needs two of them for the sounds that are wrong', () => {
    const { exercises } = readingPages(file, intro('Page one.'), [section('Sounds: Two each', '- ש\n- ב')]);
    expect(exercises[0]).toEqual([{ kind: 'sounds', source: section('Sounds: Two each', '- ש\n- ב'), letters: ['ש', 'ב'] }]);
    expect(() => readingPages(file, intro('Page one.'), [section('Sounds', '- ש')])).toThrow(/at least two letters/);
    expect(() => readingPages(file, intro('Page one.'), [section('Sounds', '- ש\n- ש')])).toThrow(/listed twice/);
  });
});

describe('pageHeadingProblem', () => {
  it('refuses a heading that would make a page into a quiz, practice or sight reading', () => {
    for (const name of ['Quiz', 'Quiz: Alef', 'Practice', 'Practice: Bet', 'Sight Reading', ' Sight Reading: words ', 'Sounds', 'Sounds: Bet']) {
      expect([name, pageHeadingProblem(name)]).toEqual([name, expect.any(String)]);
    }
  });

  it('refuses "Complete", the end screen\'s heading', () => {
    expect(pageHeadingProblem('Complete')).not.toBeNull();
    expect(pageHeadingProblem(' Complete ')).not.toBeNull();
  });

  it('takes any other heading, even one that starts with the same words', () => {
    for (const name of ['The alphabet', 'Quizzes later', 'Practice makes perfect', 'Completed', 'A quiz']) {
      expect([name, pageHeadingProblem(name)]).toEqual([name, null]);
    }
  });
});

describe('introQuiz', () => {
  it('takes a quiz right after the intro, and leaves the rest as the letters', () => {
    const { quiz, letters } = introQuiz(file, [section('Quiz: Sheva', questions(2)), section('Sheva', 'Two dots.')]);
    expect(quiz?.kind === 'quiz' && quiz.questions).toHaveLength(2);
    expect(letters.map((l) => l.section)).toEqual(['Sheva']);
  });

  it('finds no quiz in a lesson that has none', () => {
    const { quiz, letters } = introQuiz(file, [section('Patah', 'A line.')]);
    expect(quiz).toBeUndefined();
    expect(letters).toHaveLength(1);
  });

  it('refuses a quiz anywhere else, and any other kind of exercise', () => {
    expect(() => introQuiz(file, [section('Patah', 'A line.'), section('Quiz', questions(1))])).toThrow(/right after the intro/);
    expect(() => introQuiz(file, [section('Practice', '- א\n- ב')])).toThrow(/right after the intro/);
    expect(() => introQuiz(file, [section('Quiz', '')])).toThrow(/nothing to ask/);
  });
});

describe('reviewChart', () => {
  it("takes a vowels review's vowel chart, with its text as the instructions", () => {
    const chart = reviewChart(file, [section('Vowel Chart', 'Put each one in its spot.')], true);
    expect(chart).toEqual({ kind: 'chart', source: section('Vowel Chart', 'Put each one in its spot.') });
    expect(reviewChart(file, [], true)).toBeUndefined();
  });

  it('refuses one in a letters review, and any other section', () => {
    expect(() => reviewChart(file, [section('Vowel Chart', 'Go.')], false)).toThrow(/only a vowels review/);
    expect(() => reviewChart(file, [section('Quiz', questions(1))], true)).toThrow(/no sections, except/);
    expect(() => reviewChart(file, [section('Vowel Chart', 'Go.'), section('More', 'Text.')], true)).toThrow(/no sections, except/);
  });

  it("isn't a page of a reading lesson", () => {
    expect(() => readingPages(file, intro('Page one.'), [section('Vowel Chart', 'Go.')])).toThrow(/only a vowels review/);
  });
});
