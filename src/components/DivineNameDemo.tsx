// The Divine Name page's example, animated: how Adonay's vowel marks ended up on
// God's name. It starts with אֲדֹנָי, its vowel marks in red, on the right, and
// the bare letters of God's name, יהוה, on the left. Adonay's Hataf patah and
// Kamats fly over under their new letters (the Hataf patah turning into the
// Sheva of יְהוָה), its Holam drops out, and the o of adonay goes grey; then
// Adonay fades away and God's name moves to the middle. The translit and meaning
// stay put throughout: God's name is read `adonay` "my Lord". It plays once
// when it comes into view and stops on the finished picture, יְהוָה with its
// Sheva and Kamats in red, which is also the page's own layout: every animation
// only plays from a starting state back to it. With reduced motion it is that
// picture from the start and nothing moves.
//
// A mark can't be moved apart from its letter in text, so each of Adonay's marks
// is drawn on its letter in red, cut down (clip-path) to just the part above or
// below the letter, and that moves. Over it, the letters are drawn again in ink.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DemoProps } from './demos';

interface Glyph {
  letter: string;
  /** Its vowel mark, if it has one. */
  mark?: string;
  /** The mark is above the letter (Holam), so it's cut down to what's above the letter. */
  above?: boolean;
}

/** אֲדֹנָי, a letter at a time, right to left. */
const ADONAY: Glyph[] = [{ letter: 'א', mark: 'ֲ' }, { letter: 'ד', mark: 'ֹ', above: true }, { letter: 'נ', mark: 'ָ' }, { letter: 'י' }];
/** יְהוָה, the same way. */
const NAME: Glyph[] = [{ letter: 'י', mark: 'ְ' }, { letter: 'ה' }, { letter: 'ו', mark: 'ָ' }, { letter: 'ה' }];
/** Adonay's marks that move, and the letter of God's name each ends up on. The Holam drops out. */
const MOVES: Record<number, number> = { 0: 0, 2: 2 };
const DROPPED = 1;

/** adonay, a letter at a time: the vowels that come from a mark are red (the o only until the Holam drops out). */
const TRANSLIT = ['a', 'd', 'o', 'n', 'a', 'y'];
const RED_SOUNDS = new Set([0, 4]);
const DROPPED_SOUND = 2;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const canAnimate = () => typeof Element !== 'undefined' && 'animate' in Element.prototype && !reducedMotion();

// Timings, in ms from the start.
const FLY = 1000; // the Hataf patah and the Kamats fly over, and the Holam drops out
const FLY_FOR = 1000;
const DROP_FOR = 600;
const SETTLE = FLY + FLY_FOR; // they turn into God's name's own marks
const SETTLE_FOR = 500;
const LEAVE = SETTLE + SETTLE_FOR + 300; // Adonay fades away
const LEAVE_FOR = 600;
const CENTRE = LEAVE + 300; // God's name moves to the middle
const CENTRE_FOR = 800;
const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

const centre = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.left + r.width / 2;
};

/** A letter with its vowel mark in red: the letter and mark in red, the bare letter in ink on top. */
function GlyphStack({ glyph }: { glyph: Glyph }) {
  return (
    <span className="dn-glyph">
      {glyph.mark && <span className="dn-marks">{glyph.letter + glyph.mark}</span>}
      <span className="dn-letter">{glyph.letter}</span>
    </span>
  );
}

