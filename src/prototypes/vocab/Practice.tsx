// A run of questions about words (VocabQuestion in words.ts): what a word
// means, which word you hear, true or false, finding it in a verse, and typing
// it out (ReadWord.tsx). The
// word lesson's practice and the review (Review.tsx) both ask them. As in the
// app's lessons, a missed one quietly comes back later, every miss shows the
// answer and what was picked instead, and nothing is scored.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { He, PlayButton } from '../../components/Hebrew';
import { isTabbedButton, isTypingTarget } from '../../components/StudySession';
import { Markdown, RichText } from '../../copy/Markdown';
import { progressThrough } from '../../engine/lessons';
import { MAQAF } from '../../engine/phraseReading';
import { answerQuiz, parseTrueFalse, startQuiz, type TrueFalse } from '../../engine/quiz';
import { shuffle } from '../../engine/srs';
import { protoCopy } from './copy';
import { ReadWord } from './ReadWord';
import { Glossed, TranslitLine } from './translit';
import { choiceById, ELOHIM, verseText, wordById, type LearnedWord, type VocabQuestion } from './words';

const vocab = (key: string) => protoCopy('vocab', key);

/** The number keys that pick an option. */
const MAX_KEYS = 9;

interface Props {
  /** What this is, above the questions. */
  label: string;
  /** Asked in this order, as the run starts; later changes don't matter to it. */
  questions: VocabQuestion[];
  note?: ReactNode;
  autoPlay: boolean;
  /** Each answer, as soon as it's given. */
  onAnswer?: (question: VocabQuestion, right: boolean) => void;
  onDone: () => void;
}

