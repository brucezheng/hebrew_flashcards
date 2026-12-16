// The daily streak: a flame and a count in the header, and a bigger one on the
// screen at the end of a lesson or round. The flame shows the fire's level
// (see StreakLevel): out, embers, lit, or high.

import { useEffect, useId, useRef, useState } from 'react';
import { Markdown } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import { OUT, type StreakChange, type StreakEvent, type StreakLevel, type StreakState } from '../engine/streak';
import { Link } from '../router/router';

/** A one-line piece of copy, as plain text (for labels). */
const line = (key: UiKey) => ui(key).text.trim();

export const LEVEL_CLASS: Record<StreakLevel, string> = { [OUT]: 'level-out', 0: 'level-embers', 1: 'level-lit', 2: 'level-high' };

const FLAME = 'M12 1.5c.9 3.4-.4 5.6-2.2 7.6C8 11.1 5.5 13.2 5.5 16.6c0 3.4 2.9 5.9 6.5 5.9s6.5-2.5 6.5-6c0-2.9-1.5-5-3-6.6-.2 1.7-1 3-2.3 3.6.7-4.4-.1-8.6-1.2-12Z';
/** The high fire's bright core, inside the flame. */
const CORE = 'M12.3 11.2c.4 1.9-.3 3-1.2 4-.8.9-1.6 1.8-1.6 3.1 0 1.6 1.2 2.7 2.6 2.7s2.6-1.1 2.6-2.7c0-1.2-.6-2.1-1.2-2.8-.2.8-.6 1.3-1.1 1.6.3-2-.1-3.7-.1-5.9Z';

/**
 * The fire at a level. `tight` crops the box to the flame's own shape, so it
 * centers by what you see.
 */
export function Flame({ level = 1, tight = false }: { level?: StreakLevel; tight?: boolean }) {
  if (level === 0) {
    // Embers: glowing coals, with a small flame still on them.
    return (
      <svg className="flame embers" viewBox={tight ? '3 9 18 13.5' : '0 0 24 24'} aria-hidden="true" focusable="false">
        <path className="ember-flame" d="M12 9.5c.5 1.6-.2 2.6-1 3.5-.8.9-1.5 1.7-1.5 2.9h5c0-1.4-.7-2.3-1.4-3-.1.8-.5 1.3-1 1.6.3-1.8 0-3.5-.1-5Z" />
        <ellipse cx="7.5" cy="19" rx="4" ry="2.6" />
        <ellipse cx="16.5" cy="19" rx="4" ry="2.6" />
        <ellipse className="ember-glow" cx="12" cy="17.6" rx="3.6" ry="2.4" />
      </svg>
    );
  }
  return (
    <svg className={`flame${level === 2 ? ' high' : ''}`} viewBox={tight ? '5.5 1.5 13 21' : '0 0 24 24'} aria-hidden="true" focusable="false">
      <path d={FLAME} />
      {level === 2 && <path className="flame-core" d={CORE} />}
    </svg>
  );
}

/** What the flame says about today. */
export function hintKey(state: StreakState): UiKey {
  if (state.level === 2) return 'streak.high';
  if (state.level === 1) return state.practicedToday ? 'streak.today' : 'streak.carried';
  if (state.level === 0) return 'streak.embers';
  return 'streak.none';
}

/** Today's way to a high fire: how many more, and a bar. Only while the fire is lit and not yet high. */
export function StreakProgress({ state, from }: { state: StreakState; from?: number }) {
  // Given where it was, it shows that first and then fills up to now.
  const moved = useMoved();
  if (state.level !== 1 || !state.toNext) return null;
  const { done, needed } = state.toNext;
  const left = needed - done;
  const shown = from !== undefined && !moved ? Math.min(from, done) : done;
  const grew = from !== undefined && from < done;
  return (
    <div className="streak-progress" data-testid="streak-progress">
      <p>{line('streak.to-high').replaceAll('{n}', String(left))}</p>
      <div className="streak-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={needed} aria-valuenow={done} aria-label={line('streak.to-high-label')}>
        <span style={{ width: `${(100 * shown) / needed}%` }} />
      </div>
      <span className={`streak-progress-count${grew && moved ? ' bump' : ''}`}>
        {shown} / {needed}
      </span>
    </div>
  );
}

