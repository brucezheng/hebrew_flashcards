// The daily streak: a flame and a count in the header, and a bigger one on the
// screen at the end of a lesson or round when the streak has just gone up.

import { useEffect, useId, useRef, useState } from 'react';
import { Markdown } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import type { StreakEvent } from '../engine/streak';

/** A one-line piece of copy, as plain text (for labels). */
const line = (key: UiKey) => ui(key).text.trim();

/** `tight` crops the box to the flame's own shape, so it centers by what you see. */
function Flame({ tight = false }: { tight?: boolean }) {
  return (
    <svg className="flame" viewBox={tight ? '5.5 1.5 13 21' : '0 0 24 24'} aria-hidden="true" focusable="false">
      <path d="M12 1.5c.9 3.4-.4 5.6-2.2 7.6C8 11.1 5.5 13.2 5.5 16.6c0 3.4 2.9 5.9 6.5 5.9s6.5-2.5 6.5-6c0-2.9-1.5-5-3-6.6-.2 1.7-1 3-2.3 3.6.7-4.4-.1-8.6-1.2-12Z" />
    </svg>
  );
}

/**
 * The header's streak: lit once today counts, dim until then. A button, so the
 * hint can be opened by tap or keyboard as well as hover.
 */
export function StreakBadge({ count, today }: { count: number; today: boolean }) {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  // An open hint closes on a tap or click anywhere else.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  const label = `${count} ${line('streak.days')}`;
  const hint = count === 0 ? line('streak.none') : today ? line('streak.today') : line('streak.not-today');
  return (
    <span className="streak-badge-wrap" ref={wrap}>
      <button
        type="button"
        className={`streak-badge${today ? ' lit' : ''}`}
        aria-label={label}
        aria-describedby={hintId}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        // Keyboard focus moving on closes it (a click elsewhere is handled above).
        onBlur={(e) => e.relatedTarget && setOpen(false)}
        data-testid="streak-badge"
      >
        <Flame />
        <span className="streak-count" aria-hidden="true">
          {count}
        </span>
      </button>
      <span id={hintId} className={`streak-hint${open ? ' open' : ''}`} role="tooltip">
        {hint}
      </span>
    </span>
  );
}

/**
 * On the end-of-lesson screen, the day the streak goes up. Coming back after a
 * break gets a welcome back; it never mentions the streak that ended.
 */
export function StreakUp({ count, event }: { count: number; event: StreakEvent }) {
  // The count is from saved state, which may have merged another device's streak.
  const note: UiKey = count > 1 ? 'streak.extended' : event === 'back' ? 'streak.back' : 'streak.started';
  return (
    <div className="streak-up" data-testid="streak-up">
      <span className="streak-medal">
        <Flame tight />
      </span>
      <div className="streak-up-body">
        <p className="streak-up-head">
          <span className="streak-up-count">{count}</span> <span className="streak-up-label">{line('streak.days')}</span>
        </p>
        <Markdown copy={ui(note)} className="streak-up-note" />
      </div>
    </div>
  );
}
