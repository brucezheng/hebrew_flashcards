// A run of questions about words (VocabQuestion in words.ts): what a word
// means, which word you hear, true or false, finding it in a verse, and typing
// it out (ReadWord.tsx). The
// word lesson's practice and the review (Review.tsx) both ask them. As in the
// app's lessons, a missed one quietly comes back later, every miss shows the
// answer and what was picked instead, and nothing is scored. They're made of the
// app's own question pieces (src/components/Question.tsx).

import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { He, PlayButton } from '../../components/Hebrew';
import { AnswerOption, CompareTiles, FeedbackSheet, Question, QuestionRun, type OptionState } from '../../components/Question';
import { isTabbedButton, isTypingTarget } from '../../components/keys';
import { feedbackHead } from '../../components/TranslitAnswer';
import { Markdown, RichText } from '../../copy/Markdown';
import { progressThrough } from '../../engine/lessons';
import { MAQAF } from '../../engine/phraseReading';
import { answerQuiz, parseTrueFalse, startQuiz, type TrueFalse } from '../../engine/quiz';
import { shuffle } from '../../engine/srs';
import { protoCopy, protoCopyIf } from './copy';
import { ReadWord } from './ReadWord';
import { Glossed, SayPill } from './translit';
import { choiceById, englishText, formsInVerse, verseText, wordById, type LearnedWord, type VocabQuestion } from './words';

const vocab = (key: string) => protoCopy('vocab', key);

interface Props {
  /** What this is, for screen readers. */
  label: string;
  /** Asked in this order, as the run starts; later changes don't matter to it. */
  questions: VocabQuestion[];
  autoPlay: boolean;
  /** Each answer, as soon as it's given. */
  onAnswer?: (question: VocabQuestion, right: boolean) => void;
  onDone: () => void;
  /** Opens at this question, as if the ones before it were done (the lesson review's frames). */
  start?: number;
}

export function Questions({ label, questions: asked, autoPlay, onAnswer, onDone, start = 0 }: Props) {
  const [questions] = useState(asked);
  const [quiz, setQuiz] = useState(() => {
    const quiz = startQuiz(questions.length);
    return { ...quiz, queue: quiz.queue.slice(start), correct: start };
  });
  /** What was picked, by its place among the options; null while asking. */
  const [chosen, setChosen] = useState<number | null>(null);
  const answered = quiz.correct + quiz.missed;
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

  // Each question starts at the top of the page, wherever the last one's sheet left it.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [answered]);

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

  const stateOf = (i: number): OptionState => (chosen === null ? '' : options[i].right ? 'right' : i === chosen ? 'yours' : 'dim');
  const buttons = options.map((o, i) => (
    <AnswerOption key={i} state={stateOf(i)} n={i + 1} data-right={o.right} onClick={() => choose(i)}>
      {o.label}
    </AnswerOption>
  ));

  return (
    <QuestionRun label={label} progress={progressThrough(answered, quiz.queue.length)} data-testid="vocab-questions" data-kind={question.kind} data-word={word.id}>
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
        <Question
          prompt={
            question.kind === 'verse' ? (
              // A word with no English of its own (אֵת) says how to find it instead, in its copy.
              <RichText text={(protoCopyIf(word.id, 'Find it') ?? vocab('ask-verse')).text.replace('{meaning}', word.meaning)} className="question-prompt" />
            ) : (
              <Markdown copy={vocab(`ask-${question.kind}`)} className="question-prompt" />
            )
          }
        >
          {question.kind === 'meaning' && (
            <div className="vocab-question-word">
              <He className="quiz-word">{word.hebrew}</He>
              <SayPill word={word} />
            </div>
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
            <div className={`options ${question.kind === 'listen' ? 'options-letters vocab-options-words' : ''}`}>{buttons}</div>
          )}
          {chosen !== null && (
            <FeedbackSheet result={right ? 'right' : 'missed'} head={feedbackHead(right, false)} onContinue={() => next()} testId="feedback">
              {trueFalse ? (
                <>
                  {/* A right answer needs no telling which it was. */}
                  {!right && <p>It's {trueFalse.answer ? 'true' : 'false'}.</p>}
                  <RichText text={trueFalse.explanation} />
                </>
              ) : (
                <Explain word={word} picked={right ? undefined : options[chosen].word} verse={question.kind === 'verse'} />
              )}
            </FeedbackSheet>
          )}
        </Question>
      )}
    </QuestionRun>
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
    return word.verse.words.map((w) => ({ label: <Glossed hebrew={w.joined ? w.hebrew + MAQAF : w.hebrew} translit={w.translit} />, right: formsInVerse(word).includes(w.hebrew), word: w }));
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
          <CompareTiles right={<WordFigure word={word} />} yours={<WordFigure word={picked} />} />
          <MemoryHook word={word} />
        </>
      ) : (
        <RichText text={`${word.hebrew} \`${word.translit}\` "${word.meaning}"`} />
      )}
      {verse && <RichText text={`"${englishText(word.verse)}"`} />}
    </>
  );
}

/** A line to help a word stick, after a miss, for a word whose lesson has one. */
function MemoryHook({ word }: { word: LearnedWord }) {
  const hook = protoCopyIf(word.id, 'Memory hook');
  return hook ? <Markdown copy={hook} /> : null;
}

/** A word in a comparison: the word, how it sounds, and what it means. CompareTiles marks which was the learner's. */
function WordFigure({ word }: { word: Picked }) {
  return (
    <>
      <span className="compare-glyph vocab-figure-word">
        <He>{word.hebrew}</He>
      </span>
      <figcaption className="vocab-figure-text">
        <span className="vocab-figure-translit">{word.translit}</span>
        <strong>{word.meaning ? `"${word.meaning}"` : '(has no English word)'}</strong>
      </figcaption>
    </>
  );
}
