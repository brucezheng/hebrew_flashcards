// The verse of the day (dayVerse.ts, days.ts). Day one's is the first thing a
// learner does in the app, so it doubles as its intro. Full screen, and a daybreak:
//
//   1. Night, and nothing but Start, with a word about turning the sound on.
//   2. The verse's letters come in a word at a time, with no vowels yet. Then a small sun to press: Listen.
//      The sun is only an outline yet.
//   3. The verse is said. Each word gets its vowels and its transliteration as
//      it's heard, and the sun fills in a step with each new word. Then: Listen again.
//   4. It's said again. This time each word gets its English, and the sun rises a step.
//   5. At the last word the light breaks over the whole page: day.
//   6. A beat after the verse ends: where the verse is from, Play again and Next.
//   7. Next marks the day's word in the verse with a plus on its corner to collect it,
//      and goes, so the plus is the way on (it takes the focus, and → does what it does).
//      Left a few seconds, a tip points at it. It brings the word up under the verse, with a question about it:
//      play it and pick its transliteration, from the verse's words. On a phone the question takes the whole screen,
//      with a way back to the verse; on a computer it's a card under the verse. Meant to be
//      easy, since the transliteration is right there on the page. A wrong pick
//      says which word that was and lets them pick again.
//   8. The right pick collects the word, and its plus turns into seeds (LevelPlant), which grow as they learn it: it's there to learn on the words page,
//      with its word lesson, but isn't learned or reviewed until then, and its word card (VocabCard.tsx), the
//      same card it has everywhere else, rises out of the sheet as the sheet goes
//      down, under "Word collected". The verse itself is no word lesson.
//   9. Continue puts the card away. Then the screen fades into the page under it,
//      which fills in a part at a time, with Next: "Verse of the day complete"
//      with the streak's card, then under it the word they collected, then
//      What's next, with the app's top bar. From day 2 on it's all there at once.
//
// Hearing the verse gives away how its word reads. So once someone reads whole
// words (`ask`, from Sight Reading Words on: verseAskFor in store.ts), the word comes first:
//
//   1. The verse's letters come in, with no sun yet, just Next, which marks the day's word with its plus.
//   2. The plus brings up the word, unsaid, to type out as the furthest sight reading practice they've done asks it
//      (ReadWord.tsx), with one more try after a miss. Answered, it's theirs either way, and its card comes up.
//      After Full Sight Reading, the answer says the word, and it gets its vowels in the verse.
//      Before that nothing is said yet, by the card either.
//   3. Continue goes back to the verse, now with its sun: Listen, then Listen again, as in 3 to 5 above.
//   4. Where the verse is from, Play again, and a Next that goes on to 9's page.
//
// Days 2 and up are the same, full screen with a way out, without the daybreak:
// no Start (they know to turn the sound on by now), and daylight from the start,
// with the sun just a button to play the verse.
//
// → (or Enter) does whatever the main button on screen does, the plus included; S plays the verse, until the plus is pressed.
//
// Until day 1 is done, it takes over the app (App.tsx): `locked`, it has no ×,
// and App leaves Esc alone (but for dev tools builds, where both get out of it,
// so nobody working on the app has to do the verse first). Signed in, the Start screen says which account this
// is, with "Not you?" to switch (`account`), which goes once Start is pressed.

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { DEV_TOOLS } from '../components/DevChips';
import { He, PlayButton, SpeakerIcon } from '../components/Hebrew';
import { StreakUp } from '../components/Streak';
import type { RenderWhatsNext } from '../components/WhatsNext';
import type { StreakChange, StreakState } from '../engine/streak';
import { nfc, stripPoints } from '../engine/hebrew';
import { englishOwners, MAQAF } from '../engine/phraseReading';
import { RichText } from '../copy/Markdown';
import { vocabCopy } from './copy';
import { useTranslitShown } from './translit';
import { dayVerse, sayLine, verseChoices, type DayVerse } from './dayVerse';
import { LevelPlant, VocabCard, WordRow } from './VocabCard';
import { ReadWord } from './ReadWord';
import type { Level, VerseAsk } from './store';
import { wordById, type LearnedWord } from './words';

const copy = (key: string) => vocabCopy('verse', key).text.trim();

