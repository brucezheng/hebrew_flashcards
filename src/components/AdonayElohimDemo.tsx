// The Divine Name page's second example, animated: why God's name is read
// elohim right after the word Adonay. It starts on אֲדֹנָי, read adonay "my
// Lord", and after it God's bare letters, יהוה, labelled YHWH. Adonay slides
// out to the right as God's name moves over, and אֱלֹהִים slides in from the
// left beside it with its reading, `elohim` "God", under it. In one glide its
// Hataf seggol and Hirik move over under God's name (the Holam drops out, and
// the o of elohim goes grey), and the YHWH label fades. Then Elohim slides back
// out, leaving its reading, God's name moves back with it, and Adonay slides
// back in: אֲדֹנָי יֱהוִה, read adonay elohim, with God's name's vowel marks and
// the vowels they stand for in red (Adonay's stay in ink: it's read as written). That's also the page's own layout. How the marks move,
// and the Play button, are in wordDemo.tsx.

import { useRef } from 'react';
import type { DemoProps } from './demos';
import { centre, clipMarks, EASE_IN_OUT, PlayButton, timeline, usePlayer, Word, x, type Glyph } from './wordDemo';

/** Adonay is read as written, so its marks stay in ink: only Elohim's, on God's name, are picked out. */
const ADONAY = 'אֲדֹנָי';
/** אֱלֹהִים, the same way. Its Holam sits beside the Lamed's top. */
const ELOHIM: Glyph[] = [{ letter: 'א', mark: 'ֱ' }, { letter: 'ל', mark: 'ֹ', place: 'beside' }, { letter: 'ה', mark: 'ִ' }, { letter: 'י' }, { letter: 'ם' }];
/** יֱהוִה, with Elohim's vowels. */
const NAME: Glyph[] = [{ letter: 'י', mark: 'ֱ' }, { letter: 'ה' }, { letter: 'ו', mark: 'ִ' }, { letter: 'ה' }];
/** Elohim's marks that move, and the letter of God's name each ends up on. The Holam drops out. */
const MOVES: Record<number, number> = { 0: 0, 2: 2 };
const DROPPED = 1;

/** A reading a letter at a time, with the vowels a mark stands for in red. */
interface Reading {
  sounds: string[];
  red: Set<number>;
  gloss: string;
}
const ADONAY_READING: Reading = { sounds: ['a', 'd', 'o', 'n', 'a', 'y'], red: new Set(), gloss: '"my Lord"' };
/** elohim: its o is red only until the Holam drops out. */
const ELOHIM_READING: Reading = { sounds: ['e', 'l', 'o', 'h', 'i', 'm'], red: new Set([0, 4]), gloss: '"God"' };
const DROPPED_SOUND = 2;

// Timings, in ms from the start.
const SHIFT = 700; // Adonay and God's name, then Adonay slides out and Elohim in
const SHIFT_FOR = 1000;
const MOVE = SHIFT + SHIFT_FOR + 300; // the marks glide over to God's name
const MOVE_FOR = 1400;
const BACK = MOVE + MOVE_FOR + 400; // Elohim slides out, and God's name moves back
const BACK_FOR = 1000;
const RETURN = BACK + 300; // Adonay slides back in just behind it
const END = RETURN + BACK_FOR;

