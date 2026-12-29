// A book's map: a tile per section, each as wide as the section is long, in rows
// from the right like the text. A tile has the section's title and its first
// line of Hebrew, and its border gains colour as it's read more; that's all that
// says its stage. A book in parts shows each part small first, and tapping one
// opens its tiles.

import { useState } from 'react';
import { partsOf } from '../../data/bibleSections';
import { bookPercent, isPrepared, rangeRef, sectionProgress, sectionSlug, type BibleBook, type BibleSection } from '../../engine/bibleReader';
import { Link } from '../../router/router';
import { ReaderBar, ReaderFoot, readsText, say, sectionTitle, verseCount, Wall } from './parts';
import { useBookText } from './useBookText';
import type { Reader } from './useReader';

/** The parts opened by hand, until the app is reloaded, so coming back from a section finds them as they were. */
const opened = new Map<string, ReadonlySet<number>>();

export function ReaderMap({ book, reader }: { book: BibleBook; reader: Reader }) {
  const parts = partsOf(book.id);
  const reads = reader.readsOf(book);
  const next = reader.nextIn(book);
  const { verses: text } = useBookText(book);
  const [open, setOpen] = useState<ReadonlySet<number>>(() => opened.get(book.id) ?? new Set());
  const toggle = (part: number) => {
    const now = new Set(open);
    if (!now.delete(part)) now.add(part);
    opened.set(book.id, now);
    setOpen(now);
  };
  const tiles = (sections: BibleSection[]) => (
    <ol className="reader-tiles">
      {sections.map((s) => (
        <Tile key={s.from} book={book} section={s} reads={reads} first={text?.[s.from]} soon={!isPrepared(book, s, reader.bank)} />
      ))}
    </ol>
  );
  return (
    <div className="reader" data-testid="reader-map" data-book={book.id}>
      <ReaderBar back={say('nav.practice')} backTo={{ name: 'practice' }} read={say('reader.read-share', { percent: bookPercent(reads) })}>
        {book.name}{' '}
        <span className="he" lang="he" dir="rtl">
          {book.hebrew}
        </span>
      </ReaderBar>
      {parts.length === 1
        ? tiles(parts[0].sections)
        : parts.map(({ sections }, i) => {
            const from = sections[0].from;
            const length = sections.reduce((n, s) => n + s.length, 0);
            const isOpen = open.has(i);
            return (
              <section key={i} className="reader-part" data-testid="reader-part">
                <h3>
                  <button type="button" className="reader-part-toggle" aria-expanded={isOpen} aria-controls={`reader-part-${i}`} onClick={() => toggle(i)}>
                    <span className="reader-part-head">
                      <strong>{say('reader.part', { n: i + 1 })}</strong>
                      <span>
                        {rangeRef(book, from, length)} · {say('reader.section-count', { n: sections.length })}
                      </span>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </span>
                    {!isOpen && <Wall book={book} sections={sections} reads={reads} mark={next?.section} />}
                  </button>
                </h3>
                <div id={`reader-part-${i}`}>{isOpen && tiles(sections)}</div>
              </section>
            );
          })}
      {next && (
        <ReaderFoot clear>
          <Link to={{ name: 'bible', book: book.id, section: sectionSlug(book, next.section) }} className="reader-fab" data-testid="reader-next">
            {say('reader.next', { ref: rangeRef(book, next.verses[0], next.verses.length) })} →
          </Link>
        </ReaderFoot>
      )}
    </div>
  );
}

/** How wide a tile wants to be, in pixels, before it grows to fill its row: wider for a longer section. */
const basis = (verses: number) => (verses <= 6 ? 112 : verses <= 13 ? 136 : verses <= 21 ? 158 : verses <= 30 ? 188 : verses <= 40 ? 228 : 340);

function Tile({ book, section, reads, first, soon }: { book: BibleBook; section: BibleSection; reads: number[]; first?: string; soon: boolean }) {
  const progress = sectionProgress(section, reads);
  const { length } = section;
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
        <span className="visually-hidden">{readsText(progress, length)}</span>
        {progress.through > 0 && (
          <span className="reader-tile-bar" aria-hidden="true">
            <span style={{ width: `${(100 * progress.through) / length}%` }} />
          </span>
        )}
      </Link>
    </li>
  );
}
