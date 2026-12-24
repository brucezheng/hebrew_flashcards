// "## Doubled or Not" (PageExercise 'doubled') and "## Vocal or Silent"
// (PageExercise 'sheva'): a word with one of its letters highlighted, and a
// question about it with two answers: whether its dagesh doubles it, yes or no,
// or whether its Sheva is said, vocal or silent. A tap (or 1 and 2, or each
// answer's first letter) answers right away. Laid out like the syllable split
// (SyllableSplit.tsx): the word in a box that turns green or red, the answers and
// then Continue under it, and the feedback under that, with how the word splits
// and why. A missed word comes back a few words later.

import { useEffect, useState, type ReactNode } from 'react';
import { ui, type UiKey } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { RETRY_GAP } from '../engine/lessons';
import { advanceSplit, isDoubled, isHardened, isVocal, splitTranslit, startSplitPractice, type DoubledQuestion, type ShevaQuestion, type SplitWord } from '../engine/syllables';
import { He } from './Hebrew';
import { isTypingTarget } from './StudySession';
import { ownKey, SessionHead } from './SyllableSplit';
import { feedbackHead } from './TranslitAnswer';

/** A question about one letter of a word: the word, and which of its letters. */
interface LetterQuestion {
  word: SplitWord;
  at: number;
}

/** What a practice asks about its letter, and how it explains the answer. */
interface Asking<Q extends LetterQuestion> {
  prompt: UiKey;
  /** The two answers, the first being "yes" to `isFirst`. */
  answers: [string, string];
  isFirst: (q: Q) => boolean;
  /** The heading after "I don't know", for each answer. */
  shown: [UiKey, UiKey];
  /** Why the answer is what it is, as a sentence. */
  why: (q: Q) => string;
  /** What the highlighted letter is, for a screen reader. */
  letterName: (q: Q) => string;
}

/** Why a letter is doubled, or isn't, as a sentence with its name. */
const DOUBLED: Asking<DoubledQuestion> = {
  prompt: 'doubled.prompt',
  answers: ['Yes', 'No'],
  isFirst: isDoubled,
  shown: ['doubled.shown-yes', 'doubled.shown-no'],
  why: (question) => {
    const part = question.word.parts[question.at];
    const key: UiKey = isDoubled(question) ? 'doubled.after-vowel' : isHardened(part) ? 'doubled.start-hard' : 'doubled.start';
    return ui(key).text.replaceAll('{letter}', part.dagesh!.name);
  },
  letterName: (q) => q.word.parts[q.at].dagesh!.name,
};

/** Why a Sheva the rules settle is vocal or silent, by where it sits, as a sentence with its letter's name. */
export const shevaWhy = (q: ShevaQuestion): string =>
  ui(`sheva.${q.reason as Exclude<ShevaQuestion['reason'], 'long'>}`).text.replaceAll('{letter}', q.word.parts[q.at].sheva!.name);

const SHEVA: Asking<ShevaQuestion> = {
  prompt: 'sheva.prompt',
  answers: ['Vocal', 'Silent'],
  isFirst: isVocal,
  shown: ['sheva.shown-vocal', 'sheva.shown-silent'],
  why: shevaWhy,
  letterName: (q) => q.word.parts[q.at].sheva!.name,
};

export const DoubledOrNotSession = (props: SessionProps<DoubledQuestion>) => <LetterQuestionSession {...props} asking={DOUBLED} />;
export const VocalOrSilentSession = (props: SessionProps<ShevaQuestion>) => <LetterQuestionSession {...props} asking={SHEVA} />;

interface SessionProps<Q> {
  title: string;
  questions: Q[];
  header?: ReactNode;
  onFinish: () => void;
}

function LetterQuestionSession<Q extends LetterQuestion>({ title, questions, header, onFinish, asking: kind }: SessionProps<Q> & { asking: Asking<Q> }) {
  const [practice, setPractice] = useState(() => startSplitPractice(questions));
  /** What was answered: the first answer (true), the second (false) or "I don't know"; null while asking. */
  const [answer, setAnswer] = useState<boolean | 'shown' | null>(null);
  const question = practice.queue[0];
  const { word, at } = question;
  const first = kind.isFirst(question);
  const asking = answer === null;
  const right = answer === first;
  const state = asking || answer === 'shown' ? '' : right ? 'right' : 'wrong';

  const choose = (pick: boolean) => {
    if (asking) setAnswer(pick);
  };
  const [one, two] = kind.answers.map((a) => a[0].toLowerCase());
  const proceed = () => {
    const after = advanceSplit(practice, right, RETRY_GAP);
    if (after.queue.length === 0) return onFinish();
    setPractice(after);
    setAnswer(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (asking && (key === '1' || key === one || key === '2' || key === two)) {
        e.preventDefault();
        choose(key === '1' || key === one);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (ownKey(e)) return;
        e.preventDefault();
        if (!asking) proceed();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="session lesson">
      <SessionHead title={title} answered={practice.correct + practice.missed} left={practice.queue.length} />
      {header}
      <div className="card quiz-card split-card" data-answer={first ? kind.answers[0].toLowerCase() : kind.answers[1].toLowerCase()}>
        <Markdown copy={ui(kind.prompt)} className="quiz-prompt" />
        <div className={`split-box doubled-word ${state}`} lang="he" dir="rtl" role="img" aria-label={`${word.word}, with the ${kind.letterName(question)} highlighted`}>
          {word.parts.map((part, i) => (
            <span key={i} className={i === at ? 'doubled-letter' : undefined}>
              {part.form}
            </span>
          ))}
        </div>
        <div className="options options-yes-no">
          {[true, false].map((pick, i) => (
            <button
              key={String(pick)}
              type="button"
              className={`option ${asking ? '' : pick === first ? 'right' : pick === answer ? 'wrong' : 'dim'}`}
              disabled={!asking}
              onClick={() => choose(pick)}
            >
              <kbd>{i + 1}</kbd>
              {kind.answers[i]}
            </button>
          ))}
        </div>
        <div className="split-buttons">
          {asking ? (
            <button type="button" className="link give-up" data-testid="give-up" onClick={() => setAnswer('shown')}>
              I don't know
            </button>
          ) : (
            <button type="button" className="primary wide" onClick={proceed}>
              Continue <kbd>Enter</kbd>
            </button>
          )}
        </div>
        {!asking && (
          <div className={`feedback ${answer === 'shown' ? 'shown' : state}`} data-testid="lesson-feedback" role="status">
            <p className="feedback-head">{answer === 'shown' ? ui(kind.shown[first ? 0 : 1]).text : feedbackHead(right, false)}</p>
            <p className="word-answer">
              <He className="inline-he">{word.word}</He> is <strong className="word-translit">{splitTranslit(word)}</strong>
              {right && word.gloss && <span className="muted split-gloss"> "{word.gloss}"</span>}
            </p>
            <RichText text={kind.why(question)} className="split-note" />
          </div>
        )}
      </div>
      <p className="keys-hint">
        <kbd>1</kbd> {kind.answers[0].toLowerCase()} · <kbd>2</kbd> {kind.answers[1].toLowerCase()} · <kbd>Enter</kbd> continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}
