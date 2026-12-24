// What the divine name demos share (DivineNameDemo, AdonayElohimDemo), and the
// splitting demo's keyframes and player (SplitDemo): vowel
// marks drawn apart from their letters so they can move, the keyframes, and a
// Play button. Each demo's resting CSS is its finished picture, and every
// animation only plays from a starting state back to it (fill: backwards).
//
// A mark can't be moved apart from its letter in text, so each mark is drawn on
// its letter in red (`.dn-marks`), cut down (clip-path) to just the part above
// or below the letter, and that moves. Over it, the letter is drawn again in ink.
//
// The divine name demos don't play by themselves: they wait on their first picture
// until Play is pressed. With reduced motion they're the finished picture and nothing moves.

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { ui } from '../copy/content';

export interface Glyph {
  letter: string;
  /** Its vowel mark, if it has one. */
  mark?: string;
  /**
   * Where the mark is: under the letter (the default), above it (Holam, cut
   * down to what's above the letter), or beside a tall letter (Holam on Lamed),
   * which isn't cut down, so it can only fade where it is.
   */
  place?: 'above' | 'beside';
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
export const canAnimate = () => typeof Element !== 'undefined' && 'animate' in Element.prototype && !reducedMotion();

export const EASE_IN_OUT = 'cubic-bezier(0.45, 0, 0.55, 1)';
/** A replay fades the finished picture into the first one before it starts. */
export const FADE_OUT = 400;

/**
 * Where an element is laid out on the page, ignoring transforms. A demo
 * measures with this, not getBoundingClientRect, so animations still applied
 * when it measures can't throw it off: Safari can keep showing a cancelled
 * animation's first keyframe until the next frame, so the first Play after
 * loading measured the words where they start, already moved.
 */
export function layout(el: HTMLElement) {
  let left = 0;
  let top = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    left += e.offsetLeft;
    top += e.offsetTop;
  }
  return { left, top, width: el.offsetWidth, height: el.offsetHeight };
}

export const centre = (el: HTMLElement) => {
  const box = layout(el);
  return box.left + box.width / 2;
};

/** How wide a run of letters is, and where its middle is. */
export function span(els: HTMLElement[]) {
  const boxes = els.map(layout);
  const left = Math.min(...boxes.map((b) => b.left));
  const right = Math.max(...boxes.map((b) => b.left + b.width));
  return { width: right - left, centre: (left + right) / 2 };
}

export const x = (px: number) => ({ transform: `translateX(${px}px)` });

/** A letter with its vowel mark in red: the letter and mark in red, the bare letter in ink on top. */
export function GlyphStack({ glyph }: { glyph: Glyph }) {
  return (
    <span className="dn-glyph">
      {glyph.mark && <span className="dn-marks">{glyph.letter + glyph.mark}</span>}
      <span className="dn-letter">{glyph.letter}</span>
    </span>
  );
}

/** A word, a letter at a time. `baseline` adds the marker the demo measures the baseline from. */
export function Word({ glyphs, className, baseline }: { glyphs: Glyph[]; className: string; baseline?: boolean }) {
  return (
    <span className={`${className} he`} dir="rtl" lang="he">
      {glyphs.map((glyph, i) => (
        <GlyphStack key={i} glyph={glyph} />
      ))}
      {baseline && <span className="dn-baseline" />}
    </span>
  );
}

/**
 * Cuts each red mark down to just the mark, so its letter doesn't show red as
 * it moves out from under the ink letter: what's below the baseline, or for a
 * mark above, what's above the top of its letter.
 */
export function clipMarks(root: HTMLElement, words: [Glyph[], HTMLElement[]][]) {
  const baselineEl = root.querySelector<HTMLElement>('.dn-baseline');
  if (!baselineEl) return;
  const baseline = layout(baselineEl).top + baselineEl.offsetHeight;
  const style = getComputedStyle(baselineEl);
  const ctx = document.createElement('canvas').getContext('2d');
  if (ctx) ctx.font = `${style.fontSize} ${style.fontFamily}`;
  for (const [glyphs, els] of words)
    glyphs.forEach((glyph, i) => {
      const marks = els[i]?.querySelector<HTMLElement>('.dn-marks');
      if (!marks || glyph.place === 'beside') return;
      const top = layout(marks).top;
      if (glyph.place === 'above') {
        const ascent = ctx?.measureText(glyph.letter).actualBoundingBoxAscent ?? 0;
        const cut = baseline - ascent - 1 - top;
        marks.style.clipPath = `polygon(-50% -300%, 150% -300%, 150% ${cut}px, -50% ${cut}px)`;
      } else {
        const cut = baseline + 1 - top;
        marks.style.clipPath = `polygon(-50% ${cut}px, 150% ${cut}px, 150% 300%, -50% 300%)`;
      }
    });
}

