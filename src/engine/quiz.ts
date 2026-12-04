// True/false quizzes in reading lessons, each asked straight after the page it's
// about. The questions are written in the lesson's Markdown file, in a "## Quiz"
// section (or "## Quiz: <page>") after that page, one list item each:
//
//   - True: Hebrew is read from right to left.
//   - False: Every Hebrew letter is a vowel.
//     An optional explanation, indented under the item, shown after answering.
//
// Like letter practice, the quiz lasts until every question has been answered
// correctly; a missed question comes back a few questions later.

export interface TrueFalse {
  /** Markdown. */
  statement: string;
  answer: boolean;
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

const ITEM = /^[-*]\s+(true|false)\s*:\s*(.*)$/i;

/** Parse a "## Quiz" section. Throws on a line it doesn't understand, so mistakes show up at once. */
export function parseTrueFalse(text: string): TrueFalse[] {
  const questions: TrueFalse[] = [];
  const explanation: string[][] = [];
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const item = ITEM.exec(line);
    if (item) {
      questions.push({ statement: item[2].trim(), answer: item[1].toLowerCase() === 'true', explanation: '' });
      explanation.push([]);
    } else if (line.trim() === '') {
      explanation.at(-1)?.push('');
    } else if (/^\s+\S/.test(line) && questions.length > 0) {
      explanation.at(-1)!.push(line.trim());
    } else {
      throw new Error(`Quiz line should start with "- True:" or "- False:" (or be indented under one): ${line}`);
    }
  }
  questions.forEach((q, i) => (q.explanation = explanation[i].join('\n').trim()));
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
