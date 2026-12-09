// A tour of a letter's card, on the page that introduces letters: Bet's card as
// the lessons show it, with a ring that moves from part to part and a tooltip
// beside the ring explaining that part, with buttons in it to step through the
// parts (← and → do too). The explanations are the numbered list written straight
// after `![…](demo:letter-card)` in the lesson, one item per stop in TOUR_STOPS:
// a start, then each of the card's parts in order (CARD_PARTS in cardParts.ts),
// then an end. The start and the end ring nothing; their tooltip sits in the
// card's top-left corner.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { speaker } from '../audio/speaker';
import { courseLetters } from '../data/alphabet';
import { course } from '../data/course';
import { buildCourse, lessonsIn, type LessonItem } from '../engine/lessons';
import { CARD_PARTS, type CardPart } from './cardParts';
import { isTypingTarget } from './StudySession';
import { TeachCard } from './TeachCard';

/** The tour's stops, in order: one per item of the lesson's list. */
export const TOUR_STOPS = ['start', ...CARD_PARTS, 'end'] as const;

const isPart = (stop: string | undefined): stop is CardPart => (CARD_PARTS as readonly string[]).includes(stop ?? '');

/** The letter whose card is shown: Bet, which has two sounds, so every part has something in it. */
const LETTER = 'ב';

