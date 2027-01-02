// A round of the reader on a computer: the section's text on the left, scrolling
// on its own, and the round in a panel on the right. The line between them can
// be dragged. On a narrower window the round has the page to itself, as it does
// on a phone, and a round goes on from one to the other as the window is resized.

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { isPhraseGuideSeen } from '../../engine/phraseOptions';
import { panelLimits, panelWidth, slideOf } from '../../engine/readerSplit';
import { useMatches } from '../usePinned';
import { say } from './parts';

/** Room for both, on a computer: a tablet on its side can be as wide, but there a round has the page. */
const SPLIT = '(min-width: 960px) and (pointer: fine)';
export const useSplit = (): boolean => useMatches(SPLIT);

/** How far under the top of the text's column a round's first verse starts. */
const FIRST_VERSE_PX = 112;
/** How far an arrow key moves the line. */
const KEY_PX = 24;

/** The width the panel was dragged to, until the page is next loaded; null if it wasn't. */
let dragged: number | null = null;

/** The slide that's running, so one that's cut short doesn't tidy up after the next. */
let sliding: ViewTransition | null = null;

/**
 * Shows another screen (`show`). When that opens the panel, it slides in from the right as the text moves over to
 * make room, and out again when it closes, by any way there is (×, Back). The browser moves pictures of the two
 * screens (a view transition), so nothing is laid out again on the way. Without one, or with less motion asked for, it just shows it.
 */
export function slideRound(from: string, to: string, show: () => void) {
  const way = slideOf(from, to);
  // The first time, the guide opens over it, and would be under the pictures as they move.
  if (way === 'in' && !isPhraseGuideSeen()) return show();
  if (!way || !document.startViewTransition || !window.matchMedia(SPLIT).matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return show();
  const root = document.documentElement;
  root.dataset.slide = way;
  // The middle of what's left of the window is half the panel away from the middle of it.
  root.style.setProperty('--slide', `${panelWidth(window.innerWidth, dragged) / 2}px`);
  const slide = (sliding = document.startViewTransition(() => flushSync(show)));
  const over = () => {
    if (sliding !== slide) return;
    sliding = null;
    delete root.dataset.slide;
    root.style.removeProperty('--slide');
  };
  slide.finished.then(over, over);
  // A hidden window skips it, which isn't an error: the screen is shown all the same.
  slide.ready.catch(() => {});
}

/**
 * `children`, the round, stays the same one whether or not it's `on` beside `passage`.
 * `first` and `at`: the round's first verse and the one being read, as the passage numbers them (`data-verse`).
 */
export function ReaderSplit({ on, passage, first, at, children }: { on: boolean; passage: ReactNode; first: number; at: number; children: ReactNode }) {
  const text = useRef<HTMLDivElement>(null);
  const [total, setTotal] = useState(() => window.innerWidth);
  const [width, setWidth] = useState(dragged);
  useEffect(() => {
    const resized = () => setTotal(window.innerWidth);
    window.addEventListener('resize', resized);
    return () => window.removeEventListener('resize', resized);
  }, []);
  const resize = (to: number | null) => {
    dragged = to === null ? null : panelWidth(total, to);
    setWidth(dragged);
  };
  const panel = panelWidth(total, width);
  // The passage keeps its place as the panel opens: the round's first verse is near its top.
  useLayoutEffect(() => {
    const column = text.current;
    if (!on || !column) return;
    const place = () => {
      const verse = column.querySelector(`[data-verse="${first}"]`)?.getClientRects()[0];
      if (verse) column.scrollTop += verse.top - column.getBoundingClientRect().top - FIRST_VERSE_PX;
      // The window was made wider part-way through the round: a later verse may not be in sight from there.
      if (at !== first) column.querySelector(`[data-verse="${at}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };
    place();
    // The Hebrew font may still be coming in, which moves the text.
    let live = document.fonts?.status === 'loading';
    if (live) void document.fonts.ready.then(() => live && place());
    return () => void (live = false);
  }, [on, first]);
  // After that it's the reader's to scroll. It only moves if the next verse to read is out of sight.
  const was = useRef(at);
  useEffect(() => {
    if (was.current === at) return;
    was.current = at;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    text.current?.querySelector(`[data-verse="${at}"]`)?.scrollIntoView({ block: 'nearest', behavior: still ? 'instant' : 'smooth' });
  }, [at]);

  // A wider or narrower column wraps the text differently: the verse being read stays where it was.
  useLayoutEffect(() => {
    const column = text.current;
    if (!on || !column) return;
    const top = () => {
      const verse = column.querySelector(`[data-verse="${at}"]`)?.getClientRects()[0];
      return verse && verse.top - column.getBoundingClientRect().top;
    };
    let held = top();
    let wide = column.clientWidth;
    // Not when the text has just wrapped and is about to be put back.
    const note = () => void (column.clientWidth === wide && (held = top()));
    const wrapped = new ResizeObserver(() => {
      // As it starts to watch, and when only the height changed. Setting the scroll then, even to where it is, would stop one on its way to the next verse.
      if (column.clientWidth === wide) return;
      wide = column.clientWidth;
      const now = top();
      if (now !== undefined && held !== undefined) column.scrollTop += now - held;
    });
    column.addEventListener('scroll', note, { passive: true });
    wrapped.observe(column);
    return () => {
      column.removeEventListener('scroll', note);
      wrapped.disconnect();
    };
  }, [on, at]);

  return (
    <div className={on ? 'reader-split' : undefined} data-testid={on ? 'reader-split' : undefined} style={on ? ({ '--panel': `${panel}px` } as React.CSSProperties) : undefined}>
      {on && (
        <div ref={text} className="reader-split-text">
          {passage}
        </div>
      )}
      {on && <Grip width={panel} limits={panelLimits(total)} onResize={resize} />}
      <div className={on ? 'reader-panel' : undefined} id="reader-panel" data-scrolls={on || undefined}>
        <div className={on ? 'reader-panel-in' : undefined}>{children}</div>
      </div>
    </div>
  );
}

/** The line between the two: dragged, or moved with the arrow keys. Double-clicking it puts it back. */
function Grip({ width, limits, onResize }: { width: number; limits: { min: number; max: number }; onResize: (to: number | null) => void }) {
  const from = useRef<{ x: number; width: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const drop = () => {
    from.current = null;
    setDragging(false);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: width + KEY_PX, ArrowRight: width - KEY_PX, Home: limits.max, End: limits.min }[e.key];
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    onResize(to);
  };
  return (
    <div
      className={dragging ? 'reader-grip dragging' : 'reader-grip'}
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-controls="reader-panel"
      aria-label={say('reader.resize')}
      aria-valuenow={width}
      aria-valuemin={limits.min}
      aria-valuemax={limits.max}
      title={say('reader.resize-hint')}
      data-testid="reader-grip"
      // The cursor stays in the box.
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return;
        from.current = { x: e.clientX, width };
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
      }}
      onPointerMove={(e) => from.current && e.clientX !== from.current.x && onResize(from.current.width + from.current.x - e.clientX)}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDoubleClick={() => onResize(null)}
      onKeyDown={onKeyDown}
    />
  );
}
