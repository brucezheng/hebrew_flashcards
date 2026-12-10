// The `letter-sounds?word=yom` demo, for the Holem Vav and Shuruk lesson: which
// sound each letter of a word stands for, and how that changed while the spelling
// stayed put, step by step like the abjad steps (AbjadSteps.tsx). For יום:
//
//   1. The word in letters only, in the middle.
//   2. It rises, each letter's sound pops out under it in reading order, an arrow
//      from each letter to its sound draws in, and the sounds line up left to
//      right (y w m), so the arrows cross. What it means comes in under them.
//   3. The vowel no letter writes pops in, grey: yawm.
//   4. The next point in time: the a flies into the w, which turns into an o on
//      the way, and the m slides up: yom. The arrows follow their sounds.
//
// A step for each point in time after the first, so a word with three has five.
// The letter whose sound changed, its arrow and its sound are red. The words are
// in src/data/letterSounds.ts, and which sound became which in
// src/engine/letterSounds.ts. The text for each step is the numbered list written
// straight after `![…](demo:letter-sounds?word=yom)` in the lesson.
//
// Like the abjad steps, it steps with tour.tsx's buttons (and ← and →), with the
// step's text under the word, and every change of step animates from where
// things were into the step's own layout, with copies of what's leaving
// animating out over it. Going back a step plays it in reverse; a jump (Start
// over, or a dot further away) slides and fades from one to the other. With
// reduced motion the step just shows. The arrows are drawn from where the
// letters and sounds are on screen, every frame while anything moves.

import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { LETTER_SOUNDS } from '../data/letterSounds';
import { letterSoundsSteps, placeSounds, shift, soundsAtStep, type LetterSoundsWord } from '../engine/letterSounds';
import type { DemoProps } from './demos';
import { TourNav, useTourSteps } from './tour';

/** The word a demo's parameters name, if there's one by that name. */
export const letterSoundsFor = (params: Record<string, string>): LetterSoundsWord | undefined => LETTER_SOUNDS[params.word ?? ''];

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const canAnimate = () => typeof Element !== 'undefined' && 'animate' in Element.prototype && !reducedMotion();

// Timings, in ms, like the abjad steps'.
const RISE = 450; // the word, up from the middle to make room under it
const POP_STEP = 140; // one letter's sound after another, in reading order
const POP = 350; // out from under its letter
const ARROWS = 250; // the arrows, in or out
const LINE_UP = 750; // into reading order, left to right
const SLIDE = 450; // apart, to make room for a vowel
const FADE = 300; // something leaving, out
const VOWEL_STEP = 130; // one vowel after another
const VOWEL = 350;
const MOVE = 800; // the sounds, to where they are at the next point in time
const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

/** The arrows' gap under a letter and over a sound, in the letters' em. */
const GAP_UNDER = 0.08;
const GAP_OVER = 0.07;
/** An arrowhead's length and half its width, in px. */
const HEAD = 10;
const HALF = 5;

/** Where something is, in px from the stage's top-left corner, and its middle. */
interface Spot {
  left: number;
  top: number;
  x: number;
  y: number;
  /** How visible it is: part way through popping in, it isn't yet. */
  opacity: number;
  /** What it says and its classes, for a copy of it once it's gone. */
  text: string;
  className: string;
}
type Spots = Map<string, Spot>;

/** Where everything was just before the step changed, and how visible the arrows were. */
interface Snapshot {
  spots: Spots;
  arrows: number;
}

/** Every part's spot, by its key (like `sound-l1`), skipping parts that aren't shown. */
function measure(root: HTMLElement): Spots {
  const origin = root.getBoundingClientRect();
  const spots: Spots = new Map();
  for (const el of root.querySelectorAll<HTMLElement>('[data-k]')) {
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if ((r.width === 0 && r.height === 0) || style.visibility === 'hidden') continue;
    const left = r.left - origin.left;
    const top = r.top - origin.top;
    spots.set(el.dataset.k!, {
      left,
      top,
      x: left + r.width / 2,
      y: top + r.height / 2,
      opacity: parseFloat(style.opacity),
      text: el.textContent ?? '',
      className: el.className,
    });
  }
  return spots;
}

/** From one spot to another, as a transform on the thing at the second. */
const offset = (from: Spot, to: Spot) => `translate(${from.x - to.x}px, ${from.y - to.y}px)`;