export type Frames = [number, Keyframe, string?][];

/**
 * Builds a demo's animations, all `end` ms long so they finish together on the
 * finished picture. `add` takes [time in ms, keyframe, easing into the next]
 * frames ending on the finished picture; every keyframe gives every property it
 * animates, so no browser fills one in differently. A replay starts with
 * FADE_OUT ms from the finished picture to the first one: what fades in during
 * the animation fades out, what fades out fades back in, and the rest jumps.
 */
export function timeline(end: number, replay: boolean) {
  const lead = replay ? FADE_OUT : 0;
  const total = lead + end;
  const run: Animation[] = [];
  const add = (el: Element | null | undefined, frames: Frames) => {
    if (!el) return;
    const first = frames[0][1];
    const finished = frames[frames.length - 1][1];
    const fade: Frames = lead
      ? [
          [0, finished, 'ease-out'],
          [lead, 'opacity' in finished && 'opacity' in first ? { ...finished, opacity: first.opacity } : finished],
        ]
      : [];
    const keyframes = [...fade, ...frames.map(([at, k, easing]): [number, Keyframe, string?] => [lead + at, k, easing])].map(
      ([at, k, easing = 'linear']) => ({ ...k, offset: at / total, easing }),
    );
    run.push(el.animate(keyframes, { duration: total, fill: 'backwards' }));
  };
  return { add, run };
}

/**
 * Shows a demo's first picture once the Hebrew font has loaded (positions depend
 * on it), and plays it on Play. `build` measures the stage and starts its
 * animations; it's called again for every play, so a resized window doesn't
 * leave positions out of date. With `whenSeen`, it plays by itself instead, once,
 * when at least half of it is in view.
 */
export function usePlayer(
  stage: RefObject<HTMLElement | null>,
  build: (root: HTMLElement, replay: boolean) => Animation[],
  { whenSeen = false }: { whenSeen?: boolean } = {},
) {
  // Waiting for the font (or to be seen): the stage is hidden so the finished picture doesn't flash first.
  const [waiting, setWaiting] = useState(canAnimate);
  // Off with reduced motion: the picture stays still, so there's nothing to play.
  const [motion, setMotion] = useState(canAnimate);
  const [played, setPlayed] = useState(false);
  const animations = useRef<Animation[]>([]);

  const start = useCallback(
    (replay: boolean, paused: boolean) => {
      const root = stage.current;
      for (const a of animations.current) a.cancel();
      animations.current = [];
      if (!root || !canAnimate()) return;
      animations.current = build(root, replay);
      if (paused)
        for (const a of animations.current) {
          a.pause();
          a.currentTime = 0;
        }
    },
    [stage, build],
  );

  // The first picture, paused, until Play, or playing once it's seen.
  useEffect(() => {
    const root = stage.current;
    if (!root || !canAnimate()) return setWaiting(false);
    let cancelled = false;
    const show = () =>
      document.fonts.ready.then(() => {
        if (cancelled) return;
        start(false, !whenSeen);
        setPlayed(whenSeen);
        setWaiting(false);
      });
    let observer: IntersectionObserver | undefined;
    if (whenSeen) {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          observer?.disconnect();
          show();
        },
        { threshold: 0.5 },
      );
      observer.observe(root);
    } else show();
    return () => {
      cancelled = true;
      observer?.disconnect();
      for (const a of animations.current) a.cancel();
    };
  }, [start, stage, whenSeen]);

  // Reduced motion switched on part way through: jump to the finished picture.
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return;
    const onChange = () => {
      setMotion(canAnimate());
      if (!query.matches) return;
      for (const a of animations.current) a.finish();
      setWaiting(false);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const play = () => {
    start(played, false);
    setPlayed(true);
  };
  return { waiting, motion, played, play };
}

/** Play, then Replay once it has played. */
export function PlayButton({ played, onClick }: { played: boolean; onClick: () => void }) {
  return (
    <button type="button" className="sr-replay" onClick={onClick}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        {played ? (
          <path
            d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
        )}
      </svg>
      {ui(played ? 'demo.replay' : 'demo.play').text.trim()}
    </button>
  );
}
