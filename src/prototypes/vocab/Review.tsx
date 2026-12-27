// Remembering words later: each word up for review is asked twice, first what
// it means, then to be found in a verse (reviewQuestions in words.ts). How many
// of the two were missed decides when the word comes back (reviewed in store.ts).
// A sticky word is asked among a few others (companyFor).

import { useRef, useState } from 'react';
import { He } from '../../components/Hebrew';
import { Markdown } from '../../copy/Markdown';
import { shuffle } from '../../engine/srs';
import { protoCopy } from './copy';
import { Questions } from './Practice';
import { companyFor, whenDue, type VocabState } from './store';
import { useTranslitShown } from './translit';
import { reviewQuestions, wordById, type VocabQuestion } from './words';

const vocab = (key: string) => protoCopy('vocab', key);

interface Props {
  state: VocabState;
  /** The words to review, as the session starts; later changes don't matter to it. */
  queue: string[];
  /** Words that aren't due yet, just to practice. */
  practice?: boolean;
  autoPlay: boolean;
  /** A word is done: every question about it is right, after missing this many of them at first. */
  onReviewed: (id: string, missed: number) => void;
  onHome: () => void;
}

export function Review({ state, queue, practice = false, autoPlay, onReviewed, onHome }: Props) {
  const [words] = useState(() => queue.filter(wordById));
  const [questions] = useState(() => {
    const company = practice ? [] : companyFor(state, words).filter(wordById);
    return reviewQuestions(company.length > 0 ? shuffle([...words, ...company]) : words, Object.keys(state.words));
  });
  /** The questions still to get right, and the ones missed on the way. */
  const left = useRef(new Set(questions));
  const missed = useRef(new Set<VocabQuestion>());
  const translit = useTranslitShown();
  const [done, setDone] = useState(words.length === 0);

  if (!done)
    return (
      <Questions
        label={practice ? 'Practice' : 'Review'}
        questions={questions}
        note={practice && <Markdown copy={vocab('practice-anyway')} className="small muted vocab-practice-note" />}
        autoPlay={autoPlay}
        onAnswer={(question, right) => {
          if (!right) return void missed.current.add(question);
          left.current.delete(question);
          const same = (qs: Set<VocabQuestion>) => [...qs].filter((q) => q.word === question.word).length;
          if (same(left.current) === 0 && words.includes(question.word)) onReviewed(question.word, same(missed.current));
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
