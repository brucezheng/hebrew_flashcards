// Reading a section: a round of its next few verses on the reading practices'
// own screen (PhraseReadingSession), then the app's round card, how far through
// the section that got, the book's wall with it filled in, and what's next.
//
// On a computer it's in a panel beside the section's text (ReaderSplit), which
// shows where the round has got to. Its end there is only the streak, the round
// card and the way on: the text beside it has just filled in.
//
// Part-way through, leaving it asks first (LeaveRound), at any width. Not before its first word is typed: there's nothing to lose yet.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ui } from '../../copy/content';
import { Markdown } from '../../copy/Markdown';
import { LOOK_ALIKES } from '../../data/course';
import { nextRound, rangeRef, roundVerses, sectionProgress, type BibleBook, type BibleSection, type SectionProgress } from '../../engine/bibleReader';
import type { Lesson } from '../../engine/lessons';
import { isRoundBegun, roundPlace, startPhrasePractice, type PhraseVerse, type ReadTogether } from '../../engine/phraseReading';
import type { PracticeRecord } from '../../engine/storage';
import type { StreakChange, StreakState } from '../../engine/streak';
import { readingRank, type Reading } from '../../engine/words';
import { Link, useLeaveGuard } from '../../router/router';
import type { Route } from '../../router/routes';
import { Confetti } from '../Confetti';
import { isTypingTarget } from '../keys';
import { RoundCard } from '../LessonScreen';
import { PhraseReadingSession } from '../PhraseReading';
import { StreakUp } from '../Streak';
import { useScrollTop } from '../useScrollTop';
import { VersesRead } from '../VersesRead';
import { LeaveRound } from './LeaveRound';
import { bookRef, say, sectionTitle, Wall } from './parts';
import { nextRoundRoute, ReaderNext } from './ReaderNext';
import { ReaderSection } from './ReaderSection';
import { ReaderSplit, useSplit } from './ReaderSplit';
import type { Reader } from './useReader';

interface Props {
  book: BibleBook;
  section: BibleSection;
  /** The section's address, and the part of the book it's in (ReaderSection). */
  slug: string;
  part?: number;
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
  /** Close the panel: the section's own page. */
  onClose: () => void;
}

interface Done {
  reading: Reading;
  rank: number | null;
  streakUp: StreakChange | null;
}

