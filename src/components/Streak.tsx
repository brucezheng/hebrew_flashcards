// The daily streak: a small flame and a count in the header, and an oil lamp on
// the streak's page and on the screen at the end of a lesson or round. The lamp
// shows the fire's level (see StreakLevel): out (cold, a curl of smoke), embers
// (a glowing wick), weak, steady, hot (beams of light), super-hot (blue, more
// beams) or super-super-hot (blue, white at the core, with sparkles).

import { useEffect, useId, useRef, useState } from 'react';
import { Markdown, RichText } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import { EMBERS, HOT, OUT, STEADY, WEAK, type StreakChange, type StreakLevel, type StreakState } from '../engine/streak';
import { Link } from '../router/router';

/** A one-line piece of copy, as plain text (for labels). */
const line = (key: UiKey) => ui(key).text.trim();

export const LEVEL_CLASS: Record<StreakLevel, string> = {
  [OUT]: 'level-out',
  0: 'level-embers',
  1: 'level-weak',
  2: 'level-steady',
  3: 'level-hot',
  4: 'level-superhot',
  5: 'level-supersuperhot',
};

// The lamp is drawn in a 100 by 100 box: a low bowl at the bottom, the flame
// rising from its rim, and the light around the flame's middle.
const BOWL = 'M27 76 C28 85 36 92 50 92 C64 92 72 85 73 76 Z';
/** The flame at full size (super-super-hot); lower levels scale it down from the wick (see .lamp-fire). */
const OUTER = 'M50 9 C58 26 69 40 69 55 C69 67 60.5 75 50 75 C39.5 75 31 67 31 55 C31 40 42 26 50 9 Z';
const CORE = 'M50 40 C54 48 60 54 60 62 C60 69 55.5 73 50 73 C44.5 73 40 69 40 62 C40 54 46 48 50 40 Z';
const SMOKE = 'M50 71 C44 63 56 57 50 49 C45 42 54 37 50 30';
/** The middle of the light, and how far out a beam starts and ends. */
const GLOW = { x: 50, y: 46, from: 26, to: 50 };

/**
 * The directions the beams shoot in, in degrees (0 is right, negative is up):
 * a fan on each side, with none beside the flame's tip.
 */
const BEAMS_HOT = [36, 0, -36, -144, -180, -216];
const BEAMS_BLUE = [20, 0, -20, -40, -60, -120, -140, -160, -180, -200];
/**
 * When each beam fires, as a slot of the cycle, in the order above. One fires
 * at a time, evenly, jumping around the fan so that neither side sweeps.
 */
const SLOTS_HOT = [0, 2, 4, 1, 5, 3];
const SLOTS_BLUE = BEAMS_BLUE.map((_, i) => (i * 3) % BEAMS_BLUE.length);

/** Super-super-hot's sparkles: where each sits in the light, and its size. */
const SPARKS: [number, number, number][] = [
  [22, 37, 5.6],
  [78, 28, 4.8],
  [80, 59, 3.8],
  [19, 60, 3.2],
];
/** A four-pointed sparkle centered on (x, y). */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

/** One level's beams. Each shoots out from the flame in its own turn (see lamp-beam in styles.css). */
function Beams({ angles, slots, kind }: { angles: number[]; slots: number[]; kind: 'hot' | 'blue' }) {
  const point = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return [GLOW.x + r * Math.cos(a), GLOW.y + r * Math.sin(a)].map((n) => Math.round(n * 10) / 10);
  };
  return (
    <g className={`lamp-beams for-${kind}`}>
      {angles.map((deg, i) => {
        const [x1, y1] = point(deg, GLOW.from);
        const [x2, y2] = point(deg, GLOW.to);
        return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} style={{ animationDelay: `calc(var(--beam-cycle) * ${-slots[i] / angles.length})` }} />;
      })}
    </g>
  );
}

/**
 * The lamp at a level. `still` is a lamp that shows a level without burning
 * now (a past day, or a level being explained): it doesn't move.
 */
