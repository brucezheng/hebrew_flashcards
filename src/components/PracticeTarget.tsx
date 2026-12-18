// The practice target: the Practice tab's icon drawn big, with three circles
// around its dot where the icon has two, as a set of still images that show
// how far along a practice is. Its three rings fill in from the outside, and
// completing the practice lands an arrow in the middle. Which image to show
// is targetStage's call (src/engine/lessons.ts); it follows rounds done, never
// answers.

import { useId } from 'react';
import { TARGET_COMPLETE, TARGET_RINGS } from '../engine/lessons';

const C = { x: 44, y: 58 };
/** Each ring's outer edge, from the outside in; the last is the middle, a disc. */
const RINGS = [36, 24.5, 13];
/** Left clear between one filled ring and the next. */
const GAP = 2.2;
const SHAFT = 'M44 58L74.4 27.6';
/** Two feathers at the arrow's tail. */
const FEATHERS = 'M65.2 36.8L73.7 28.3L81.8 29.4L73.3 37.8ZM65.2 36.8L73.7 28.3L72.6 20.2L64.2 28.7Z';

const circle = (r: number) => `M${C.x - r} ${C.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/**
 * `stage` is 0 (the outline), 1 to 3 (that many rings filled) or 4 (complete,
 * with the arrow). Every stage is drawn in the same box, so the rings sit in
 * the same place whether or not there's an arrow.
 */
export function PracticeTarget({ stage, className }: { stage: number; className?: string }) {
  // useId's id has characters a url(#…) reference can't hold.
  const gap = `target-gap-${useId().replace(/[^\w-]/g, '')}`;
  const filled = Math.min(Math.max(stage, 0), TARGET_RINGS);
  const complete = stage >= TARGET_COMPLETE;
  return (
    <svg className={`practice-target${className ? ` ${className}` : ''}`} data-stage={stage} viewBox="4 10 88 88" aria-hidden="true" focusable="false">
      {complete && (
        // The rings stop short of the shaft, so the arrow stands out where it crosses them.
        <mask id={gap}>
          <rect x="4" y="10" width="88" height="88" fill="white" />
          <path d={SHAFT} stroke="black" strokeWidth="7.5" strokeLinecap="round" />
        </mask>
      )}
      <g mask={complete ? `url(#${gap})` : undefined}>
        {RINGS.map((r, i) => {
          const inner = RINGS[i + 1];
          return i < filled ? (
            <path key={r} className="target-ring" fillRule="evenodd" d={circle(r) + (inner ? circle(inner + GAP) : '')} />
          ) : (
            <circle key={r} className="target-line" cx={C.x} cy={C.y} r={r - GAP / 2} strokeWidth={GAP} />
          );
        })}
        {filled < TARGET_RINGS && <circle className="target-dot" cx={C.x} cy={C.y} r="2.6" />}
      </g>
      {complete && (
        <g className="target-arrow">
          <path d={SHAFT} strokeWidth="3.2" strokeLinecap="round" />
          <path d={FEATHERS} stroke="none" />
        </g>
      )}
    </svg>
  );
}