export function LetterSounds({ alt, params, steps }: DemoProps) {
  const word = letterSoundsFor(params);
  return word ? <WordSteps word={word} alt={alt} steps={steps} /> : null; // a typo in the copy: the content tests catch it
}

function WordSteps({ word, alt, steps }: { word: LetterSoundsWord; alt: string; steps: string[] }) {
  const all = letterSoundsSteps(word);
  const count = steps.length || all;
  const { step, go, move, onKeyDown, onKeyUp } = useTourSteps(count);
  // With no steps written, it's the last point in time, standing still.
  const shown = steps.length ? Math.min(step, all - 1) : all - 1;
  const letters = Array.from(word.spelling);
  const sounds = placeSounds(soundsAtStep(word, shown));

  const stage = useRef<HTMLDivElement>(null);
  const fx = useRef<HTMLDivElement>(null);
  const arrows = useRef<SVGSVGElement>(null);
  const before = useRef<Snapshot | null>(null);
  const last = useRef(shown);
  const animations = useRef<Animation[]>([]);
  const frame = useRef(0);

  /** Each letter's arrow, from under it to over its sound, wherever the two are on screen now. */
  const draw = () => {
    const root = stage.current;
    const svg = arrows.current;
    if (!root || !svg) return;
    const origin = root.getBoundingClientRect();
    const row = root.querySelector<HTMLElement>('.ls-letters');
    const em = row ? parseFloat(getComputedStyle(row).fontSize) : 0;
    for (const arrow of svg.querySelectorAll<SVGGElement>('[data-letter]')) {
      const i = arrow.dataset.letter;
      const letter = root.querySelector(`[data-k="letter-${i}"]`)?.getBoundingClientRect();
      const sound = root.querySelector(`.ls-sounds [data-letter="${i}"]`)?.getBoundingClientRect();
      if (!letter || !sound) continue;
      const [x1, y1] = [letter.left + letter.width / 2 - origin.left, letter.bottom - origin.top + GAP_UNDER * em];
      const [x2, y2] = [sound.left + sound.width / 2 - origin.left, sound.top - origin.top - GAP_OVER * em];
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
      const [bx, by] = [x2 - ux * HEAD, y2 - uy * HEAD];
      // The shaft stops inside the head, so its square end doesn't show past the tip.
      arrow.children[0].setAttribute('d', `M${x1} ${y1} L${x2 - ux * HEAD * 0.6} ${y2 - uy * HEAD * 0.6}`);
      arrow.children[1].setAttribute('d', `M${x2} ${y2} L${bx - uy * HALF} ${by + ux * HALF} L${bx + uy * HALF} ${by - ux * HALF} Z`);
    }
  };

  // Before every change of step, note where everything is, to animate from.
  const snap = () => {
    if (!stage.current || !arrows.current) return;
    before.current = { spots: measure(stage.current), arrows: parseFloat(getComputedStyle(arrows.current).opacity) };
  };
  const goTo = (to: number) => {
    snap();
    go(to);
  };
  const moveBy = (by: number) => {
    snap();
    move(by);
  };
  const onKey = (e: KeyboardEvent) => {
    snap();
    onKeyDown(e);
  };

  useLayoutEffect(() => {
    const from = last.current;
    last.current = shown;
    for (const a of animations.current) a.cancel();
    animations.current = [];
    cancelAnimationFrame(frame.current);
    fx.current?.replaceChildren();
    const root = stage.current;
    const snapshot = before.current;
    before.current = null;
    // The arrows are hidden on the first step: going back to it, they stay where
    // they were while they fade out (the sounds they'd point at now are hidden,
    // and laid out as the second step's). Leaving it draws them again.
    const drawn = shown > 0;
    if (drawn) draw();
    if (!root || !snapshot || shown === from || !canAnimate()) return;

    const old = snapshot.spots;
    /** How visible a part was: something that hadn't popped in yet shouldn't flash in as it goes. */
    const seen = (k: string) => old.get(k)?.opacity ?? 1;
    const now = measure(root);
    const el = (k: string) => root.querySelector<HTMLElement>(`[data-k="${k}"]`);
    const run: Animation[] = [];
    let end = 0;
    // The easing goes on each step, not the whole animation, so the steps keep their timing.
    const play = (target: Element | null, keyframes: Keyframe[], delay: number, duration: number, fill: FillMode) => {
      if (!target) return;
      run.push(target.animate(keyframes.map((k) => ({ easing: EASE, ...k })), { delay, duration, fill }));
      end = Math.max(end, delay + duration);
    };
    /** Animates a part from a state into its place in the step's own layout. */
    const add = (target: Element | null, keyframes: Keyframe[], delay: number, duration: number) => play(target, keyframes, delay, duration, 'backwards');
    /** A copy of a part where it was, to animate out after it's gone from the step's layout. */
    const ghost = (k: string) => {
      const spot = old.get(k);
      if (!spot || !fx.current) return null;
      const copy = document.createElement('span');
      copy.className = spot.className;
      copy.textContent = spot.text;
      Object.assign(copy.style, { left: `${spot.left}px`, top: `${spot.top}px` });
      fx.current.append(copy);
      return copy;
    };
    /** A part that's gone, fading out where it was. */
    const fadeOut = (k: string, delay: number, to = 'translateY(0.5em) scale(0.6)') =>
      play(
        ghost(k),
        [
          { opacity: seen(k), transform: 'none' },
          { opacity: 0, transform: to },
        ],
        delay,
        FADE,
        'both',
      );
    /** The word, up from the middle or back down to it, as the sounds come or go. */
    const moveLetters = (delay: number) => {
      const was = old.get('letter-0');
      const is = now.get('letter-0');
      const row = root.querySelector<HTMLElement>('.ls-letters');
      if (row && was && is && Math.abs(was.y - is.y) > 0.5) {
        // An animated transform replaces its own (lower down, on the first step), so keep that one under the move.
        const own = getComputedStyle(row).transform;
        const base = own === 'none' ? '' : own;
        add(row, [{ transform: `translateY(${was.y - is.y}px) ${base}`.trim() }, { transform: base || 'none' }], delay, RISE);
      }
    };
    /** The arrows, in or out (they're hidden on the first step); out from however visible they'd got. */
    const arrowsIn = (delay: number) => add(arrows.current, [{ opacity: 0 }, { opacity: 1 }], delay, ARROWS);
    const arrowsOut = (delay: number) => play(arrows.current, [{ opacity: snapshot.arrows }, { opacity: 0 }], delay, ARROWS, 'backwards');
    /** Each letter's sound, in reading order. */
    const byLetter = letters.map((_, i) => `sound-l${i}`);

    if (from === 0 && shown === 1) {
      // The word rises from the middle; each letter's sound pops out under it, in
      // reading order; the arrows draw in, straight down; then the sounds line up
      // left to right, and the arrows swing round to cross.
      moveLetters(0);
      const popped = RISE + (letters.length - 1) * POP_STEP + POP;
      const lineUp = popped + ARROWS + 150;
      const total = lineUp + LINE_UP;
      byLetter.forEach((k, i) => {
        const at = now.get(k);
        const letter = now.get(`letter-${i}`);
        if (!at || !letter) return;
        const start = RISE + i * POP_STEP;
        const on = `translate(${letter.x - at.x}px, ${letter.y - at.y}px) scale(0.6)`;
        const under = `translate(${letter.x - at.x}px, 0)`;
        // Every keyframe gives every property: Safari fills a missing one in differently.
        add(
          el(k),
          [
            { transform: on, opacity: 0, offset: 0 },
            { transform: on, opacity: 0, offset: start / total },
            { transform: under, opacity: 1, offset: (start + POP) / total },
            { transform: under, opacity: 1, offset: lineUp / total },
            { transform: 'none', opacity: 1, offset: 1 },
          ],
          0,
          total,
        );
      });
      arrowsIn(popped);
      add(el('gloss'), [{ opacity: 0 }, { opacity: 1 }], lineUp, FADE + 100);
    } else if (from === 1 && shown === 0) {
      // Back: the arrows and the meaning go; the sounds go back under their
      // letters, all at once, and up into them, last first; then the word settles
      // back in the middle.
      arrowsOut(0);
      fadeOut('gloss', 0, 'none');
      const into = (letters.length - 1) * (POP_STEP / 2) + POP;
      byLetter.forEach((k, i) => {
        const at = old.get(k);
        const letter = old.get(`letter-${i}`);
        if (!at || !letter) return;
        const under = `translate(${letter.x - at.x}px, 0)`;
        const on = `translate(${letter.x - at.x}px, ${letter.y - at.y}px) scale(0.6)`;
        const start = ARROWS + LINE_UP + (letters.length - 1 - i) * (POP_STEP / 2);
        const total = start + POP;
        const o = seen(k);
        play(
          ghost(k),
          [
            { transform: 'none', opacity: o, offset: 0 },
            { transform: 'none', opacity: o, offset: ARROWS / total },
            { transform: under, opacity: o, offset: (ARROWS + LINE_UP) / total },
            { transform: under, opacity: o, offset: start / total },
            { transform: on, opacity: 0, offset: 1 },
          ],
          0,
          total,
          'both',
        );
      });
      moveLetters(ARROWS + LINE_UP + into);
    } else if (Math.min(from, shown) >= 1 && Math.abs(shown - from) === 1) {
      const { kept, added, dropped } = shift(soundsAtStep(word, from), soundsAtStep(word, shown));
      if (Math.min(from, shown) === 1) {
        // The vowels no letter writes: forward, the letters' sounds slide apart and
        // the vowels pop in between them; back, the vowels go, last first, and the
        // letters' sounds slide back together.
        const gone = shown > from ? 0 : Math.max(0, dropped.length - 1) * 35 + FADE * 0.6;
        if (shown < from) dropped.forEach(({ id }, n) => fadeOut(`sound-${id}`, n * 35, 'translateY(-0.6em)'));
        for (const { id } of kept) {
          const was = old.get(`sound-${id}`);
          const at = now.get(`sound-${id}`);
          if (was && at) add(el(`sound-${id}`), [{ transform: offset(was, at) }, { transform: 'none' }], gone, SLIDE);
        }
        added.forEach(({ id }, n) =>
          add(
            el(`sound-${id}`),
            [
              { opacity: 0, transform: 'translateY(-0.6em)' },
              { opacity: 1, transform: 'none' },
            ],
            SLIDE + 100 + n * VOWEL_STEP,
            VOWEL,
          ),
        );
      } else {
        // From one point in time to the next (or back): each sound moves to its
        // new place. One written differently now turns into it on the way, a copy
        // of what it was fading out over it as it goes. A vowel that dropped out
        // flies into the sound it merged with and fades, or falls away; going
        // back, it comes out of that sound again.
        for (const { id, changed } of kept) {
          const k = `sound-${id}`;
          const was = old.get(k);
          const at = now.get(k);
          if (!was || !at) continue;
          add(el(k), [{ transform: offset(was, at) }, { transform: 'none' }], 0, MOVE);
          if (!changed) continue;
          add(el(k), [{ opacity: 0 }, { opacity: 1 }], 0, MOVE);
          const copy = ghost(k);
          play(copy, [{ transform: 'none' }, { transform: offset(at, was) }], 0, MOVE, 'both');
          play(copy, [{ opacity: was.opacity }, { opacity: 0 }], 0, MOVE * 0.8, 'both');
        }
        for (const { id, from: source } of added) {
          const k = `sound-${id}`;
          const at = now.get(k);
          const begin = source && old.get(`sound-${source}`);
          if (!at) continue;
          if (begin) add(el(k), [{ transform: offset(begin, at), opacity: 0 }, { transform: 'none', opacity: 1 }], 0, MOVE);
          else add(el(k), [{ transform: 'translateY(-0.6em) scale(0.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], MOVE * 0.5, MOVE * 0.6);
        }
        for (const { id, into } of dropped) {
          const k = `sound-${id}`;
          const was = old.get(k);
          const target = into && now.get(`sound-${into}`);
          if (!was) continue;
          if (!target) {
            fadeOut(k, MOVE * 0.2);
            continue;
          }
          const copy = ghost(k);
          play(copy, [{ transform: 'none' }, { transform: offset(target, was) }], 0, MOVE, 'both');
          play(copy, [{ opacity: was.opacity }, { opacity: was.opacity, offset: 0.3 }, { opacity: 0 }], 0, MOVE, 'both');
        }
      }
    } else {
      // A jump (back to the start, or to a dot further on): what's going fades out
      // where it was, what's staying slides into place, what's coming fades in,
      // the word moves up or down if it needs to, and the arrows come or go.
      const parts = (spots: Spots) => [...spots.keys()].filter((k) => !k.startsWith('letter-'));
      for (const k of parts(old)) {
        const was = old.get(k)!;
        const at = now.get(k);
        if (at) add(el(k), [{ transform: offset(was, at) }, { transform: 'none' }], 0, SLIDE);
        else fadeOut(k, 0);
      }
      const arrive = FADE * 0.6;
      for (const k of parts(now)) {
        if (!old.has(k)) add(el(k), [{ opacity: 0 }, { opacity: 1 }], arrive + (shown > from ? RISE / 2 : 0), FADE + 100);
      }
      if (from === 0) arrowsIn(RISE);
      if (shown === 0) arrowsOut(0);
      moveLetters(shown < from ? arrive : 0);
    }
    animations.current = run;

    // Keep the arrows on their sounds until everything has landed.
    if (!drawn) return;
    const until = performance.now() + end + 50;
    const tick = () => {
      draw();
      if (performance.now() < until) frame.current = requestAnimationFrame(tick);
    };
    tick();
  }, [shown]);

  // Draw the arrows again when the page's width or the fonts move things; and
  // with reduced motion switched on part way through, finish what's moving.
  useLayoutEffect(() => {
    const root = stage.current;
    const observer = root && typeof ResizeObserver === 'function' ? new ResizeObserver(() => draw()) : undefined;
    if (root) observer?.observe(root);
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    fonts?.addEventListener?.('loadingdone', draw);
    fonts?.ready.then(draw).catch(() => {});
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (!query?.matches) return;
      for (const a of animations.current) a.finish();
      fx.current?.replaceChildren();
      draw();
    };
    query?.addEventListener('change', onChange);
    return () => {
      observer?.disconnect();
      fonts?.removeEventListener?.('loadingdone', draw);
      query?.removeEventListener('change', onChange);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const text = (html: string) => <div className="card-tour-text markdown" dangerouslySetInnerHTML={{ __html: html }} />;
  const soundClass = (letter: number | null) => `ls-sound${letter === null ? ' is-vowel' : letter === word.red ? ' is-red' : ''}`;
  // The red arrow last, so it's drawn over the ones it crosses.
  const arrowOrder = letters.map((_, i) => i).sort((a, b) => Number(a === word.red) - Number(b === word.red));

  return (
    // Focusable, so ← and → work once it's clicked or tabbed to, not only from its buttons.
    <figure className="card-tour letter-sounds" aria-label={alt} tabIndex={steps.length ? 0 : undefined} onKeyDown={onKey} onKeyUp={onKeyUp}>
      <div ref={stage} className="ls-stage" data-step={shown + 1} aria-hidden="true">
        <div className="ls-letters he" dir="rtl" lang="he">
          {letters.map((letter, i) => (
            <span key={i} data-k={`letter-${i}`} className={i === word.red ? 'is-red' : undefined}>
              {letter}
            </span>
          ))}
        </div>
        <svg ref={arrows} className="ls-arrows">
          {arrowOrder.map((i) => (
            <g key={i} data-letter={i} className={i === word.red ? 'is-red' : undefined}>
              <path className="ls-shaft" />
              <path className="ls-head" />
            </g>
          ))}
        </svg>
        <div className="ls-sounds" dir="ltr">
          {sounds.map((s) => (
            <span key={s.id} data-k={`sound-${s.id}`} data-letter={s.letter ?? undefined} className={soundClass(s.letter)}>
              {s.text}
            </span>
          ))}
        </div>
        <p className="ls-gloss" data-k="gloss">
          “{word.gloss}”
        </p>
        {/* Copies of what's leaving, animated out over the step's own layout. */}
        <div ref={fx} className="ls-fx" />
      </div>
      {steps.length > 0 && (
        <div className="card-tour-tip scroll-tour-under" data-side="under">
          {/* Every step's text takes up the same place, all but this one unseen, so the page doesn't jump. */}
          <div className="scroll-tour-texts">
            <div aria-live="polite">{text(steps[step] ?? '')}</div>
            {steps.map((html, n) => (
              <div key={n} className="scroll-tour-sizer" aria-hidden="true" inert>
                {text(html)}
              </div>
            ))}
          </div>
          <TourNav step={step} count={count} go={goTo} move={moveBy} />
        </div>
      )}
    </figure>
  );
}
