// What's next, at the end of everything there is to finish: a lesson, a round
// of practice, a word lesson, a review, the verse of the day. Up to two cards
// like Home's (src/engine/whatsNext.ts picks them), then a quiet button to go
// again, if going again isn't a card already. The top bar has the way Home.
//
// The first time someone ever gets here it waits behind a Next, so the end of
// their first lesson isn't everything at once. After that it's just there.
//
// Enter takes the first card, R goes again, and Esc goes home (App handles Esc).

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ui, type UiKey } from '../copy/content';
import { targetStage, type Section } from '../engine/lessons';
import type { LessonProgress, PracticeProgress } from '../engine/storage';
import { goesAgain, nextVerses, refRange, type NextUp, type VocabCard, type VocabNext } from '../engine/whatsNext';
import { MAQAF, type PhraseWord } from '../engine/phraseReading';
import { Link } from '../router/router';
import type { Route } from '../router/routes';
import { He } from './Hebrew';
import { HomeCard, roundsStatus } from './Home';
import { PracticeTarget } from './PracticeTarget';
import { isTypingTarget } from './keys';

const text = (key: UiKey) => ui(key).text.trim();

/** Whether What's next has ever been shown, in this browser. */
const SEEN_KEY = 'hebrew-flashcards:seen-whats-next';
function wasSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return true;
  }
}
function markSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // not remembered across reloads
  }
}

export interface WhatsNextProps {
  items: NextUp[];
  sections: Section[];
  /** Finished lessons. */
  done: LessonProgress;
  /** Rounds done in practices. */
  rounds: PracticeProgress;
  /** The Bible reader's card, for when it's one of the items. */
  reader?: ReactNode;
  /** The lesson or practice just finished, or READER_ID for the Bible reader; nothing for something in Vocab. */
  just?: string;
  /** Another round of the practice just done, right away. */
  onRound?: () => void;
  /** Going again. Not shown when a card already does (goesAgain). */
  again?: { label: string; onAgain: () => void };
  /** Show it straight away, even the first time: what's around it already brings it in on its own. */
  now?: boolean;
}

/**
 * How an end screen gets its What's next: App works out what there is to do and
 * draws it, and the screen says what was just done, for what it knows better
 * than App does.
 */
export type RenderWhatsNext = (
  end: Pick<WhatsNextProps, 'just' | 'onRound' | 'again' | 'now'> & {
    /** From Vocab's own screens: what there is to do there now, which may not be saved yet. */
    vocab?: VocabNext;
    /** From the Bible reader's own rounds: reads its next one, in place of the one just read. */
    onRead?: (to: Route) => void;
  },
) => ReactNode;

export function WhatsNext({ items, sections, done, rounds, reader, just, onRound, again, now = false }: WhatsNextProps) {
  const [shown, setShown] = useState(() => now || wasSeen());
  /** Whether Next brought it in just now, so it's scrolled to. */
  const [came, setCame] = useState(false);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (shown) markSeen();
  }, [shown]);
  useLayoutEffect(() => {
    if (!came) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    root.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'instant' : 'smooth' });
  }, [came]);
  const show = () => {
    setShown(true);
    setCame(true);
  };
  const offered = items.some((item) => goesAgain(item, just)) ? undefined : again;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A held-down Enter from the last answer shouldn't skip past this screen, and a word's card over it has its own keys.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || document.querySelector('dialog[open]')) return;
      if (e.key === 'Enter') {
        // Enter on something focused already presses it.
        if (e.target instanceof HTMLElement && e.target.closest('a, button')) return;
        e.preventDefault();
        if (!shown) show();
        else if (items.length > 0) root.current?.querySelector<HTMLAnchorElement>('a.home-card')?.click();
        else offered?.onAgain();
      } else if ((e.key === 'r' || e.key === 'R') && shown && offered) {
        e.preventDefault();
        offered.onAgain();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!shown)
    return (
      <div className="row">
        <button type="button" className="primary" data-testid="show-whats-next" onClick={show}>
          {text('next.show')} <kbd>Enter</kbd>
        </button>
      </div>
    );
  return (
    <>
      {items.length > 0 && (
        <section ref={root} className={`done-part whats-next${came ? ' came' : ''}`} data-testid="whats-next">
          <h3>{text('next.heading')}</h3>
          <div className="home-cards">
            {items.map((item) =>
              item.kind === 'vocab' ? (
                <VocabNextCard key={item.card.screen} card={item.card} />
              ) : item.kind === 'reader' ? (
                <Fragment key="reader">{reader}</Fragment>
              ) : (
                <LessonNextCard key={item.lesson.id} item={item} sections={sections} done={done} rounds={rounds} onRound={goesAgain(item, just) ? onRound : undefined} />
              ),
            )}
          </div>
        </section>
      )}
      {offered && (
        <div className="row">
          <button type="button" className={items.length > 0 ? 'secondary' : 'primary'} onClick={offered.onAgain}>
            {offered.label} <kbd>{items.length > 0 ? 'R' : 'Enter'}</kbd>
          </button>
        </div>
      )}
    </>
  );
}

