// Remembering words later: each word up for review is shown on its own, you
// try to recall it, then turn the card over and say whether you had it. One
// that's "still learning" comes back a few cards later, and tomorrow; one you
// had comes back further apart each time (store.ts). Once a word has come back
// a few times, it's asked the harder way round: from the English.

import { useEffect, useState } from 'react';
import { speaker } from '../../audio/speaker';
import { He, PlayButton } from '../../components/Hebrew';
import { isTabbedButton, isTypingTarget } from '../../components/StudySession';
import { Markdown } from '../../copy/Markdown';
import { answer, startSession, type Grade } from '../../engine/srs';
import { protoCopy } from './copy';
import { Progress } from './Practice';
import { askOf, whenDue, type Ask, type VocabState } from './store';
import { ELOHIM, wordById } from './words';

const vocab = (key: string) => protoCopy('vocab', key);

interface Props {
  state: VocabState;
  /** The words to review, as the session starts; later changes don't matter to it. */
  queue: string[];
  /** Words that aren't due yet, just to practice. */
  practice?: boolean;
  autoPlay: boolean;
  onGrade: (id: string, grade: Grade) => void;
  onHome: () => void;
}

export function Review({ state, queue, practice = false, autoPlay, onGrade, onHome }: Props) {
  const [words] = useState(() => queue.filter(wordById));
  // Which way round each word is asked stays put for the session, however it's graded.
  const [asks] = useState(() => new Map<string, Ask>(words.map((id) => [id, askOf(state.words[id])])));
  const [session, setSession] = useState(() => startSession(words));
  const [shown, setShown] = useState(false);
  const id = session.queue[0];
  const word = id === undefined ? undefined : wordById(id);
  const ask = id === undefined ? undefined : asks.get(id);
  // From the English, the sound is the answer: only once it's shown.
  const audio = word && (ask === 'meaning' || shown) ? word.hebrew : null;

  useEffect(() => {
    if (autoPlay && audio) speaker.speak(audio);
  }, [autoPlay, audio, session.answered]);

  const rate = (g: Grade) => {
    speaker.stop();
    onGrade(id, g);
    setSession((s) => answer(s, g));
    setShown(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!word || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if ((e.key === 's' || e.key === 'S') && audio) speaker.speak(audio);
      else if (!shown && (e.key === ' ' || e.key === 'Enter') && !isTabbedButton(e.target)) {
        e.preventDefault();
        setShown(true);
      } else if (shown && e.key === '1') rate('again');
      else if (shown && e.key === '2') rate('good');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!word) {
    return (
      <div className="session-done" data-testid="review-done">
        <h2>{words.length > 0 ? 'Review complete' : 'All caught up'}</h2>
        <Markdown copy={vocab(words.length > 0 ? 'review-done' : Object.keys(state.words).length > 0 ? 'review-none' : 'review-empty')} className="prose" />
        {words.length > 0 && !practice && (
          <ul className="vocab-words">
            {words.map((w) => (
              <li key={w}>
                <He className="vocab-words-he">{wordById(w)!.hebrew}</He>
                <span className="vocab-words-text">
                  <strong>{wordById(w)!.meaning}</strong>
                </span>
                <span className="vocab-words-due">Back {whenDue(state, w, Date.now())}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="row">
          <button type="button" className="primary" onClick={onHome}>
            Your words
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="session lesson" data-testid="vocab-review" data-ask={ask}>
      <Progress label={practice ? 'Practice' : 'Review'} answered={session.answered} left={session.queue.length} />
      {practice && <Markdown copy={vocab('practice-anyway')} className="small muted vocab-practice-note" />}
      <div className="card quiz-card vocab-question">
        <Markdown copy={vocab(ask === 'meaning' ? 'recall-meaning' : 'recall-word')} className="quiz-prompt" />
        <div className="card-front">
          {ask === 'meaning' ? <He className="quiz-word">{word.hebrew}</He> : <span className="quiz-name">{word.meaning}</span>}
          {ask === 'meaning' && <PlayButton text={word.hebrew} />}
        </div>
        {shown ? (
          <>
            <div className="card-back" data-testid="answer">
              {ask === 'meaning' ? (
                <p className="vocab-card-meaning">{word.meaning}</p>
              ) : (
                <div className="card-front vocab-answer-word">
                  <He className="quiz-word">{word.hebrew}</He>
                  <PlayButton text={word.hebrew} />
                </div>
              )}
              <p className="vocab-card-translit">{word.translit}</p>
              {word.also && <p className="muted vocab-card-also">also {word.also}</p>}
              {word === ELOHIM && <Markdown copy={protoCopy('elohim', 'Memory hook')} className="note" />}
            </div>
            <div className="options">
              <button type="button" className="option" onClick={() => rate('again')}>
                <kbd>1</kbd>
                Still learning
              </button>
              <button type="button" className="option" onClick={() => rate('good')}>
                <kbd>2</kbd>
                Got it
              </button>
            </div>
          </>
        ) : (
          <div className="actions">
            <button type="button" className="primary wide" onClick={() => setShown(true)}>
              Show answer <kbd>Space</kbd>
            </button>
          </div>
        )}
      </div>
      <p className="keys-hint">
        <kbd>Space</kbd> show answer · <kbd>1</kbd> still learning · <kbd>2</kbd> got it · <kbd>S</kbd> audio · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}
