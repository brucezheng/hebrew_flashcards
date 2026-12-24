// The Syllable Splitting practice's intro example, animated: `demo:split?word=הַמְּאֹרֹת`.
// The word appears whole, then splits where it is, a syllable at a time from the
// first to the last: each turns red as it comes away from the rest of the word
// and a bar fades in after it. A doubled letter comes apart as its first syllable
// does: one half goes with it, and the other loses the dagesh and starts the next.
//
// It plays once when it comes into view, with a Replay button, and ends on the
// split word, which is the page's own layout. With reduced motion it's that
// picture from the start.

import { Fragment, useMemo, useRef } from 'react';
import { syllablesIn, through, type SplitPart, type SplitWord } from '../engine/syllables';
import type { DemoProps } from './demos';
import { demoSplitWord } from './SyllableSplit';
import { EASE_IN_OUT, PlayButton, timeline, usePlayer, type Frames } from './wordDemo';

// Timings, in ms from the start.
const APPEAR = 250;
const HOLD = 800; // the word, whole
const RED = 200; // a syllable turns red…
const MOVE = 600; // …and comes away from the rest
const INK = 300; // and back to ink
const STEP = RED + MOVE; // the next one starts as soon as it's in place

interface Piece {
  part: SplitPart;
  /** The first half of a doubled letter: in the whole word, it's in the same place as the second. */
  half?: 'first';
  /** The second half: the letter as written, dagesh and all, until it's split. */
  whole?: string;
}

/** The word's syllables, a letter at a time, with a doubled letter's two halves marked. */
export function splitPieces(word: SplitWord): Piece[][] {
  const letters = word.parts.flatMap((part, i): Omit<Piece, 'part'>[] => (word.breaks.includes(through(i)) ? [{ half: 'first' }, { whole: part.form }] : [{}]));
  let next = 0;
  return syllablesIn(word).map((s) => s.parts.map((part) => ({ part, ...letters[next++] })));
}

function build(root: HTMLElement, replay: boolean): Animation[] {
  const all = (selector: string, within: Element = root) => Array.from(within.querySelectorAll<HTMLElement>(selector));
  const syllables = all('.split-demo-syllable').map((el) => all('.split-demo-piece', el));
  const bars = all('.split-demo-bar');
  const css = getComputedStyle(root);
  const ink = css.color;
  const red = css.getPropertyValue('--mark').trim() || ink;
  const last = syllables.length - 1;

  const width = (el: HTMLElement) => el.getBoundingClientRect().width;
  /** A letter's own width, without the room round it for marks that stick out (see .split-demo-piece). */
  const letterWidth = (el: HTMLElement) => width(el) - 2 * parseFloat(getComputedStyle(el).paddingLeft);
  const barSpace = bars[0] ? width(bars[0]) + 2 * parseFloat(getComputedStyle(bars[0]).marginLeft) : 0;

  /**
   * How far each piece and bar is from the middle of the word, by its right edge,
   * once the first `split` syllables have come away. The rest is still joined up.
   */
  const placesAfter = (split: number) => {
    const places = new Map<HTMLElement, number>();
    let x = 0;
    syllables.forEach((pieces, s) => {
      for (const el of pieces) {
        places.set(el, x);
        if (s < split || el.dataset.half !== 'first') x -= letterWidth(el);
      }
      if (s === last) return;
      places.set(bars[s], x);
      if (s < split) x -= barSpace;
    });
    for (const [el, at] of places) places.set(el, at - x / 2);
    return places;
  };
  const stages = Array.from({ length: last + 1 }, (_, split) => placesAfter(split));
  /** Where it is after `split` syllables have come away, from where it ends up. */
  const shift = (el: HTMLElement, split: number) => `translateX(${stages[split].get(el)! - stages[last].get(el)!}px)`;

  const startOf = (s: number) => HOLD + s * STEP;
  const end = startOf(last) + RED + MOVE + INK;
  const { add, run } = timeline(end, replay);

  /** Moves it through every stage: syllable s comes away between stages s and s + 1. */
  const move = (el: HTMLElement) => {
    const frames: Frames = [[0, { transform: shift(el, 0) }]];
    for (let s = 0; s < last; s++) {
      const at = startOf(s) + RED;
      frames.push([at, { transform: shift(el, s) }, EASE_IN_OUT], [at + MOVE, { transform: shift(el, s + 1) }]);
    }
    add(el, [...frames, [end, { transform: 'none' }]]);
  };
  /** Fades it in from `from` to `to`. */
  const fadeIn = (el: HTMLElement, from: number, to: number) =>
    add(el, [
      [0, { opacity: 0 }],
      [from, { opacity: 0 }],
      [to, { opacity: 1 }],
      [end, { opacity: 1 }],
    ]);

  syllables.forEach((pieces, s) => {
    const at = startOf(s);
    for (const el of pieces) {
      move(el);
      // A doubled letter's first half isn't seen until it comes out from under the second.
      if (el.dataset.half === 'first') fadeIn(el, at + RED, at + RED + 1);
      else fadeIn(el, 0, APPEAR);
      add(el, [
        [0, { color: ink }],
        [at, { color: ink }],
        [at + RED, { color: red }],
        [at + RED + MOVE, { color: red }],
        [at + RED + MOVE + INK, { color: ink }],
        [end, { color: ink }],
      ]);
      // The dagesh goes as the letter comes apart, with the syllable before.
      const apart = startOf(s - 1) + RED;
      add(all('.split-demo-whole', el)[0], [
        [0, { opacity: 1 }],
        [apart, { opacity: 1 }],
        [apart + MOVE / 2, { opacity: 0 }],
        [end, { opacity: 0 }],
      ]);
    }
    // The bar after it moves with the word all along, and fades in as the gap opens.
    if (s === last) return;
    move(bars[s]);
    fadeIn(bars[s], at + RED + MOVE / 3, at + RED + MOVE);
  });
  return run;
}

export function SplitDemo({ alt, params }: DemoProps) {
  const word = useMemo(() => demoSplitWord(params.word ?? ''), [params.word]);
  const stage = useRef<HTMLDivElement>(null);
  const { waiting, motion, play } = usePlayer(stage, build, { whenSeen: true });
  if (!word) return null;
  return (
    <figure className="sr-demo">
      <div ref={stage} className={`sr-stage${waiting ? ' sr-waiting' : ''}`} role="img" aria-label={alt}>
        <div className="split-demo-word he" dir="rtl" lang="he" aria-hidden="true">
          {splitPieces(word).map((pieces, s) => (
            <Fragment key={s}>
              {s > 0 && <span className="split-demo-bar" />}
              <span className="split-demo-syllable">
                {pieces.map(({ part, half, whole }, i) => (
                  <span key={i} className="split-demo-piece" data-half={half}>
                    {part.form}
                    {whole && <span className="split-demo-whole">{whole}</span>}
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </div>
      </div>
      {motion && <PlayButton played onClick={play} />}
    </figure>
  );
}
