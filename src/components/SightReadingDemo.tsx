// The Sight Reading intro's example, animated: אלהים appears as a word, rises to
// the top and spreads out letter by letter, each letter turns into its
// transliteration (right to left, the way it's read), and the sounds then come
// together below as the typed answer, 'lhym. It plays once when it comes into
// view and stops on the finished picture, which is also the page's own layout:
// every animation only plays from a starting state back to it. With reduced
// motion it is that picture from the start and nothing moves.
//
// `demo:sight-reading?word=הכּוֹכבים` reads another word. A word with marks is
// read as written, the way the Letter Variants lessons teach it: a bare ב כ פ is
// Vet, Khaf and Fe, and the letters with a mark on them (כּ, וֹ) stay red.
//
// `&vowels=yes` reads a word from Sight Reading Vowels' bank (src/data/vowelWords.ts),
// or one of the exceptions Sight Reading Vowels 2 adds (src/data/exceptionWords.ts),
// the way those practices do: a letter and its vowel at a time (הַ ha), with the
// marks the practice hides left out. Every letter there has a mark, so none stays red.
//
// `&syllables=yes` reads a word from the same banks the way Sight Reading Syllables
// does: every mark shown, a syllable at a time (רֵא re), and the syllables come
// together with a hyphen popping in between them, be-re-shit. Its Listen button
// says the word, each syllable lighting up as it's said. Not for a word with a
// doubled letter, which would have to be in two syllables at once.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speaker } from '../audio/speaker';
import { syllableAt } from '../audio/syllableTimes';
import { useSpeaker } from '../audio/useSpeaker';
import { ui } from '../copy/content';
import { courseLetters as alphabet, vowels } from '../data/alphabet';
import { EXCEPTION_WORDS } from '../data/exceptionWords';
import { VOWEL_WORDS } from '../data/vowelWords';
import { isMark, nfc } from '../engine/hebrew';
import { pointedWordItem } from '../engine/pointedWords';
import { splitWord, syllablesIn } from '../engine/syllables';
import { letterTable, wordItem, type WordItem } from '../engine/words';
import type { DemoProps } from './demos';
import { SpeakerIcon } from './Hebrew';

const WORD = 'אלהים';
/** Read as their own card, one sound, once a word has marks: ב is then v. */
const AS_WRITTEN = new Set(['ב', 'כ', 'פ']);
const hasMark = (letter: string) => Array.from(letter).some(isMark);

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const canAnimate = () => typeof Element !== 'undefined' && 'animate' in Element.prototype && !reducedMotion();

// Timings, in ms from the start.
const HOLD = 700; // the word, whole, in the middle
const RISE = 700; // up to the top
const SPREAD = 600; // apart into one letter per column
const SOUND_START = HOLD + RISE + SPREAD + 250;
const SOUND_STEP = 450; // one letter's sound after another, right to left
const SYLLABLE_STEP = 650; // a syllable takes longer to read than a letter
const SOUND = 400;
const FLY = 800; // each sound down into the typed word
const FLY_STEP = 180; // one after another, in reading order
const HYPHEN = 450; // the hyphens, once the syllables have landed
const HYPHEN_STEP = 200;
const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
};

/**
 * The word the demo reads, letter by letter, or null when it can't be read
 * that way (a vowel point with no card of its own, like a patah). With
 * `withVowels`, a letter and its vowel at a time, for a word in Sight Reading
 * Vowels' bank or the exceptions, or null for any other.
 */
export function demoWordItem(word: string, withVowels = false, everyMark = false): WordItem | null {
  const table = hasMark(word) ? letterTable(alphabet, AS_WRITTEN) : letterTable(alphabet);
  try {
    if (withVowels) {
      const entry = [...VOWEL_WORDS, ...EXCEPTION_WORDS].find((w) => nfc(w.word) === nfc(word));
      return entry ? pointedWordItem(entry, letterTable(alphabet, AS_WRITTEN), vowels, { everyMark }) : null;
    }
    return wordItem({ word, count: 0 }, table);
  } catch {
    return null;
  }
}

