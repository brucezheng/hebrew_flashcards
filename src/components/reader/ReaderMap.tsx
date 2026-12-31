// A book's map: a tile per section, each as wide as the section is long, in rows
// from the right like the text. A tile has the section's title and its first
// line of Hebrew, and its border gains colour as it's read more. Part-way through
// a read it has a bar too, which never empties: how many times it's been read
// before is its colour, and a mark says how far this time has got. A book in parts (Genesis) has a card per part instead, with
// its sections as rectangles, and each part's page has its tiles.

import { partsOf, sectionsOf } from '../../data/bibleSections';
import { bookPercent, isPrepared, rangeRef, sectionBar, sectionProgress, sectionSlug, type BibleBook, type BiblePart, type BibleSection } from '../../engine/bibleReader';
import { Link } from '../../router/router';
import { ReaderBar, ReaderFoot, ReaderNextLink, say, sectionReadsText, sectionTitle, useWide, verseCount, Wall } from './parts';
import { useBookText } from './useBookText';
import type { Reader } from './useReader';

/** Where a part starts in its book, and how many verses it has. */
const extent = ({ sections }: BiblePart) => ({ from: sections[0].from, length: sections.reduce((n, s) => n + s.length, 0) });

/** `part`: the one that's open, from 1, of a book in parts. */
export function ReaderMap({ book, part, reader }: { book: BibleBook; part?: number; reader: Reader }) {
  const parts = partsOf(book.id);
  const reads = reader.readsOf(book);
  const next = reader.nextIn(book);
  /** How much of a part has been read. */
  const share = (p: BiblePart) => {
    const { from, length } = extent(p);
    return say('reader.read-share', { percent: bookPercent(reads.slice(from, from + length)) });
  };
  const partRef = (p: BiblePart) => rangeRef(book, extent(p).from, extent(p).length);
  const open = parts.length === 1 ? parts[0] : part ? parts[part - 1] : undefined;
  const wide = useWide();
  const go = next && (
    <ReaderNextLink
      to={{ name: 'bible', book: book.id, section: sectionSlug(book, next.section) }}
      label={say('reader.next', { ref: rangeRef(book, next.verses[0], next.verses.length) })}
      wide={wide}
    />
  );
  const count = (sections: BibleSection[]) => say('reader.section-count', { n: sections.length });
  return (
    <div className="reader" data-testid="reader-map" data-book={book.id} data-part={part}>
      {part && open ? (
        <ReaderBar back={book.name} backTo={{ name: 'bible', book: book.id }} read={share(open)} detail={count(open.sections)} action={go}>
          {say('reader.part', { n: part })} <span className="reader-where-ref">{partRef(open)}</span>
        </ReaderBar>
      ) : (
        <ReaderBar
          back={say('nav.practice')}
          backTo={{ name: 'practice' }}
          read={say('reader.read-share', { percent: bookPercent(reads) })}
          detail={[...(parts.length > 1 ? [say('reader.part-count', { n: parts.length })] : []), count(sectionsOf(book.id))].join(' · ')}
          action={go}
        >
          {book.name}{' '}
          <span className="he" lang="he" dir="rtl">
            {book.hebrew}
          </span>
        </ReaderBar>
      )}
      {open ? (
        <Tiles book={book} sections={open.sections} reads={reads} reader={reader} />
      ) : (
        <ol className="reader-parts">
          {parts.map((p, i) => {
            const ready = p.sections.some((s) => isPrepared(book, s, reader.bank));
            return (
              <li key={i}>
                <Link to={{ name: 'bible', book: book.id, part: i + 1 }} className="reader-book reader-part" data-testid="reader-part">
                  <span className="reader-book-head">
                    <strong>{say('reader.part', { n: i + 1 })}</strong>
                    <span className={`reader-book-read${ready ? ' ready' : ''}`}>{ready ? share(p) : say('reader.soon')}</span>
                  </span>
                  <span className="reader-part-ref">
                    {partRef(p)} · {count(p.sections)}
                  </span>
                  <Wall book={book} sections={p.sections} reads={reads} mark={next?.section} look="part" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      {go && !wide && <ReaderFoot clear>{go}</ReaderFoot>}
    </div>
  );
}

function Tiles({ book, sections, reads, reader }: { book: BibleBook; sections: BibleSection[]; reads: number[]; reader: Reader }) {
  const { verses: text } = useBookText(book);
  return (
    <ol className="reader-tiles">
      {sections.map((s) => (
        <Tile key={s.from} book={book} section={s} reads={reads} first={text?.[s.from]} soon={!isPrepared(book, s, reader.bank)} />
      ))}
    </ol>
  );
}

/** How wide a tile wants to be, in pixels, before it grows to fill its row: wider for a longer section. */
const basis = (verses: number) => (verses <= 6 ? 112 : verses <= 13 ? 136 : verses <= 21 ? 158 : verses <= 30 ? 188 : verses <= 40 ? 228 : 340);

function Tile({ book, section, reads, first, soon }: { book: BibleBook; section: BibleSection; reads: number[]; first?: string; soon: boolean }) {
  const progress = sectionProgress(section, reads);
  const { length } = section;
  const bar = sectionBar(progress, length);
  return (
    <li style={{ flex: `${length} 1 ${basis(length)}px` }}>
      <Link
        to={{ name: 'bible', book: book.id, section: sectionSlug(book, section) }}
        className={`reader-tile stage-${progress.stage}${soon ? ' soon' : ''}`}
        data-testid="reader-tile"
        data-stage={progress.stage}
      >
        <strong>{sectionTitle(section)}</strong>
        {/* A line of its own from the start, so nothing moves when the text comes in. */}
        <span className="he" lang="he" dir="rtl">
          {first ?? '\u00A0'}
        </span>
        <span className="reader-tile-ref">
          {rangeRef(book, section.from, length)} · {verseCount(length)}
        </span>
        <span className="visually-hidden">{sectionReadsText(progress, length)}</span>
        {bar && (
          <span className="reader-tile-bar" aria-hidden="true">
            <span className={`reader-tile-track read-${bar.before}`}>
              <span className={`read-${bar.now}`} style={{ width: `${bar.percent}%` }} />
            </span>
            <span className="reader-tile-mark" style={{ left: `${bar.percent}%` }} />
          </span>
        )}
      </Link>
    </li>
  );
}
