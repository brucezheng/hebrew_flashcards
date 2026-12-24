// Auto-play for a demo with steps, like the alphabets in the family tree: it
// moves to the next step every few seconds, with a loading bar under the step
// picked that fills up until it moves. It waits until the demo is on screen,
// and holds while it's scrolled away. The moment the learner uses one of the
// demo's own buttons (a click, a tap, or a key on one), it stops, so it never
// fights them, and stays stopped until they've left the demo alone for 30
// seconds. Then the bar starts filling again, so they can see it's about to
// carry on. Clicking elsewhere in the demo or on the page doesn't stop it. A
// "Pause autoplay" button holds it (for good, until they press "Continue
// autoplay"), and while it's stopped, "Continue autoplay" carries on at once.
// It also holds while anything in the demo has keyboard focus, so a step never
// changes under someone tabbing through it, and while the demo says to hold
// (`hold`), like while a popover is open. With reduced motion asked for,
// it doesn't play at all.
//
//   const auto = useAutoPlay(rootRef, { count: steps.length, index, advance: setIndex });
//   …inside the button of the step picked: <AutoPlayBar auto={auto} />
//   …somewhere in the demo, like beside its hint: <AutoPlayToggle auto={auto} />
//
// The bar keeps the time: the step moves on when its fill animation ends, so
// the two can't drift apart, and holding is just holding the animation. The
// element the bar goes in needs `position: relative`, and `overflow: hidden` to
// round the bar's ends off with its corners.

import { useEffect, useState, type RefObject } from 'react';
import { ui } from '../copy/content';
import { AUTO_PLAY_MS, AUTO_PLAY_RESUME_MS, keyUsesControl, nextStep } from '../engine/autoPlay';

export interface AutoPlayOptions {
  /** How many steps there are. */
  count: number;
  /** The step showing now. */
  index: number;
  /** Shows step `next`. Auto-play's own moves don't count as the learner taking over. */
  advance: (next: number) => void;
  /** How long it stays on each step, in ms. */
  ms?: number;
  /** Goes back to the first step after the last, instead of stopping there. */
  loop?: boolean;
  /** How long the learner leaves the demo alone, after using it, before it carries on, in ms. */
  resumeMs?: number;
  /**
   * Holds while true, as if the learner were still using the demo, like while a
   * popover the step change would close is open. The wait to carry on starts
   * once it's false again.
   */
  hold?: boolean;
}

export interface AutoPlay {
  /** Going: show the bar. False while stopped after the learner used the demo, or on the last step when it doesn't loop. */
  playing: boolean;
  /** Stops, as if the learner used the demo: it carries on after they leave it alone a while. */
  stop: () => void;
  // For AutoPlayBar.
  index: number;
  ms: number;
  /** Holding, while the demo is off screen or the learner has paused it. */
  paused: boolean;
  /** The bar has filled up: moves to the next step. */
  done: () => void;
  // For AutoPlayToggle.
  /** There's somewhere left to go: the toggle shows. */
  active: boolean;
  /** Paused or stopped: the toggle offers to carry on. */
  held: boolean;
  /** Pauses, or carries on at once. */
  toggle: () => void;
  /** Carries on at once, even from a click that would have stopped it, like one on a demo's own Start over. */
  resume: () => void;
}

/**
 * What counts as one of a demo's own controls, for a click or a key. A tab panel
 * can take focus, so the keyboard can get to it, but it's a region to read, not
 * a control: a click on its text isn't using the demo.
 */
const CONTROLS =
  'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="slider"], [tabindex]:not([tabindex="-1"]):not([role="tabpanel"])';

/** The Pause autoplay button isn't using the demo. */
const TOGGLE = 'data-auto-play-toggle';

/** The demo control `target` is in, if it's in one inside `root`, but for the Pause autoplay button. */
function controlIn(root: Element | null, target: EventTarget | null): boolean {
  if (!root || !(target instanceof Element)) return false;
  const control = target.closest(CONTROLS);
  return !!control && root.contains(control) && !control.hasAttribute(TOGGLE);
}

/**
 * Whether keyboard focus on `target` holds auto-play: anything in `root` that
 * can take focus, a tab panel or a popover included, since the step changing
 * would change what's being read. But for the Pause autoplay button.
 */
function focusHolds(root: Element, target: EventTarget | null): boolean {
  return (
    target instanceof Element && root.contains(target) && !target.closest(`[${TOGGLE}]`) && target.matches(':focus-visible')
  );
}

