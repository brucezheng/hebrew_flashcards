// A reading practice's intro example, animated: the first line of Genesis 1,
// בְּרֵאשִׁית בָּרָא אֱלֹהִים, read the way the practice reads a line (or, with
// `passage=psalms`, the first line of Psalm 1, אַשְׁרֵי־הָאִישׁ; `words=3` reads on to the third word).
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
import { PSALMS_VERSES } from '../data/psalmPhrases';
import { nfc } from '../engine/hebrew';
import { MAQAF } from '../engine/phraseReading';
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
  /** Whether a maqaf joins it to the next word: it's shown after this one. */
  joined: boolean;
}

/**
 * The first line of the practice, its first verse's first phrase: its words, and its English in English order, each
 * piece with its word's index. Genesis 1:1's, or with `passage` psalms, Psalm 1:1's. With `words`, that many words from
 * the start of the verse instead, running on into the phrases after the first: an English piece goes with them if its
 * word does, and one Hebrew doesn't write (a number-less piece) if a piece after it in its phrase does.
 */
function firstLine(passage: string | undefined, count: number | undefined): { words: DemoWord[]; english: { text: string; word: number | null }[] } {
  const half = (passage === 'psalms' ? PSALMS_VERSES : PHRASE_VERSES)[0].halves[0];
  const words: DemoWord[] = [];
  const english: { text: string; word: number | null }[] = [];
  for (const [p, phrase] of half.entries()) {
    if (p > 0 && !(count && words.length < count)) break;
    const at = words.length;
    const own = nfc(phrase.he)
      .split(/\s+/)
      .flatMap((token) => token.split(MAQAF).map((word, i, all) => ({ word, joined: i < all.length - 1 })))
      .map(({ word, joined }) => ({ word, joined, translit: demoWordItem(word, true, true)?.translit ?? '' }));
    const take = count ? Math.min(own.length, count - at) : own.length;
    words.push(...own.slice(0, take));
    const pieces = phrase.en.map(([text, word]) => ({ text, word: word === undefined ? null : word - 1 }));
    pieces.forEach((piece, i) => {
      const kept = piece.word === null ? pieces.slice(i + 1).some((q) => q.word !== null && q.word < take) : piece.word < take;
      if (kept) english.push({ text: piece.text, word: piece.word === null ? null : piece.word + at });
    });
  }
  return { words, english };
}

export function PhraseDemo({ alt, params }: Pick<DemoProps, 'alt' | 'params'>) {
  const count = Number(params?.words) || undefined;
  const { words, english } = useMemo(() => firstLine(params?.passage, count), [params?.passage, count]);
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
              <span className="ph-he he">
                {w.word}
                {w.joined && MAQAF}
              </span>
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
