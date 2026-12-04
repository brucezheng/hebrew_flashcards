// Quizzes at the end of reading lessons. The questions are written in the
// lesson's Markdown file, in a "## Quiz" section, one list item each. True or
// false:
//
//   - True: Hebrew is read from right to left.
//   - False: Every Hebrew letter is a vowel.
//     An optional explanation, indented under the item, shown after answering.
//
// Or multiple choice, with the right answer ticked:
//
//   - Choose: Where do the syllables of בְּרֵאשִׁית break?
//     - [x] be-re-shit
//     - [ ] ber-e-shit
//     An optional explanation, indented, after the choices.
//
// Like letter practice, the quiz lasts until every question has been answered
// correctly; a missed question comes back a few questions later.

export interface QuizQuestion {
  /** Markdown. */
  statement: string;
  /** Markdown, in display order. A true/false question's are "True" and "False". */
  options: string[];
  /** Index of the right option. */
  answer: number;
  /** A true/false question, rather than multiple choice. */
  trueFalse: boolean;
  /** Markdown, shown after answering; may be empty. */
  explanation: string;
}

export interface Quiz {
  /** Indexes into the question list; queue[0] is the current question. */
  queue: number[];
  total: number;
  correct: number;
  missed: number;
}

const TRUE_FALSE = /^[-*]\s+(true|false)\s*:\s*(.*)$/i;
const CHOOSE = /^[-*]\s+choose\s*:\s*(.*)$/i;
const OPTION = /^\s+[-*]\s+\[( |x)\]\s+(.*)$/i;

/** Parse a "## Quiz" section. Throws on a line it doesn't understand, so mistakes show up at once. */
export function parseQuiz(text: string): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const explanation: string[][] = [];
  const answers: number[][] = [];
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const tf = TRUE_FALSE.exec(line);
    const choose = CHOOSE.exec(line);
    const option = OPTION.exec(line);
    if (tf) {
      const value = tf[1].toLowerCase() === 'true';
      questions.push({ statement: tf[2].trim(), options: ['True', 'False'], answer: value ? 0 : 1, trueFalse: true, explanation: '' });
      explanation.push([]);
      answers.push([]);
    } else if (choose) {
      questions.push({ statement: choose[1].trim(), options: [], answer: -1, trueFalse: false, explanation: '' });
      explanation.push([]);
      answers.push([]);
    } else if (option && questions.at(-1) && !questions.at(-1)!.trueFalse && explanation.at(-1)!.every((l) => !l)) {
      const q = questions.at(-1)!;
      if (option[1].toLowerCase() === 'x') answers.at(-1)!.push(q.options.length);
      q.options.push(option[2].trim());
    } else if (line.trim() === '') {
      explanation.at(-1)?.push('');
    } else if (/^\s+\S/.test(line) && questions.length > 0) {
      explanation.at(-1)!.push(line.trim());
    } else {
      throw new Error(`Quiz line should start with "- True:", "- False:" or "- Choose:" (or be indented under one): ${line}`);
    }
  }
  questions.forEach((q, i) => {
    q.explanation = explanation[i].join('\n').trim();
    if (q.trueFalse) return;
    if (q.options.length < 2) throw new Error(`"${q.statement}" needs at least two choices, "- [ ]" or "- [x]"`);
    if (answers[i].length !== 1) throw new Error(`"${q.statement}" needs exactly one right choice, marked "- [x]"`);
    q.answer = answers[i][0];
  });
  return questions;
}

export const QUIZ_RETRY_GAP = 3;

export function startQuiz(count: number): Quiz {
  return { queue: Array.from({ length: count }, (_, i) => i), total: count, correct: 0, missed: 0 };
}

/** Move past the current question; a wrong answer sends it back QUIZ_RETRY_GAP questions later. */
export function answerQuiz(quiz: Quiz, wasCorrect: boolean): Quiz {
  const [current, ...rest] = quiz.queue;
  if (current === undefined) return quiz;
  if (wasCorrect) return { ...quiz, queue: rest, correct: quiz.correct + 1 };
  const at = Math.min(QUIZ_RETRY_GAP, rest.length);
  return { ...quiz, queue: [...rest.slice(0, at), current, ...rest.slice(at)], missed: quiz.missed + 1 };
}
