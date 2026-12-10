// A tour of a Dead Sea Scroll: a photo of part of the Great Psalms Scroll (11Q5),
// from Psalm 118, which is written in square script except for God's name, YHWH,
// in Paleo-Hebrew (eight times). A ring moves from place to place on the photo,
// the rest of it dims, and a tooltip explains what's there. The explanations are
// the numbered list written straight after `![…](demo:scroll-tour)` in the
// lesson, one item per stop of the tour in SCROLL_TOURS. `?tour=` picks which
// tour: `paleo-hebrew` (the default), in the lesson about Paleo-Hebrew, or
// `vowels`, in the lesson about abjads, which rings words written with no vowel
// marks and then the phrase they're from.
//
// Like the letter card tour (LetterCardTour.tsx), whose look, buttons and
// tooltip placing it shares (tour.tsx), the tooltip sits on the photo beside the
// ring, pointing at it, and a stop that rings nothing (the first, and the last of
// the Paleo-Hebrew tour) sits in the top-left corner. Where the photo is too small
// for that (on a phone), the tooltip goes under the photo instead, with no arrow,
// as tall as the longest step so the page doesn't jump as you step through.
// There the photo is also too small to read, so it zooms in on whatever the step
// rings, and back out to the whole photo for a step that rings nothing.

import { useLayoutEffect, useRef, useState } from 'react';
import { imageSrc } from '../copy/render';
import type { DemoProps } from './demos';
import { placeTip, TourNav, useTourSteps, type Box, type Tip } from './tour';

/** The photo, and its size in px, which the stops are measured in. */
const PHOTO = { src: 'images/dead-sea-scroll-11q5-psalm-118.jpg', width: 1245, height: 595 };

/** Each tour's stops: what each step rings on the photo, in its px, or null for nothing (a start or an end). */
export const SCROLL_TOURS: Record<string, readonly (Box | null)[]> = {
  'paleo-hebrew': [
    null,
    // The end of the psalm, in square script: "…for he is good; his love endures forever. Hallelujah!"
    { left: 300, top: 452, width: 688, height: 122 },
    // God's name in Paleo-Hebrew, just before it ("Give thanks to YHWH…").
    { left: 986, top: 468, width: 196, height: 104 },
    // Twice in one line: "YHWH's right hand is lifted high, YHWH's right hand…"
    { left: 598, top: 226, width: 618, height: 100 },
    null,
  ],
  vowels: [
    null,
    // Three words from the top line's "…for he is good, for his love endures forever" (Psalm 118:1):
    // טוב "good",
    { left: 436, top: 72, width: 96, height: 52 },
    // לעולם "forever",
    { left: 265, top: 42, width: 126, height: 86 },
    // and חסדו "his love".
    { left: 146, top: 72, width: 116, height: 50 },
    // Then the whole phrase: כי טוב כי לעולם חסדו.
    { left: 146, top: 42, width: 432, height: 86 },
  ],
};

/** The tour a `scroll-tour` demo gives when it doesn't name one. */
export const DEFAULT_SCROLL_TOUR = 'paleo-hebrew';

/** A tour's stops, by its name, or the default tour's for a name that isn't one. */
export const scrollStops = (tour: string | undefined) => SCROLL_TOURS[tour ?? ''] ?? SCROLL_TOURS[DEFAULT_SCROLL_TOUR];

/** How far in from the photo's top-left corner the start and end tooltips sit, in px. */
const CORNER = 12;

/** The area a step rings: its own, or with none, the nearest one, which the ring fades out (or in) on. */
function areaAt(stops: readonly (Box | null)[], step: number): Box {
  for (let i = step; i >= 0; i--) {
    const area = stops[i];
    if (area) return area;
  }
  return stops.find((a) => a !== null)!;
}

const percent = (n: number, of: number) => `${(n / of) * 100}%`;

/** The most the photo zooms in on a small area: past this it's a blur. */
const MAX_ZOOM = 3;
/** How much of the frame's width and height the ringed area may fill, so the ring keeps some photo around it. */
const FILL = { width: 0.92, height: 0.8 };

/**
 * How to zoom the photo in on an area, as a CSS transform of the photo from its
 * top-left corner: as far in as keeps the whole area in the frame (at most
 * MAX_ZOOM), centred on it, but never past the photo's edges. `zoom` is how many
 * times bigger than the whole photo fitted to the frame.
 */
export function zoomOn(area: Box, photo: { width: number; height: number } = PHOTO): { zoom: number; transform: string } {
  const fit = Math.min((FILL.width * photo.width) / area.width, (FILL.height * photo.height) / area.height);
  const zoom = Math.max(1, Math.min(MAX_ZOOM, fit));
  // Where the photo's corner goes, as a share of the frame: the area's middle lands in the frame's middle.
  const shift = (middle: number, of: number) => Math.min(0, Math.max(1 - zoom, 0.5 - (middle / of) * zoom));
  const x = shift(area.left + area.width / 2, photo.width);
  const y = shift(area.top + area.height / 2, photo.height);
  const pct = (n: number) => `${+(n * 100).toFixed(3)}%`;
  return { zoom, transform: `translate(${pct(x)}, ${pct(y)}) scale(${+zoom.toFixed(4)})` };
}

