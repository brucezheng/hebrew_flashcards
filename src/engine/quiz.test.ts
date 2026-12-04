import { describe, expect, it } from 'vitest';
import { QUIZ_RETRY_GAP, answerQuiz, parseQuiz, startQuiz } from './quiz';

describe('lesson quiz', () => {
  it('reads one question per "- True:" / "- False:" item, with an optional indented explanation', () => {
    const text = '- True: Hebrew is read **right to left**.\n  It starts on the right.\n  Always.\n\n- false: Every letter is a vowel.';
    expect(parseQuiz(text)).toEqual([
      { statement: 'Hebrew is read **right to left**.', options: ['True', 'False'], answer: 0, trueFalse: true, explanation: 'It starts on the right.\nAlways.' },
      { statement: 'Every letter is a vowel.', options: ['True', 'False'], answer: 1, trueFalse: true, explanation: '' },
    ]);
  });

  it('reads a "- Choose:" question, its ticked choice, and its explanation', () => {
    const text = '- Choose: Split **בְּרֵאשִׁית**.\n  - [ ] ber-e-shit\n  - [x] be-re-shit\n  A shewa that starts a syllable is said.';
    expect(parseQuiz(text)).toEqual([
      {
        statement: 'Split **בְּרֵאשִׁית**.',
        options: ['ber-e-shit', 'be-re-shit'],
        answer: 1,
        trueFalse: false,
        explanation: 'A shewa that starts a syllable is said.',
      },
    ]);
  });

  it('needs exactly one right choice', () => {
    expect(() => parseQuiz('- Choose: Which?\n  - [ ] a\n  - [ ] b')).toThrow(/exactly one/);
    expect(() => parseQuiz('- Choose: Which?\n  - [x] a')).toThrow(/two choices/);
  });

  it('refuses a line it does not understand', () => {
    expect(() => parseQuiz('- Maybe: who knows')).toThrow(/True:/);
    expect(() => parseQuiz('Not a list item')).toThrow(/True:/);
  });

  it('brings a missed question back a few questions later, and ends when all are right', () => {
    let q = startQuiz(5);
    q = answerQuiz(q, false);
    expect(q.queue[QUIZ_RETRY_GAP]).toBe(0);
    expect(q.missed).toBe(1);
    for (let i = 0; i < 5; i++) q = answerQuiz(q, true);
    expect(q.queue).toEqual([]);
    expect(q.correct).toBe(q.total);
  });
});
