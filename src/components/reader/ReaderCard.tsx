// The Bible reader on the Practice tab: the book someone's on as a card, which
// opens its map, then a button for the next round and a link to all the books.

import { sectionsOf } from '../../data/bibleSections';
import { bookPercent, sectionSlug } from '../../engine/bibleReader';
import { Link } from '../../router/router';
import { bookRef, ReaderAlert, say, Wall } from './parts';
import type { Reader } from './useReader';

export function ReaderCard({ reader }: { reader: Reader }) {
  const book = reader.current;
  const reads = reader.readsOf(book);
  const next = reader.nextIn(book);
  const about = `${say('reader.read-share', { percent: bookPercent(reads) })} · ${say('reader.section-count', { n: sectionsOf(book.id).length })}`;
  return (
    <div data-testid="reader-card">
      <ReaderAlert copy="reader.new-practice" />
      <h3 className="practice-others reader-heading">{say('reader.title')}</h3>
      <Link to={{ name: 'bible', book: book.id }} className="reader-book" aria-label={`${book.name}: ${about}`}>
        <span className="reader-book-head">
          <span className="reader-book-name">
            <strong>{book.name}</strong>
            <span className="he" lang="he" dir="rtl">
              {book.hebrew}
            </span>
          </span>
          <span className="reader-book-read">{about}</span>
        </span>
        <Wall book={book} reads={reads} mark={next?.section} />
      </Link>
      <div className="reader-actions">
        {next && (
          <Link to={{ name: 'bible', book: book.id, section: sectionSlug(book, next.section), read: true }} className="home-card-go" data-testid="reader-next">
            {say('reader.next', { ref: bookRef(book, next.verses[0], next.verses.length) })} →
          </Link>
        )}
        <Link to={{ name: 'bible' }} className="home-all">
          {say('reader.all-books')} →
        </Link>
      </div>
    </div>
  );
}