/** How long a card shows where the streak was before it moves on to now. */
const MOVE_AFTER_MS = 450;

/** False at first, then true a moment later: the cue for a card to move from before to now. */
function useMoved(): boolean {
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMoved(true), MOVE_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  return moved;
}

/** Counts each time a number goes up while on screen, to replay an animation keyed on it. */
function useRises(value: number): number {
  const last = useRef(value);
  const rises = useRef(0);
  if (value > last.current) rises.current += 1;
  last.current = value;
  return rises.current;
}

/**
 * The header's streak: lit while the fire is, dim once it's down to embers or
 * out. A button, so the panel can be opened by tap or keyboard as well as hover.
 * The panel links to the streak's page.
 */
export function StreakBadge({ state }: { state: StreakState }) {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  // An open panel closes on a tap or click anywhere else.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  const label = `${state.length} ${line('streak.days')}`;
  const lit = state.level >= 1;
  // A day added or a level up flares the flame and bumps the count.
  const flares = useRises(state.length * 10 + state.level);
  return (
    <span
      className="streak-badge-wrap"
      ref={wrap}
      // Keyboard focus moving out of the badge and its panel closes it (a click elsewhere is handled above).
      onBlur={(e) => e.relatedTarget && !wrap.current?.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        type="button"
        className={`streak-badge ${LEVEL_CLASS[state.level]}${lit ? ' lit' : ''}`}
        aria-label={label}
        aria-describedby={hintId}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        // Tab from the badge goes on into its panel, to the link: keep it open on the way.
        onKeyDown={(e) => e.key === 'Tab' && !e.shiftKey && setOpen(true)}
        data-testid="streak-badge"
        data-level={state.level}
      >
        <span key={flares} className={`streak-badge-face${flares ? ' flare' : ''}`}>
          <Flame level={state.level} />
          <span className="streak-count" aria-hidden="true">
            {state.length}
          </span>
        </span>
      </button>
      <span id={hintId} className={`streak-hint${open ? ' open' : ''}`}>
        {line(hintKey(state))}
        <StreakProgress state={state} />
        <Link to={{ name: 'streak' }} className="streak-hint-link" onClick={() => setOpen(false)} data-testid="streak-page-link">
          {line('streak.see-page')}
        </Link>
      </span>
    </span>
  );
}

/** The end screen's note for what finishing just now did. */
function noteKey(state: StreakState, event: StreakEvent | null): UiKey | null {
  if (event === 'raised') return 'streak.raised';
  if (!event) return null;
  // The count is from saved state, which may have merged another device's sessions.
  return state.length > 1 ? 'streak.extended' : event === 'back' ? 'streak.back' : 'streak.started';
}

/**
 * On the end-of-lesson screen: when the streak goes up or the fire gets high,
 * and after each finished lesson or round until it does, with the way there.
 * Coming back after a break gets a welcome back; it never mentions the streak
 * that ended.
 */
export function StreakUp({ state, change }: { state: StreakState; change: StreakChange | null }) {
  const moved = useMoved();
  const event = change?.event ?? null;
  const note = noteKey(state, event);
  if (!note && state.level !== 1) return null;
  const before = change?.before;
  // The card opens on the streak as it was, then the day count ticks up, the
  // fire flares, and the bar fills to now.
  const level = before && !moved ? before.level : state.level;
  const length = before && !moved ? Math.min(before.length, state.length) : state.length;
  const counted = !!before && before.length < state.length;
  const flared = !!before && (counted || before.level < state.level);
  // Toward a high fire from where it was today; from nothing if it wasn't lit yet.
  const from = before ? (before.level === 1 && before.toNext ? before.toNext.done : 0) : undefined;
  return (
    <div className={`streak-up ${LEVEL_CLASS[level]}`} data-testid="streak-up">
      <span className={`streak-medal${flared && moved ? ' flare' : ''}`}>
        <Flame level={level} tight />
      </span>
      <div className="streak-up-body">
        <p className="streak-up-head">
          <span className={`streak-up-count${counted && moved ? ' bump' : ''}`}>{length}</span> <span className="streak-up-label">{line('streak.days')}</span>
        </p>
        {note && <Markdown copy={ui(note)} className="streak-up-note" />}
        <StreakProgress state={state} from={from} />
      </div>
    </div>
  );
}