/** What the demo reads at a time, right to left: a letter (with its vowel), or a syllable. */
interface Column {
  form: string;
  translit: string;
  /** Red all along: a letter with a mark, in a word read without its vowels. */
  marked: boolean;
}

/** A word from Sight Reading Vowels' bank or the exceptions a syllable at a time, or null if it can't be shown that way. */
export function demoSyllables(word: string): Column[] | null {
  const item = demoWordItem(nfc(word), true, true);
  if (!item) return null;
  try {
    const columns = syllablesIn(splitWord(item)).map((s) => ({ form: s.form, translit: s.translit, marked: false }));
    // A doubled letter is in two syllables, so they no longer spell the word it starts as.
    return nfc(columns.map((c) => c.form).join('')) === nfc(word) ? columns : null;
  } catch {
    return null;
  }
}

const letterColumns = (item: WordItem): Column[] => item.letters.map((l) => ({ form: l.letter, translit: l.translit, marked: !item.pointed && hasMark(l.letter) }));

export function SightReadingDemo({ alt, params }: Pick<DemoProps, 'alt'> & Partial<Pick<DemoProps, 'params'>>) {
  const word = nfc(params?.word ?? WORD);
  const withVowels = params?.vowels === 'yes';
  const syllables = useMemo(() => (params?.syllables === 'yes' ? demoSyllables(word) : null), [word, params?.syllables]);
  // A word it can't read falls back to the default rather than breaking the page (a test checks the lessons' words).
  const columns = useMemo(() => syllables ?? letterColumns(demoWordItem(word, withVowels) ?? demoWordItem(WORD)!), [syllables, word, withVowels]);
  const step = syllables ? SYLLABLE_STEP : SOUND_STEP;
  /** The syllable being said, while the word plays. */
  const [saying, setSaying] = useState<number | null>(null);
  const playable = useSpeaker().canPlay(word);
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
    const all = <T extends Element>(selector: string) => Array.from(root.querySelectorAll<T>(selector));
    const letterEls = all('.sr-letter');
    const ghostEls = all('.sr-ghost span');
    const soundEls = all('.sr-sound');
    const outEls = all('.sr-out span');
    const hyphenEls = all('.sr-hyphen');
    const arrow = root.querySelector('.sr-arrow');
    // Where things end up is where they are now; measure before anything moves.
    const letterBoxes = letterEls.map(box);
    const ghostBoxes = ghostEls.map(box);
    const soundBoxes = soundEls.map(box);
    const outBoxes = outEls.map(box);

    const css = getComputedStyle(root);
    const ink = css.color;
    const mark = css.getPropertyValue('--mark').trim() || ink;

    const run: Animation[] = [];
    // The easing goes on each step, not the whole animation, so the steps keep their timing.
    const add = (el: Element | null, keyframes: Keyframe[], delay: number, duration: number) => {
      const eased = keyframes.map((k) => ({ easing: EASE, ...k }));
      if (el) run.push(el.animate(eased, { delay, duration, fill: 'backwards' }));
    };

    // The word, whole, in the middle; it rises to the top, then spreads into columns.
    // Every keyframe gives every property: Safari fills a missing one in differently
    // (the opacity faded back out), so nothing is left for a browser to fill in.
    letterEls.forEach((el, i) => {
      const dx = ghostBoxes[i].x - letterBoxes[i].x;
      const dy = ghostBoxes[i].y - letterBoxes[i].y;
      const whole = HOLD + RISE;
      const total = whole + SPREAD;
      add(
        el,
        [
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 0, offset: 0 },
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: 250 / total },
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: HOLD / total },
          { transform: `translate(${dx}px, 0)`, opacity: 1, offset: whole / total },
          { transform: 'none', opacity: 1, offset: 1 },
        ],
        0,
        total,
      );
    });

    // Each letter (or syllable), from the right, turns red while its sound appears under it.
    // A letter with a mark is red all along, so it only gets its sound.
    letterEls.forEach((el, i) => {
      const at = SOUND_START + i * step;
      if (!columns[i].marked) add(
        el,
        [
          { color: ink, offset: 0 },
          { color: mark, offset: 0.2 },
          { color: mark, offset: 0.65 },
          { color: ink, offset: 1 },
        ],
        at,
        SOUND * 2,
      );
      add(soundEls[i], [{ opacity: 0, transform: 'translateY(-0.6em)' }, { opacity: 1, transform: 'none' }], at, SOUND);
    });

    // The sounds come together below, in reading order: ' first, though it started on the right.
    // The arrow joins them once they've landed, so nothing flies across it.
    const joinStart = SOUND_START + columns.length * step + 300;
    outEls.forEach((el, i) => {
      const from = soundBoxes[i];
      const to = outBoxes[i];
      const scale = from.h / to.h;
      const start = `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${scale})`;
      add(
        el,
        [
          { transform: start, opacity: 0, offset: 0 },
          { transform: start, opacity: 1, offset: 0.05 },
          { transform: 'none', opacity: 1, offset: 1 },
        ],
        joinStart + i * FLY_STEP,
        FLY,
      );
    });
    const landed = joinStart + (outEls.length - 1) * FLY_STEP + FLY;
    add(arrow, [{ opacity: 0, transform: 'translateY(-0.5em)' }, { opacity: 1, transform: 'none' }], landed - 200, 400);
    // Then the hyphens pop in between the syllables: big at first, then down to size.
    hyphenEls.forEach((el, i) =>
      add(
        el,
        [
          { transform: 'scale(0)', opacity: 0, offset: 0 },
          { transform: 'scale(1.8)', opacity: 1, offset: 0.55 },
          { transform: 'none', opacity: 1, offset: 1 },
        ],
        landed + i * HYPHEN_STEP,
        HYPHEN,
      ),
    );

    animations.current = run;
    setWaiting(false);
  }, [columns, step]);

  /** Say the word over the finished picture, each syllable lighting up as it's said. */
  const listen = () => {
    for (const a of animations.current) a.finish();
    setWaiting(false);
    speaker.speakTimed(word, (seconds) => setSaying(seconds === null ? null : syllableAt(word, seconds)));
  };
  const replay = () => {
    if (saying !== null) speaker.stop();
    play();
  };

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
    <figure className="sr-demo">
      <div ref={stage} className={`sr-stage${waiting ? ' sr-waiting' : ''}`} role="img" aria-label={alt}>
        {/* The word as written, where it starts: only measured, never seen. */}
        <div className="sr-ghost he" dir="rtl" aria-hidden="true">
          {columns.map((c, i) => (
            <span key={i}>{c.form}</span>
          ))}
        </div>
        <div className={`sr-columns${columns.length > 5 ? ' sr-long' : ''}`} dir="rtl" aria-hidden="true">
          {columns.map((c, i) => (
            <div key={i} className={`sr-col${saying !== null && saying !== i ? ' unsaid' : ''}`}>
              <span className={`sr-letter he${c.marked ? ' sr-marked' : ''}`}>{c.form}</span>
              <span className="sr-sound">{c.translit}</span>
            </div>
          ))}
        </div>
        <div className="sr-arrow" aria-hidden="true">
          ↓
        </div>
        <div className="sr-out" dir="ltr" aria-hidden="true">
          {columns.map((c, i) => (
            <Fragment key={i}>
              {syllables && i > 0 && <i className="sr-hyphen">-</i>}
              <span>{c.translit}</span>
            </Fragment>
          ))}
        </div>
      </div>
      {(motion || syllables) && (
        <div className="sr-buttons">
          {syllables && (
            <button type="button" className="sr-replay" disabled={!playable} onClick={listen}>
              <SpeakerIcon />
              {ui('by-syllable.listen').text.trim()}
            </button>
          )}
          {motion && (
            <button type="button" className="sr-replay" onClick={replay}>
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
        </div>
      )}
    </figure>
  );
}