export function ScrollTour({ alt, params, steps }: DemoProps) {
  const stops = scrollStops(params.tour);
  const { step, go, move, onKeyDown, onKeyUp } = useTourSteps(steps.length);
  const stage = useRef<HTMLDivElement>(null);
  const measurers = useRef<(HTMLDivElement | null)[]>([]);
  /** Where the ring was last drawn, so it fades out there. */
  const lastRing = useRef<Box | null>(null);
  // Where each step's tooltip sits on the photo, or null when one of them doesn't
  // fit there: then they all go under it, so the photo doesn't jump between steps.
  const [tips, setTips] = useState<Tip[] | null>(null);

  // Every step's tooltip is placed on an unseen copy of it, again whenever the photo or a copy changes size.
  useLayoutEffect(() => {
    const root = stage.current;
    if (!root) return;
    const measure = () => {
      const photo = { width: root.clientWidth, height: root.clientHeight };
      const scale = photo.width / PHOTO.width;
      const placed = steps.map((_, i): Tip | null => {
        const m = measurers.current[i];
        if (!m) return null;
        const size = (width?: number) => {
          m.style.width = width === undefined ? '' : `${width}px`;
          return { width: m.offsetWidth, height: m.offsetHeight };
        };
        const area = stops[i];
        let tip: Tip;
        if (area) {
          const ring = { left: area.left * scale, top: area.top * scale, width: area.width * scale, height: area.height * scale };
          tip = placeTip(ring, photo, size, { left: true });
        } else {
          const width = Math.min(size().width, photo.width - 2 * CORNER);
          tip = { top: CORNER, left: CORNER, width, height: size(width).height, side: 'corner', arrow: 0 };
        }
        m.style.width = '';
        return tip;
      });
      const onPhoto = (t: Tip | null): t is Tip => !!t && t.top >= 0 && t.top + t.height <= photo.height;
      setTips(placed.every(onPhoto) ? placed : null);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    // The photo's size, and each step's own, which can change after the first
    // measure (when the Hebrew font arrives, say).
    observer.observe(root);
    for (const m of measurers.current) if (m) observer.observe(m);
    return () => observer.disconnect();
  }, [steps, stops]);

  const src = imageSrc(PHOTO.src);
  if (steps.length === 0) return <img src={src} alt={alt} width={PHOTO.width} height={PHOTO.height} />;

  const ringed = stops[step];
  // A step that rings nothing fades the ring out where it last was (or, with none yet, on the nearest stop).
  const area = ringed ?? lastRing.current ?? areaAt(stops, step);
  lastRing.current = area;
  const tip = tips?.[step];
  // With the tooltip under the photo, the photo is small: it zooms in on what's ringed.
  const zoomed = !tips && ringed ? zoomOn(ringed) : null;
  const nav = <TourNav step={step} count={steps.length} go={go} move={move} />;
  const text = (html: string) => <div className="card-tour-text markdown" dangerouslySetInnerHTML={{ __html: html }} />;

  return (
    // Focusable, so ← and → work once the tour is clicked or tabbed to, not only from its buttons.
    <figure className="card-tour scroll-tour" aria-label={alt} tabIndex={0} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
      <div ref={stage} className="scroll-tour-stage">
        <div className="scroll-tour-photo">
          <div
            className="scroll-tour-zoom"
            data-zoomed={zoomed ? '' : undefined}
            style={{ transform: zoomed?.transform, ['--zoom' as string]: zoomed?.zoom ?? 1 }}
          >
            <img src={src} alt="" width={PHOTO.width} height={PHOTO.height} />
            <div
              className={`card-tour-ring${ringed ? '' : ' card-tour-ring-off'}`}
              style={{
                left: percent(area.left, PHOTO.width),
                top: percent(area.top, PHOTO.height),
                width: percent(area.width, PHOTO.width),
                height: percent(area.height, PHOTO.height),
              }}
              aria-hidden="true"
            />
          </div>
        </div>
        {tip && (
          <div
            className="card-tour-tip"
            data-side={tip.side}
            style={{ top: tip.top, left: tip.left, width: tip.width, ['--arrow' as string]: `${tip.arrow}px` }}
          >
            <div aria-live="polite">{text(steps[step] ?? '')}</div>
            {nav}
          </div>
        )}
        {steps.map((html, i) => (
          <div
            key={i}
            ref={(el) => {
              measurers.current[i] = el;
            }}
            className="card-tour-tip card-tour-tip-measure"
            aria-hidden="true"
            inert
          >
            {text(html)}
            {nav}
          </div>
        ))}
      </div>
      {!tips && (
        <div className="card-tour-tip scroll-tour-under" data-side="under">
          {/* Every step's explanation takes up the same place, all but this one unseen. */}
          <div className="scroll-tour-texts">
            <div aria-live="polite">{text(steps[step] ?? '')}</div>
            {steps.map((html, i) => (
              <div key={i} className="scroll-tour-sizer" aria-hidden="true" inert>
                {text(html)}
              </div>
            ))}
          </div>
          {nav}
        </div>
      )}
    </figure>
  );
}
