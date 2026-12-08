import { describe, expect, it } from 'vitest';
import type { Copy } from '../engine/types';
import { readingPages } from './course';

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
    expect(exercises.map((q) => (q?.kind === 'quiz' ? q.questions.length : null))).toEqual([2, null, 3]);
  });

  it('makes the first section page 1 when there is no text before it', () => {
    const { pages, exercises, introHeading } = readingPages(file, intro(''), [
      section('One', 'Page one.'),
      section('Quiz: One', questions(1)),
    ]);
    expect(introHeading).toBe('One');
    expect(pages).toHaveLength(1);
    expect(exercises[0]?.kind === 'quiz' && exercises[0].questions).toHaveLength(1);
  });

  it('treats a heading that only starts with "Quiz" as a page', () => {
    const { pages } = readingPages(file, intro('Page one.'), [section('Quizzing yourself', 'Page two.')]);
    expect(pages.map((p) => p.section)).toEqual([null, 'Quizzing yourself']);
  });

  it('refuses a quiz with no page before it, or a second quiz for one page', () => {
    expect(() => readingPages(file, intro(''), [section('Quiz', questions(1))])).toThrow(/no page before it/);
    expect(() =>
      readingPages(file, intro('Page one.'), [section('Quiz: a', questions(1)), section('Quiz: b', questions(1))]),
    ).toThrow(/already has a quiz/);
  });

  it('reads a practice section as letters and a sight reading section as words, each after its page', () => {
    const { pages, exercises } = readingPages(file, intro('Page one.'), [
      section('Practice: Shin or Sin', '- שׁ\n- שׂ'),
      section('Two', 'Page two.'),
      section('Sight Reading', '- שׁמים\n\n- עשׂה'),
    ]);
    expect(pages.map((p) => p.section)).toEqual([null, 'Two']);
    expect(exercises[0]).toMatchObject({ kind: 'letters', letters: ['שׁ', 'שׂ'].map((l) => l.normalize('NFC')) });
    // Each word's meaning is its unpointed spelling's.
    expect(exercises[1]).toMatchObject({
      kind: 'words',
      words: [
        { word: 'שׁמים'.normalize('NFC'), gloss: 'heavens' },
        { word: 'עשׂה'.normalize('NFC'), gloss: 'making; he made' },
      ],
    });
  });

  it('refuses a practice or sight reading line that is not a list item, and a page with two exercises', () => {
    expect(() => readingPages(file, intro('Page one.'), [section('Sight Reading', 'שׁמים')])).toThrow(/Sight Reading: "שׁמים" isn't a list item/);
    expect(() => readingPages(file, intro('Page one.'), [section('Practice', '- שׁ')])).toThrow(/at least two letters/);
    expect(() =>
      readingPages(file, intro('Page one.'), [section('Quiz', questions(1)), section('Sight Reading', '- שׁמים')]),
    ).toThrow(/already has a quiz, practice or sight reading/);
  });
});
