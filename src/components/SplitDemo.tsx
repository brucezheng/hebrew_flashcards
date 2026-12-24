// The Syllable Splitting practice's intro example, animated: `demo:split?word=הַמְּאֹרֹת`.
// The word appears whole, then splits where it is, a syllable at a time from the
// first to the last: each comes away from the rest of the word and a bar fades in
// after it, the next one starting before it's done, so it's one movement. A doubled
// letter comes apart as its first syllable does: one half goes with it, and the
// other loses the dagesh and starts the next.
//
// It plays once when it comes into view, with a Replay button, and ends on the
// split word, which is the page's own layout. With reduced motion it's that
// picture from the start.

import { Fragment, useMemo, useRef } from 'react';
import { syllablesIn, through, type SplitPart, type SplitWord } from '../engine/syllables';
import type { DemoProps } from './demos';
import { demoSplitWord } from './SyllableSplit';
import { PlayButton, timeline, usePlayer, type Frames } from './wordDemo';

// Timings, in ms from the start.
const APPEAR = 250;
const HOLD = 900; // the word, whole
const MOVE = 1000; // a syllable comes away from the rest
const STEP = 750; // the next one starts before it's done
const FRAME = 25; // how often a letter's place is worked out, while splits overlap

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

/** Slow at both ends, from 0 to 1, and still before and after. */
const eased = (t: number) => (1 - Math.cos(Math.PI * Math.min(Math.max(t, 0), 1))) / 2;

function build(root: HTMLElement, replay: boolean): Animation[] {
  const all = (selector: string, within: Element = root) => Array.from(within.querySelectorAll<HTMLElement>(selector));
  const syllables = all('.split-demo-syllable').map((el) => all('.split-demo-piece', el));
  const bars = all('.split-demo-bar');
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

  /** When syllable s starts to come away. */
  const startOf = (s: number) => HOLD + s * STEP;
  const end = startOf(Math.max(last - 1, 0)) + MOVE;
  const { add, run } = timeline(end, replay);

  /**
   * How far it is at `time` from where it ends up. Syllable s takes it from its
   * place at stage s to the next; with two under way at once, it's partway through both.
   */
  const shiftAt = (el: HTMLElement, time: number) => {
    let x = stages[0].get(el)!;
    for (let s = 0; s < last; s++) x += (stages[s + 1].get(el)! - stages[s].get(el)!) * eased((time - startOf(s)) / MOVE);
    return x - stages[last].get(el)!;
  };
  const move = (el: HTMLElement) => {
    const at = (time: number): Frames[number] => [time, { transform: `translateX(${shiftAt(el, time)}px)` }];
    const frames: Frames = [at(0)];
    for (let time = HOLD; time < end; time += FRAME) frames.push(at(time));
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
    for (const el of pieces) {
      move(el);
      // A doubled letter's first half isn't seen until it comes out from under the second.
      if (el.dataset.half === 'first') fadeIn(el, startOf(s), startOf(s) + 1);
      else fadeIn(el, 0, APPEAR);
      // The second half's dagesh goes as the letter comes apart, with the syllable before.
      add(all('.split-demo-whole', el)[0], [
        [0, { opacity: 1 }],
        [startOf(s - 1), { opacity: 1 }],
        [startOf(s - 1) + MOVE / 2, { opacity: 0 }],
        [end, { opacity: 0 }],
      ]);
    }
    // The bar after it fades in as the gap opens.
    if (s === last) return;
    move(bars[s]);
    fadeIn(bars[s], startOf(s) + MOVE / 3, startOf(s) + MOVE);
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