/** How it opens, in order: nothing, then the verse's letters, then the sun to play it with. */
type Opening = 'blank' | 'letters' | 'ready';

/** The verse comes in a word at a time: how long after one word the next starts (--votd-word-gap in vocab.css), and how long each takes. */
const WORD_GAP_MS = 380;
const WORD_IN_MS = 900;
/** How long the letters are alone on screen, once they're all in, before the sun comes. */
const LETTERS_REST_MS = 500;
/** The beat between the verse ending and what comes after it: where it's from, Play again and Next. */
const BEAT_MS = 900;

/** A verse of more words than this is written smaller. */
const LONG_VERSE = 8;

/** How long the plus waits to be pressed before a tip points at it. */
const HINT_MS = 3000;

/** After the right pick, how long it shows as right before the word's card comes up. */
const RIGHT_MS = 800;
/** After Continue: how long the word takes to go away, then the screen to fade. */
const PUT_AWAY_MS = 500;
const FADE_MS = 700;
/** How long the question takes to go down (vocab.css), before it's taken off the page. */
const SHEET_MS = 600;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

interface Props {
  day: DayVerse;
  /** Ask the day's word first, before the verse is heard, and how: for someone who reads whole words. Without it the verse comes first, and its word is picked from four. */
  ask?: VerseAsk | null;
  /**
   * Day 1's takeover: no way out until it's done. Finishing it here ends the
   * takeover, and it stays shut through the fade at the end; ended any other way
   * (the account turns out to have done it elsewhere), the × comes back.
   * Dev tools builds keep the × all the same, to skip it.
   */
  locked?: boolean;
  /** Signed in during the takeover: the account, and a way to switch it, under Start. Resolves once it has, or couldn't. */
  account?: { email: string; onSwitch: () => Promise<void> };
  /** How well they know the day's word: 'new' unless they've learned it already, when it isn't called a new one. */
  level?: Level;
  /** The right pick: collect the day's word, to learn later on the words page. */
  onCollect: () => void;
  onClose: () => void;
  /** The verse is done: the page that says so is next. */
  onFinish: () => void;
  /** That page. */
  end: VerseEnd;
}

interface VerseEnd {
  /** Whether it comes in a part at a time, on day 1, or is all there (day 2 on). */
  stepped: boolean;
  streak: StreakState;
  /** How the verse changed the streak, if it did. */
  streakUp: StreakChange | null;
  whatsNext: RenderWhatsNext;
  /** What's next has come up: time for the header that the full screen hid. */
  onWhatsNext: () => void;
}

