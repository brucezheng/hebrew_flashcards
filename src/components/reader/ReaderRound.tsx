// Reading a section: a round of its next few verses on the reading practices'
// own screen (PhraseReadingSession), then the app's round card, how far through
// the section that got, the book's wall with it filled in, and what's next.

import { useEffect, useState } from 'react';
import { ui } from '../../copy/content';
import { Markdown } from '../../copy/Markdown';
import { LOOK_ALIKES } from '../../data/course';
import { nextRound, roundVerses, sectionProgress, sectionSlug, type BibleBook, type BibleSection } from '../../engine/bibleReader';
import type { Lesson } from '../../engine/lessons';
import { startPhrasePractice, verseText, type ReadTogether } from '../../engine/phraseReading';
import type { PracticeRecord } from '../../engine/storage';
import type { StreakChange, StreakState } from '../../engine/streak';
import { readingRank, type Reading } from '../../engine/words';
import { Link } from '../../router/router';
import type { Route } from '../../router/routes';
import { Confetti } from '../Confetti';
import { isTypingTarget } from '../keys';
import { RoundCard } from '../LessonScreen';
import { PhraseReadingSession } from '../PhraseReading';
import { StreakUp } from '../Streak';
import { useScrollTop } from '../useScrollTop';
import { VersesRead } from '../VersesRead';
import { bookRef, say, sectionTitle, Wall } from './parts';
import type { Reader } from './useReader';

interface Props {
  book: BibleBook;
  section: BibleSection;
  reader: Reader;
  /** The reader's rounds so far, all books together. */
  record?: PracticeRecord;
  /** A practice that reads verses, for how the round card counts. */
  lesson: Lesson;
  together: ReadTogether;
  streak: StreakState;
  /** Save a finished round: the verses it read, and its reading. Returns how it changed the streak. */
  onRound: (book: BibleBook, verses: number[], reading: Reading) => StreakChange | null;
  /** Read the next round. */
  onNext: (to: Route) => void;
  onExit: () => void;
}

export function ReaderRound({ book, section, reader, record, lesson, together, streak, onRound, onNext, onExit }: Props) {
  // As the round started: what it reads, and how often the section had been read. Reading it changes both.
  const [{ indices, verses, before }] = useState(() => {
    const reads = reader.readsOf(book);
    const indices = nextRound(section, reads);
    return { indices, verses: roundVerses(book, indices, reader.bank), before: sectionProgress(section, reads) };
  });
  const [done, setDone] = useState<{ reading: Reading; rank: number | null; streakUp: StreakChange | null } | null>(null);
  useScrollTop(done ? 'done' : 'reading');

  const next = reader.nextIn(book);
  const nextRoute: Route | null = next && { name: 'bible', book: book.id, section: sectionSlug(book, next.section), read: true };
  // Enter reads on, as at the end of every round.
  useEffect(() => {
    if (!done || !nextRoute) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
      e.preventDefault();
      onNext(nextRoute);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!done) {
    return (
      <PhraseReadingSession
        start={() => startPhrasePractice(verses)}
        words={reader.bank.words}
        known={reader.bank.known}
        lookAlikes={LOOK_ALIKES}
        onFinish={(reading) => {
          // Ranked against the rounds before it: `record` doesn't have this one yet.
          const rank = readingRank(record?.reading, reading);
          setDone({ reading, rank, streakUp: onRound(book, indices, reading) });
        }}
        onExit={onExit}
      />
    );
  }

  const read = bookRef(book, indices[0], indices.length);
  const finished = before.through + indices.length === section.length;
  return (
    <div className="session-done round-done reader-done" data-testid="reader-done">
      {finished && <Confetti variant="fall" />}
      <p className="round-lesson">
        {say('reader.title')} · {book.name}
      </p>
      <h2>{say(finished ? 'reader.section-done' : 'reader.round-done')}</h2>
      <p className="lesson-complete-text">{say('reader.round-read', { ref: read })}</p>
      <StreakUp state={streak} change={done.streakUp} />
      <RoundCard lesson={lesson} record={record} reading={done.reading} rank={done.rank} stage={4} completed verses={together.verses} together={together} />
      <VersesRead
        passage={{ name: sectionTitle(section), verses: section.length }}
        verses={verses}
        read={before.through + indices.length}
        next={[]}
        share={say('reader.through', { n: before.through + indices.length, total: section.length })}
        map={
          <>
            <p className="verse-next-label verses-read-label">{say('reader.on-the-map')}</p>
            <Wall book={book} reads={reader.readsOf(book)} mark={section} landed label={say('reader.on-the-map')} />
            {/* Only a first read fills in more of it; reading again deepens it now and then. */}
            {before.reads === 0 && <p className="muted small">{say('reader.filled-in', { book: book.name })}</p>}
          </>
        }
      />
      <section className="reader-next" aria-label={say('reader.whats-next')}>
        <h3>{say('reader.whats-next')}</h3>
        <div className="home-cards">
          {next && nextRoute && (
            <Link
              to={nextRoute}
              className="home-card"
              data-testid="reader-next-round"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onNext(nextRoute);
              }}
            >
              <span className="home-card-label">{say('reader.keep-reading')}</span>
              <span className="home-card-where">{sectionTitle(next.section)}</span>
              <span className="home-card-title">{bookRef(book, next.verses[0], next.verses.length)}</span>
              <span className="he reader-next-verse" lang="he" dir="rtl">
                {verseText(roundVerses(book, next.verses.slice(0, 1), reader.bank)[0].verse)}
              </span>
              <span className="home-card-go">
                {say('reader.next-round')} <kbd>Enter</kbd>
              </span>
            </Link>
          )}
          <Link to={{ name: 'bible', book: book.id }} up className="home-card">
            <span className="home-card-label">{say('reader.title')}</span>
            <span className="home-card-title">{say('reader.pick-another')}</span>
            <span className="home-card-status">{say('reader.pick-another-note')}</span>
            <span className="reader-quiet">{say('reader.open-map')} →</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

/** Someone who opens the reader's address before it's opened up: what opens it, said plainly. */
export function ReaderNotOpen() {
  return (
    <section className="home practice" data-testid="reader-not-open">
      <h2 className="home-title">{say('reader.title')}</h2>
      <div className="home-card empty">
        <Markdown copy={ui('reader.not-open')} />
      </div>
      <Link to={{ name: 'lessons' }} className="home-all">
        {say('nav.lessons')} →
      </Link>
    </section>
  );
}
