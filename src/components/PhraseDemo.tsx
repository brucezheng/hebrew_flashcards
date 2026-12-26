// Reading Practice: Genesis 1's intro example, animated: the first line of
// Genesis 1, בְּרֵאשִׁית בָּרָא אֱלֹהִים, read the way the practice reads a line.
// The tint marks a word, from the right; its reading is typed in under it, and
// its English lands in its place in the sentence below, which isn't the order
// the Hebrew has: "In the beginning", then "created" (the verb, last), then
// "God" in the middle. Then the tint moves on to the next word.
//
// It plays once when it comes into view and stops on the finished picture, which
// is the page's own layout (every animation only plays from a starting state back
// to it), with a Replay button. With reduced motion it is that picture from the
// start and nothing moves.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PHRASE_VERSES } from '../data/phrases';
import { nfc } from '../engine/hebrew';
import type { DemoProps } from './demos';
import { demoWordItem } from './SightReadingDemo';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const canAnimate = () => typeof Element !== 'undefined' && 'animate' in Element.prototype && !reducedMotion();

// Timings, in ms from the start.
const START = 600; // the line on its own, before the first word is marked
const WORD_STEP = 1500; // one word after another
const TINT = 250; // the tint fading in or out
const TYPE_AT = 300; // after the tint: the reading is typed in
const TYPE = 550;
const ENGLISH_AT = TYPE_AT + TYPE + 100; // then its English lands
const ENGLISH = 450;
const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

interface DemoWord {
  word: string;
  translit: string;
}

/** The first line of the practice, Genesis 1:1's first phrase: its words, and its English in English order, each piece with its word's index. */
function firstLine(): { words: DemoWord[]; english: { text: string; word: number | null }[] } {
  const phrase = PHRASE_VERSES[0].halves[0][0];
  const words = nfc(phrase.he)
    .split(/\s+/)
    .map((word) => ({ word, translit: demoWordItem(word, true, true)?.translit ?? '' }));
  return { words, english: phrase.en.map(([text, word]) => ({ text, word: word === undefined ? null : word - 1 })) };
}

export function PhraseDemo({ alt }: Pick<DemoProps, 'alt'>) {
  const { words, english } = useMemo(firstLine, []);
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
    const all = (selector: string) => Array.from(root.querySelectorAll(selector));
    const tints = all('.ph-tint');
    const readings = all('.ph-reading');
    const pieces = all('.ph-piece');

    const run: Animation[] = [];
    const add = (el: Element | undefined, keyframes: Keyframe[], delay: number, duration: number) => {
      if (el) run.push(el.animate(keyframes.map((k) => ({ easing: EASE, ...k })), { delay, duration, fill: 'backwards' }));
    };

    words.forEach((_, i) => {
      const at = START + i * WORD_STEP;
      // The tint comes onto the word, and leaves as the next word's comes on.
      add(
        tints[i],
        [
          { opacity: 0, offset: 0 },
          { opacity: 1, offset: TINT / WORD_STEP },
          { opacity: 1, offset: 1 - TINT / WORD_STEP },
          { opacity: 0, offset: 1 },
        ],
        at,
        WORD_STEP,
      );
      // Its reading, typed in from the left, a letter at a time.
      const letters = Math.max(1, words[i].translit.length);
      run.push(
        readings[i].animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
          delay: at + TYPE_AT,
          duration: TYPE,
          easing: `steps(${letters}, end)`,
          fill: 'backwards',
        }),
      );
      // Its English, into its place in the sentence.
      english.forEach((piece, p) => {
        if (piece.word === i) add(pieces[p], [{ opacity: 0, transform: 'translateY(0.4em)' }, { opacity: 1, transform: 'none' }], at + ENGLISH_AT, ENGLISH);
      });
    });
    // A piece English needs and Hebrew doesn't write comes in with the last word.
    english.forEach((piece, p) => {
      if (piece.word === null) add(pieces[p], [{ opacity: 0 }, { opacity: 1 }], START + (words.length - 1) * WORD_STEP + ENGLISH_AT, ENGLISH);
    });

    animations.current = run;
    setWaiting(false);
  }, [words, english]);

  // Play once, when at least half of it is in view and the Hebrew font has loaded.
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
    <figure className="sr-demo ph-demo">
      <div ref={stage} className={`ph-stage${waiting ? ' sr-waiting' : ''}`} role="img" aria-label={alt}>
        <div className="ph-line" dir="rtl" aria-hidden="true">
          {words.map((w, i) => (
            <div key={i} className="ph-word">
              <span className="ph-tint" />
              <span className="ph-he he">{w.word}</span>
              <span className="ph-reading">{w.translit}</span>
            </div>
          ))}
        </div>
        <p className="ph-english" aria-hidden="true">
          {english.map((piece, p) => (
            <span key={p} className="ph-piece">
              {piece.text}
            </span>
          ))}
        </p>
      </div>
      {motion && (
        <button type="button" className="sr-replay" onClick={play}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Replay
        </button>
      )}
    </figure>
  );
}
