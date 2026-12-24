// The Syllable Splitting practice's intro example, animated: `demo:split?word=הַמְּאֹרֹת`.
// The word appears whole and rises to the top, as in Sight Reading's
// (SightReadingDemo.tsx). Then its syllables are added below, from the first to
// the last: each turns red in the word as a copy of it comes down, and a bar
// fades in between it and the one before. A doubled letter is in two syllables,
// so it comes down twice, once with each, without the dagesh that doubled it.
//
// It plays once when it comes into view, with a Replay button, and ends on the
// word over the same word split, which is the page's own layout. With reduced
// motion it's that picture from the start.

import { Fragment, useMemo, useRef } from 'react';
import { syllablesIn, through, type SplitPart, type SplitWord } from '../engine/syllables';
import type { DemoProps } from './demos';
import { demoSplitWord } from './SyllableSplit';
import { PlayButton, layout, timeline, usePlayer, type Frames } from './wordDemo';

// Timings, in ms from the start.
const APPEAR = 250;
const HOLD = 900; // the word, whole, in the middle
const RISE = 700; // up to the top
const FIRST = HOLD + RISE + 300; // the first syllable
const STEP = 1300; // one syllable after another, right to left
const RED = 250; // it turns red in the word…
const FLY = 750; // …and comes down
const BAR = 350; // the bar beside it, once it's landing
const ARROW = 400;
const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

interface Piece {
  part: SplitPart;
  /** The letter of the word it's from: a doubled letter's two halves are from the same one. */
  from: number;
}

/** The word's syllables, each letter with where in the word it's from. */
export function splitPieces(word: SplitWord): Piece[][] {
  const from = word.parts.flatMap((_, i) => (word.breaks.includes(through(i)) ? [i, i] : [i]));
  let next = 0;
  return syllablesIn(word).map((s) => s.parts.map((part) => ({ part, from: from[next++] })));
}

function build(root: HTMLElement, replay: boolean): Animation[] {
  const all = (selector: string, within: Element = root) => Array.from(within.querySelectorAll<HTMLElement>(selector));
  const word = all('.split-demo-word')[0];
  const letters = all('.split-demo-letter');
  const syllables = all('.split-demo-syllable');
  const bars = all('.split-demo-bar');
  const css = getComputedStyle(root);
  const ink = css.color;
  const red = css.getPropertyValue('--mark').trim() || ink;

  const addedAt = (i: number) => FIRST + i * STEP;
  const end = addedAt(syllables.length - 1) + RED + FLY + ARROW;
  const { add, run } = timeline(end, replay);

  // The word, whole, in the middle, then up to the top.
  const stageBox = layout(root);
  const wordBox = layout(word);
  const middle = `translateY(${stageBox.top + stageBox.height / 2 - (wordBox.top + wordBox.height / 2)}px)`;
  add(word, [
    [0, { transform: middle, opacity: 0 }],
    [APPEAR, { transform: middle, opacity: 1 }],
    [HOLD, { transform: middle, opacity: 1 }, EASE],
    [HOLD + RISE, { transform: 'none', opacity: 1 }],
    [end, { transform: 'none', opacity: 1 }],
  ]);

  // Each letter of the word is red while its syllable is added, or both of them for a doubled one.
  letters.forEach((letter, i) => {
    const frames: Frames = [[0, { color: ink }]];
    syllables.forEach((syllable, s) => {
      if (!all('[data-from]', syllable).some((el) => Number(el.dataset.from) === i)) return;
      const at = addedAt(s);
      frames.push([at, { color: ink }], [at + RED, { color: red }], [at + RED + FLY * 0.6, { color: red }], [at + RED + FLY, { color: ink }]);
    });
    add(letter, [...frames, [end, { color: ink }]]);
  });

  syllables.forEach((syllable, s) => {
    const at = addedAt(s) + RED;
    for (const el of all('[data-from]', syllable)) {
      const to = layout(el);
      const from = layout(letters[Number(el.dataset.from)]);
      // By their left edges: a half without its dagesh is the same letter, in the same place.
      const start = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
      add(el, [
        [0, { transform: start, opacity: 0, color: red }],
        [at, { transform: start, opacity: 0, color: red }],
        [at + 1, { transform: start, opacity: 1, color: red }, EASE],
        [at + FLY, { transform: 'none', opacity: 1, color: red }],
        [at + FLY + 300, { transform: 'none', opacity: 1, color: ink }],
        [end, { transform: 'none', opacity: 1, color: ink }],
      ]);
    }
    // The bar between it and the syllable before.
    const landing = at + FLY * 0.6;
    if (s > 0)
      add(bars[s - 1], [
        [0, { opacity: 0 }],
        [landing, { opacity: 0 }],
        [landing + BAR, { opacity: 1 }],
        [end, { opacity: 1 }],
      ]);
  });

  // The arrow joins them once they've all landed, so nothing flies across it.
  add(all('.sr-arrow')[0], [
    [0, { opacity: 0 }],
    [end - ARROW, { opacity: 0 }],
    [end, { opacity: 1 }],
  ]);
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
          {word.parts.map((p, i) => (
            <span key={i} className="split-demo-letter">
              {p.form}
            </span>
          ))}
        </div>
        <div className="sr-arrow" aria-hidden="true">
          ↓
        </div>
        <div className="split-demo-out he" dir="rtl" lang="he" aria-hidden="true">
          {splitPieces(word).map((pieces, s) => (
            <Fragment key={s}>
              {s > 0 && <span className="split-demo-bar" />}
              <span className="split-demo-syllable">
                {pieces.map(({ part, from }, i) => (
                  <span key={i} className="split-demo-piece" data-from={from}>
                    {part.form}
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