export function Questions({ label, questions: asked, note, autoPlay, onAnswer, onDone }: Props) {
  const [questions] = useState(asked);
  const [quiz, setQuiz] = useState(() => startQuiz(questions.length));
  /** What was picked, by its place among the options; null while asking. */
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = quiz.correct + quiz.missed;
  const { current, total, fraction } = progressThrough(answered, quiz.queue.length);
  const question = questions[quiz.queue[0]];
  const word = wordById(question.word)!;
  const trueFalse = useMemo(() => (question.kind === 'true-false' ? parseTrueFalse(protoCopy(question.word, 'Quiz').text)[question.index] : null), [question]);
  // A question's options are in a new order each time it's asked.
  const options = useMemo(() => optionsOf(question, word, trueFalse), [question, word, trueFalse, answered]);
  const right = chosen !== null && options[chosen].right;
  // Reading a word plays it itself, once it's read.
  const audio = question.kind === 'true-false' || question.kind === 'read' ? null : question.kind === 'verse' ? verseText(word.verse) : word.hebrew;

  // Hear the word with its question, and the verse once it's found (hearing it first would be no help).
  const verseDone = question.kind === 'verse' && chosen !== null;
  useEffect(() => {
    if (!autoPlay || !audio || (question.kind === 'verse' && !verseDone)) return;
    speaker.speak(audio);
  }, [autoPlay, audio, question, verseDone, answered]);

  const choose = (i: number) => {
    setChosen(i);
    onAnswer?.(question, options[i].right);
  };

  const next = (wasRight = right) => {
    speaker.stop();
    const after = answerQuiz(quiz, wasRight);
    if (after.queue.length === 0) return onDone();
    setQuiz(after);
    setChosen(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if ((e.key === 's' || e.key === 'S') && audio) speaker.speak(audio);
      else if (chosen === null && /^[1-9]$/.test(e.key) && options[Number(e.key) - 1]) choose(Number(e.key) - 1);
      else if (chosen !== null && e.key === 'Enter' && !isTabbedButton(e.target)) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const stateOf = (i: number) => (chosen === null ? '' : options[i].right ? 'right' : i === chosen ? 'wrong' : 'dim');
  const buttons = options.map((o, i) => (
    <button key={i} type="button" className={`option ${stateOf(i)}`} disabled={chosen !== null} data-right={o.right} onClick={() => choose(i)}>
      <kbd>{i + 1}</kbd>
      {o.label}
    </button>
  ));

  return (
    <div className="session lesson" data-testid="vocab-questions" data-kind={question.kind} data-word={word.id}>
      <div className="session-bar">
        <span className="mode-badge">{label}</span>
        {/* How far along, never how many were right. */}
        <span className="count" data-testid="progress">
          {current} / {total}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${100 * fraction}%` }} />
      </div>
      {note}
      {question.kind === 'read' ? (
        <ReadWord
          key={answered}
          word={word}
          how={question.how}
          autoPlay={autoPlay}
          onDone={(wasRight) => {
            onAnswer?.(question, wasRight);
            next(wasRight);
          }}
        />
      ) : (
        <>
          <div className="card quiz-card vocab-question">
            {question.kind === 'verse' ? (
              <RichText text={vocab('ask-verse').text.replace('{verse}', word.verse.reference).replace('{meaning}', word.meaning)} className="quiz-prompt" />
            ) : (
              <Markdown copy={vocab(`ask-${question.kind}`)} className="quiz-prompt" />
            )}
            {question.kind === 'meaning' && (
              <>
                <div className="card-front vocab-question-word">
                  <He className="quiz-word">{word.hebrew}</He>
                  <PlayButton text={word.hebrew} />
                </div>
                <TranslitLine text={word.translit} />
              </>
            )}
            {question.kind === 'listen' && (
              <div className="vocab-listen">
                <PlayButton text={word.hebrew} label="Play the word" />
              </div>
            )}
            {trueFalse && <RichText key={trueFalse.statement} text={trueFalse.statement} className="tf-statement" />}
            {question.kind === 'verse' ? (
              <div className="vocab-verse-options" dir="rtl">
                {buttons}
              </div>
            ) : (
              <div className={`options ${question.kind === 'listen' ? 'options-letters' : ''}`}>{buttons}</div>
            )}
            {chosen !== null && (
              <>
                <div className="actions">
                  <button type="button" className="primary wide" onClick={() => next()}>
                    Continue <kbd>Enter</kbd>
                  </button>
                </div>
                <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="feedback" role="status">
                  <p className="feedback-head">{right ? 'Correct' : 'Not quite'}</p>
                  {trueFalse ? (
                    <>
                      {!right && <p>It's {trueFalse.answer ? 'true' : 'false'}.</p>}
                      <RichText text={trueFalse.explanation} className="note" />
                    </>
                  ) : (
                    <Explain word={word} picked={right ? undefined : options[chosen].word} verse={question.kind === 'verse'} />
                  )}
                </div>
              </>
            )}
          </div>
          <p className="keys-hint">
            <kbd>1</kbd>–<kbd>{Math.min(options.length, MAX_KEYS)}</kbd> answer · <kbd>Enter</kbd> continue ·{' '}
            {audio && (
              <>
                <kbd>S</kbd> audio ·{' '}
              </>
            )}
            <kbd>Esc</kbd> leave
          </p>
        </>
      )}
    </div>
  );
}

/** The Hebrew word an option stands for, to explain a miss. */
type Picked = Pick<LearnedWord, 'hebrew' | 'translit' | 'meaning'>;

interface Option {
  label: ReactNode;
  right: boolean;
  word?: Picked;
}

function optionsOf(question: VocabQuestion, word: LearnedWord, trueFalse: TrueFalse | null): Option[] {
  if (question.kind === 'read') return [];
  if (question.kind === 'true-false') return [true, false].map((v) => ({ label: v ? 'True' : 'False', right: v === trueFalse!.answer }));
  // The verse stays in its own order. A word that's in it twice is right either time.
  if (question.kind === 'verse')
    return word.verse.words.map((w) => ({ label: <Glossed hebrew={w.joined ? w.hebrew + MAQAF : w.hebrew} translit={w.translit} />, right: w.hebrew === word.hebrew, word: w }));
  return shuffle(question.options).map((id) => {
    const w = choiceById(id)!;
    return { label: question.kind === 'meaning' ? w.meaning : <Glossed hebrew={w.hebrew} translit={w.translit} />, right: id === word.id, word: w };
  });
}

/** After an answer: the word, next to the one picked after a miss, and what its verse says. */
function Explain({ word, picked, verse }: { word: LearnedWord; picked?: Picked; verse: boolean }) {
  return (
    <>
      {picked ? (
        <>
          <div className="compare">
            <WordFigure word={word} />
            <WordFigure word={picked} yours />
          </div>
          {word === ELOHIM && <Markdown copy={protoCopy('elohim', 'Memory hook')} className="note" />}
        </>
      ) : (
        <RichText text={`${word.hebrew} \`${word.translit}\` "${word.meaning}"`} />
      )}
      {verse && <RichText text={`"${word.verse.english}"`} className="note" />}
    </>
  );
}

function WordFigure({ word, yours = false }: { word: Picked; yours?: boolean }) {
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