export function Flame({ level = STEADY, still = false }: { level?: StreakLevel; still?: boolean }) {
  const kind = LEVEL_CLASS[level].replace('level-', '');
  return (
    <svg className={`flame ${kind}${still ? ' still' : ''}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle className="lamp-halo far" cx={GLOW.x} cy={GLOW.y} r="42" />
      <circle className="lamp-halo near" cx={GLOW.x} cy={GLOW.y} r="30" />
      <Beams angles={BEAMS_HOT} slots={SLOTS_HOT} kind="hot" />
      <Beams angles={BEAMS_BLUE} slots={SLOTS_BLUE} kind="blue" />
      <g className="lamp-sparks">
        {SPARKS.map(([x, y, r]) => (
          <path key={`${x},${y}`} d={sparkle(x, y, r)} />
        ))}
      </g>
      <path className="lamp-bowl" d={BOWL} />
      <rect className="lamp-foot" x="42" y="90.5" width="16" height="5" rx="2.2" />
      <ellipse className="lamp-rim" cx="50" cy="76" rx="23" ry="3.8" />
      <path className="lamp-smoke" d={SMOKE} />
      {/* The fire grows from the wick as the level rises; inside it, the flame flickers. */}
      <g className="lamp-fire">
        <g className="lamp-flicker">
          <path className="lamp-outer" d={OUTER} />
          <path className="lamp-core" d={CORE} />
        </g>
      </g>
      <circle className="lamp-wick" cx="50" cy="75" r="2.6" />
    </svg>
  );
}

// The fire as a plain mark, for where a lamp would be too small to read: the
// header badge, its panel, and the past weeks on the streak's page. Drawn in a
// 24 by 24 box: a flame, with a core from hot up.
const MARK_FLAME = 'M12 2.5C14.6 7 18.5 10.2 18.5 14.7a6.5 6.5 0 0 1-13 0C5.5 10.2 9.4 7 12 2.5Z';
const MARK_CORE = 'M12 11c1.3 2 3 3.2 3 5.2a3 3 0 0 1-6 0c0-2 1.7-3.2 3-5.2Z';

/**
 * The fire's mark at a level: a flame that's bigger the hotter it is, a glowing
 * dot for embers, and a grey dot for no fire. Its box is the same size at every
 * level, so a count beside it doesn't shift: a flame stands on the box's floor
 * and a dot sits in its middle.
 */
export function FlameMark({ level }: { level: StreakLevel }) {
  const kind = LEVEL_CLASS[level].replace('level-', '');
  return (
    <span className={`flame-mark ${kind} ${LEVEL_CLASS[level]}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {level === OUT ? (
          <circle className="mark-dot" cx="12" cy="12" r="4" />
        ) : level === EMBERS ? (
          <circle className="mark-ember" cx="12" cy="12" r="6" />
        ) : (
          <>
            <path className="mark-flame" d={MARK_FLAME} />
            {level >= HOT && <path className="mark-core" d={MARK_CORE} />}
          </>
        )}
      </svg>
    </span>
  );
}

/**
 * What the fire says about today: its level, and what it'll be tomorrow. With
 * `counted`, a hot fire or hotter also says how many were finished today
 * (below hot, the progress bar shows that).
 */
export function hintKey(state: StreakState, counted = false): UiKey {
  switch (state.level) {
    case 5:
      return counted ? 'streak.supersuperhot-today' : 'streak.supersuperhot';
    case 4:
      return counted ? 'streak.superhot-today' : 'streak.superhot';
    case HOT:
      return counted ? 'streak.hot-today' : 'streak.hot';
    case STEADY:
      return 'streak.steady';
    case WEAK:
      return 'streak.weak';
    case EMBERS:
      return 'streak.embers';
    default:
      return 'streak.none';
  }
}

/** Whether the fire shows the way to its next level: while weak (to grow the streak) or steady (to get hot). */
const showsProgress = (state: StreakState) => (state.level === WEAK || state.level === STEADY) && !!state.toNext;

/** Today's way to the next level: how many more, and a bar. Only while the fire is weak or steady. */
export function StreakProgress({ state, from }: { state: StreakState; from?: number }) {
  // Given where it was, it shows that first and then fills up to now.
  const moved = useMoved();
  if (!showsProgress(state) || !state.toNext) return null;
  const { done, needed } = state.toNext;
  const left = needed - done;
  const shown = from !== undefined && !moved ? Math.min(from, done) : done;
  const grew = from !== undefined && from < done;
  const weak = state.level === WEAK;
  // On the day a streak starts it's already day 1, so a steady fire won't grow it until tomorrow.
  const key = weak ? (state.startedToday ? 'streak.to-steady' : 'streak.to-grow') : 'streak.to-hot';
  return (
    <div className="streak-progress" data-testid="streak-progress">
      <RichText text={line(key).replaceAll('{n}', String(left))} className="streak-progress-text" />
      <div className="streak-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={needed} aria-valuenow={done} aria-label={line(weak ? 'streak.to-grow-label' : 'streak.to-hot-label')}>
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

const WARNING_SHAPE = 'M12 4 3 20h18L12 4Z';

/** A warning sign: an exclamation mark in a triangle. Its ring is drawn only where the sign sits on top of something (see styles.css). */
function WarningSign() {
  return (
    <svg className="warning-sign" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path className="warning-sign-ring" d={WARNING_SHAPE} />
      <path className="warning-sign-shape" d={WARNING_SHAPE} />
      <path className="warning-sign-mark" d="M12 10v4.6" />
      <circle className="warning-sign-dot" cx="12" cy="17.6" r="1.3" />
    </svg>
  );
}

/**
 * The header's streak: the fire's mark and the day count, tinted while the fire
 * is lit or still glowing (embers), plain once it's out. Down to embers it gets
 * a warning sign at its corner, since the streak ends tomorrow unless something's
 * finished today. A button, so the panel can be opened by tap or keyboard as
 * well as hover. The panel says where the fire stands and how many lessons and
 * rounds are finished today (for embers, just the warning) and has a button to
 * the streak's page. `flares` counts the sessions
 * that added a day or raised the fire; each new one flares the mark.
 */
export function StreakBadge({ state, flares = 0 }: { state: StreakState; flares?: number }) {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  const wrap = useRef<HTMLDivElement>(null);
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
  const lit = state.level >= EMBERS;
  const embers = state.level === EMBERS;
  return (
    <div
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
          <FlameMark level={state.level} />
          <span className="streak-count" aria-hidden="true">
            {state.length}
          </span>
        </span>
        {embers && (
          <span className="streak-badge-alert" data-testid="streak-badge-alert">
            <WarningSign />
          </span>
        )}
      </button>
      <div id={hintId} className={`streak-hint ${LEVEL_CLASS[state.level]}${open ? ' open' : ''}`} data-testid="streak-hint">
        {embers ? (
          <div className="streak-alert">
            <WarningSign />
            <p>
              <strong>{line('streak.embers-alert').replaceAll('{n}', String(state.length))}</strong>
              <br />
              {line('streak.embers-alert-do')}
            </p>
          </div>
        ) : (
          <>
            <p className="streak-hint-head">
              <FlameMark level={state.level} />
              {label}
            </p>
            {state.sessionsToday > 0 && (
              <p className="streak-hint-count" data-testid="streak-hint-count">
                {state.sessionsToday === 1 ? line('streak.today-count-one') : line('streak.today-count').replaceAll('{n}', String(state.sessionsToday))}
              </p>
            )}
            <Markdown copy={ui(hintKey(state))} className="streak-hint-text" />
            <StreakProgress state={state} />
          </>
        )}
        <Link to={{ name: 'streak' }} className="streak-hint-link" onClick={() => setOpen(false)} data-testid="streak-page-link">
          {line('streak.see-page')}
        </Link>
      </div>
    </div>
  );
}

/** The end screen's note right after the lesson or round that raised the fire to each level. */
const RAISED: Partial<Record<StreakLevel, UiKey>> = { 1: 'streak.raised-weak', 2: 'streak.raised-steady', 3: 'streak.raised-hot', 4: 'streak.raised-superhot', 5: 'streak.raised-supersuperhot' };

/** The end screen's note after a lesson or round that left the fire where it was: just where it is. */
const AT: Partial<Record<StreakLevel, UiKey>> = { 1: 'streak.at-weak', 2: 'streak.at-steady', 3: 'streak.at-hot', 4: 'streak.at-superhot', 5: 'streak.at-supersuperhot' };

/**
 * The end screen's note for what finishing just now did. Starting a streak, or
 * starting one again, gets its own note. Raising the fire says so, but only
 * right after the lesson or round that did it, so a bar that starts over (3 / 7
 * where it was 2 / 3) makes sense; after that it just says where the fire is.
 */
export function noteKey(state: StreakState, change: StreakChange | null): UiKey | null {
  const event = change?.event ?? null;
  // The count is from saved state, which may have merged another device's sessions.
  if (event === 'first' || event === 'back') return state.length > 1 ? 'streak.extended' : event === 'back' ? 'streak.back' : 'streak.started';
  if (change && change.before.level < state.level) {
    // On the day a streak starts it's already day 1, so a steady fire doesn't add another.
    if (state.level === STEADY && state.startedToday) return 'streak.raised-steady-start';
    return RAISED[state.level] ?? null;
  }
  if (event) return 'streak.extended';
  return AT[state.level] ?? null;
}

/**
 * On the end-of-lesson screen, after every finished lesson or round: the streak,
 * what finishing just now did to the fire (see noteKey), and while it's weak or
 * steady, the way to the next level.
 * Coming back after a break gets a welcome back; it never mentions the streak
 * that ended.
 */
export function StreakUp({ state, change }: { state: StreakState; change: StreakChange | null }) {
  const moved = useMoved();
  const note = noteKey(state, change);
  if (!note && !showsProgress(state)) return null;
  const before = change?.before;
  // The card opens on the streak as it was, then the day count ticks up, the
  // fire flares, and the bar fills to now.
  const level = before && !moved ? before.level : state.level;
  const length = before && !moved ? Math.min(before.length, state.length) : state.length;
  const counted = !!before && before.length < state.length;
  const flared = !!before && (counted || before.level < state.level);
  // Toward the next level from where it was today, if the bar is for the same level; from nothing if not.
  const from = before ? (before.level === state.level && before.toNext ? before.toNext.done : 0) : undefined;
  return (
    <div className={`streak-up ${LEVEL_CLASS[level]}`} data-testid="streak-up">
      <span className={`streak-medal${flared && moved ? ' flare' : ''}`}>
        <Flame level={level} />
      </span>
      <div className="streak-up-body">
        <p className="streak-up-head">
          <span className={`streak-up-count${counted && moved ? ' bump' : ''}`}>{length}</span> <span className="streak-up-label">{line('streak.days')}</span>
        </p>
        {note && (ui(note).text.includes('{n}') ? <RichText text={ui(note).text.replaceAll('{n}', String(state.sessionsToday))} className="streak-up-note" /> : <Markdown copy={ui(note)} className="streak-up-note" />)}
        <StreakProgress state={state} from={from} />
      </div>
    </div>
  );
}
