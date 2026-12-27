// The word lesson's questions (ELOHIM_QUESTIONS in words.ts), a few kinds in
// turn: what it means, which word you hear, true or false, and finding it in a
// verse. As in the app's lessons, a missed one quietly comes back later, every
// miss shows the answer and what was picked instead, and nothing is scored.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { He, PlayButton } from '../../components/Hebrew';
import { isTabbedButton, isTypingTarget } from '../../components/StudySession';
import { Markdown, RichText } from '../../copy/Markdown';
import { progressThrough } from '../../engine/lessons';
import { answerQuiz, parseTrueFalse, startQuiz, type TrueFalse } from '../../engine/quiz';
import { shuffle } from '../../engine/srs';
import { protoCopy } from './copy';
import { ELOHIM, ELOHIM_QUESTIONS, VERSE, VERSE_TEXT, wordById, type VocabQuestion } from './words';

const vocab = (key: string) => protoCopy('vocab', key);

/** How far along, never how many were right. */
export function Progress({ label, answered, left }: { label: string; answered: number; left: number }) {
  const { current, total, fraction } = progressThrough(answered, left);
  return (
    <>
      <div className="session-bar">
        <span className="mode-badge">{label}</span>
        <span className="count" data-testid="progress">
          {current} / {total}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${100 * fraction}%` }} />
      </div>
    </>
  );
}

export function ElohimPractice({ autoPlay, onDone }: { autoPlay: boolean; onDone: () => void }) {
  const [quiz, setQuiz] = useState(() => startQuiz(ELOHIM_QUESTIONS.length));
  /** What was picked, by its place among the options; null while asking. */
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = quiz.correct + quiz.missed;
  const question = ELOHIM_QUESTIONS[quiz.queue[0]];
  const trueFalse = useMemo(() => parseTrueFalse(protoCopy('elohim', 'Quiz').text), []);
  // A question's options are in a new order each time it's asked.
  const options = useMemo(() => optionsOf(question, trueFalse), [question, trueFalse, answered]);
  const right = chosen !== null && options[chosen].right;
  const audio = question.kind === 'true-false' ? null : question.kind === 'verse' ? VERSE_TEXT : ELOHIM.hebrew;

  // Hear the word with its question, and the verse once it's found (hearing it first would be no help).
  const verseDone = question.kind === 'verse' && chosen !== null;
  useEffect(() => {
    if (!autoPlay || !audio || (question.kind === 'verse' && !verseDone)) return;
    speaker.speak(audio);
  }, [autoPlay, audio, question, verseDone, answered]);

  const next = () => {
    const after = answerQuiz(quiz, right);
    if (after.queue.length === 0) return onDone();
    speaker.stop();
    setQuiz(after);
    setChosen(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if ((e.key === 's' || e.key === 'S') && audio) speaker.speak(audio);
      else if (chosen === null && /^[1-9]$/.test(e.key) && options[Number(e.key) - 1]) setChosen(Number(e.key) - 1);
      else if (chosen !== null && e.key === 'Enter' && !isTabbedButton(e.target)) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const stateOf = (i: number) => (chosen === null ? '' : options[i].right ? 'right' : i === chosen ? 'wrong' : 'dim');
  const option = (i: number, className = '') => (
    <button key={i} type="button" className={`option ${className} ${stateOf(i)}`} disabled={chosen !== null} data-right={options[i].right} onClick={() => setChosen(i)}>
      <kbd>{i + 1}</kbd>
      {options[i].label}
    </button>
  );

  return (
    <div className="session lesson" data-testid="vocab-practice" data-kind={question.kind}>
      <Progress label="Elohim · practice" answered={answered} left={quiz.queue.length} />
      <div className="card quiz-card vocab-question">
        <Markdown copy={vocab(`ask-${question.kind}`)} className="quiz-prompt" />
        {question.kind === 'meaning' && (
          <div className="card-front">
            <He className="quiz-word">{ELOHIM.hebrew}</He>
            <PlayButton text={ELOHIM.hebrew} />
          </div>
        )}
        {question.kind === 'listen' && (
          <div className="vocab-listen">
            <PlayButton text={ELOHIM.hebrew} label="Play the word" />
          </div>
        )}
        {question.kind === 'true-false' && <RichText key={question.index} text={trueFalse[question.index].statement} className="tf-statement" />}
        {question.kind === 'verse' ? (
          <div className="vocab-verse-options" dir="rtl">
            {options.map((_, i) => option(i, 'he'))}
          </div>
        ) : (
          <div className={`options ${question.kind === 'listen' ? 'options-letters' : ''}`}>{options.map((_, i) => option(i))}</div>
        )}
        {chosen !== null && (
          <>
            <div className="actions">
              <button type="button" className="primary wide" onClick={next}>
                Continue <kbd>Enter</kbd>
              </button>
            </div>
            <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="feedback" role="status">
              <p className="feedback-head">{right ? 'Correct' : 'Not quite'}</p>
              <Explain question={question} right={right} picked={options[chosen]} trueFalse={trueFalse} />
            </div>
          </>
        )}
      </div>
      <p className="keys-hint">
        <kbd>1</kbd>–<kbd>{options.length}</kbd> answer · <kbd>Enter</kbd> continue ·{' '}
        {audio && (
          <>
            <kbd>S</kbd> audio ·{' '}
          </>
        )}
        <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

interface Option {
  label: ReactNode;
  right: boolean;
  /** The Hebrew word it stands for, to explain a miss. */
  word?: { hebrew: string; translit: string; meaning: string };
}

function optionsOf(question: VocabQuestion, trueFalse: TrueFalse[]): Option[] {
  if (question.kind === 'true-false') return [true, false].map((v) => ({ label: v ? 'True' : 'False', right: v === trueFalse[question.index].answer }));
  // The verse stays in its own order.
  if (question.kind === 'verse') return VERSE.words.map((w) => ({ label: w.hebrew, right: w.hebrew === ELOHIM.hebrew, word: w }));
  return shuffle(question.options).map((id) => {
    const word = wordById(id)!;
    return { label: question.kind === 'meaning' ? word.meaning : <He>{word.hebrew}</He>, right: id === question.word, word };
  });
}

/** After an answer: why, and after a miss, the word next to the one picked. */
function Explain({ question, right, picked, trueFalse }: { question: VocabQuestion; right: boolean; picked: Option; trueFalse: TrueFalse[] }) {
  if (question.kind === 'true-false') {
    const { answer, explanation } = trueFalse[question.index];
    return (
      <>
        {!right && <p>It's {answer ? 'true' : 'false'}.</p>}
        <RichText text={explanation} className="note" />
      </>
    );
  }
  const verse = question.kind === 'verse' && <Markdown copy={protoCopy('elohim', 'Verse')} className="note" />;
  if (right || !picked.word)
    return (
      <>
        <RichText text={`${ELOHIM.hebrew} \`${ELOHIM.translit}\` "${ELOHIM.meaning}"`} />
        {verse}
      </>
    );
  return (
    <>
      <div className="compare">
        <WordFigure word={ELOHIM} />
        <WordFigure word={picked.word} yours />
      </div>
      <Markdown copy={protoCopy('elohim', 'Memory hook')} className="note" />
      {verse}
    </>
  );
}

function WordFigure({ word, yours = false }: { word: NonNullable<Option['word']>; yours?: boolean }) {
  return (
    <figure className={yours ? 'yours' : ''}>
      <He>{word.hebrew}</He>
      <figcaption>
        <span className="vocab-figure-translit">{word.translit}</span> {word.meaning ? `"${word.meaning}"` : '(has no English word)'}
        {yours && <span className="compare-yours-label">(your answer)</span>}
      </figcaption>
    </figure>
  );
}
