// The verses to read next in the Bible reader, as a card under What's next: at
// the end of the reader's own rounds, and of anything else once the reader is open.

import type { ReactNode } from 'react';
import { roundVerses, sectionSlug, type BibleBook } from '../../engine/bibleReader';
import { verseText } from '../../engine/phraseReading';
import { Link } from '../../router/router';
import type { Route } from '../../router/routes';
import { bookRef, sectionTitle } from './parts';
import type { Reader } from './useReader';

type Next = NonNullable<ReturnType<Reader['nextIn']>>;

/** Where a book's next round is. */
export const nextRoundRoute = (book: BibleBook, next: Next): Route => ({ name: 'bible', book: book.id, section: sectionSlug(book, next.section), read: true });

export function ReaderNext({
  reader,
  book,
  label,
  go,
  testId,
  onOpen,
}: {
  reader: Reader;
  book: BibleBook;
  /** Over the card. */
  label: string;
  /** What its button says. */
  go: ReactNode;
  testId: string;
  /** What a plain click does, instead of following the link. */
  onOpen?: (to: Route) => void;
}) {
  const next = reader.nextIn(book);
  if (!next) return null;
  const to = nextRoundRoute(book, next);
  return (
    <Link
      to={to}
      className="home-card"
      data-testid={testId}
      onClick={(e) => {
        if (!onOpen || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onOpen(to);
      }}
    >
      <span className="home-card-label">{label}</span>
      <span className="home-card-where">{sectionTitle(next.section)}</span>
      <span className="home-card-title">{bookRef(book, next.verses[0], next.verses.length)}</span>
      <span className="he next-verse" lang="he" dir="rtl">
        {verseText(roundVerses(book, next.verses.slice(0, 1), reader.bank)[0].verse)}
      </span>
      <span className="home-card-go">{go}</span>
    </Link>
  );
}