function build(root: HTMLElement, replay: boolean): Animation[] {
  const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
  const fromGlyphs = all('.ae-elohim .dn-glyph');
  const toGlyphs = all('.ae-name .dn-glyph');
  clipMarks(root, [
    [ELOHIM, fromGlyphs],
    [NAME, toGlyphs],
  ]);
  // How far apart the two words are: Adonay and Elohim slide in and out by as much.
  const d = centre(root.querySelector('.ae-adonay')!) - centre(root.querySelector('.ae-second')!);
  // In between, Elohim and God's name are side by side in the middle, with a
  // gap between (Elohim is too wide to just take God's name's place): how far
  // each moves from where it's drawn to get there.
  const span = (els: HTMLElement[]) => {
    const rects = els.map((el) => el.getBoundingClientRect());
    const left = Math.min(...rects.map((r) => r.left));
    const right = Math.max(...rects.map((r) => r.right));
    return { width: right - left, centre: (left + right) / 2 };
  };
  const from = span(fromGlyphs);
  const to = span(toGlyphs);
  const gap = 0.5 * parseFloat(getComputedStyle(root.querySelector('.ae-word')!).fontSize);
  const width = from.width + gap + to.width;
  const middle = centre(root);
  const toShift = middle + width / 2 - to.width / 2 - to.centre;
  const fromShift = middle - width / 2 + from.width / 2 - from.centre;
  // Where each letter is in the finished picture, before anything moves.
  const fromCentres = fromGlyphs.map(centre);
  const toCentres = toGlyphs.map(centre);

  const css = getComputedStyle(root);
  const red = css.getPropertyValue('--mark').trim() || css.color;
  const grey = getComputedStyle(root.querySelector('.ae-second .dn-reading .dn-translit')!).color;

  const { add, run } = timeline(END, replay);

  // Adonay slides out as God's name takes its place, and back in at the end.
  add(root.querySelector('.ae-adonay'), [
    [0, { opacity: 1, ...x(0) }],
    [SHIFT, { opacity: 1, ...x(0) }, EASE_IN_OUT],
    [SHIFT + SHIFT_FOR, { opacity: 0, ...x(d) }],
    [RETURN, { opacity: 0, ...x(d) }, EASE_IN_OUT],
    [RETURN + BACK_FOR, { opacity: 1, ...x(0) }],
    [END, { opacity: 1, ...x(0) }],
  ]);
  // God's name moves over, and back.
  const name: [number, Keyframe, string?][] = [
    [0, x(0)],
    [SHIFT, x(0), EASE_IN_OUT],
    [SHIFT + SHIFT_FOR, x(toShift)],
    [BACK, x(toShift), EASE_IN_OUT],
    [BACK + BACK_FOR, x(0)],
    [END, x(0)],
  ];
  add(root.querySelector('.ae-name'), name);
  // Its YHWH label goes with it, and fades as Elohim's marks arrive: from then
  // on it's read elohim. Out of sight, it moves back too, so a replay fades it
  // back in where it starts.
  add(root.querySelector('.ae-second .dn-label'), [
    [0, { opacity: 1, ...x(0) }],
    [SHIFT, { opacity: 1, ...x(0) }, EASE_IN_OUT],
    [SHIFT + SHIFT_FOR, { opacity: 1, ...x(toShift) }],
    [MOVE + MOVE_FOR * 0.35, { opacity: 1, ...x(toShift) }],
    [MOVE + MOVE_FOR * 0.85, { opacity: 0, ...x(toShift) }],
    [BACK, { opacity: 0, ...x(toShift) }, EASE_IN_OUT],
    [BACK + BACK_FOR, { opacity: 0, ...x(0) }],
    [END, { opacity: 0, ...x(0) }],
  ]);
  // Elohim slides in from the left where God's name was, and back out once its
  // marks have gone.
  add(root.querySelector('.ae-elohim'), [
    [0, { opacity: 0, ...x(fromShift - d) }],
    [SHIFT, { opacity: 0, ...x(fromShift - d) }, EASE_IN_OUT],
    [SHIFT + SHIFT_FOR, { opacity: 1, ...x(fromShift) }],
    [BACK, { opacity: 1, ...x(fromShift) }, EASE_IN_OUT],
    [BACK + BACK_FOR, { opacity: 0, ...x(fromShift - d) }],
    [END, { opacity: 0, ...x(fromShift - d) }],
  ]);
  // Its reading comes in with it, and stays when it goes: it's God's name's
  // reading now, and moves back with God's name.
  add(root.querySelector('.ae-second .dn-reading'), [
    [0, { opacity: 0, ...x(fromShift - d) }],
    [SHIFT, { opacity: 0, ...x(fromShift - d) }, EASE_IN_OUT],
    [SHIFT + SHIFT_FOR, { opacity: 1, ...x(fromShift) }],
    [BACK, { opacity: 1, ...x(fromShift) }, EASE_IN_OUT],
    [BACK + BACK_FOR, { opacity: 1, ...x(0) }],
    [END, { opacity: 1, ...x(0) }],
  ]);

  // The Hataf seggol and the Hirik glide under God's name in one move, God's
  // name's own marks gliding along with them and fading in as they fade out.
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

  // Meanwhile the Holam fades where it is, and elohim's o goes grey: no mark says it any more.
  const drop = MOVE + MOVE_FOR * 0.5;
  add(fromGlyphs[DROPPED].querySelector('.dn-marks'), [
    [0, { opacity: 1 }],
    [MOVE, { opacity: 1 }, 'ease-in'],
    [drop, { opacity: 0 }],
    [END, { opacity: 0 }],
  ]);
  add(all('.ae-second .dn-reading .dn-translit span')[DROPPED_SOUND], [
    [0, { color: red }],
    [MOVE, { color: red }],
    [drop, { color: grey }],
    [END, { color: grey }],
  ]);
  return run;
}

function ReadingLines({ reading }: { reading: Reading }) {
  return (
    <div className="dn-reading">
      <div className="dn-translit" dir="ltr">
        {reading.sounds.map((sound, i) => (
          <span key={i} className={reading.red.has(i) ? 'dn-red' : undefined}>
            {sound}
          </span>
        ))}
      </div>
      <div className="dn-gloss">{reading.gloss}</div>
    </div>
  );
}

export function AdonayElohimDemo({ alt }: Pick<DemoProps, 'alt'>) {
  const stage = useRef<HTMLDivElement>(null);
  const { waiting, motion, played, play } = usePlayer(stage, build);
  return (
    <figure className="dn-demo">
      <div ref={stage} className={`dn-stage ae-stage${waiting ? ' dn-waiting' : ''}`} role="img" aria-label={alt}>
        <div className="ae-row" aria-hidden="true">
          {/* Adonay, read first, on the right. */}
          <div className="ae-cell ae-adonay">
            <div className="ae-word">
              <span className="he" dir="rtl" lang="he">
                {ADONAY}
              </span>
            </div>
            <ReadingLines reading={ADONAY_READING} />
          </div>
          {/* God's name, and Elohim over it, where it starts: gone in the finished picture. */}
          <div className="ae-cell ae-second">
            <div className="ae-word">
              <Word glyphs={NAME} className="ae-name" />
              <Word glyphs={ELOHIM} className="ae-elohim" baseline />
            </div>
            <div className="dn-under">
              <div className="dn-label dn-translit">YHWH</div>
              <ReadingLines reading={ELOHIM_READING} />
            </div>
          </div>
        </div>
      </div>
      {motion && <PlayButton played={played} onClick={play} />}
    </figure>
  );
}
