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
// text under the sentence. Going forward one step animates the change, the way
// the Sight Reading intro (SightReadingDemo.tsx) animates its word: every
// animation plays from where things were back to the step's own layout. Going
// back, jumping to a step, or with reduced motion, the step just shows.

import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import type { DemoProps } from './demos';
import { TourNav, useTourSteps } from './tour';

/** One letter of the sentence, with what it has at each step. */
export interface AbjadLetter {
  letter: string;
  /** Its vowel marks (and shewa), in the last step. */
  marks: string;
  /** Its transliteration as a letter alone, in the second step. */
  bare: string;
  /** The sound it makes in the word, without its vowel: '' where it's silent, or only carries the vowel (וֹ). */
  sound: string;
  /** The vowel said after it, which its marks write: '' for none. */
  vowel: string;
  /** Whether its mark sits above it (holem), not below. */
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
}
type Spots = Map<string, Spot>;

/** Every part's spot, by its key (like `bare-3`), skipping parts that aren't shown. */
function measure(root: HTMLElement): Spots {
  const origin = root.getBoundingClientRect();
  const spots: Spots = new Map();
  for (const el of root.querySelectorAll<HTMLElement>('[data-k]')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const left = r.left - origin.left;
    const top = r.top - origin.top;
    spots.set(el.dataset.k!, { left, top, width: r.width, height: r.height, x: left + r.width / 2, y: top + r.height / 2 });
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
    if (!root || !old || shown !== from + 1 || !canAnimate()) return;

    const now = measure(root);
    const el = (k: string) => root.querySelector<HTMLElement>(`[data-k="${k}"]`);
    const css = getComputedStyle(root);
    const ink = css.color;
    const mark = css.getPropertyValue('--mark').trim() || ink;
    const run: Animation[] = [];
    // The easing goes on each step, not the whole animation, so the steps keep their timing.
    const add = (target: Element | null, keyframes: Keyframe[], delay: number, duration: number) => {
      if (target) run.push(target.animate(keyframes.map((k) => ({ easing: EASE, ...k })), { delay, duration, fill: 'backwards' }));
    };
    /** A copy of a part where it was, to animate out after it's gone from the step's layout. */
    const ghost = (k: string, text: string, className: string) => {
      const spot = old.get(k);
      if (!spot || !fx.current) return null;
      const copy = document.createElement('span');
      copy.className = className;
      copy.textContent = text;
      Object.assign(copy.style, { left: `${spot.left}px`, top: `${spot.top}px` });
      fx.current.append(copy);
      return copy;
    };
    const shift = (a: Spot, b: Spot) => `translate(${a.x - b.x}px, ${a.y - b.y}px)`;

    if (shown === 1) {
      // The sentence rises from the middle; each letter's transliteration pops out
      // under it, in reading order, while the letter flashes red; then they all
      // line up left to right.
      const was = old.get('letter-0');
      const is = now.get('letter-0');
      if (was && is) add(root.querySelector('.ab-he'), [{ transform: `translateY(${was.y - is.y}px)` }, { transform: 'none' }], 0, RISE);
      const lineUp = RISE + letters.length * POP_STEP + POP + 250;
      const total = lineUp + LINE_UP;
      letters.forEach((_, i) => {
        const at = now.get(`bare-${i}`);
        const letter = now.get(`letter-${i}`);
        if (!at || !letter) return;
        const start = RISE + i * POP_STEP;
        const onLetter = `translate(${letter.x - at.x}px, ${letter.y - at.y}px) scale(0.6)`;
        const under = `translate(${letter.x - at.x}px, 0)`;
        // Every keyframe gives every property: Safari fills a missing one in differently.
        add(
          el(`bare-${i}`),
          [
            { transform: onLetter, opacity: 0, offset: 0 },
            { transform: onLetter, opacity: 0, offset: start / total },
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
            { color: ink, offset: 0 },
            { color: mark, offset: 0.2 },
            { color: mark, offset: 0.6 },
            { color: ink, offset: 1 },
          ],
          start,
          POP * 2,
        );
      });
    } else if (shown === 2) {
      // The letters that make a sound slide apart; the silent ones fade out; then
      // the vowels pop in between them, in red, in reading order.
      letters.forEach((l, i) => {
        const was = old.get(`bare-${i}`);
        const at = now.get(`sound-${i}`);
        if (was && at) add(el(`sound-${i}`), [{ transform: shift(was, at) }, { transform: 'none' }], 0, SLIDE);
        else {
          const copy = ghost(`bare-${i}`, l.bare, 'ab-tl');
          if (copy) {
            const fade = copy.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(0.5em) scale(0.6)' }], {
              duration: FADE,
              easing: EASE,
              fill: 'forwards',
            });
            run.push(fade);
          }
        }
      });
      letters
        .map((l, i) => (l.vowel ? i : -1))
        .filter((i) => i >= 0)
        .forEach((i, n) => {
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
    } else if (shown === 3) {
      // A copy of each vowel flies up onto its letter and turns into its mark there.
      let landed = 0;
      let n = 0;
      letters.forEach((l, i) => {
        const letter = now.get(`letter-${i}`);
        const vowel = now.get(`vowel-${i}`);
        if (l.vowel && letter && vowel) {
          const start = n++ * VOWEL_STEP;
          landed = start + FLY * 0.85;
          const copy = ghost(`vowel-${i}`, l.vowel, 'ab-tl ab-vowel');
          const y = l.above ? letter.top + letter.height * 0.22 : letter.top + letter.height * 0.82;
          const to = `translate(${letter.x - vowel.x}px, ${y - vowel.y}px) scale(0.45)`;
          if (copy) {
            run.push(
              copy.animate(
                [
                  { transform: 'none', opacity: 1, offset: 0 },
                  { transform: to, opacity: 1, offset: 0.8, easing: EASE },
                  { transform: to, opacity: 0, offset: 1 },
                ],
                { delay: start, duration: FLY, fill: 'both' },
              ),
            );
          }
        }
        // Its mark appears as its vowel lands; a mark with no vowel (a silent shewa) with the vowel before it.
        if (l.marks) add(el(`letter-${i}`)?.querySelector('.ab-pointed') ?? null, [{ opacity: 0 }, { opacity: 1 }], landed, 300);
      });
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