export function VerseOfTheDay({ day, ask = null, locked = false, account, level = 'new', onCollect, onClose, onFinish, end }: Props) {
  useSpeaker();
  const wasLocked = useRef(locked);
  if (locked) wasLocked.current = true;
  const { line, whole } = useMemo(() => dayVerse(day), [day]);
  const owners = useMemo(() => englishOwners(line), [line]);
  const word = wordById(day.word);
  /** Day one is a daybreak, the app's intro; the days after it are in daylight from the start. */
  const daybreak = day.day === 1;
  const chosen = word ? line.words.findIndex((w) => nfc(w.item.word) === nfc(day.form ?? word.hebrew)) : -1;
  /**
   * What the day's word means in this verse ("God"), which is shorter than all it can mean. Where the verse has
   * something on its front (וְאוֹר "and a light"), what the word itself means.
   */
  const meaning =
    (day.form
      ? ''
      : line.english
          .filter((_, i) => owners[i] === chosen)
          .map((piece) => piece.text)
          .join(' ')
          // Without the verse's own punctuation around it.
          .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')) || word?.meaning;
  const translit = useTranslitShown();
  /** A word of the verse's English on its own, for saying which word a wrong pick was: "And … said" where its pieces are apart. */
  const englishOf = (i: number) =>
    line.english
      .map((piece, k) => ({ text: piece.text, k }))
      .filter(({ k }) => owners[k] === i)
      .map(({ text, k }, n, all) => (n > 0 && all[n - 1].k !== k - 1 ? '… ' : '') + text)
      .join(' ')
      .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');

  const [opening, setOpening] = useState<Opening>(daybreak ? 'blank' : 'letters');
  const ready = opening === 'ready';
  /** The words heard so far: each has its vowels and transliteration, and filled the sun in a step. */
  const [heard, setHeard] = useState<ReadonlySet<number>>(() => new Set());
  /** The words heard on the second play: each has its English, and raised the sun a step. */
  const [understood, setUnderstood] = useState<ReadonlySet<number>>(() => new Set());
  /** Which play the one going is: what the words it gets to fill in. */
  const pass = useRef<1 | 2>(1);
  /** The word being said, if any. */
  const [saying, setSaying] = useState<number | null>(null);
  /** Whether the verse has been heard through, and a beat has passed: where it's from shows, with Play again and Next. */
  const [done, setDone] = useState(false);
  /** Whether Next has marked the day's word in the verse, which turns Next into the button that collects it. */
  const [lit, setLit] = useState(false);
  /** Whether the day's word has been collected, which turns its plus into seeds. */
  const [collected, setCollected] = useState(false);
  /** Whether the plus has brought the day's word up. */
  const [sheet, setSheet] = useState(false);
  /**
   * The question on the sheet: four of the verse's words to pick the day's word's transliteration from, in an order of
   * their own. The day's word is there as itself (`or`), not as the verse spells it (`ve'or`), as that's the word on the sheet.
   */
  const options = useMemo(() => (chosen < 0 || !word ? [] : verseChoices(line.words.map((w, i) => (i === chosen ? word.translit : w.item.translit)), chosen)), [line, chosen, word]);
  /** The words picked that weren't it, and whether it has been picked. */
  const [misses, setMisses] = useState<ReadonlySet<number>>(() => new Set());
  const [right, setRight] = useState(false);
  const lastMiss = [...misses].at(-1);
  /** Asked first (`ask`): whether it's been missed once, with a hint; whether it's been answered, and whether its card has been put away, which brings the sun to hear the verse with. */
  const [hinting, setHinting] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [readyToHear, setReadyToHear] = useState(!ask);
  /** The question is up, or has been answered. */
  const opened = sheet || right || answered;
  /** From the plus on, it's about the word: Play again is gone, for good unless the verse is still to be heard. */
  const closer = opened && !(ask && readyToHear);
  /** The word to type out is there while its question is up, and for as long as that takes to go down. */
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (sheet) return setAsking(true);
    const timer = window.setTimeout(() => setAsking(false), SHEET_MS);
    return () => window.clearTimeout(timer);
  }, [sheet]);
  /** On a short window the sheet can come up past the bottom, or grow past it with its feedback: once it has (0.6s and 0.35s in vocab.css), it's scrolled into view. */
  const sheetBox = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!sheet) return;
    const timer = window.setTimeout(() => sheetBox.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' }), misses.size === 0 && !hinting && !answered ? 620 : 370);
    return () => window.clearTimeout(timer);
  }, [sheet, misses, hinting, answered]);
  /** Whether the right pick has brought up the word's card. */
  const [card, setCard] = useState(false);
  /** After the card: the card put away, then the screen fading out over the page that says it's complete, then gone. */
  const [ending, setEnding] = useState<'no' | 'put-away' | 'fading' | 'gone'>('no');
  const noExit = !DEV_TOOLS && (locked || (wasLocked.current && ending !== 'no'));
  /** "Not you?" pressed: signing out waits a moment for the last changes to save, and Start waits with it. */
  const [leaving, setLeaving] = useState(false);
  const notYou = () => {
    setLeaving(true);
    void account?.onSwitch().finally(() => setLeaving(false));
  };
  const playing = saying !== null;
  /** Whether the sun is there to press: once the letters are in, and the word has been asked if it's asked first. */
  const canHear = ready && readyToHear;
  /** Next marks the day's word: before the verse is heard when it's asked first, and after it otherwise. Once an asked word is done with, Next goes on. */
  const canLight = ask && !readyToHear ? ready && !lit : done && !lit;
  const canFinish = !!ask && readyToHear && done;
  /** Every word heard: the sun is filled in, and the next play is the one with the English. */
  const heardAll = heard.size === line.words.length;
  /** Every word's English in: the light has broken over the page. */
  const isDay = understood.size === line.words.length;

  // Once the letters have faded in, the sun.
  useEffect(() => {
    if (opening !== 'letters') return;
    const lettersMs = (line.words.length - 1) * WORD_GAP_MS + WORD_IN_MS + LETTERS_REST_MS;
    const timer = window.setTimeout(() => setOpening('ready'), reducedMotion() ? 300 : lettersMs);
    return () => window.clearTimeout(timer);
  }, [opening, line]);

  // A beat after the verse is first heard through: where it's from, Play again and Next.
  useEffect(() => {
    if (done || playing || !isDay) return;
    const timer = window.setTimeout(() => setDone(true), reducedMotion() ? 300 : BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [done, playing, isDay]);

  // Continue puts the card away; then the screen fades into the page under it.
  useEffect(() => {
    if (ending !== 'put-away' && ending !== 'fading') return;
    const wait = reducedMotion() ? 50 : ending === 'put-away' ? PUT_AWAY_MS : FADE_MS;
    const timer = window.setTimeout(() => setEnding(ending === 'put-away' ? 'fading' : 'gone'), wait);
    return () => window.clearTimeout(timer);
  }, [ending]);
  /** Next: the day's word gets its plus, with any replay stopped so no other word is lit. */
  const light = () => {
    speaker.stop();
    setLit(true);
  };
  /** The plus, which takes the focus from Next as Next goes, so the keyboard and a screen reader land on the way on. */
  const plusButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (lit) plusButton.current?.focus({ preventScroll: true });
  }, [lit]);
  /** The same for the sun, when it comes in after the word's card. */
  const sunButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ask && readyToHear) sunButton.current?.focus({ preventScroll: true });
  }, [ask, readyToHear]);
  /**
   * A verse taller than the screen (a long one, on a phone): each word is brought into view as it's said, clear of
   * the play button, then Next, then the plus. Nothing moves for what's on screen already.
   */
  const lineBox = useRef<HTMLOListElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const bringUp = (el: Element | null | undefined) => el?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' });
  useEffect(() => {
    if (!daybreak && saying !== null) bringUp(lineBox.current?.children[saying]);
  }, [daybreak, saying]);
  useEffect(() => {
    if (!daybreak && done) bringUp(nextButton.current);
  }, [daybreak, done]);
  useEffect(() => {
    if (!daybreak && lit) bringUp(plusButton.current?.closest('.votd-word'));
  }, [daybreak, lit]);
  /** Whether the tip pointing at the plus is up: once it has waited a few seconds, until it's pressed. */
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!lit || opened) return;
    const timer = window.setTimeout(() => setHint(true), HINT_MS);
    return () => window.clearTimeout(timer);
  }, [lit, opened]);
  /** The plus on the day's word: the word comes up, and is said, unless it's there to be read. */
  const openSheet = () => {
    if (opened) return;
    // Both in the press itself: a phone only brings up its keyboard for a box that takes the focus there and then.
    setSheet(true);
    setAsking(true);
    if (word && !ask) speaker.speak(word.hebrew);
  };
  /** Back from the question to the verse, on a phone, where it covers it: the plus brings it up again. */
  const closeSheet = () => {
    speaker.stop();
    setSheet(false);
  };
  /**
   * An answer to the question. The right one collects the word, a moment later.
   * Another is no miss to count: it's said, so they hear how it differs, and they pick again.
   */
  const pick = (i: number) => {
    if (!sheet || right || misses.has(i)) return;
    speaker.speak(i === chosen && word ? word.hebrew : line.words[i].item.word);
    if (i !== chosen) return void setMisses((m) => new Set(m).add(i));
    setRight(true);
    window.setTimeout(collectWord, reducedMotion() ? 200 : RIGHT_MS);
  };
  /** Collecting the word: the sheet goes down as the word's card comes up. */
  const collectWord = () => {
    if (collected) return;
    speaker.stop();
    setSheet(false);
    setCollected(true);
    onCollect();
    setCard(true);
  };
  /** To the page that says the verse is complete: off the card, or from the verse when its word was asked first. */
  const finish = () => {
    if (ending !== 'no') return;
    speaker.stop();
    onFinish();
    setCard(false);
    setEnding(ask ? 'fading' : 'put-away');
  };
  /** Continue, on the card: done, or back to the verse to hear it. */
  const leaveCard = () => {
    if (!ask) return finish();
    speaker.stop();
    setCard(false);
    setReadyToHear(true);
  };

  const add = (words: number[]) => (h: ReadonlySet<number>) => (words.every((i) => h.has(i)) ? h : new Set([...h, ...words]));
  /** Words heard: their vowels in, and on the second play their English too. */
  const hear = (words: number[], english: boolean) => {
    setHeard(add(words));
    if (english) setUnderstood(add(words));
  };
  /** The verse has got to a word: that one and all before it are heard, as one can go by between two updates. */
  const onWord = (i: number | null) => {
    setSaying(i);
    if (i !== null) hear(line.words.map((_, k) => k).slice(0, i + 1), pass.current === 2);
  };
  const play = () => {
    if (!canHear || ending !== 'no') return;
    if (playing) return void speaker.stop();
    // A first play stopped part way goes on being the first.
    pass.current = heardAll ? 2 : 1;
    sayLine(line, whole, onWord);
  };
  /**
   * Whether a word can be tapped: not until the verse has been played through
   * once (said, or gone by silently when it couldn't be), so it's heard as a
   * verse before its words are picked at.
   */
  const tappable = ready && heardAll;
  /** A word on its own: said, and its vowels filled in. Its English waits for the verse's next play. */
  const tap = (i: number) => {
    if (!tappable) return;
    speaker.speakEach([line.words[i].item.word], (s) => setSaying(s === null ? null : i));
    hear([i], false);
  };
  /** What → does: whatever the main button on screen does. */
  const forward = () => {
    if (ending !== 'no' || leaving) return;
    if (opening === 'blank') setOpening('letters');
    else if (!ready) setOpening('ready');
    else if (card) leaveCard();
    else if (closer) return;
    else if (canFinish) finish();
    else if (canLight) light();
    else if (lit && !opened) openSheet();
    // Not in the beat after the verse, before Next is there.
    else if (!playing && !isDay) play();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (e.metaKey || e.ctrlKey || e.altKey || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      // Enter on a focused button already presses it.
      if (e.key === 'Enter' && t instanceof HTMLButtonElement) return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        forward();
      } else if (sheet && !ask && !right && /^[1-9]$/.test(e.key) && options[Number(e.key) - 1]) {
        e.preventDefault();
        pick(options[Number(e.key) - 1].i);
      } else if (e.key.toLowerCase() === 's' && !closer && ending === 'no') {
        e.preventDefault();
        play();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** The plus that collects the day's word, once Next has marked it, and the seeds it turns into. */
  const hinted = hint && !opened;
  /**
   * The tip, over the plus with its arrow pointing at it. Out of the verse, so it
   * isn't blended with it, and placed by hand: reaching away from the middle,
   * where the verse's reference is, kept on screen at the edges, and moved with
   * the plus when the page scrolls or the window changes size. Where it still
   * covers the reference (a phone), the reference steps aside while it's up.
   */
  const hintBox = useRef<HTMLSpanElement>(null);
  const refBox = useRef<HTMLParagraphElement>(null);
  const [hintOverRef, setHintOverRef] = useState(false);
  useLayoutEffect(() => {
    const tip = hintBox.current;
    if (!hinted || !tip) return void setHintOverRef(false);
    const place = () => {
      const at = plusButton.current?.getBoundingClientRect();
      if (!at) return;
      const margin = 12;
      /** How far in from its end the arrow sits. */
      const inset = 24;
      const center = at.left + at.width / 2;
      const width = tip.offsetWidth;
      const away = center < window.innerWidth / 2 ? center + inset - width : center - inset;
      const left = Math.min(Math.max(margin, away), window.innerWidth - margin - width);
      const top = at.top - tip.offsetHeight - 10;
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
      tip.style.setProperty('--votd-hint-arrow', `${center - left}px`);
      const ref = refBox.current?.getBoundingClientRect();
      setHintOverRef(!!ref && ref.left < left + width && left < ref.right && ref.top < top + tip.offsetHeight && top < ref.bottom);
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [hinted]);
  const plus = lit && (
    <>
      <button
        ref={plusButton}
        type="button"
        className="votd-plus"
        data-testid="votd-plus"
        data-collected={collected || undefined}
        aria-label={copy(collected ? 'collected' : 'collect')}
        aria-describedby={hinted ? 'votd-hint' : undefined}
        disabled={opened}
        onClick={openSheet}
      >
        <span className="votd-plus-icon" key={collected ? 'seeds' : 'plus'}>
          {collected ? <LevelPlant level={level} /> : <PlusIcon />}
        </span>
      </button>
    </>
  );

  const full = (
    <div
      className="votd"
      data-testid="votd"
      data-leaving={ending === 'fading' || undefined}
      data-opening={opening}
      data-time={isDay || !daybreak ? 'day' : 'night'}
      data-daybreak={daybreak || undefined}
      data-long={line.words.length > LONG_VERSE || undefined}
      // How far the sun has filled in, then risen, each from 0 to 1.
      style={{ '--votd-fill': heard.size / line.words.length, '--votd-rise': understood.size / line.words.length } as CSSProperties}
    >
      <div className="votd-light" aria-hidden="true" />
      {!noExit && (
        <button type="button" className="votd-close votd-ink" aria-label="Close" title="Close (Esc)" data-testid="votd-close" onClick={onClose}>
          ×
        </button>
      )}
      {opening === 'blank' && (
        <div className="votd-start">
          <p className="votd-sound">{copy('sound')}</p>
          <button type="button" className="votd-start-button" data-testid="votd-start" disabled={leaving} onClick={forward}>
            {copy('start')} <kbd>→</kbd>
          </button>
        </div>
      )}
      {opening === 'blank' && account && (
        <p className="votd-account" data-testid="votd-account">
          <span>{copy('signed-in-as').replaceAll('{email}', account.email)}</span>
          <span aria-hidden="true">·</span>
          <button type="button" className="votd-not-you" data-testid="votd-not-you" disabled={leaving} onClick={notYou}>
            {copy(leaving ? 'signing-out' : 'not-you')}
          </button>
        </p>
      )}

      {opening !== 'blank' && (
        <>
          {/* Which day it is: for checking the days, so dev tools only (npm run dev and the PR previews). */}
          {DEV_TOOLS && <p className="votd-day votd-ink">{copy('day').replace('{n}', String(day.day))}</p>}
          <div className="votd-stage">
            <p ref={refBox} className="votd-ref votd-ink" data-testid="votd-ref" data-shown={(done && !hintOverRef) || undefined}>
              {line.ref}
            </p>
            <ol ref={lineBox} className="votd-line votd-ink" dir="rtl" data-testid="votd-line">
              {line.words.map((w, i) => {
                const written = w.item.word + (w.joined ? MAQAF : '');
                const state = saying === i ? 'saying' : undefined;
                // Read in full, the day's word has its vowels as soon as it's answered: it's just been said.
                const isHeard = heard.has(i) || (i === chosen && ask === 'full' && answered);
                return (
                  <li key={i} className="votd-word" data-state={state} data-heard={isHeard || undefined} style={{ '--votd-i': i } as CSSProperties}>
                    <span className="votd-spot">
                      <button type="button" className="votd-tap" onClick={() => tap(i)} disabled={!tappable} tabIndex={tappable ? 0 : -1} aria-label={isHeard ? written : stripPoints(written)}>
                        {/* The letters, then the same word with its vowels over them, so the vowels seem to fade in on their own. */}
                        <He className="votd-he">
                          <span className="votd-letters">{stripPoints(written)}</span>
                          <span className="votd-pointed" data-shown={isHeard || undefined} aria-hidden="true">
                            {written}
                          </span>
                        </He>
                      </button>
                      {i === chosen && plus}
                    </span>
                    {translit && (
                      <span className="votd-translit votd-reveal" lang="en" dir="ltr" data-testid="votd-translit" data-shown={isHeard || undefined}>
                        {w.item.translit}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
            {/* The English, in its own order, each piece fading in with the word it translates. */}
            <p className="votd-en votd-ink" lang="en" data-testid="votd-en">
              {line.english.map((piece, i) => {
                const state = saying !== null && owners[i] === saying ? 'saying' : undefined;
                return (
                  <Fragment key={i}>
                    {i > 0 && ' '}
                    <span className="votd-reveal" data-state={state} data-shown={understood.has(owners[i]) || undefined}>
                      {piece.text}
                    </span>
                  </Fragment>
                );
              })}
            </p>
            {/* Right under the verse on a computer, and the whole screen on a phone, wherever this is. */}
            {word && (
              <div className="votd-sheet-spot">
                <aside ref={sheetBox} className="votd-sheet" data-testid="votd-word" data-ask={ask ?? 'pick'} data-shown={sheet || undefined} aria-hidden={!sheet}>
                  <button type="button" className="votd-sheet-back" data-testid="votd-back" aria-label={copy('back')} disabled={!sheet || right || answered} onClick={closeSheet}>
                    <BackIcon />
                  </button>
                  <p className="votd-sheet-label">{copy('todays-word')}</p>
                  {ask ? (
                    asking && <ReadWord word={word} how={ask} autoPlay={false} retry onRetry={() => setHinting(true)} onAnswer={() => setAnswered(true)} onDone={collectWord} />
                  ) : (
                    <>
                      <div className="votd-sheet-word">
                        <span className="votd-sheet-meaning">{meaning}</span>
                        <span className="votd-sheet-hear">
                          <He className="votd-sheet-he">{word.hebrew}</He>
                          <PlayButton text={word.hebrew} label={`Say ${copy('todays-word').toLowerCase()}`} />
                        </span>
                      </div>
                      <p className="votd-sheet-ask">{copy('ask')}</p>
                      <div className="options votd-options" role="group" aria-label={copy('ask')} data-testid="votd-options">
                        {options.map((o, k) => {
                          const state = o.i === chosen && right ? 'right' : misses.has(o.i) ? 'missed' : undefined;
                          return (
                            <button key={o.i} type="button" className={`option ${state === 'right' ? 'right' : state === 'missed' ? 'dim' : ''}`} data-state={state} data-answer={o.i === chosen || undefined} disabled={!sheet || right || misses.has(o.i)} onClick={() => pick(o.i)}>
                              {o.translit} <kbd>{k + 1}</kbd>
                            </button>
                          );
                        })}
                      </div>
                      <div className="votd-sheet-feedback" aria-live="polite" data-testid="votd-feedback" data-shown={right || lastMiss !== undefined || undefined}>
                        <div>
                          {(right || lastMiss !== undefined) && (
                            <RichText
                              text={right ? copy('pick-right') : copy('pick-miss').replaceAll('{picked}', line.words[lastMiss!].item.translit).replaceAll('{english}', englishOf(lastMiss!))}
                            />
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </aside>
              </div>
            )}
            {/* Not until the verse has been heard through, or it would come in saying Stop. */}
            <button type="button" className="votd-again" data-testid="votd-again" disabled={!done || closer} aria-pressed={playing} onClick={play}>
              <SpeakerIcon />
              {copy(playing ? 'stop' : 'again')} {!playing && <kbd>S</kbd>}
            </button>
            {/* Gone once it has put the plus on the day's word, which is the way on from there, and back at the end when that came first. */}
            <button ref={nextButton} type="button" className="primary votd-next" data-testid="votd-next" disabled={!(canLight || canFinish)} onClick={canFinish ? finish : light}>
              <span className="votd-next-label">
                {copy('next')} <kbd>→</kbd>
              </span>
            </button>
          </div>
        </>
      )}

      {/* The sun: the play button, until the light it turns into has filled the page. */}
      <button ref={sunButton} type="button" className="votd-sun" data-testid="votd-play" data-filled={heardAll || undefined} disabled={!canHear || isDay} aria-label={copy(playing ? 'stop' : 'play')} aria-pressed={playing} onClick={play}>
        <span className="votd-sun-disc">
          <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
            {playing ? <rect x="5.5" y="5.5" width="13" height="13" rx="2" fill="currentColor" /> : <path d="M8 5.5v13l11-6.5z" fill="currentColor" />}
          </svg>
        </span>
        {/* Listen, then once the first play is through, Listen again. */}
        <span className="votd-sun-label" data-testid="votd-play-label" data-shown={((heard.size === 0 || (heardAll && understood.size === 0)) && !playing) || undefined}>
          {copy(heardAll ? 'play-again' : 'play')} <kbd>→</kbd>
        </span>
      </button>

      {hinted && (
        <span ref={hintBox} className="votd-hint" id="votd-hint" role="tooltip" data-testid="votd-hint">
          {copy('hint')}
        </span>
      )}

      {word && (
        <div className="votd-card" data-testid="votd-card" data-shown={card || undefined} aria-hidden={!card} role="dialog" aria-modal="true" aria-label={word.translit}>
          <div className="votd-card-scrim" onClick={finish} />
          <div className="votd-card-box">
            <p className="votd-card-label">
              <LevelPlant level={level} /> {copy(level === 'new' ? 'collected' : 'known')}
            </p>
            {/* Medium: without a verse, as it has just had one. No level: the label above has its plant. */}
            <VocabCard word={word} size="medium" quiet={!!ask && ask !== 'full'} />
            <button type="button" className="primary votd-card-go" data-testid="votd-card-go" disabled={!card} onClick={leaveCard}>
              {copy('card-go')} <kbd>→</kbd>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {ending !== 'gone' && full}
      {/* Once the screen has faded, so the streak's count ticks up in plain sight. */}
      {ending === 'gone' && <VerseComplete reference={line.ref} word={word} level={level} {...end} />}
    </>
  );
}

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
    <path d="M12 5.5v13M5.5 12h13" />
  </svg>
);

const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.5 5.5 8 12l6.5 6.5" />
  </svg>
);

/** The parts of the page the verse ends on, in the order they come in. The page keeps the ones before. */
type Step = 'streak' | 'word' | 'next';

/**
 * The page the verse ends on, in the app's own page rather than full screen.
 * On day 1, each Next adds a part under the ones there: that the
 * verse is complete and the streak it started, the word it gave them, then
 * What's next. Built up this way, the whole page is nothing new to take in the
 * day after, when it's all there.
 */
function VerseComplete({ reference, word, level, stepped, streak, streakUp, whatsNext, onWhatsNext }: VerseEnd & { reference: string; word: LearnedWord | undefined; level: Level }) {
  const [step, setStep] = useState<Step>(stepped ? 'streak' : 'next');
  /** What came in last, brought into view on a screen too short for it all. */
  const latest = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (stepped && step !== 'streak') latest.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' });
  }, [stepped, step]);
  /**
   * The way on takes the focus as each part comes in: Next, then What's next. The button pressed to get here is gone
   * by then, and Tab would carry on from where it was, past the new part. Not from something they've gone to themselves.
   */
  const wayOn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!stepped || document.activeElement !== document.body) return;
    (step === 'next' ? latest : wayOn).current?.focus({ preventScroll: true });
  }, [stepped, step]);
  const forward = () => {
    if (step === 'streak' && word) setStep('word');
    else if (step !== 'next') {
      setStep('next');
      onWhatsNext();
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Enter on something focused already presses it.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select'))) return;
      if (word && step !== 'streak' && e.key.toLowerCase() === 's') {
        e.preventDefault();
        speaker.speak(word.hebrew);
        return;
      }
      if (step === 'next') return;
      if (e.key !== 'ArrowRight' && (e.key !== 'Enter' || (e.target instanceof HTMLElement && e.target.closest('a, button')))) return;
      e.preventDefault();
      forward();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const nextButton = (
    <button
      ref={wayOn}
      type="button"
      className="primary votd-next votd-part-next"
      data-testid="votd-step-next"
      onClick={forward}
      // Enter held down (from Continue, say) doesn't press it as it takes the focus, and each Next after it.
      onKeyDown={(e) => e.repeat && e.key === 'Enter' && e.preventDefault()}
    >
      {copy('next')} <kbd>→</kbd>
    </button>
  );
  return (
    <div className="session-done end-screen votd-complete" data-testid="votd-complete" data-step={step} aria-live="polite">
      <p className="end-name">{reference}</p>
      <h2>{copy('complete')}</h2>
      <StreakUp state={streak} change={streakUp} />
      {/* Next is in with the last part, so both are brought into view. */}
      {word && step !== 'streak' && (
        <div className="done-part votd-part" data-testid="votd-collected" ref={step === 'word' ? latest : undefined}>
          <h3>{copy(level === 'new' ? 'collected-head' : 'known')}</h3>
          <WordRow word={word} testId="votd-got" />
          {step === 'word' && nextButton}
        </div>
      )}
      {step === 'streak' && nextButton}
      {step === 'next' && (
        <div className="votd-part" data-testid="votd-whats-next" ref={latest} tabIndex={-1}>
          {whatsNext({ now: true })}
        </div>
      )}
    </div>
  );
}