export function DivineNameDemo({ alt }: Pick<DemoProps, 'alt'>) {
  const stage = useRef<HTMLDivElement>(null);
  // Waiting to play: the stage is hidden so the finished picture doesn't flash first.
  const [waiting, setWaiting] = useState(canAnimate);
  // Off with reduced motion: the picture stays still, so there's nothing to replay.
  const [motion, setMotion] = useState(canAnimate);
  const animations = useRef<Animation[]>([]);

  const play = useCallback(() => {
    const root = stage.current;
    if (!root || !canAnimate()) {
      setWaiting(false);
      return;
    }
    for (const a of animations.current) a.cancel();
    const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
    const fromGlyphs = all('.dn-from .dn-glyph');
    const toGlyphs = all('.dn-to .dn-glyph');
    const baseline = root.querySelector('.dn-baseline')!.getBoundingClientRect().bottom;

    // Cut each of Adonay's red marks down to just the mark, so its letter doesn't
    // show red once the ink letters on top have gone: what's below the baseline,
    // or for the Holam, what's above the top of its letter.
    const style = getComputedStyle(root.querySelector('.dn-from')!);
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) ctx.font = `${style.fontSize} ${style.fontFamily}`;
    ADONAY.forEach((glyph, i) => {
      const marks = fromGlyphs[i].querySelector<HTMLElement>('.dn-marks');
      if (!marks) return;
      const top = marks.getBoundingClientRect().top;
      if (glyph.above) {
        const ascent = ctx?.measureText(glyph.letter).actualBoundingBoxAscent ?? 0;
        const cut = baseline - ascent - 1 - top;
        marks.style.clipPath = `polygon(-50% -300%, 150% -300%, 150% ${cut}px, -50% ${cut}px)`;
      } else {
        const cut = baseline + 1 - top;
        marks.style.clipPath = `polygon(-50% ${cut}px, 150% ${cut}px, 150% 300%, -50% 300%)`;
      }
    });

    // Side by side, Adonay on the right (read first), with a gap between: how far
    // each is from the middle, where both are drawn.
    const span = (els: HTMLElement[]) => {
      const rects = els.map((el) => el.getBoundingClientRect());
      const left = Math.min(...rects.map((r) => r.left));
      const right = Math.max(...rects.map((r) => r.right));
      return { width: right - left, centre: (left + right) / 2 };
    };
    const from = span(fromGlyphs);
    const to = span(toGlyphs);
    const gap = parseFloat(style.fontSize) * 0.6;
    const width = from.width + gap + to.width;
    const fromShift = width / 2 - from.width / 2 + (to.centre - from.centre);
    const toShift = -(width / 2 - to.width / 2);
    // Where each letter is in the finished picture, before anything moves.
    const fromCentres = fromGlyphs.map(centre);
    const toCentres = toGlyphs.map(centre);

    const css = getComputedStyle(root);
    const red = css.getPropertyValue('--mark').trim() || css.color;
    const grey = getComputedStyle(root.querySelector('.dn-translit')!).color;

    const run: Animation[] = [];
    // The easing goes on each step, not the whole animation, so the steps keep their timing.
    // Every keyframe gives every property, so no browser fills one in differently.
    const add = (el: Element | null, keyframes: Keyframe[], duration: number) => {
      const eased = keyframes.map((k) => ({ easing: EASE, ...k }));
      if (el) run.push(el.animate(eased, { duration, fill: 'backwards' }));
    };
    /** Keyframes that hold `from` until `at`, then go to `to` over `over`: the animation ends there. */
    const hold = (start: Keyframe, end: Keyframe, at: number, over: number): [Keyframe[], number] => [
      [
        { ...start, offset: 0 },
        { ...start, offset: at / (at + over) },
        { ...end, offset: 1 },
      ],
      at + over,
    ];

    // Adonay stays on the right, and fades away once its marks have gone.
    add(root.querySelector('.dn-from'), ...hold({ transform: `translateX(${fromShift}px)` }, { transform: `translateX(${fromShift}px)` }, LEAVE, LEAVE_FOR));
    for (const el of all('.dn-from .dn-letter')) add(el, ...hold({ opacity: 1 }, { opacity: 0 }, LEAVE, LEAVE_FOR));
    // God's name waits on the left, then moves to the middle.
    add(root.querySelector('.dn-to'), ...hold({ transform: `translateX(${toShift}px)` }, { transform: 'none' }, CENTRE, CENTRE_FOR));

    // The Holam drops out, and adonay's o goes grey: no mark says it any more.
    const holam = fromGlyphs[DROPPED].querySelector('.dn-marks');
    add(holam, ...hold({ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-0.2em)' }, FLY, DROP_FOR));
    add(all('.dn-translit span')[DROPPED_SOUND], ...hold({ color: red }, { color: grey }, FLY, DROP_FOR));

    // The Hataf patah and the Kamats fly under their new letters, dipping on the way,
    // then hand over to God's name's own marks there (the Hataf patah to a Sheva).
    const dip = parseFloat(style.fontSize) * 0.2;
    for (const [i, j] of Object.entries(MOVES).map(([f, t]) => [Number(f), t])) {
      const marks = fromGlyphs[i].querySelector('.dn-marks');
      if (!marks) continue;
      const dx = toCentres[j] + toShift - (fromCentres[i] + fromShift);
      const total = SETTLE + SETTLE_FOR;
      const frame = (transform: string, opacity: number, at: number): Keyframe => ({ transform, opacity, offset: at / total });
      add(
        marks,
        [
          frame('none', 1, 0),
          frame('none', 1, FLY),
          frame(`translate(${dx / 2}px, ${dip}px)`, 1, FLY + FLY_FOR / 2),
          frame(`translate(${dx}px, 0)`, 1, SETTLE),
          frame(`translate(${dx}px, 0)`, 0, total),
        ],
        total,
      );
    }
    for (const el of all('.dn-to .dn-marks')) add(el, ...hold({ opacity: 0 }, { opacity: 1 }, SETTLE, SETTLE_FOR));

    animations.current = run;
    setWaiting(false);
  }, []);

  // Play once, when at least half of it is in view and the Hebrew font has loaded (positions depend on it).
  useEffect(() => {
    const root = stage.current;
    if (!root || !canAnimate()) return setWaiting(false);
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        document.fonts.ready.then(() => !cancelled && play());
      },
      { threshold: 0.5 },
    );
    observer.observe(root);
    return () => {
      cancelled = true;
      observer.disconnect();
      for (const a of animations.current) a.cancel();
    };
  }, [play]);

  // Reduced motion switched on part way through: jump to the finished picture.
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return;
    const onChange = () => {
      setMotion(canAnimate());
      if (!query.matches) return;
      for (const a of animations.current) a.finish();
      setWaiting(false);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return (
    <figure className="dn-demo">
      <div ref={stage} className={`dn-stage${waiting ? ' dn-waiting' : ''}`} role="img" aria-label={alt}>
        <div className="dn-word" aria-hidden="true">
          {/* God's name, where it ends up. */}
          <span className="dn-to he" dir="rtl" lang="he">
            {NAME.map((glyph, i) => (
              <GlyphStack key={i} glyph={glyph} />
            ))}
          </span>
          {/* Adonay, in the same place, where it starts: gone in the finished picture. */}
          <span className="dn-from he" dir="rtl" lang="he">
            {ADONAY.map((glyph, i) => (
              <GlyphStack key={i} glyph={glyph} />
            ))}
            <span className="dn-baseline" />
          </span>
        </div>
        <div className="dn-translit" dir="ltr" aria-hidden="true">
          {TRANSLIT.map((sound, i) => (
            <span key={i} className={RED_SOUNDS.has(i) ? 'dn-red' : undefined}>
              {sound}
            </span>
          ))}
        </div>
        <div className="dn-gloss" aria-hidden="true">
          "my Lord"
        </div>
      </div>
      {motion && (
        <button type="button" className="sr-replay" onClick={play}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Replay
        </button>
      )}
    </figure>
  );
}
