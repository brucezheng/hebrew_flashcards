// "## Doubled or Not" (PageExercise 'doubled'): a word with one of its letters
// highlighted, and whether its dagesh doubles that letter, yes or no. A tap (or 1
// and 2, or Y and N) answers right away. Laid out like the syllable split
// (SyllableSplit.tsx): the word in a box that turns green or red, the answers and
// then Continue under it, and the feedback under that, with how the word splits
// and why the letter is doubled or isn't. A missed word comes back a few words later.

import { useEffect, useState, type ReactNode } from 'react';
import { ui, type UiKey } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { RETRY_GAP } from '../engine/lessons';
import { advanceSplit, isDoubled, isHardened, splitTranslit, startSplitPractice, type DoubledQuestion } from '../engine/syllables';
import { He } from './Hebrew';
import { isTypingTarget } from './StudySession';
import { ownKey, SessionHead } from './SyllableSplit';
import { feedbackHead } from './TranslitAnswer';

/** Why a letter is doubled, or isn't, as a sentence with its name. */
function whyText(question: DoubledQuestion): string {
  const part = question.word.parts[question.at];
  const key: UiKey = isDoubled(question) ? 'doubled.after-vowel' : isHardened(part) ? 'doubled.start-hard' : 'doubled.start';
  return ui(key).text.replaceAll('{letter}', part.dagesh!.name);
}

export function DoubledOrNotSession({ title, questions, header, onFinish }: { title: string; questions: DoubledQuestion[]; header?: ReactNode; onFinish: () => void }) {
  const [practice, setPractice] = useState(() => startSplitPractice(questions));
  /** What was answered: yes (true), no (false) or "I don't know"; null while asking. */
  const [answer, setAnswer] = useState<boolean | 'shown' | null>(null);
  const question = practice.queue[0];
  const { word, at } = question;
  const doubled = isDoubled(question);
  const asking = answer === null;
  const right = answer === doubled;
  const state = asking || answer === 'shown' ? '' : right ? 'right' : 'wrong';

  const choose = (yes: boolean) => {
    if (asking) setAnswer(yes);
  };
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
      if (asking && (key === '1' || key === 'y' || key === '2' || key === 'n')) {
        e.preventDefault();
        choose(key === '1' || key === 'y');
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
      <div className="card quiz-card split-card" data-answer={doubled ? 'yes' : 'no'}>
        <Markdown copy={ui('doubled.prompt')} className="quiz-prompt" />
        <div className={`split-box doubled-word ${state}`} lang="he" dir="rtl" role="img" aria-label={`${word.word}, with the ${word.parts[at].dagesh!.name} highlighted`}>
          {word.parts.map((part, i) => (
            <span key={i} className={i === at ? 'doubled-letter' : undefined}>
              {part.form}
            </span>
          ))}
        </div>
        <div className="options options-yes-no">
          {[true, false].map((yes, i) => (
            <button
              key={String(yes)}
              type="button"
              className={`option ${asking ? '' : yes === doubled ? 'right' : yes === answer ? 'wrong' : 'dim'}`}
              disabled={!asking}
              onClick={() => choose(yes)}
            >
              <kbd>{i + 1}</kbd>
              {yes ? 'Yes' : 'No'}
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
            <p className="feedback-head">{answer === 'shown' ? ui(doubled ? 'doubled.shown-yes' : 'doubled.shown-no').text : feedbackHead(right, false)}</p>
            <p className="word-answer">
              <He className="inline-he">{word.word}</He> is <strong className="word-translit">{splitTranslit(word)}</strong>
              {right && word.gloss && <span className="muted split-gloss"> "{word.gloss}"</span>}
            </p>
            <RichText text={whyText(question)} className="split-note" />
          </div>
        )}
      </div>
      <p className="keys-hint">
        <kbd>1</kbd> yes · <kbd>2</kbd> no · <kbd>Enter</kbd> continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}