let shown: LessonItem | undefined;
function letterShown(): LessonItem {
  shown ??= lessonsIn(buildCourse(course, courseLetters))
    .flatMap((l) => l.items)
    .find((i) => i.id === LETTER);
  if (!shown) throw new Error(`No lesson teaches ${LETTER}`);
  return shown;
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface Tip {
  top: number;
  left: number;
  width: number;
  /** Which side of the ring the tooltip is on; its arrow points back at the ring. In the corner, it has no ring and no arrow. */
  side: 'right' | 'below' | 'above' | 'corner';
  /** Where the arrow sits along the tooltip's edge, in px from its left (or top, on the right): across from the ring's middle. */
  arrow: number;
}

/** Space between a part and its ring, in px. */
const PAD = 6;
/** Space between the ring and the tooltip, room for the tooltip's arrow, in px. */
const GAP = 12;
/** The closest the tooltip comes to the stage's sides, in px. */
const EDGE = 4;
/** The closest the arrow comes to the tooltip's corners, in px. */
const ARROW_INSET = 18;
/** The narrowest the tooltip gets to sit beside a part, in px; narrower than this, it goes under. */
const SIDE_MIN = 200;
/** How far in from the card's top-left corner the start and end tooltips sit, in px. */
const CORNER = 12;

const clamp = (min: number, max: number, n: number) => Math.max(min, Math.min(max, n));

/**
 * Where the tooltip goes: to the right of the ring where there's room (the name
 * and the letter, on a wide screen), otherwise under it if it fits inside the
 * card, otherwise over it (the notes, at the bottom). `size(width)` is how big the
 * tooltip is at that width, or at its own width with none.
 */
function placeTip(ring: Box, stage: { width: number; height: number }, size: (width?: number) => { width: number; height: number }): Tip {
  const natural = size();
  const room = stage.width - EDGE - (ring.left + ring.width + GAP);
  if (room >= Math.min(SIDE_MIN, natural.width)) {
    const { width, height } = room < natural.width ? size(room) : natural;
    const middle = ring.top + ring.height / 2;
    const top = clamp(0, stage.height - height, middle - height / 2);
    const inset = Math.min(ARROW_INSET, height / 2);
    return { top, left: ring.left + ring.width + GAP, width, side: 'right', arrow: clamp(inset, height - inset, middle - top) };
  }
  const { width, height } = natural;
  const below = ring.top + ring.height + GAP;
  const above = ring.top - GAP - height;
  const side = below + height <= stage.height || above < 0 ? 'below' : 'above';
  const middle = ring.left + ring.width / 2;
  const left = clamp(EDGE, stage.width - EDGE - width, middle - width / 2);
  return { top: side === 'below' ? below : above, left, width, side, arrow: clamp(ARROW_INSET, width - ARROW_INSET, middle - left) };
}

export function LetterCardTour({ alt, steps }: { alt: string; steps: string[] }) {
  const item = useMemo(letterShown, []);
  const [step, setStep] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const measurer = useRef<HTMLDivElement>(null);
  const [ring, setRing] = useState<Box | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const stop = TOUR_STOPS[step];
  const part = isPart(stop) ? stop : undefined;
  const text = steps[step] ?? '';
  const last = steps.length - 1;

  // S says the letter's name, as it does on a letter's own page. The lesson only
  // listens for it there, not on a reading page like the one the tour is on.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if ((e.key === 's' || e.key === 'S') && speaker.canPlay(item.hebrewName)) {
        e.preventDefault();
        speaker.speak(item.hebrewName);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item]);

  // The ring sits around what's in the part (not the part's whole row) and the
  // tooltip beside it, both measured again whenever anything changes size. With
  // no part, the ring fades out where it was and the tooltip goes to the corner.
  useLayoutEffect(() => {
    const root = stage.current;
    const m = measurer.current;
    if (!root || !m) return;
    const target = part ? root.querySelector(`[data-part="${part}"]`) : null;
    const measure = () => {
      const s = root.getBoundingClientRect();
      // Sized on an unseen copy of the tooltip, which can be tried at any width.
      const size = (width?: number) => {
        m.style.width = width === undefined ? '' : `${width}px`;
        return { width: m.offsetWidth, height: m.offsetHeight };
      };
      if (target) {
        const range = document.createRange();
        range.selectNodeContents(target);
        const r = range.getBoundingClientRect();
        const box = { top: r.top - s.top - PAD, left: r.left - s.left - PAD, width: r.width + 2 * PAD, height: r.height + 2 * PAD };
        setRing(box);
        setTip(placeTip(box, { width: s.width, height: s.height }, size));
      } else {
        // Narrow enough to stop short of the name where there's room for that (not on a phone).
        const name = root.querySelector('[data-part="name"]');
        const range = document.createRange();
        if (name) range.selectNodeContents(name);
        const room = name ? range.getBoundingClientRect().left - s.left - CORNER - GAP : 0;
        const width = Math.min(size().width, room >= SIDE_MIN ? room : s.width - 2 * CORNER);
        setTip({ top: CORNER, left: CORNER, width, side: 'corner', arrow: 0 });
      }
      m.style.width = '';
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (measurer.current) observer.observe(measurer.current);
    for (const el of root.querySelectorAll('[data-part]')) observer.observe(el);
    return () => observer.disconnect();
  }, [part, text]);

  if (steps.length === 0) return <TeachCard item={item} autoPlay={false} />;

  const go = (to: number) => setStep(Math.max(0, Math.min(last, to)));
  const move = (by: number) => setStep((s) => Math.max(0, Math.min(last, s + by)));
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLButtonElement) {
      // A focused button here is the tour's (or the card's play button): Enter and
      // Space press it, rather than going on to the lesson's next page.
      e.stopPropagation();
    }
  };
  // Space presses a button when it comes back up, and the lesson swallows Space's
  // keyup (so it doesn't press whatever has focus as the page turns): keep it here.
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) e.stopPropagation();
  };

  // The tooltip's insides: the explanation, then the buttons to step through.
  const body = (
    <>
      <div className="card-tour-text markdown" aria-live="polite" dangerouslySetInnerHTML={{ __html: text }} />
      <div className="card-tour-nav">
        {/* aria-disabled, not disabled: a disabled button loses focus, and with it the arrow keys. */}
        <button
          type="button"
          className="card-tour-arrow"
          aria-label="Back"
          title="Back (←)"
          onClick={() => move(-1)}
          aria-disabled={step === 0}
        >
          <Icon d="M15 5l-7 7 7 7" />
        </button>
        <span className="card-tour-dots">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              className="card-tour-dot"
              aria-label={`Step ${i + 1} of ${steps.length}`}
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
    </>
  );

  return (
    // Focusable, so ← and → work once the tour is clicked or tabbed to, not only from its buttons.
    <figure className="card-tour" aria-label={alt} tabIndex={0} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
      <div ref={stage} className="card-tour-stage">
        <TeachCard item={item} autoPlay={false} focus={part} />
        {ring && <div className={`card-tour-ring${part ? '' : ' card-tour-ring-off'}`} style={ring} aria-hidden="true" />}
        <div
          className="card-tour-tip"
          data-side={tip?.side}
          style={tip ? { top: tip.top, left: tip.left, width: tip.width, ['--arrow' as string]: `${tip.arrow}px` } : undefined}
        >
          {body}
        </div>
        <div ref={measurer} className="card-tour-tip card-tour-tip-measure" aria-hidden="true" inert>
          {body}
        </div>
      </div>
    </figure>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
