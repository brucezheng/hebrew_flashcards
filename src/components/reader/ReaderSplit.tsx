// A round of the reader on a computer: the section's text on the left, scrolling
// on its own, and the round in a panel on the right. The line between them can
// be dragged. On a narrower window the round has the page to itself, as it does
// on a phone, and a round goes on from one to the other as the window is resized.

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { panelLimits, panelWidth } from '../../engine/readerSplit';
import { useMatches } from '../usePinned';
import { say } from './parts';

/** Room for both, on a computer: a tablet on its side can be as wide, but there a round has the page. */
export const useSplit = (): boolean => useMatches('(min-width: 960px) and (pointer: fine)');

/** How far under the top of the text's column a round's first verse starts. */
const FIRST_VERSE_PX = 112;
/** How far an arrow key moves the line. */
const KEY_PX = 24;

/** The width the panel was dragged to, until the page is next loaded; null if it wasn't. */
let dragged: number | null = null;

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
