// How an abjad works, in four steps, on one sentence: "I love reading books".
// It starts as Modern Hebrew writes it, with letters only, in the middle. Then
// it rises, each letter's transliteration pops out under it, and the
// transliterations line up left to right ('ny 'vhv lkrv' sfrym). The vowels you have to know pop in, in red,
// to make how it's said (ani ohev likro sefarim). Last, those vowels fly back up
// onto the Hebrew and become its vowel marks, in red, the way a learner's Hebrew
// is written. The text for each step is the numbered list written straight
// after `![…](demo:abjad-steps)` in the lesson, one item per step.
//
// It steps like the scroll tour (tour.tsx's buttons, ← and →), with the step's
// text under the sentence. Every change of step animates, the way the Sight
// Reading intro (SightReadingDemo.tsx) animates its word: from where things were
// into the step's own layout, with copies of what's leaving animating out over
// it. Going back one step plays the step's animation in reverse; a jump (Start
// over, or a dot further away) fades from one to the other. With reduced motion
// the step just shows.

import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import type { DemoProps } from './demos';
import { TourNav, useTourSteps } from './tour';

/** One letter of the sentence, with what it has at each step. */
export interface AbjadLetter {
  letter: string;
  /** Its vowel marks (and sheva), in the last step. */
  marks: string;
  /** Its transliteration as a letter alone, in the second step. */
  bare: string;
  /** The sound it makes in the word, without its vowel: '' where it's silent, or only carries the vowel (וֹ). */
  sound: string;
  /** The vowel said after it, which its marks write: '' for none. */
  vowel: string;
  /** Whether its mark sits above it (holam), not below. */
  above?: boolean;
}

/** אֲנִי אוֹהֵב לִקְרוֹא סְפָרִים, "I love reading books", word by word. */
export const ABJAD_SENTENCE: readonly (readonly AbjadLetter[])[] = [
  [
    { letter: 'א', marks: 'ֲ', bare: "'", sound: '', vowel: 'a' },
    { letter: 'נ', marks: 'ִ', bare: 'n', sound: 'n', vowel: 'i' },
    { letter: 'י', marks: '', bare: 'y', sound: '', vowel: '' },
  ],
  [
    { letter: 'א', marks: '', bare: "'", sound: '', vowel: '' },
    { letter: 'ו', marks: 'ֹ', bare: 'v', sound: '', vowel: 'o', above: true },
    { letter: 'ה', marks: 'ֵ', bare: 'h', sound: 'h', vowel: 'e' },
    { letter: 'ב', marks: '', bare: 'v', sound: 'v', vowel: '' },
  ],
  [
    { letter: 'ל', marks: 'ִ', bare: 'l', sound: 'l', vowel: 'i' },
    { letter: 'ק', marks: 'ְ', bare: 'k', sound: 'k', vowel: '' },
    { letter: 'ר', marks: '', bare: 'r', sound: 'r', vowel: '' },
    { letter: 'ו', marks: 'ֹ', bare: 'v', sound: '', vowel: 'o', above: true },
    { letter: 'א', marks: '', bare: "'", sound: '', vowel: '' },
  ],
  [
    { letter: 'ס', marks: 'ְ', bare: 's', sound: 's', vowel: 'e' },
    { letter: 'פ', marks: 'ָ', bare: 'f', sound: 'f', vowel: 'a' },
    { letter: 'ר', marks: 'ִ', bare: 'r', sound: 'r', vowel: 'i' },
    { letter: 'י', marks: '', bare: 'y', sound: '', vowel: '' },
    { letter: 'ם', marks: '', bare: 'm', sound: 'm', vowel: '' },
  ],
];

/** How many steps it has: letters, their transliterations, the vowels, the vowel marks. */
export const ABJAD_STEPS = 4;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const canAnimate = () => typeof Element !== 'undefined' && 'animate' in Element.prototype && !reducedMotion();

// Timings, in ms.
const RISE = 450; // the sentence, up from the middle to make room under it
const POP_STEP = 90; // one letter's transliteration after another, in reading order
const POP = 350; // out from under its letter
const LINE_UP = 750; // into reading order, left to right
const SLIDE = 450; // apart, to make room for the vowels
const FADE = 300; // the silent letters' transliterations, out
const VOWEL_STEP = 130; // one vowel after another
const VOWEL = 350;
const FLY = 750; // each vowel up onto its letter
const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

/** Where something is, in px from the stage's top-left corner, and its middle. */
interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
  x: number;
  y: number;
  /** What it says and its classes, for a copy of it once it's gone. */
  text: string;
  className: string;
}
type Spots = Map<string, Spot>;