export function ReaderRound({ book, section, slug, part, reader, record, lesson, together, streak, onRound, onNext, onExit, onClose }: Props) {
  // As the round started: what it reads, and how often the section had been read. Reading it changes both.
  const [{ indices, verses, before }] = useState(() => {
    const reads = reader.readsOf(book);
    const indices = nextRound(section, reads);
    return { indices, verses: roundVerses(book, indices, reader.bank), before: sectionProgress(section, reads) };
  });
  const [done, setDone] = useState<Done | null>(null);
  useScrollTop(done ? 'done' : 'reading');
  const split = useSplit();
  const [place, setPlace] = useState(() => roundPlace(startPhrasePractice(verses), 0, false));
  /** The word of the checked verse being said. */
  const [saying, setSaying] = useState<number | null>(null);

  /** What leaves, while it's being asked about. */
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  // A moment later, not while the key that asked is still being pressed: the browser would close it again with the same Esc.
  useLeaveGuard(!done && isRoundBegun(place), (leave) => void setTimeout(() => setLeaving(() => leave)));
  const round = useRef<HTMLDivElement>(null);
  // The panel scrolls on its own, and the round's end starts at its top, as on a page (useScrollTop).
  useLayoutEffect(() => {
    if (done) round.current?.closest('[data-scrolls]')?.scrollTo({ top: 0, behavior: 'instant' });
  }, [done]);
  const stay = () => {
    setLeaving(null);
    // Back to the box. With nothing to type, off whatever was pressed, so Enter goes on.
    const box = round.current?.querySelector<HTMLElement>('.word-input');
    // Off the box itself too: closing the dialog may have put the focus there without the cursor, and then what's typed goes nowhere.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    box?.focus();
  };
  const leave = () => {
    setLeaving(null);
    leaving?.();
  };

  const next = reader.nextIn(book);
  const nextRoute = next && nextRoundRoute(book, next);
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

  const close = split && (
    <button type="button" className="phrase-tool reader-panel-close" aria-label={say('reader.close')} title={say('reader.close')} data-testid="reader-panel-close" onClick={onClose}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
  const inSplit = (children: ReactNode) => (
    <ReaderSplit
      on={split}
      passage={<ReaderSection book={book} section={section} slug={slug} part={part} reader={reader} beside={{ indices, place: done ? null : place, saying }} />}
      first={indices[0] - section.from}
      at={indices[place.verse] - section.from}
    >
      <div ref={round}>{children}</div>
    </ReaderSplit>
  );

  if (!done) {
    return inSplit(
      <>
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
          onPlace={setPlace}
          onSaying={setSaying}
          end={close}
        />
        {leaving && <LeaveRound place={bookRef(book, indices[0], indices.length)} verses={indices.length} onStay={stay} onExit={leave} />}
      </>,
    );
  }

  return inSplit(
    <RoundEnd
      book={book}
      section={section}
      reader={reader}
      record={record}
      lesson={lesson}
      together={together}
      streak={streak}
      indices={indices}
      verses={verses}
      before={before}
      done={done}
      panel={split ? close : null}
      onNext={onNext}
    />,
  );
}

interface EndProps extends Pick<Props, 'book' | 'section' | 'reader' | 'record' | 'lesson' | 'together' | 'streak' | 'onNext'> {
  /** What the round read, and how often the section had been read before it. */
  indices: number[];
  verses: PhraseVerse[];
  before: SectionProgress;
  done: Done;
  /** In the panel beside the text: what closes it. Null with the page to itself. */
  panel: ReactNode;
}

/** The end of a round. In the panel it's only the streak, the round card and the way on. */
export function RoundEnd({ book, section, reader, record, lesson, together, streak, indices, verses, before, done, panel, onNext }: EndProps) {
  const next = reader.nextIn(book);
  const nextRoute = next && nextRoundRoute(book, next);
  const read = bookRef(book, indices[0], indices.length);
  const finished = before.through + indices.length === section.length;
  const head = (
    <>
      {finished && <Confetti variant="fall" />}
      <p className="end-name">
        {say('reader.title')} · {book.name}
      </p>
      <h2>{say(finished ? 'reader.section-done' : 'reader.round-done')}</h2>
      <p className="lesson-complete-text">{say('reader.round-read', { ref: read })}</p>
      <StreakUp state={streak} change={done.streakUp} />
      <RoundCard lesson={lesson} record={record} reading={done.reading} rank={done.rank} stage={4} completed verses={together.verses} together={together} stats={!panel} />
    </>
  );
  if (panel) {
    return (
      <>
        <div className="run-progress">{panel}</div>
        <div className="session-done end-screen reader-done" data-testid="reader-done">
          {head}
          {next && nextRoute && (
            <button type="button" className="primary wide" data-testid="reader-keep-on" onClick={() => onNext(nextRoute)}>
              {say('reader.keep-on', { ref: rangeRef(book, next.verses[0], next.verses.length) })} <kbd>Enter</kbd>
            </button>
          )}
        </div>
      </>
    );
  }
  return (
    <div className="session-done end-screen reader-done" data-testid="reader-done">
      {head}
      <VersesRead
        passage={{ name: sectionTitle(section), verses: section.length }}
        verses={verses}
        read={before.through + indices.length}
        share={say('reader.through', { n: before.through + indices.length, total: section.length })}
        map={
          <>
            <p className="verses-read-label">{say('reader.on-the-map')}</p>
            <Wall book={book} reads={reader.readsOf(book)} mark={section} landed label={say('reader.on-the-map')} />
            {/* Only a first read fills in more of it; reading again deepens it now and then. */}
            {before.reads === 0 && <p className="muted small">{say('reader.filled-in', { book: book.name })}</p>}
          </>
        }
      />
      <section className="done-part whats-next" aria-label={say('next.heading')}>
        <h3>{say('next.heading')}</h3>
        <div className="home-cards">
          <ReaderNext
            reader={reader}
            book={book}
            label={say('next.keep-reading')}
            go={
              <>
                {say('next.go-round')} <kbd>Enter</kbd>
              </>
            }
            testId="reader-next-round"
            onOpen={onNext}
          />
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
