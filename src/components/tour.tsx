// What the step-through demos share: the letter card tour (LetterCardTour.tsx)
// and the scroll tour (ScrollTour.tsx). Each shows one explanation at a time,
// from the numbered list written straight after it in the lesson, in a tooltip
// beside a ring around what it's about, with buttons to step through them. ← and
// → do too, once the demo has focus.

import { useState, type KeyboardEvent } from 'react';

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Tip extends Box {
  /**
   * Which side of the ring the tooltip is on; its arrow points back at the ring.
   * In the corner, it has no ring and no arrow.
   */
  side: 'right' | 'left' | 'below' | 'above' | 'corner';
  /** Where the arrow sits along the tooltip's edge, in px from its left (or top, beside the ring): across from the ring's middle. */
  arrow: number;
}

/** Space between the ring and the tooltip, room for the tooltip's arrow, in px. */
export const GAP = 12;
/** The closest the tooltip comes to the stage's sides, in px. */
const EDGE = 4;
/** The closest the arrow comes to the tooltip's corners, in px. */
const ARROW_INSET = 18;
/** The narrowest the tooltip gets to sit beside the ring, in px; narrower than this, it goes under. */
export const SIDE_MIN = 200;

const clamp = (min: number, max: number, n: number) => Math.max(min, Math.min(max, n));

/**
 * Where the tooltip goes, in the stage the ring is on: to the right of the ring
 * where there's room (on the card tour, the name and the letter on a wide
 * screen), or with `left`, to its left if there's room there instead. Otherwise
 * under it if it fits inside the stage, otherwise over it (the card's notes, at
 * the bottom). `size(width)` is how big the tooltip is at that width, or at its
 * own width with none.
 */
export function placeTip(
  ring: Box,
  stage: { width: number; height: number },
  size: (width?: number) => { width: number; height: number },
  { left: leftToo = false } = {},
): Tip {
  const natural = size();
  const fits = (room: number) => room >= Math.min(SIDE_MIN, natural.width);
  const right = stage.width - EDGE - (ring.left + ring.width + GAP);
  const left = ring.left - GAP - EDGE;
  const beside = fits(right) ? 'right' : leftToo && fits(left) ? 'left' : null;
  if (beside) {
    const room = beside === 'right' ? right : left;
    const { width, height } = room < natural.width ? size(room) : natural;
    const middle = ring.top + ring.height / 2;
    const top = clamp(0, stage.height - height, middle - height / 2);
    const inset = Math.min(ARROW_INSET, height / 2);
    const x = beside === 'right' ? ring.left + ring.width + GAP : ring.left - GAP - width;
    return { top, left: x, width, height, side: beside, arrow: clamp(inset, height - inset, middle - top) };
  }
  const { width, height } = natural;
  const below = ring.top + ring.height + GAP;
  const above = ring.top - GAP - height;
  const side = below + height <= stage.height || above < 0 ? 'below' : 'above';
  const middle = ring.left + ring.width / 2;
  const x = clamp(EDGE, stage.width - EDGE - width, middle - width / 2);
  return { top: side === 'below' ? below : above, left: x, width, height, side, arrow: clamp(ARROW_INSET, width - ARROW_INSET, middle - x) };
}

/** Which step is showing, ways to change it, and the key handlers for the demo's <figure>. */
export function useTourSteps(count: number) {
  const [chosen, setStep] = useState(0);
  const last = Math.max(0, count - 1);
  // The list can get shorter while a later step shows (editing the copy in dev).
  const step = Math.min(chosen, last);
  const go = (to: number) => setStep(Math.max(0, Math.min(last, to)));
  const move = (by: number) => setStep((s) => Math.max(0, Math.min(last, Math.min(s, last) + by)));
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLButtonElement) {
      // A focused button here is the tour's (or one in the demo, like the card's
      // play button): Enter and Space press it, rather than going on to the
      // lesson's next page.
      e.stopPropagation();
    }
  };
  // Space presses a button when it comes back up, and the lesson swallows Space's
  // keyup (so it doesn't press whatever has focus as the page turns): keep it here.
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) e.stopPropagation();
  };
  return { step, last, go, move, onKeyDown, onKeyUp };
}

/** Under the explanation: back, a dot per step, and next (start over, on the last step). */
export function TourNav({ step, count, go, move }: { step: number; count: number; go: (to: number) => void; move: (by: number) => void }) {
  const last = count - 1;
  return (
    <div className="card-tour-nav">
      {/* aria-disabled, not disabled: a disabled button loses focus, and with it the arrow keys. */}
      <button type="button" className="card-tour-arrow" aria-label="Back" title="Back (←)" onClick={() => move(-1)} aria-disabled={step === 0}>
        <Icon d="M15 5l-7 7 7 7" />
      </button>
      <span className="card-tour-dots">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            className="card-tour-dot"
            aria-label={`Step ${i + 1} of ${count}`}
            aria-current={i === step ? 'step' : undefined}
            onClick={() => go(i)}
          />
        ))}
      </span>
      {/* One button, so it keeps focus when it turns into Start over at the end. */}
      <button
        type="button"
        className="card-tour-arrow"
        aria-label={step < last ? 'Next' : 'Start over'}
        title={step < last ? 'Next (→)' : 'Start over'}
        onClick={() => (step < last ? move(1) : go(0))}
      >
        <Icon d={step < last ? 'M9 5l7 7-7 7' : 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5'} />
      </button>
    </div>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
