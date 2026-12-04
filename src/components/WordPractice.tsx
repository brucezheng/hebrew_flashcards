import { useMemo, useState } from 'react';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import type { Lesson } from '../engine/lessons';
import {
  answerWord,
  findDotReadings,
  findMixUp,
  findShapeReadings,
  hasVowels,
  isRight,
  isRoundOver,
  plannedRounds,
  specialCharacters,
  startWordPractice,
  type MixUp,
  type WordItem,
  type WordLetter,
  type WordPractice,
} from '../engine/words';
import { He } from './Hebrew';
import { DotsNote, feedbackHead, MixUpNote, TranslitAnswer, YodNote } from './TranslitAnswer';

interface Props {
  lesson: Lesson;
  /** Words missed in earlier rounds; this round starts with them. */
  carried: string[];
  /** Rounds done before this one. The first ones are planned to cover every letter (see plannedRounds). */
  round: number;
  /** Groups of letters that are easy to misread for each other. */
  lookAlikes: string[][];
  onFinish: (result: WordPractice) => void;
  onExit: () => void;
}

/**
 * One round of a words lesson: type each word's transliteration. Enter checks,
 * then Enter again continues. There's no score: the bar shows how far through
 * the round you are, and a missed word is flagged and comes back next round.
 */
export function WordPracticeSession({ lesson, carried, round, lookAlikes, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(() =>
    startWordPractice(lesson.words, carried, Math.random, undefined, plannedRounds(lesson.words)[round]),
  );
  /** The answer as submitted; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  const specials = useMemo(() => specialCharacters(lesson.words), [lesson.words]);
  // Every letter taught so far, for spotting look-alike mix-ups, and each one's tip.
  const known = useMemo(
    () => lesson.known.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit })),
    [lesson.known],
  );
  const item = practice.words[practice.answered];
  const answered = answer !== null;
  const right = answered && isRight(item, answer);
  const mixUp = answered && !right ? findMixUp(item, answer, known, lookAlikes) : null;
  // י typed as an apostrophe, which it looks like. (SHAPE_ALIKES has only י for now; its note is Yod's.)
  const shapes = answered && !right && !mixUp ? findShapeReadings(item, answer) : null;

  const proceed = () => {
    if (!answered) return;
    const after = answerWord(practice, right);
    if (isRoundOver(after)) return onFinish(after);
    setPractice(after);
    setAnswer(null);
  };

  /** Vowels in it, or a letter read as its dotted form: say why, and they try again. */
  const sendBack = (typed: string) => {
    if (hasVowels(typed)) return (
        <div data-testid="word-vowels">
          <Markdown copy={ui('quiz.word-vowels')} />
        </div>
      );
    const readings = findDotReadings(item, typed, lesson.dotted);
    return readings ? <DotsNote rule="quiz.word-dots" readings={readings} /> : null;
  };

  return (
    <div className="session lesson">
      <div className="session-bar">
        <span className="mode-badge">{lesson.title}</span>
        <span className="count" data-testid="progress">
          {practice.answered + 1} / {practice.words.length}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${(100 * practice.answered) / practice.words.length}%` }} />
      </div>
      <div className="card quiz-card word-card" data-answer={item.translit}>
        <Markdown copy={ui('quiz.word-prompt')} className="quiz-prompt" />
        <div className="card-front">
          <He className="quiz-word">{item.word}</He>
        </div>
        <TranslitAnswer
          key={practice.answered}
          answer={answer}
          right={right}
          specials={specials}
          sendBack={sendBack}
          onAnswer={setAnswer}
          onContinue={proceed}
          onExit={onExit}
        />
        {answered && <WordFeedback item={item} answer={answer} right={right} mixUp={mixUp} shapes={!!shapes} />}
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

function WordFeedback({
  item,
  answer,
  right,
  mixUp,
  shapes,
}: {
  item: WordItem;
  answer: string;
  right: boolean;
  mixUp: MixUp | null;
  /** Yod typed as an apostrophe. */
  shapes: boolean;
}) {
  return (
    <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{feedbackHead(right, !!mixUp || shapes)}</p>
      {shapes && <YodNote />}
      {mixUp && <MixUpNote mixUp={mixUp} />}
      <p>
        <He className="inline-he">{item.word}</He> is <strong className="word-translit">{item.translit}</strong>
        {!right && (
          <span className="muted">
            {' '}
            (you typed <span className="word-translit">{answer.trim()}</span>)
          </span>
        )}
      </p>
      {/* Letter by letter, right to left like the word. */}
      <ol className="breakdown" dir="rtl" aria-label="Letter by letter">
        {item.letters.map((l, i) => (
          <li key={i} title={l.name}>
            <He>{l.letter}</He>
            <span className="breakdown-translit" dir="ltr">
              {l.translit}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
