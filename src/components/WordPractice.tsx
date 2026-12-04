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
  readLetters,
  specialCharacters,
  startWordPractice,
  type LetterReading,
  type MixUp,
  type WordItem,
  type WordLetter,
  type WordPractice,
} from '../engine/words';
import { He, PlayButton } from './Hebrew';
import { Translit } from './Translit';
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
 * then Enter again continues; "I don't know" shows the answer straight away.
 * There's no score: the bar shows how far through the round you are, and a
 * missed word comes back next round. After each answer, the word letter by
 * letter shows which letters were read right, with a small card for each of the others.
 */
export function WordPracticeSession({ lesson, carried, round, lookAlikes, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(() =>
    startWordPractice(lesson.words, carried, Math.random, undefined, plannedRounds(lesson.words)[round]),
  );
  /** The answer as submitted; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  /** Answered with "I don't know". */
  const [gaveUp, setGaveUp] = useState(false);
  const specials = useMemo(() => specialCharacters(lesson.words), [lesson.words]);
  // Every letter taught so far, for spotting look-alike mix-ups, and each one's tip.
  const known = useMemo(
    () => lesson.known.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit })),
    [lesson.known],
  );
  // Every way a letter can be written, dotted forms too (b for בּ), for lining an answer up with the word's letters.
  const readable = useMemo(() => [...known, ...[...lesson.dotted.values()].flat()], [known, lesson.dotted]);
  const item = practice.words[practice.answered];
  const answered = answer !== null;
  const right = answered && isRight(item, answer);
  const mixUp = answered && !right && !gaveUp ? findMixUp(item, answer, known, lookAlikes) : null;
  // י typed as an apostrophe, which it looks like. (SHAPE_ALIKES has only י for now; its note is Yod's.)
  const shapes = answered && !right && !mixUp && !gaveUp ? findShapeReadings(item, answer) : null;

  const proceed = () => {
    if (!answered) return;
    const after = answerWord(practice, right);
    if (isRoundOver(after)) return onFinish(after);
    setPractice(after);
    setAnswer(null);
    setGaveUp(false);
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
          onGiveUp={() => {
            setGaveUp(true);
            setAnswer('');
          }}
          onContinue={proceed}
          onExit={onExit}
        />
        {answered && (
          <WordFeedback item={item} answer={answer} readable={readable} right={right} gaveUp={gaveUp} mixUp={mixUp} shapes={!!shapes} />
        )}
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
  readable,
  right,
  gaveUp,
  mixUp,
  shapes,
}: {
  item: WordItem;
  answer: string;
  /** Every letter the answer could have read a letter as (see readLetters). */
  readable: WordLetter[];
  right: boolean;
  /** Answered with "I don't know": nothing typed, so no letter is marked, and every letter gets a card. */
  gaveUp: boolean;
  mixUp: MixUp | null;
  /** Yod typed as an apostrophe. */
  shapes: boolean;
}) {
  const readings = readLetters(item, answer, readable);
  // A card for each letter to look at again, once each, in reading order.
  const seen = new Set<string>();
  const toLearn = readings
    .filter((r) => gaveUp || !r.right)
    .map((r) => r.letter)
    .filter((l) => !seen.has(l.letter) && seen.add(l.letter));
  return (
    <div className={`feedback ${right ? 'right' : gaveUp ? 'shown' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{gaveUp ? "Here's how it reads" : feedbackHead(right, !!mixUp || shapes)}</p>
      {shapes && <YodNote />}
      {mixUp && <MixUpNote mixUp={mixUp} />}
      <p>
        <He className="inline-he">{item.word}</He> is <strong className="word-translit">{item.translit}</strong>
        {!right && !gaveUp && (
          <span className="muted">
            {' '}
            (you typed <span className="word-translit">{answer.trim()}</span>)
          </span>
        )}
      </p>
      {/* Letter by letter, right to left like the word. */}
      <ol className="breakdown" dir="rtl" aria-label="Letter by letter">
        {readings.map((r, i) => (
          <BreakdownLetter key={i} reading={r} marked={!gaveUp} />
        ))}
      </ol>
      {toLearn.length > 0 && (
        <ul className="mini-cards" dir="rtl" aria-label="Letters to look at again" data-testid="mini-cards">
          {toLearn.map((l) => (
            <li key={l.letter}>
              <MiniLetterCard letter={l} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One letter of the breakdown: read right (a check), or not, with what was typed for it underneath. */
function BreakdownLetter({ reading, marked }: { reading: LetterReading; marked: boolean }) {
  const { letter, typed, right } = reading;
  const state = !marked ? undefined : right ? 'right' : 'missed';
  const label =
    state === 'right'
      ? `${letter.name}, ${letter.translit}: read right`
      : state === 'missed'
        ? `${letter.name}, ${letter.translit}: you typed ${typed || 'nothing'}`
        : `${letter.name}, ${letter.translit}`;
  return (
    <li className={state} data-state={state} title={letter.name} aria-label={label}>
      <He>{letter.letter}</He>
      <span className="breakdown-translit" dir="ltr">
        {letter.translit}
      </span>
      {state === 'right' && (
        <span className="breakdown-mark" aria-hidden="true">
          ✓
        </span>
      )}
      {state === 'missed' && (
        <span className="breakdown-typed" dir="ltr" aria-hidden="true">
          {typed || '–'}
        </span>
      )}
    </li>
  );
}

/** A small card for a letter to look at again: its name (to hear), how to say it, and its transliteration. */
function MiniLetterCard({ letter }: { letter: WordLetter }) {
  return (
    <div className="mini-card" dir="ltr" data-letter={letter.letter}>
      <He className="mini-card-glyph">{letter.letter}</He>
      <div className="mini-card-body">
        <p className="mini-card-name">
          {letter.name}
          {letter.hebrewName && <PlayButton text={letter.hebrewName} label={`Say ${letter.name}`} />}
        </p>
        <dl className="mini-card-details">
          {letter.sound && (
            <div>
              <dt>Pronunciation</dt>
              <dd>{letter.sound}</dd>
            </div>
          )}
          <div>
            <dt>Transliteration</dt>
            <dd>
              <Translit text={letter.translit} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