export function useAutoPlay(
  ref: RefObject<Element | null>,
  { count, index, advance, ms = AUTO_PLAY_MS, loop = false, resumeMs = AUTO_PLAY_RESUME_MS, hold = false }: AutoPlayOptions,
): AutoPlay {
  const off = useReducedMotion();
  /** The learner pressed Pause autoplay. */
  const [paused, setPaused] = useState(false);
  /** When the learner last used the demo, while it's waiting to carry on after that. */
  const [usedAt, setUsedAt] = useState<number | null>(null);
  /** One of the demo's controls has keyboard focus. */
  const [focused, setFocused] = useState(false);
  const onScreen = useOnScreen(ref, !off);
  const next = nextStep(index, count, loop);
  const active = !off && next !== null;
  const playing = active && usedAt === null;

  // Carries on once the learner has left the demo alone long enough. Using it again starts the wait over.
  useEffect(() => {
    if (usedAt === null || paused || hold) return;
    const timer = setTimeout(() => setUsedAt(null), resumeMs);
    return () => clearTimeout(timer);
  }, [usedAt, paused, hold, resumeMs]);

  useEffect(() => {
    const root = ref.current;
    if (off || !root) return;
    const stop = () => setUsedAt(Date.now());
    const onClick = (e: Event) => {
      if (controlIn(root, e.target)) stop();
    };
    const onKey = (e: Event) => {
      if (keyUsesControl((e as KeyboardEvent).key) && controlIn(root, e.target)) stop();
    };
    // Click rather than pointerdown, so a swipe across the demo to scroll a
    // phone's page isn't using it, but a tap on a button is. Capture, so a
    // control that stops the event still stops auto-play first.
    // Keyboard focus only (:focus-visible): a click leaves focus on the button
    // in some browsers, and that mustn't hold it past the 30 seconds.
    const onFocus = (e: Event) => setFocused(focusHolds(root, e.target));
    const onBlur = (e: Event) => {
      if (!root.contains((e as FocusEvent).relatedTarget as Node | null)) setFocused(false);
    };
    root.addEventListener('click', onClick, true);
    root.addEventListener('keydown', onKey, true);
    root.addEventListener('focusin', onFocus);
    root.addEventListener('focusout', onBlur);
    return () => {
      root.removeEventListener('click', onClick, true);
      root.removeEventListener('keydown', onKey, true);
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('focusout', onBlur);
    };
  }, [ref, off]);

  const resume = () => {
    setPaused(false);
    setUsedAt(null);
  };

  return {
    playing,
    stop: () => setUsedAt(Date.now()),
    index,
    ms,
    paused: !onScreen || paused || focused || hold,
    done: () => {
      if (next !== null) advance(next);
    },
    active,
    held: paused || usedAt !== null,
    toggle: () => {
      if (paused || usedAt !== null) resume();
      else setPaused(true);
    },
    resume,
  };
}

/**
 * Pause autoplay, or Continue autoplay while paused or stopped, always there
 * while there's somewhere left to go (a phone has no pointer to hover with).
 * Once there isn't, it's hidden, but keeps its place, so nothing around it moves.
 */
export function AutoPlayToggle({ auto }: { auto: AutoPlay }) {
  const classes = auto.active ? 'auto-play-toggle' : 'auto-play-toggle gone';
  return (
    <button
      type="button"
      {...{ [TOGGLE]: '' }}
      className={classes}
      onClick={auto.toggle}
      disabled={!auto.active}
      aria-hidden={!auto.active || undefined}
      tabIndex={auto.active ? undefined : -1}
    >
      {auto.held ? <PlayIcon /> : <PauseIcon />}
      {/* Its own element, so a demo short of room can hide it from sight (not from screen readers) and keep the icon. */}
      <span className="auto-play-label">{ui(auto.held ? 'auto-play.continue' : 'auto-play.pause').text.trim()}</span>
    </button>
  );
}

const PauseIcon = () => (
  <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
    <rect x="2" y="1.5" width="2.6" height="9" rx="0.6" fill="currentColor" />
    <rect x="7.4" y="1.5" width="2.6" height="9" rx="0.6" fill="currentColor" />
  </svg>
);

const PlayIcon = () => (
  <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
    <path d="M3 1.6 10.2 6 3 10.4Z" fill="currentColor" />
  </svg>
);

/** The loading bar under the step picked, filling up until auto-play moves on. Nothing once it's stopped. */
export function AutoPlayBar({ auto }: { auto: AutoPlay }) {
  if (!auto.playing) return null;
  return (
    <span className="auto-play-bar" aria-hidden="true">
      <span
        // A new fill for every step, so it starts again from empty.
        key={auto.index}
        className="auto-play-fill"
        style={{ animationDuration: `${auto.ms}ms`, animationPlayState: auto.paused ? 'paused' : 'running' }}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) auto.done();
        }}
      />
    </span>
  );
}

/** Whether reduced motion is asked for, following the setting if it changes while the page is open. */
function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query?.addEventListener('change', onChange);
    return () => query?.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * Whether enough of the element is on screen to watch: half of it, or for one
 * taller than the screen, half the screen. Only watches while `watch` is true.
 */
function useOnScreen(ref: RefObject<Element | null>, watch: boolean): boolean {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!watch || !el) return;
    if (typeof IntersectionObserver !== 'function') {
      setOnScreen(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const screen = entry.rootBounds?.height ?? window.innerHeight;
        const needed = Math.min(entry.boundingClientRect.height, screen) / 2;
        setOnScreen(entry.isIntersecting && entry.intersectionRect.height >= needed);
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, watch]);
  return onScreen;
}