/** Every part's spot, by its key (like `bare-3`), skipping parts that aren't shown. */
function measure(root: HTMLElement): Spots {
  const origin = root.getBoundingClientRect();
  const spots: Spots = new Map();
  for (const el of root.querySelectorAll<HTMLElement>('[data-k]')) {
    const r = el.getBoundingClientRect();
    if ((r.width === 0 && r.height === 0) || getComputedStyle(el).visibility === 'hidden') continue;
    const left = r.left - origin.left;
    const top = r.top - origin.top;
    spots.set(el.dataset.k!, {
      left,
      top,
      width: r.width,
      height: r.height,
      x: left + r.width / 2,
      y: top + r.height / 2,
      text: el.textContent ?? '',
      className: el.className,
    });
  }
  return spots;
}

const letters = ABJAD_SENTENCE.flat();

export function AbjadSteps({ alt, steps }: DemoProps) {
  const count = steps.length || ABJAD_STEPS;
  const { step, go, move, onKeyDown, onKeyUp } = useTourSteps(count);
  // With no steps written, it's the finished sentence, standing still.
  const shown = steps.length ? step : ABJAD_STEPS - 1;
  const stage = useRef<HTMLDivElement>(null);
  const fx = useRef<HTMLDivElement>(null);
  /** Where everything was just before the step changed. */
  const before = useRef<Spots | null>(null);
  const last = useRef(shown);
  const animations = useRef<Animation[]>([]);

  // Before every change of step, note where everything is, to animate from.
  const snap = () => {
    if (stage.current) before.current = measure(stage.current);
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
    fx.current?.replaceChildren();
    const root = stage.current;
    const old = before.current;
    before.current = null;
    if (!root || !old || shown === from || !canAnimate()) return;

    const now = measure(root);
    const el = (k: string) => root.querySelector<HTMLElement>(`[data-k="${k}"]`);
    const marks = (i: number) => el(`letter-${i}`)?.querySelector('.ab-pointed') ?? null;
    const css = getComputedStyle(root);
    const ink = css.color;
    const mark = css.getPropertyValue('--mark').trim() || ink;
    const run: Animation[] = [];
    // The easing goes on each step, not the whole animation, so the steps keep their timing.
    const play = (target: Element | null, keyframes: Keyframe[], delay: number, duration: number, fill: FillMode) => {
      if (target) run.push(target.animate(keyframes.map((k) => ({ easing: EASE, ...k })), { delay, duration, fill }));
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
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: to },
        ],
        delay,
        FADE,
        'both',
      );
    const shift = (a: Spot, b: Spot) => `translate(${a.x - b.x}px, ${a.y - b.y}px)`;
    /** The sentence, up from the middle or back down to it, as the transliteration comes or goes. */
    const moveSentence = (delay: number) => {
      const was = old.get('letter-0');
      const is = now.get('letter-0');
      const he = root.querySelector<HTMLElement>('.ab-he');
      if (he && was && is && Math.abs(was.y - is.y) > 0.5) {
        // An animated transform replaces its own (lower down, on the first step), so keep that one under the move.
        const own = getComputedStyle(he).transform;
        const base = own === 'none' ? '' : own;
        add(he, [{ transform: `translateY(${was.y - is.y}px) ${base}`.trim() }, { transform: base || 'none' }], delay, RISE);
      }
    };
    /** Where a vowel goes on its letter: above it for holam, otherwise under it. */
    const onLetter = (l: AbjadLetter, letter: Spot, vowel: Spot) => {
      const y = l.above ? letter.top + letter.height * 0.22 : letter.top + letter.height * 0.82;
      return `translate(${letter.x - vowel.x}px, ${y - vowel.y}px) scale(0.45)`;
    };
    const vowels = letters.flatMap((l, i) => (l.vowel ? [i] : []));
    /** When each letter's marks come or go: with its vowel, or a mark with no vowel (a silent sheva) with the vowel before it. */
    const markTimes = (at: (n: number) => number) => {
      let time = 0;
      return letters.map((_, i) => {
        const n = vowels.indexOf(i);
        if (n >= 0) time = at(n);
        return time;
      });
    };

    if (shown === from + 1 && shown === 1) {
      // The sentence rises from the middle; each letter's transliteration pops out
      // under it, in reading order, while the letter flashes red; then they all
      // line up left to right.
      moveSentence(0);
      const lineUp = RISE + letters.length * POP_STEP + POP + 250;
      const total = lineUp + LINE_UP;
      letters.forEach((_, i) => {
        const at = now.get(`bare-${i}`);
        const letter = now.get(`letter-${i}`);
        if (!at || !letter) return;
        const start = RISE + i * POP_STEP;
        const on = `translate(${letter.x - at.x}px, ${letter.y - at.y}px) scale(0.6)`;
        const under = `translate(${letter.x - at.x}px, 0)`;
        // Every keyframe gives every property: Safari fills a missing one in differently.
        add(
          el(`bare-${i}`),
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
        add(
          el(`letter-${i}`)?.querySelector('.ab-letter') ?? null,
          [
            // Its outline (see .ab-letter) turns red with it.
            { color: ink, webkitTextStrokeColor: ink, offset: 0 },
            { color: mark, webkitTextStrokeColor: mark, offset: 0.2 },
            { color: mark, webkitTextStrokeColor: mark, offset: 0.6 },
            { color: ink, webkitTextStrokeColor: ink, offset: 1 },
          ],
          start,
          POP * 2,
        );
      });
    } else if (shown === from - 1 && shown === 0) {
      // Back: the transliterations go back under their letters, all at once, and
      // up into them, last first; then the sentence settles back in the middle.
      const into = (letters.length - 1) * (POP_STEP / 2) + POP;
      letters.forEach((_, i) => {
        const at = old.get(`bare-${i}`);
        const letter = old.get(`letter-${i}`);
        if (!at || !letter) return;
        const under = `translate(${letter.x - at.x}px, 0)`;
        const on = `translate(${letter.x - at.x}px, ${letter.y - at.y}px) scale(0.6)`;
        const start = LINE_UP + (letters.length - 1 - i) * (POP_STEP / 2);
        const total = start + POP;
        play(
          ghost(`bare-${i}`),
          [
            { transform: 'none', opacity: 1, offset: 0 },
            { transform: under, opacity: 1, offset: LINE_UP / total },
            { transform: under, opacity: 1, offset: start / total },
            { transform: on, opacity: 0, offset: 1 },
          ],
          0,
          total,
          'both',
        );
      });
      moveSentence(LINE_UP + into);
    } else if (shown === from + 1 && shown === 2) {
      // The letters that make a sound slide apart; the silent ones fade out; then
      // the vowels pop in between them, in red, in reading order.
      letters.forEach((_, i) => {
        const was = old.get(`bare-${i}`);
        const at = now.get(`sound-${i}`);
        if (was && at) add(el(`sound-${i}`), [{ transform: shift(was, at) }, { transform: 'none' }], 0, SLIDE);
        else fadeOut(`bare-${i}`, 0);
      });
      vowels.forEach((i, n) => {
        add(
          el(`vowel-${i}`),
          [
            { opacity: 0, transform: 'translateY(-0.6em)' },
            { opacity: 1, transform: 'none' },
          ],
          SLIDE + 100 + n * VOWEL_STEP,
          VOWEL,
        );
      });
    } else if (shown === from - 1 && shown === 1) {
      // Back: the vowels go, last first; then the letters slide back together
      // and the silent ones come back.
      const gap = 35;
      vowels.forEach((i, n) => fadeOut(`vowel-${i}`, (vowels.length - 1 - n) * gap, 'translateY(-0.6em)'));
      const gone = (vowels.length - 1) * gap + FADE * 0.6;
      letters.forEach((_, i) => {
        const was = old.get(`sound-${i}`);
        const at = now.get(`bare-${i}`);
        if (!at) return;
        if (was) add(el(`bare-${i}`), [{ transform: shift(was, at) }, { transform: 'none' }], gone, SLIDE);
        else {
          add(
            el(`bare-${i}`),
            [
              { opacity: 0, transform: 'translateY(0.5em) scale(0.6)' },
              { opacity: 1, transform: 'none' },
            ],
            gone + SLIDE / 2,
            FADE,
          );
        }
      });
    } else if (shown === from + 1 && shown === 3) {
      // A copy of each vowel flies up onto its letter and turns into its mark there.
      vowels.forEach((i, n) => {
        const letter = now.get(`letter-${i}`);
        const vowel = now.get(`vowel-${i}`);
        if (!letter || !vowel) return;
        const to = onLetter(letters[i], letter, vowel);
        play(
          ghost(`vowel-${i}`),
          [
            { transform: 'none', opacity: 1, offset: 0 },
            { transform: to, opacity: 1, offset: 0.8 },
            { transform: to, opacity: 0, offset: 1 },
          ],
          n * VOWEL_STEP,
          FLY,
          'both',
        );
      });
      const landed = markTimes((n) => n * VOWEL_STEP + FLY * 0.85);
      letters.forEach((l, i) => l.marks && add(marks(i), [{ opacity: 0 }, { opacity: 1 }], landed[i], 300));
    } else if (shown === from - 1 && shown === 2) {
      // Back: each mark lifts off its letter as a vowel and flies back down into place.
      vowels.forEach((i, n) => {
        const letter = old.get(`letter-${i}`);
        const vowel = now.get(`vowel-${i}`);
        if (!letter || !vowel) return;
        const at = onLetter(letters[i], letter, vowel);
        add(
          el(`vowel-${i}`),
          [
            { transform: at, opacity: 0, offset: 0 },
            { transform: at, opacity: 1, offset: 0.2 },
            { transform: 'none', opacity: 1, offset: 1 },
          ],
          n * VOWEL_STEP,
          FLY,
        );
      });
      const lifted = markTimes((n) => n * VOWEL_STEP);
      letters.forEach((l, i) => l.marks && add(marks(i), [{ opacity: 1 }, { opacity: 0 }], lifted[i], FLY * 0.2));
    } else {
      // A jump (back to the start, or to a dot further on): what's going fades out
      // where it was, what's staying slides into place, what's coming fades in,
      // and the sentence moves up or down if it needs to.
      const parts = (spots: Spots) => [...spots.keys()].filter((k) => !k.startsWith('letter-'));
      for (const k of parts(old)) {
        const was = old.get(k)!;
        const at = now.get(k);
        if (at) add(el(k), [{ transform: shift(was, at) }, { transform: 'none' }], 0, SLIDE);
        else fadeOut(k, 0);
      }
      const arrive = FADE * 0.6;
      for (const k of parts(now)) {
        if (!old.has(k)) add(el(k), [{ opacity: 0 }, { opacity: 1 }], arrive + (shown > from ? RISE / 2 : 0), FADE + 100);
      }
      const marksAfter = shown === ABJAD_STEPS - 1;
      if (marksAfter !== (from === ABJAD_STEPS - 1)) {
        letters.forEach((l, i) => l.marks && add(marks(i), marksAfter ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], 0, FADE + 100));
      }
      moveSentence(shown < from ? arrive : 0);
    }
    animations.current = run;
  }, [shown]);

  // Reduced motion switched on part way through: finish what's moving.
  useLayoutEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return;
    const onChange = () => {
      if (!query.matches) return;
      for (const a of animations.current) a.finish();
      fx.current?.replaceChildren();
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const text = (html: string) => <div className="card-tour-text markdown" dangerouslySetInnerHTML={{ __html: html }} />;
  let i = 0;

  return (
    // Focusable, so ← and → work once it's clicked or tabbed to, not only from its buttons.
    <figure className="card-tour abjad-steps" aria-label={alt} tabIndex={steps.length ? 0 : undefined} onKeyDown={onKey} onKeyUp={onKeyUp}>
      <div ref={stage} className="ab-stage" data-step={shown + 1} aria-hidden="true">
        <div className="ab-line ab-he he" dir="rtl" lang="he">
          {ABJAD_SENTENCE.map((word, w) => (
            <span key={w} className="ab-word">
              {word.map((l) => {
                const k = i++;
                return (
                  <span key={k} className="ab-cluster" data-k={`letter-${k}`}>
                    {/* The pointed letter in red, under the bare letter in ink, so only its marks show red. */}
                    <span className="ab-pointed">{l.letter + l.marks}</span>
                    <span className="ab-letter">{l.letter}</span>
                  </span>
                );
              })}
            </span>
          ))}
        </div>
        <div className="ab-line ab-tl-line" dir="ltr">
          {(() => {
            let j = 0;
            return ABJAD_SENTENCE.map((word, w) => (
              <span key={w} className="ab-word">
                {word.map((l) => {
                  const k = j++;
                  return (
                    <span key={k} className="ab-unit">
                      <span className="ab-tl ab-bare" data-k={`bare-${k}`}>
                        {l.bare}
                      </span>
                      {l.sound && (
                        <span className="ab-tl ab-sound" data-k={`sound-${k}`}>
                          {l.sound}
                        </span>
                      )}
                      {l.vowel && (
                        <span className="ab-tl ab-vowel" data-k={`vowel-${k}`}>
                          {l.vowel}
                        </span>
                      )}
                    </span>
                  );
                })}
              </span>
            ));
          })()}
        </div>
        {/* Copies of what's leaving, animated out over the step's own layout. */}
        <div ref={fx} className="ab-fx" />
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
