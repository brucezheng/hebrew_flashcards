// The Divine Name page's example, animated: how Adonay's vowel marks ended up on
// God's name. It starts on the bare letters of God's name, יהוה. אֲדֹנָי slides in
// beside it, its vowel marks in red, and in one glide its Hataf patah and Kamats
// move over under their new letters (the Hataf patah turning into the Sheva of
// יְהוָה) while its Holam drops out and the o of adonay goes grey. Then Adonay
// slides back out and God's name is left in the middle, with its marks. The
// translit and meaning stay put throughout: God's name is read `adonay` "my
// Lord". It plays once when it comes into view and stops on the finished
// picture, יְהוָה with its Sheva and Kamats in red, which is also the page's own
// layout: every animation only plays from a starting state back to it. With
// reduced motion it is that picture from the start and nothing moves.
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

// Timings, in ms from the start. Every animation runs the whole length, so they
// all end together on the finished picture.
const ENTER = 700; // God's name on its own, then Adonay slides in beside it
const ENTER_FOR = 800;
const MOVE = ENTER + ENTER_FOR + 300; // the marks glide over to God's name
const MOVE_FOR = 1400;
const EXIT = MOVE + MOVE_FOR + 400; // Adonay slides back out
const EXIT_FOR = 600;
const CENTRE = EXIT + 400; // and God's name moves back to the middle once it's nearly gone
const CENTRE_FOR = 800;
const END = CENTRE + CENTRE_FOR;
const EASE_IN_OUT = 'cubic-bezier(0.45, 0, 0.55, 1)';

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

    // Cut each red mark down to just the mark, so its letter doesn't show red as it
    // moves out from under the ink letter: what's below the baseline, or for the
    // Holam, what's above the top of its letter.
    const style = getComputedStyle(root.querySelector('.dn-from')!);
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) ctx.font = `${style.fontSize} ${style.fontFamily}`;
    const glyphs = [...ADONAY.map((glyph, i) => [glyph, fromGlyphs[i]] as const), ...NAME.map((glyph, i) => [glyph, toGlyphs[i]] as const)];
    glyphs.forEach(([glyph, el]) => {
      const marks = el.querySelector<HTMLElement>('.dn-marks');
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
    const em = parseFloat(style.fontSize);
    const width = from.width + 0.6 * em + to.width;
    const fromShift = width / 2 - from.width / 2 + (to.centre - from.centre);
    const toShift = -(width / 2 - to.width / 2);
    // How far Adonay slides in from, and back out to.
    const slide = 0.8 * em;
    // Where each letter is in the finished picture, before anything moves.
    const fromCentres = fromGlyphs.map(centre);
    const toCentres = toGlyphs.map(centre);

    const css = getComputedStyle(root);
    const red = css.getPropertyValue('--mark').trim() || css.color;
    const grey = getComputedStyle(root.querySelector('.dn-translit')!).color;

    const run: Animation[] = [];
    /**
     * One animation the whole length: `frames` are [time in ms, keyframe], each
     * with the easing into the next. Every keyframe gives every property it
     * animates, so no browser fills one in differently.
     */
    const add = (el: Element | null | undefined, frames: [number, Keyframe, string?][]) => {
      if (!el) return;
      const keyframes = frames.map(([at, k, easing = 'linear']) => ({ ...k, offset: at / END, easing }));
      run.push(el.animate(keyframes, { duration: END, fill: 'backwards' }));
    };
    const x = (px: number) => ({ transform: `translateX(${px}px)` });

    // Adonay slides in beside God's name, and back out once its marks have gone.
    add(root.querySelector('.dn-from'), [
      [0, { opacity: 0, ...x(fromShift + slide) }],
      [ENTER, { opacity: 0, ...x(fromShift + slide) }, 'ease-out'],
      [ENTER + ENTER_FOR, { opacity: 1, ...x(fromShift) }],
      [EXIT, { opacity: 1, ...x(fromShift) }, 'ease-in'],
      [EXIT + EXIT_FOR, { opacity: 0, ...x(fromShift + slide) }],
      [END, { opacity: 0, ...x(fromShift + slide) }],
    ]);
    // God's name moves over to make room, then back to the middle.
    add(root.querySelector('.dn-to'), [
      [0, x(0)],
      [ENTER, x(0), EASE_IN_OUT],
      [ENTER + ENTER_FOR, x(toShift)],
      [CENTRE, x(toShift), EASE_IN_OUT],
      [CENTRE + CENTRE_FOR, x(0)],
      [END, x(0)],
    ]);

    // The Hataf patah and the Kamats glide under their new letters in one move. God's
    // name's own marks there glide along with them, fading in as Adonay's fade out,
    // so the Hataf patah turns into a Sheva on the way.
    for (const [i, j] of Object.entries(MOVES).map(([f, t]) => [Number(f), t])) {
      const dx = toCentres[j] + toShift - (fromCentres[i] + fromShift);
      const source = fromGlyphs[i].querySelector('.dn-marks');
      const target = toGlyphs[j].querySelector('.dn-marks');
      add(source, [
        [0, x(0)],
        [MOVE, x(0), EASE_IN_OUT],
        [MOVE + MOVE_FOR, x(dx)],
        [END, x(dx)],
      ]);
      add(source, [
        [0, { opacity: 1 }],
        [MOVE + MOVE_FOR * 0.5, { opacity: 1 }],
        [MOVE + MOVE_FOR, { opacity: 0 }],
        [END, { opacity: 0 }],
      ]);
      add(target, [
        [0, x(-dx)],
        [MOVE, x(-dx), EASE_IN_OUT],
        [MOVE + MOVE_FOR, x(0)],
        [END, x(0)],
      ]);
      add(target, [
        [0, { opacity: 0 }],
        [MOVE + MOVE_FOR * 0.35, { opacity: 0 }],
        [MOVE + MOVE_FOR * 0.85, { opacity: 1 }],
        [END, { opacity: 1 }],
      ]);
    }

    // Meanwhile the Holam drops out, and adonay's o goes grey: no mark says it any more.
    const drop = MOVE + MOVE_FOR * 0.5;
    add(fromGlyphs[DROPPED].querySelector('.dn-marks'), [
      [0, { opacity: 1, transform: 'none' }],
      [MOVE, { opacity: 1, transform: 'none' }, 'ease-in'],
      [drop, { opacity: 0, transform: 'translateY(-0.2em)' }],
      [END, { opacity: 0, transform: 'translateY(-0.2em)' }],
    ]);
    add(all('.dn-translit span')[DROPPED_SOUND], [
      [0, { color: red }],
      [MOVE, { color: red }],
      [drop, { color: grey }],
      [END, { color: grey }],
    ]);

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
