// Pieces the Bible reader's screens share: its words, the bar under the top bar,
// a book drawn as rectangles, what's pinned to the foot, and the alert that says
// the reader is new.

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ui, type UiKey } from '../../copy/content';
import { Markdown } from '../../copy/Markdown';
import { sectionsOf } from '../../data/bibleSections';
import { rangeRef, wallOf, type BibleBook, type BibleSection, type SectionProgress } from '../../engine/bibleReader';
import { isReaderAlertOff, turnOffReaderAlert } from '../../engine/readerNews';
import { Link } from '../../router/router';
import type { Route } from '../../router/routes';
import { useMatches, usePinned } from '../usePinned';

/** Interface text, with its {placeholders} filled in. */
export function say(key: UiKey, values: Record<string, string | number> = {}): string {
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, typeof value === 'number' ? value.toLocaleString('en') : value),
    ui(key).text.trim(),
  );
}

export const verseCount = (n: number) => (n === 1 ? say('reader.verse-count-one') : say('reader.verse-count', { n }));

/** A section's title: "The Eden Narrative", "Psalm 18 · 1 of 2". */
export const sectionTitle = (section: BibleSection) =>
  section.piece ? say('reader.piece', { title: section.title, n: section.piece.n, of: section.piece.of }) : section.title;

/** Verses in a row with their book: "Genesis 1:1–5". */
export const bookRef = (book: BibleBook, from: number, length: number) => `${book.refName} ${rangeRef(book, from, length)}`;

/** How often a section has been read, or how far through a first read it is. */
export function readsText({ reads, through }: SectionProgress, total: number): string {
  if (reads === 0 && through > 0) return say('reader.through', { n: through, total });
  return reads === 0 ? say('reader.unread') : reads === 1 ? say('reader.read-once') : say('reader.read-times', { n: reads });
}

/** The same for a section read through before, with how far through it is again: "Read once · 4 of 34 again". */
export function sectionReadsText(progress: SectionProgress, total: number): string {
  const { reads, through } = progress;
  if (reads === 0) return readsText(progress, total);
  const times = reads === 2 ? say('reader.read-twice') : readsText(progress, total);
  return through > 0 ? `${times} · ${say('reader.again', { n: through, total })}` : times;
}

/** Whether the page is wider than its column. A bar under the top bar would stop short of the window's edges, so there it's the page's heading. */
export const useWide = (): boolean => useMatches('(min-width: 761px)');

/**
 * Under the top bar: the way back, where this is, and how much of it has been read. On a wide screen it's a
 * heading instead (useWide), with room for `detail` after what's been read, and `action`, a button, beside it.
 */
export function ReaderBar({
  back,
  backTo,
  children,
  read,
  detail,
  action,
}: {
  back: string;
  backTo: Route;
  children?: ReactNode;
  read?: string;
  detail?: string;
  action?: ReactNode;
}) {
  const wide = useWide();
  const way = (
    <Link to={backTo} up className="reader-back">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 6l-6 6 6 6" />
      </svg>
      {back}
    </Link>
  );
  const where = children && <h2 className="reader-where">{children}</h2>;
  if (!wide) {
    return (
      <div className="reader-bar">
        {way}
        {where}
        {read && <span className="reader-read">{read}</span>}
      </div>
    );
  }
  return (
    <div className="reader-head">
      {way}
      {where && (
        <div className="reader-head-row">
          <div>
            {where}
            <p className="muted small">{[read, detail].filter(Boolean).join(' · ')}</p>
          </div>
          {action}
        </div>
      )}
    </div>
  );
}

/** The way to the next verses: beside the heading on a wide screen (ReaderBar's `action`), or else over the foot of the page (ReaderFoot). */
export function ReaderNextLink({ to, label, wide }: { to: Route; label: string; wide: boolean }) {
  return (
    <Link to={to} className={wide ? 'reader-head-go' : 'reader-fab'} data-testid="reader-next">
      {label} →
    </Link>
  );
}

const LOOKS = {
  card: { unit: 0.9, min: 5, height: 10, gap: 5 },
  fine: { unit: 0.32, min: 3, height: 6, gap: 3.5 },
  part: { unit: 1.1, min: 10, height: 16, gap: 3 },
};

/** A book as its sections, or some of them: each a rectangle as wide as it is long, filled by its stage, the one to read next outlined. */
export function Wall({
  book,
  sections = sectionsOf(book.id),
  reads,
  mark,
  look = 'card',
  label,
  landed,
}: {
  book: BibleBook;
  sections?: BibleSection[];
  reads: number[];
  mark?: BibleSection;
  look?: keyof typeof LOOKS;
  /** What it shows, for a screen reader; without one it's only decoration. */
  label?: string;
  /** Whether the outlined one was just read: it lands. */
  landed?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  // Drawn at the size it's shown, so a rectangle is as tall on a wide screen as on a phone.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => el.clientWidth > 0 && setWidth(el.clientWidth);
    measure();
    const sized = new ResizeObserver(measure);
    sized.observe(el);
    return () => sized.disconnect();
  }, []);
  const { height } = LOOKS[look];
  // A part has few sections, so on a wide screen they're wider, to fill as many rows as on a phone.
  const unit = look === 'part' ? LOOKS.part.unit * Math.max(1, width / 320) : LOOKS[look].unit;
  const wall = wallOf(sections, reads, { ...LOOKS[look], unit, width, mark });
  return (
    <div ref={box} className="reader-wall" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <svg width={width} height={wall.height} viewBox={`0 0 ${width} ${wall.height}`}>
        {wall.rects.map((r, i) => (
          <rect key={i} className={`stage-${r.stage}`} x={r.x} y={r.y} width={r.width} height={height} rx={Math.min(2, r.width / 2)} />
        ))}
        {wall.now && <rect className={`now${landed ? ' landed' : ''}`} x={wall.now.x - 1.5} y={wall.now.y - 1.5} width={wall.now.width + 3} height={height + 3} rx={3} />}
      </svg>
    </div>
  );
}

/** Pinned to the foot of the screen, at any width: a section's text goes on under it. `clear`: just the button, with the page showing around it. */
export function ReaderFoot({ clear = false, children }: { clear?: boolean; children: ReactNode }) {
  const foot = useRef<HTMLDivElement>(null);
  usePinned(foot);
  return (
    <div ref={foot} className={`reader-foot pinned${clear ? ' clear' : ''}`}>
      <div className="reader-foot-in">{children}</div>
    </div>
  );
}

/** The alert that says the reader is new, on Practice and on a section, until Got it is tapped on either. */
export function ReaderAlert({ copy }: { copy: 'reader.new-practice' | 'reader.new-section' }) {
  const [off, setOff] = useState(isReaderAlertOff);
  if (off) return null;
  const gotIt = () => {
    turnOffReaderAlert();
    setOff(true);
  };
  return (
    <div className="reader-new" role="status" data-testid="reader-new">
      <strong>{say('reader.new-title')}</strong>
      <Markdown copy={ui(copy)} />
      <button type="button" onClick={gotIt}>
        {say('reader.got-it')}
      </button>
    </div>
  );
}
