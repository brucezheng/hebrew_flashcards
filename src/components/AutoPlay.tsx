// Auto-play for a demo with steps, like the alphabets in the family tree: it
// moves to the next step every few seconds, with a loading bar under the step
// picked that fills up until it moves. It waits until the demo is on screen,
// and holds while it's scrolled away. The moment the learner uses one of the
// demo's own buttons (a click, a tap, or a key on one), it stops for good, so it
// never fights them. Clicking elsewhere in the demo or on the page doesn't stop
// it. While the pointer is over the demo, a "Pause autoplay" button shows, and
// once paused, "Continue autoplay" (always shown where there's no hover, like a
// phone). With reduced motion asked for, it doesn't play at all.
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
import { AUTO_PLAY_MS, keyUsesControl, nextStep } from '../engine/autoPlay';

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
}

export interface AutoPlay {
  /** Still going: show the bar. False once stopped, or on the last step when it doesn't loop. */
  playing: boolean;
  /** Stops for good. */
  stop: () => void;
  // For AutoPlayBar.
  index: number;
  ms: number;
  /** Holding, while the demo is off screen or the learner has paused it. */
  paused: boolean;
  /** The bar has filled up: moves to the next step. */
  done: () => void;
  // For AutoPlayToggle.
  /** The learner pressed Pause autoplay. */
  held: boolean;
  /** Pauses, or carries on after a pause. */
  toggle: () => void;
  /** The pointer is over the demo. */
  hovered: boolean;
}

/**
 * What counts as one of a demo's own controls. A tab panel can take focus, so
 * the keyboard can get to it, but it's a region to read, not a control: a click
 * on its text isn't using the demo.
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

export function useAutoPlay(ref: RefObject<Element | null>, { count, index, advance, ms = AUTO_PLAY_MS, loop = false }: AutoPlayOptions): AutoPlay {
  const [stopped, setStopped] = useState(prefersReducedMotion);
  const [held, setHeld] = useState(false);
  const [hovered, setHovered] = useState(false);
  const onScreen = useOnScreen(ref, !stopped);
  const next = nextStep(index, count, loop);
  const playing = !stopped && next !== null;

  useEffect(() => {
    const root = ref.current;
    if (stopped || !root) return;
    const stop = () => setStopped(true);
    const onClick = (e: Event) => {
      if (controlIn(root, e.target)) stop();
    };
    const onKey = (e: Event) => {
      if (keyUsesControl((e as KeyboardEvent).key) && controlIn(root, e.target)) stop();
    };
    const enter = () => setHovered(true);
    const leave = () => setHovered(false);
    // Click rather than pointerdown, so a swipe across the demo to scroll a
    // phone's page isn't using it, but a tap on a button is. Capture, so a
    // control that stops the event still stops auto-play first.
    root.addEventListener('click', onClick, true);
    root.addEventListener('keydown', onKey, true);
    root.addEventListener('mouseenter', enter);
    root.addEventListener('mouseleave', leave);
    return () => {
      root.removeEventListener('click', onClick, true);
      root.removeEventListener('keydown', onKey, true);
      root.removeEventListener('mouseenter', enter);
      root.removeEventListener('mouseleave', leave);
    };
  }, [ref, stopped]);

  return {
    playing,
    stop: () => setStopped(true),
    index,
    ms,
    paused: !onScreen || held,
    done: () => {
      if (next === null) setStopped(true);
      else advance(next);
    },
    held,
    toggle: () => setHeld((h) => !h),
    hovered,
  };
}

/**
 * Pause autoplay, or Continue autoplay once paused. It shows while the pointer
 * is over the demo, when it has focus, while paused, and always where there's no
 * hover. Once auto-play has stopped it's hidden, but keeps its place, so nothing
 * around it moves.
 */
export function AutoPlayToggle({ auto }: { auto: AutoPlay }) {
  const shown = auto.playing && (auto.hovered || auto.held);
  const classes = ['auto-play-toggle', shown && 'shown', !auto.playing && 'gone'].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      {...{ [TOGGLE]: '' }}
      className={classes}
      onClick={auto.toggle}
      disabled={!auto.playing}
      aria-hidden={!auto.playing || undefined}
      tabIndex={auto.playing ? undefined : -1}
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

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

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
