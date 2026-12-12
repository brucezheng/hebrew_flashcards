// A tour of a letter's card, on the page that introduces letters: Bet's card as
// the lessons show it, with a ring that moves from part to part and a tooltip
// beside the ring explaining that part, with buttons in it to step through the
// parts (← and → do too). The explanations are the numbered list written straight
// after `![…](demo:letter-card)` in the lesson, one item per stop in TOUR_STOPS:
// a start, then each of the card's parts in order (CARD_PARTS in cardParts.ts),
// then an end. The start and the end ring nothing; their tooltip sits in the
// card's top-left corner. Stepping through, and the buttons, are shared with the
// scroll tour (tour.tsx).

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { speaker } from '../audio/speaker';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { buildCourse, lessonsIn, type LessonItem } from '../engine/lessons';
import { CARD_PARTS, type CardPart } from './cardParts';
import { isTypingTarget } from './StudySession';
import { TeachCard } from './TeachCard';
import { GAP, placeTip, SIDE_MIN, TourNav, useTourSteps, type Box, type Tip } from './tour';

/** The tour's stops, in order: one per item of the lesson's list. */
export const TOUR_STOPS = ['start', ...CARD_PARTS, 'end'] as const;

const isPart = (stop: string | undefined): stop is CardPart => (CARD_PARTS as readonly string[]).includes(stop ?? '');

/** The letter whose card is shown: Bet, which has two sounds, so every part has something in it. */
const LETTER = 'ב';

let shown: LessonItem | undefined;
function letterShown(): LessonItem {
  shown ??= lessonsIn(buildCourse(course, courseLetters, vowels))
    .flatMap((l) => l.items)
    .find((i) => i.id === LETTER);
  if (!shown) throw new Error(`No lesson teaches ${LETTER}`);
  return shown;
}

/** Space between a part and its ring, in px. */
const PAD = 6;
/** How far in from the card's top-left corner the start and end tooltips sit, in px. */
const CORNER = 12;

export function LetterCardTour({ alt, steps }: { alt: string; steps: string[] }) {
  const item = useMemo(letterShown, []);
  const { step, go, move, onKeyDown, onKeyUp } = useTourSteps(steps.length);
  const stage = useRef<HTMLDivElement>(null);
  const measurer = useRef<HTMLDivElement>(null);
  const [ring, setRing] = useState<Box | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const stop = TOUR_STOPS[step];
  const part = isPart(stop) ? stop : undefined;
  const text = steps[step] ?? '';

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
        setTip({ top: CORNER, left: CORNER, width, height: size(width).height, side: 'corner', arrow: 0 });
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

  // The tooltip's insides: the explanation, then the buttons to step through.
  const body = (
    <>
      <div className="card-tour-text markdown" aria-live="polite" dangerouslySetInnerHTML={{ __html: text }} />
      <TourNav step={step} count={steps.length} go={go} move={move} />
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