function LessonNextCard({
  item,
  sections,
  done,
  rounds,
  onRound,
}: Pick<WhatsNextProps, 'sections' | 'done' | 'rounds' | 'onRound'> & { item: Extract<NextUp, { lesson: unknown }> }) {
  const { kind, lesson } = item;
  const testId = `next-${kind}`;
  if (lesson.kind !== 'words') {
    const label = Object.keys(done).length === 0 ? 'next.first-lesson' : 'next.lesson';
    return <HomeCard label={text(label)} lesson={lesson} sections={sections} status="" go={text('next.go-lesson')} testId={testId} />;
  }
  const count = rounds[lesson.id]?.rounds ?? 0;
  const mark = <PracticeTarget stage={targetStage(count, lesson.rounds?.toComplete ?? 1, !!done[lesson.id])} className="home-card-mark" />;
  const verses = nextVerses(lesson, count);
  // Part way through a passage, the card is about the verses its next round reads.
  const reading = count > 0 && verses.length > 0;
  const roundsLeft = kind !== 'round' ? '' : item.left === 1 ? text('next.rounds-left-one') : text('next.rounds-left').replaceAll('{n}', String(item.left));
  return (
    <HomeCard
      label={text(reading ? 'next.keep-reading' : kind === 'round' ? 'next.round' : kind === 'lesson' ? 'next.up' : 'next.practice')}
      lesson={lesson}
      // Next up in the course, it's named as it is in Lessons; anywhere else the label already says it's a practice.
      title={reading ? refRange(verses) : kind === 'lesson' ? undefined : lesson.title.replace(/^Practice:\s*/, '')}
      sections={sections}
      status={reading ? '' : kind === 'round' ? roundsLeft : roundsStatus(lesson, !!done[lesson.id], count)}
      go={text(kind === 'round' ? 'next.go-round' : count === 0 ? 'next.go-first-round' : 'next.go-practice')}
      testId={testId}
      mark={mark}
      onOpen={onRound}
    >
      {reading && <VerseStart words={verses[0].verse.words} />}
    </HomeCard>
  );
}

/** The start of a verse, on one line, cut off where the card ends. */
function VerseStart({ words }: { words: PhraseWord[] }) {
  return <He className="next-verse">{words.map((w, i) => w.item.word + (w.joined ? MAQAF : i < words.length - 1 ? ' ' : '')).join('')}</He>;
}

/** Something to do in Vocab, as a card like Home's: here and on Home, which gives it its own `label` and `testId`. */
export function VocabNextCard({ card, label = card.label, testId = 'next-vocab' }: { card: VocabCard; label?: string; testId?: string }) {
  return (
    <Link to={{ name: 'vocab', screen: card.screen }} className="home-card" data-testid={testId} data-screen={card.screen}>
      <span className="home-card-label">{label}</span>
      <span className="home-card-title">
        {card.word ? (
          <>
            <He>{card.word.hebrew}</He> {card.word.translit && <em className="next-translit">{card.word.translit}</em>}
          </>
        ) : (
          card.title
        )}
      </span>
      {card.words && (
        <span className="next-words">
          {card.words.map((w) => (
            <He key={w}>{w}</He>
          ))}
        </span>
      )}
      {card.status && <span className="home-card-status">{card.status}</span>}
      <span className="home-card-go">{card.go} →</span>
    </Link>
  );
}
