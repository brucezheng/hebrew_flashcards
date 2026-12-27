// Remembering words later: each word up for review is asked twice, first what
// it means, then to be found in a verse (reviewQuestions in words.ts). How it
// goes decides when the word comes back (answerWord in store.ts).

import { useRef, useState } from 'react';
import { He } from '../../components/Hebrew';
import { Markdown } from '../../copy/Markdown';
import type { Grade } from '../../engine/srs';
import { protoCopy } from './copy';
import { Questions } from './Practice';
import { answerWord, whenDue, type Reviewing, type VocabState } from './store';
import { useTranslitShown } from './translit';
import { reviewQuestions, wordById } from './words';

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
  const [questions] = useState(() => reviewQuestions(words, Object.keys(state.words)));
  const reviewing = useRef(new Map<string, Reviewing>(words.map((id) => [id, { left: questions.filter((q) => q.word === id).length, missed: false }])));
  const translit = useTranslitShown();
  const [done, setDone] = useState(words.length === 0);

  if (!done)
    return (
      <Questions
        label={practice ? 'Practice' : 'Review'}
        questions={questions}
        note={practice && <Markdown copy={vocab('practice-anyway')} className="small muted vocab-practice-note" />}
        autoPlay={autoPlay}
        onAnswer={({ word: id }, right) => {
          const { word, grade } = answerWord(reviewing.current.get(id)!, right);
          reviewing.current.set(id, word);
          if (grade) onGrade(id, grade);
        }}
        onDone={() => setDone(true)}
      />
    );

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
                {translit && <span className="translit">{wordById(w)!.translit}</span>}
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
