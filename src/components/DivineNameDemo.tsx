// The Divine Name page's example, animated: how Adonay's vowel marks ended up on
// God's name. It starts on the bare letters of God's name, יהוה, labelled YHWH.
// אֲדֹנָי slides in beside it, its vowel marks in red, with its reading,
// `adonay` "my Lord", under it. In one glide its Hataf patah and Kamats move
// over under their new letters (the Hataf patah turning into the Sheva of
// יְהוָה) while its Holam drops out, the o of adonay goes grey, and the YHWH
// label fades: God's name is read adonay now. Then Adonay slides back out,
// leaving its reading: God's name moves back to the middle with it, marks and
// all. It ends on יְהוָה with its Sheva and Kamats in red and its reading under
// it, which is also the page's own layout. How the marks move, and the Play
// button, are in wordDemo.tsx.

import { useRef } from 'react';
import type { DemoProps } from './demos';
import { centre, clipMarks, EASE_IN_OUT, PlayButton, timeline, usePlayer, Word, x, type Glyph } from './wordDemo';

/** אֲדֹנָי, a letter at a time, right to left. */
const ADONAY: Glyph[] = [{ letter: 'א', mark: 'ֲ' }, { letter: 'ד', mark: 'ֹ', place: 'above' }, { letter: 'נ', mark: 'ָ' }, { letter: 'י' }];
/** יְהוָה, the same way. */
const NAME: Glyph[] = [{ letter: 'י', mark: 'ְ' }, { letter: 'ה' }, { letter: 'ו', mark: 'ָ' }, { letter: 'ה' }];
/** Adonay's marks that move, and the letter of God's name each ends up on. The Holam drops out. */
const MOVES: Record<number, number> = { 0: 0, 2: 2 };
const DROPPED = 1;

/** adonay, a letter at a time: the vowels that come from a mark are red (the o only until the Holam drops out). */
const TRANSLIT = ['a', 'd', 'o', 'n', 'a', 'y'];
const RED_SOUNDS = new Set([0, 4]);
const DROPPED_SOUND = 2;

// Timings, in ms from the start.
const ENTER = 700; // God's name on its own, then Adonay slides in beside it
const ENTER_FOR = 800;
const MOVE = ENTER + ENTER_FOR + 300; // the marks glide over to God's name
const MOVE_FOR = 1400;
const EXIT = MOVE + MOVE_FOR + 400; // Adonay slides back out
const EXIT_FOR = 600;
const CENTRE = EXIT + 400; // and God's name moves back to the middle once it's nearly gone
const CENTRE_FOR = 800;
const END = CENTRE + CENTRE_FOR;

function build(root: HTMLElement, replay: boolean): Animation[] {
  const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
  const fromGlyphs = all('.dn-from .dn-glyph');
  const toGlyphs = all('.dn-to .dn-glyph');
  clipMarks(root, [
    [ADONAY, fromGlyphs],
    [NAME, toGlyphs],
  ]);
  const style = getComputedStyle(root.querySelector('.dn-from')!);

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
  const grey = getComputedStyle(root.querySelector('.dn-reading .dn-translit')!).color;

  const { add, run } = timeline(END, replay);

  // Adonay slides in beside God's name, and back out once its marks have gone.
  add(root.querySelector('.dn-from'), [
    [0, { opacity: 0, ...x(fromShift + slide) }],
    [ENTER, { opacity: 0, ...x(fromShift + slide) }, 'ease-out'],
    [ENTER + ENTER_FOR, { opacity: 1, ...x(fromShift) }],
    [EXIT, { opacity: 1, ...x(fromShift) }, 'ease-in'],
    [EXIT + EXIT_FOR, { opacity: 0, ...x(fromShift + slide) }],
    [END, { opacity: 0, ...x(fromShift + slide) }],
  ]);
  // Its reading slides in with it, under it, and stays when Adonay goes: it's
  // God's name's reading now, and moves back to the middle with it.
  add(root.querySelector('.dn-reading'), [
    [0, { opacity: 0, ...x(fromShift + slide) }],
    [ENTER, { opacity: 0, ...x(fromShift + slide) }, 'ease-out'],
    [ENTER + ENTER_FOR, { opacity: 1, ...x(fromShift) }],
    [CENTRE, { opacity: 1, ...x(fromShift) }, EASE_IN_OUT],
    [CENTRE + CENTRE_FOR, { opacity: 1, ...x(0) }],
    [END, { opacity: 1, ...x(0) }],
  ]);
  // The YHWH label under God's name moves over with it, and fades as Adonay's
  // marks arrive: from then on it's read adonay. Out of sight, it moves back to
  // the middle with God's name, so a replay fades it back in there.
  add(root.querySelector('.dn-label'), [
    [0, { opacity: 1, ...x(0) }],
    [ENTER, { opacity: 1, ...x(0) }, EASE_IN_OUT],
    [ENTER + ENTER_FOR, { opacity: 1, ...x(toShift) }],
    [MOVE + MOVE_FOR * 0.35, { opacity: 1, ...x(toShift) }],
    [MOVE + MOVE_FOR * 0.85, { opacity: 0, ...x(toShift) }],
    [CENTRE, { opacity: 0, ...x(toShift) }, EASE_IN_OUT],
    [CENTRE + CENTRE_FOR, { opacity: 0, ...x(0) }],
    [END, { opacity: 0, ...x(0) }],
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
  add(all('.dn-reading .dn-translit span')[DROPPED_SOUND], [
    [0, { color: red }],
    [MOVE, { color: red }],
    [drop, { color: grey }],
    [END, { color: grey }],
  ]);

  return run;
}

export function DivineNameDemo({ alt }: Pick<DemoProps, 'alt'>) {
  const stage = useRef<HTMLDivElement>(null);
  const { waiting, motion, played, play } = usePlayer(stage, build);
  return (
    <figure className="dn-demo">
      <div ref={stage} className={`dn-stage${waiting ? ' dn-waiting' : ''}`} role="img" aria-label={alt}>
        <div className="dn-word" aria-hidden="true">
          {/* God's name, where it ends up. */}
          <Word glyphs={NAME} className="dn-to" />
          {/* Adonay, in the same place, where it starts: gone in the finished picture. */}
          <Word glyphs={ADONAY} className="dn-from" baseline />
        </div>
        <div className="dn-under" aria-hidden="true">
          {/* What God's name is called before Adonay's marks reach it: gone in the finished picture. */}
          <div className="dn-label dn-translit">YHWH</div>
          <div className="dn-reading">
            <div className="dn-translit" dir="ltr">
              {TRANSLIT.map((sound, i) => (
                <span key={i} className={RED_SOUNDS.has(i) ? 'dn-red' : undefined}>
                  {sound}
                </span>
              ))}
            </div>
            <div className="dn-gloss">"my Lord"</div>
          </div>
        </div>
      </div>
      {motion && <PlayButton played={played} onClick={play} />}
    </figure>
  );
}
