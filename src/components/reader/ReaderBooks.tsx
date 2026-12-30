// All 24 books of the Hebrew Bible, in their Hebrew order and three groups: a
// row a book, its sections drawn as rectangles. A book with no map yet says
// "Soon"; nothing on it looks locked or faded.

import { BIBLE_BOOKS } from '../../data/bibleBooks';
import { bookPercent, sectionSlug } from '../../engine/bibleReader';
import { Link } from '../../router/router';
import { bookRef, ReaderBar, ReaderFoot, ReaderNextLink, say, useWide, Wall } from './parts';
import type { Reader } from './useReader';

const GROUPS = ['torah', 'neviim', 'ketuvim'] as const;

export function ReaderBooks({ reader }: { reader: Reader }) {
  const book = reader.current;
  const next = reader.nextIn(book);
  const verses = BIBLE_BOOKS.filter((b) => b.open).reduce((n, b) => n + reader.readsOf(b).filter((r) => r > 0).length, 0);
  const wide = useWide();
  const go = next && (
    <ReaderNextLink
      to={{ name: 'bible', book: book.id, section: sectionSlug(book, next.section) }}
      label={say('reader.next', { ref: bookRef(book, next.verses[0], next.verses.length) })}
      wide={wide}
    />
  );
  return (
    <div className="reader" data-testid="reader-books">
      <ReaderBar
        back={say('nav.practice')}
        backTo={{ name: 'practice' }}
        read={verses === 1 ? say('reader.verses-read-one') : say('reader.verses-read', { n: verses })}
        action={go}
      >
        {say('reader.all-books')}
      </ReaderBar>
      <p className="muted small reader-books-intro">{say('reader.books-intro')}</p>
      {GROUPS.map((group) => (
        <section key={group}>
          <div className="reader-group">
            <h3>{say(`reader.${group}`)}</h3>
            <span>{say(`reader.${group}-note`)}</span>
          </div>
          <ol className="reader-books">
            {BIBLE_BOOKS.filter((b) => b.group === group).map((b) => {
              const reads = reader.readsOf(b);
              const percent = bookPercent(reads);
              const row = (
                <>
                  <span className="reader-books-name">
                    <strong>{b.name}</strong>
                    <span className="he" lang="he" dir="rtl">
                      {b.hebrew}
                    </span>
                    <span className="reader-books-status">{b.open ? say('reader.read-share', { percent }) : say('reader.soon')}</span>
                  </span>
                  <Wall book={b} reads={reads} look="fine" mark={b === book ? next?.section : undefined} />
                </>
              );
              return (
                <li key={b.id} data-book={b.id}>
                  {b.open ? (
                    <Link to={{ name: 'bible', book: b.id }} className="reader-books-row open">
                      {row}
                    </Link>
                  ) : (
                    <div className="reader-books-row">{row}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      {go && !wide && <ReaderFoot clear>{go}</ReaderFoot>}
    </div>
  );
}
