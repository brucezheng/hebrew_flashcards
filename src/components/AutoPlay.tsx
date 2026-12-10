// Auto-play for a demo with steps, like the alphabets in the family tree: it
// moves to the next step every few seconds, with a loading bar under the step
// picked that fills up until it moves. It waits until the demo is on screen,
// and holds while it's scrolled away. The moment the learner clicks, taps or
// presses a key anywhere, it stops for good, so it never fights them. With
// reduced motion asked for, it doesn't play at all.
//
//   const auto = useAutoPlay(rootRef, { count: steps.length, index, advance: setIndex });
//   …inside the button of the step picked: <AutoPlayBar auto={auto} />
//
// The bar keeps the time: the step moves on when its fill animation ends, so
// the two can't drift apart, and holding is just holding the animation. The
// element the bar goes in needs `position: relative`, and `overflow: hidden` to
// round the bar's ends off with its corners.

import { useEffect, useState, type RefObject } from 'react';
import { AUTO_PLAY_MS, keyTakesOver, nextStep } from '../engine/autoPlay';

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
  /** Holding, while the demo is off screen. */
  paused: boolean;
  /** The bar has filled up: moves to the next step. */
  done: () => void;
}

export function useAutoPlay(ref: RefObject<Element | null>, { count, index, advance, ms = AUTO_PLAY_MS, loop = false }: AutoPlayOptions): AutoPlay {
  const [stopped, setStopped] = useState(prefersReducedMotion);
  const onScreen = useOnScreen(ref, !stopped);
  const next = nextStep(index, count, loop);
  const playing = !stopped && next !== null;

  useEffect(() => {
    if (stopped) return;
    const stop = () => setStopped(true);
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as Element | null;
      const onControl = !!target && target !== document.body && target !== document.documentElement;
      if (keyTakesOver(e.key, onControl)) stop();
    };
    // Click rather than pointerdown, so a swipe to scroll a phone's page isn't
    // taking over, but a tap is. Capture, so a control that stops the event
    // still stops auto-play first.
    document.addEventListener('click', stop, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('click', stop, true);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [stopped]);

  return {
    playing,
    stop: () => setStopped(true),
    index,
    ms,
    paused: !onScreen,
    done: () => {
      if (next === null) setStopped(true);
      else advance(next);
    },
  };
}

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
