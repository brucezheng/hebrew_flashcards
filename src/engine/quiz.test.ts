import { describe, expect, it } from 'vitest';
import { QUIZ_RETRY_GAP, answerQuiz, parseTrueFalse, startQuiz } from './quiz';

describe('true/false quiz', () => {
  it('reads one question per "- True:" / "- False:" item, with an optional indented explanation', () => {
    const text = '- True: Hebrew is read **right to left**.\n  It starts on the right.\n  Always.\n\n- false: Every letter is a vowel.';
    expect(parseTrueFalse(text)).toEqual([
      { statement: 'Hebrew is read **right to left**.', answer: true, explanation: 'It starts on the right.\nAlways.' },
      { statement: 'Every letter is a vowel.', answer: false, explanation: '' },
    ]);
  });

  it('refuses a line it does not understand', () => {
    expect(() => parseTrueFalse('- Maybe: who knows')).toThrow(/True:/);
    expect(() => parseTrueFalse('Not a list item')).toThrow(/True:/);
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
