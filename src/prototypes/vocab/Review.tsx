// Remembering words later: each word up for review is asked what it means, then
// to be found in a verse (reviewQuestions in words.ts). How many of the two were
// missed decides when the word comes back (reviewed in store.ts). Someone who's
// done the sight reading for it reads the word first (ReadWord.tsx). A slip in
// typing isn't forgetting the word, so that doesn't change when it's back.
// A sticky word is asked among a few others (companyFor).

import { useRef, useState } from 'react';
import { StreakUp } from '../../components/Streak';
import type { RenderWhatsNext } from '../../components/WhatsNext';
import { Markdown } from '../../copy/Markdown';
import { countWord } from '../../copy/numbers';
import { shuffle } from '../../engine/srs';
import type { StreakChange, StreakState } from '../../engine/streak';
import { protoCopy } from './copy';
import { Questions } from './Practice';
import { companyFor, levelOf, whenDue, type Reading, type VocabState } from './store';
import { WordGrid, WordTile } from './VocabCard';
import { reviewQuestions, wordById, type VocabQuestion } from './words';

const vocab = (key: string) => protoCopy('vocab', key);
const text = (key: string) => vocab(key).text.trim();

interface Props {
  state: VocabState;
  /** The words to review, as the session starts; later changes don't matter to it. */
  queue: string[];
  /** Words that aren't due yet, just to practice. */
  practice?: boolean;
  /** The reading question each word gets, if any. */
  reading: Reading | null;
  autoPlay: boolean;
  /** A word is done: every question about it is right, after missing this many of the two about knowing it at first. */
  onReviewed: (id: string, missed: number) => void;
  /** Goes to the lesson on a word, for one that has a lesson. */
  lessonOf: (id: string) => (() => void) | undefined;
  /** Every question is done. */
  onFinish: () => void;
  streak: StreakState;
  /** How finishing changed the streak, if it did. */
  streakUp: StreakChange | null;
  whatsNext: RenderWhatsNext;
}

export function Review({ state, queue, practice = false, reading, autoPlay, onReviewed, lessonOf, onFinish, streak, streakUp, whatsNext }: Props) {
  const [words] = useState(() => queue.filter(wordById));
  const [questions] = useState(() => {
    const company = practice ? [] : companyFor(state, words).filter(wordById);
    return reviewQuestions(company.length > 0 ? shuffle([...words, ...company]) : words, Object.keys(state.words), reading);
  });
  /** The questions still to get right, and the ones missed on the way. */
  const left = useRef(new Set(questions));
  const missed = useRef(new Set<VocabQuestion>());
  const [done, setDone] = useState(words.length === 0);

  if (!done)
    return (
      <Questions
        label={practice ? 'Practice' : 'Review'}
        questions={questions}
        autoPlay={autoPlay}
        onAnswer={(question, right) => {
          if (!right) {
            if (question.kind !== 'read') missed.current.add(question);
            return;
          }
          left.current.delete(question);
          const same = (qs: Set<VocabQuestion>) => [...qs].filter((q) => q.word === question.word).length;
          if (same(left.current) === 0 && words.includes(question.word)) onReviewed(question.word, same(missed.current));
        }}
        onDone={() => {
          onFinish();
          setDone(true);
        }}
      />
    );

  if (words.length === 0)
    return (
      <div className="session-done end-screen" data-testid="review-done">
        <h2>{text('caught-up')}</h2>
        <Markdown copy={vocab(Object.keys(state.words).length > 0 ? 'review-none' : 'review-empty')} className="prose lesson-complete-text" />
        {whatsNext({})}
      </div>
    );
  const did = practice ? 'practiced' : 'reviewed';
  return (
    <div className="session-done end-screen" data-testid="review-done">
      <p className="end-name">{text('your-words')}</p>
      <h2>{text(practice ? 'practice-done-title' : 'review-done-title')}</h2>
      <StreakUp state={streak} change={streakUp} />
      <section className="done-part">
        <h3>{words.length === 1 ? text(`${did}-one`) : text(did).replace('{n}', countWord(words.length))}</h3>
        <WordGrid>
          {words.map((w) => (
            <WordTile key={w} word={wordById(w)!} level={levelOf(state, w)} due={whenDue(state, w, Date.now())} meaning onLesson={lessonOf(w)} />
          ))}
        </WordGrid>
      </section>
      {whatsNext({})}
    </div>
  );
}
