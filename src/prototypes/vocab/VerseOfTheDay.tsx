// Day one's verse of the day (dayVerse.ts), the first thing a learner does
// in the app, so it doubles as its intro. Full screen, and a daybreak:
//
//   1. Night, and nothing but Start, with a word about turning the sound on.
//   2. The verse's letters come in a word at a time, with no vowels yet. Then a small sun to press: Listen.
//   3. The verse is said. Each word gets its vowels, its transliteration and its
//      English as it's heard, and the sun rises a step with each new word.
//   4. At the last word the light breaks over the whole page: day.
//   5. A beat after the verse ends: where the verse is from, Play again and Next.
//   6. Next marks the day's word in the verse with a plus to collect it, and
//      turns into Look closer, which does the same as the plus. How it's marked and what that
//      does have a few versions to compare, picked in a debug panel (collectOptions.ts).
//      As it starts, it brings the word up under the verse, with a question about it:
//      play it and pick its transliteration, from the verse's words. Meant to be
//      easy, since the transliteration is right there on the page. A wrong pick
//      says which word that was and lets them pick again.
//   7. The right pick collects the word, and its plus turns into a check: it's there to learn on the words page,
//      with its word lesson, but isn't learned or reviewed until then, and its word card (VocabCard.tsx), the
//      same card it has everywhere else, rises out of the sheet as the sheet goes
//      down, under "Word collected". The verse itself is no word lesson.
//   8. Continue puts the card away. Then the screen fades into the page under it,
//      which fills in a part at a time, with Next: "Verse of the day complete"
//      with the streak starting (the first anyone sees of it), then under it the
//      word they collected, then What's next, with the prototype's header: the
//      course's first lesson, and the day's word's own lesson.
//
// → (or Enter) does whatever the main button on screen does; S plays the verse, until Look closer.

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { speaker } from '../../audio/speaker';
import { useSpeaker } from '../../audio/useSpeaker';
import { He, PlayButton, SpeakerIcon } from '../../components/Hebrew';
import { StreakUp } from '../../components/Streak';
import { dayKey, deriveStreak } from '../../engine/streak';
import { nfc, stripPoints } from '../../engine/hebrew';
import { englishOwners, MAQAF } from '../../engine/phraseReading';
import { shuffle } from '../../engine/srs';
import { RichText } from '../../copy/Markdown';
import { protoCopy } from './copy';
import { SayPill, useTranslitShown } from './translit';
import { dayVerse, firstLesson, sayLine, type DayVerse } from './dayVerse';
import { CheckIcon, VocabCard } from './VocabCard';
import { useCollectOptions } from './collectOptions';
import { wordById, type LearnedWord } from './words';

const copy = (key: string) => protoCopy('verse', key).text.trim();

/** How it opens, in order: nothing, then the verse's letters, then the sun to play it with. */
type Opening = 'blank' | 'letters' | 'ready';

/** The verse comes in a word at a time: how long after one word the next starts (--votd-word-gap in vocab.css), and how long each takes. */
const WORD_GAP_MS = 380;
const WORD_IN_MS = 900;
/** How long the letters are alone on screen, once they're all in, before the sun comes. */
const LETTERS_REST_MS = 500;
/** The beat between the verse ending and what comes after it: where it's from, Play again and Next. */
const BEAT_MS = 900;

/** After the right pick, how long it shows as right before the word's card comes up. */
const RIGHT_MS = 800;
/** After Continue: how long the word takes to go away, then the screen to fade. */
const PUT_AWAY_MS = 500;
const FADE_MS = 700;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

interface Props {
  day: DayVerse;
  /** Start at the step that collects the word, with the verse already heard: the debug panel's Skip to the word. */
  atWord?: boolean;
  /** The right pick: collect the day's word, to learn later on the words page. */
  onCollect: () => void;
  onClose: () => void;
  /** To the learner's words. */
  onLearn: () => void;
  /** What's next has come up: time for the header that the full screen hid. */
  onWhatsNext: () => void;
}

export function VerseOfTheDay({ day, atWord = false, onCollect, onClose, onLearn, onWhatsNext }: Props) {
  useSpeaker();
  const { line, whole } = useMemo(() => dayVerse(day), [day]);
  const owners = useMemo(() => englishOwners(line), [line]);
  const word = wordById(day.word);
  const chosen = word ? line.words.findIndex((w) => nfc(w.item.word) === nfc(word.hebrew)) : -1;
  /** What the day's word means in this verse ("God"), which is shorter than all it can mean. */
  const meaning =
    line.english
      .filter((_, i) => owners[i] === chosen)
      .map((piece) => piece.text)
      .join(' ')
      // Without the verse's own punctuation around it.
      .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '') || word?.meaning;
  const translit = useTranslitShown();
  /** A word of the verse's English on its own, for saying which word a wrong pick was: "And … said" where its pieces are apart. */
  const englishOf = (i: number) =>
    line.english
      .map((piece, k) => ({ text: piece.text, k }))
      .filter(({ k }) => owners[k] === i)
      .map(({ text, k }, n, all) => (n > 0 && all[n - 1].k !== k - 1 ? '… ' : '') + text)
      .join(' ')
      .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');

  const [opening, setOpening] = useState<Opening>(atWord ? 'ready' : 'blank');
  const ready = opening === 'ready';
  /** The words heard so far: each has its vowels, transliteration and English, and raised the sun a step. */
  const [heard, setHeard] = useState<ReadonlySet<number>>(() => new Set(atWord ? line.words.keys() : []));
  /** The word being said, if any. */
  const [saying, setSaying] = useState<number | null>(null);
  /** Whether the verse has been heard through, and a beat has passed: where it's from shows, with Play again and Next. */
  const [done, setDone] = useState(atWord);
  const { mark, then } = useCollectOptions();
  /** Whether Next has marked the day's word in the verse, which turns Next into the button that collects it. */
  const [lit, setLit] = useState(atWord);
  /** Whether the day's word has been collected. */
  const [collected, setCollected] = useState(false);
  /** Whether Look closer has brought the day's word up. */
  const [sheet, setSheet] = useState(false);
  /** The question on the sheet: the verse's words to pick the day's word's transliteration from, in an order of their own. */
  const options = useMemo(() => shuffle(line.words.map((w, i) => ({ i, translit: w.item.translit })).filter((o, k, all) => all.findIndex((x) => x.translit === o.translit) === k)), [line]);
  /** The words picked that weren't it, and whether it has been picked. */
  const [misses, setMisses] = useState<ReadonlySet<number>>(() => new Set());
  const [right, setRight] = useState(false);
  const lastMiss = [...misses].at(-1);
  /** From Look closer on, it's about the word: Play again and the button itself are gone for good. */
  const closer = sheet || right;
  /** On a short window the sheet can come up past the bottom, or grow past it with its feedback: once it has (0.6s and 0.35s in vocab.css), it's scrolled into view. */
  const sheetBox = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!sheet) return;
    const timer = window.setTimeout(() => sheetBox.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' }), misses.size === 0 ? 620 : 370);
    return () => window.clearTimeout(timer);
  }, [sheet, misses]);
  /** Whether the right pick has brought up the word's card. */
  const [card, setCard] = useState(false);
  /** After the card: the card put away, then the screen fading out over the page that says it's complete, then gone. */
  const [ending, setEnding] = useState<'no' | 'put-away' | 'fading' | 'gone'>('no');
  const playing = saying !== null;
  /** Every word heard: the light has broken over the page. */
  const isDay = heard.size === line.words.length;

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
  /** Next: the day's word is picked out in the verse, with any replay stopped so it's the only one lit. */
  const light = () => {
    speaker.stop();
    setLit(true);
  };
  /** Look closer: the day's word comes up, and is said. */
  const openSheet = () => {
    setSheet(true);
    if (word) speaker.speak(word.hebrew);
  };
  /**
   * An answer to the question. The right one collects the word, a moment later.
   * Another is no miss to count: it's said, so they hear how it differs, and they pick again.
   */
  const pick = (i: number) => {
    if (!sheet || right || misses.has(i)) return;
    speaker.speak(line.words[i].item.word);
    if (i !== chosen) return void setMisses((m) => new Set(m).add(i));
    setRight(true);
    window.setTimeout(collectWord, reducedMotion() ? 200 : RIGHT_MS);
  };
  /** Collecting the word: the sheet goes down as the word's card comes up. */
  const collectWord = () => {
    speaker.stop();
    setSheet(false);
    setCollected(true);
    onCollect();
    setCard(true);
  };
  /** The plus on the day's word, and the main button with it: on to collecting it. */
  const collectIt = () => {
    if (collected || sheet || right) return;
    if (then === 'question') return openSheet();
    if (then === 'card') return collectWord();
    // Only a check where the plus was, and the word said.
    setCollected(true);
    onCollect();
    if (word) speaker.speak(word.hebrew);
  };
  /** Off the card, to the page that says the verse is complete. */
  const finish = () => {
    if (ending !== 'no') return;
    speaker.stop();
    setCard(false);
    // With no card to put away, the screen fades right away.
    setEnding(card ? 'put-away' : 'fading');
  };

  const hear = (words: number[]) => setHeard((h) => (words.every((i) => h.has(i)) ? h : new Set([...h, ...words])));
  /** The verse has got to a word: that one and all before it are heard, as one can go by between two updates. */
  const onWord = (i: number | null) => {
    setSaying(i);
    if (i !== null) hear(line.words.map((_, k) => k).slice(0, i + 1));
  };
  const play = () => {
    if (!ready || ending !== 'no') return;
    if (playing) return void speaker.stop();
    sayLine(line, whole, onWord);
  };
  /** A word on its own: said, and filled in. */
  const tap = (i: number) => {
    if (!ready) return;
    speaker.speakEach([line.words[i].item.word], (s) => setSaying(s === null ? null : i));
    hear([i]);
  };
  /** What → does: whatever the main button on screen does. */
  const forward = () => {
    if (ending !== 'no') return;
    if (opening === 'blank') setOpening('letters');
    else if (!ready) setOpening('ready');
    else if (card) finish();
    else if (sheet || right) return;
    else if (collected) finish();
    else if (lit) collectIt();
    else if (done) light();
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
      } else if (sheet && !right && /^[1-9]$/.test(e.key) && options[Number(e.key) - 1]) {
        e.preventDefault();
        pick(options[Number(e.key) - 1].i);
      } else if (e.key.toLowerCase() === 's' && !closer && !collected && ending === 'no') {
        e.preventDefault();
        play();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** What the main button says: Next, then what collecting the word starts with, then Continue if it's done right there. */
  const nextLabel = collected ? 'card-go' : !lit ? 'next' : then === 'question' ? 'look-closer' : 'collect';
  /** The plus that collects the day's word, once Next has marked it, and the check it turns into. */
  const plus =
    lit && mark !== 'highlight' ? (
      <button
        type="button"
        className={`votd-plus ${mark}`}
        data-testid="votd-plus"
        data-collected={collected || undefined}
        aria-label={copy(collected ? 'collected' : 'collect')}
        disabled={collected || closer}
        onClick={collectIt}
      >
        <span className="votd-plus-icon" key={collected ? 'check' : 'plus'}>
          {collected ? <CheckIcon /> : <PlusIcon />}
        </span>
        {mark === 'under' && <span aria-hidden="true">{copy(collected ? 'plus-collected' : 'plus-collect')}</span>}
      </button>
    ) : null;

  const full = (
    <div
      className="votd"
      data-testid="votd"
      data-leaving={ending === 'fading' || undefined}
      data-opening={opening}
      data-time={isDay ? 'day' : 'night'}
      data-at-word={atWord || undefined}
      // How far the sun has risen, from 0 to 1.
      style={{ '--votd-rise': heard.size / line.words.length } as CSSProperties}
    >
      <div className="votd-light" aria-hidden="true" />
      <button type="button" className="votd-close votd-ink" aria-label="Close" title="Close (Esc)" onClick={onClose}>
        ×
      </button>
      {opening === 'blank' && (
        <div className="votd-start">
          <p className="votd-sound">{copy('sound')}</p>
          <button type="button" className="votd-start-button" data-testid="votd-start" onClick={forward}>
            {copy('start')} <kbd>→</kbd>
          </button>
        </div>
      )}

      {opening !== 'blank' && (
        <>
          <p className="votd-day votd-ink">{copy('day')}</p>
          <div className="votd-stage">
            <p className="votd-ref votd-ink" data-testid="votd-ref" data-shown={done || undefined}>
              {line.ref}
            </p>
            <ol className="votd-line votd-ink" dir="rtl" data-testid="votd-line" data-mark={mark}>
              {line.words.map((w, i) => {
                const written = w.item.word + (w.joined ? MAQAF : '');
                const state = saying === i ? 'saying' : lit && mark === 'highlight' && i === chosen ? 'chosen' : undefined;
                const isHeard = heard.has(i);
                return (
                  <li key={i} className="votd-word" data-state={state} data-heard={isHeard || undefined} data-chosen={i === chosen || undefined} style={{ '--votd-i': i } as CSSProperties}>
                    <span className="votd-spot">
                      <button type="button" className="votd-tap" onClick={() => tap(i)} tabIndex={ready ? 0 : -1} aria-label={isHeard ? written : stripPoints(written)}>
                        {/* The letters, then the same word with its vowels over them, so the vowels seem to fade in on their own. */}
                        <He className="votd-he">
                          <span className="votd-letters">{stripPoints(written)}</span>
                          <span className="votd-pointed" data-shown={isHeard || undefined} aria-hidden="true">
                            {written}
                          </span>
                        </He>
                      </button>
                      {mark === 'corner' && i === chosen && plus}
                    </span>
                    {(translit || mark === 'beside') && (
                      <span className="votd-reads" dir="ltr">
                        {translit && (
                          <span className="votd-translit votd-reveal" lang="en" data-testid="votd-translit" data-shown={isHeard || undefined}>
                            {w.item.translit}
                          </span>
                        )}
                        {mark === 'beside' && i === chosen && plus}
                      </span>
                    )}
                    {mark === 'under' && i === chosen && plus}
                  </li>
                );
              })}
            </ol>
            {/* The English, in its own order, each piece fading in with the word it translates. */}
            <p className="votd-en votd-ink" lang="en" data-testid="votd-en">
              {line.english.map((piece, i) => {
                const state = saying !== null && owners[i] === saying ? 'saying' : lit && mark === 'highlight' && owners[i] === chosen ? 'chosen' : undefined;
                return (
                  <Fragment key={i}>
                    {i > 0 && ' '}
                    <span className="votd-reveal" data-state={state} data-shown={heard.has(owners[i]) || undefined}>
                      {piece.text}
                    </span>
                  </Fragment>
                );
              })}
            </p>
            {/* Right under the verse on a computer, and up from the bottom of a phone, wherever this is. */}
            {word && (
              <div className="votd-sheet-spot">
                <aside ref={sheetBox} className="votd-sheet" data-testid="votd-word" data-shown={sheet || undefined} aria-hidden={!sheet}>
                  <p className="votd-sheet-label">{copy('todays-word')}</p>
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
                </aside>
              </div>
            )}
            {/* Not until the verse has been heard through, or it would come in saying Stop. */}
            <button type="button" className="votd-again" data-testid="votd-again" disabled={!done || closer || collected} aria-pressed={playing} onClick={play}>
              <SpeakerIcon />
              {copy(playing ? 'stop' : 'again')} {!playing && <kbd>S</kbd>}
            </button>
            {/* Gone once it has brought the day's word up: the question about it is the next thing then. */}
            <button type="button" className="primary votd-next" data-testid="votd-next" disabled={!done || closer || card} onClick={collected ? finish : lit ? collectIt : light}>
              {/* Its own key, so the new words fade in. */}
              <span className="votd-next-label" key={nextLabel}>
                {copy(nextLabel)} <kbd>→</kbd>
              </span>
            </button>
          </div>
        </>
      )}

      {/* The sun: the play button, until the light it turns into has filled the page. */}
      <button type="button" className="votd-sun" data-testid="votd-play" disabled={!ready || isDay} aria-label={copy(playing ? 'stop' : 'play')} aria-pressed={playing} onClick={play}>
        <span className="votd-sun-disc">
          <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
            {playing ? <rect x="5.5" y="5.5" width="13" height="13" rx="2" fill="currentColor" /> : <path d="M8 5.5v13l11-6.5z" fill="currentColor" />}
          </svg>
        </span>
        <span className="votd-sun-label" data-shown={(heard.size === 0 && !playing) || undefined}>
          {copy('play')} <kbd>→</kbd>
        </span>
      </button>

      {word && (
        <div className="votd-card" data-testid="votd-card" data-shown={card || undefined} aria-hidden={!card} role="dialog" aria-modal="true" aria-label={word.translit}>
          <div className="votd-card-scrim" onClick={finish} />
          <div className="votd-card-box">
            <p className="votd-card-label">{copy('collected')}</p>
            {/* Medium: without a verse, as it has just had one. No level: it's only just collected, so there's nothing to say about how well it's known. */}
            <VocabCard word={word} size="medium" />
            <button type="button" className="primary votd-card-go" data-testid="votd-card-go" disabled={!card} onClick={finish}>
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
      {ending === 'gone' && <VerseComplete reference={line.ref} word={word} onLearn={onLearn} onWhatsNext={onWhatsNext} />}
    </>
  );
}

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
    <path d="M12 5.5v13M5.5 12h13" />
  </svg>
);

/** The word the verse gave them: a card as wide as the streak's above it, with what the word means and a way to hear it. */
function CollectedWord({ word }: { word: LearnedWord }) {
  const facts = word.facts.join(' · ');
  return (
    <div className="votd-got" data-testid="votd-got">
      <He className="votd-got-he">{word.hebrew}</He>
      <div className="votd-got-means">
        <p className="vocab-card-meaning">{word.meaning}</p>
        <p className="vocab-card-facts">{facts[0].toUpperCase() + facts.slice(1)}</p>
      </div>
      <SayPill word={word} />
    </div>
  );
}

/** The parts of the page the verse ends on, in the order they come in. The page keeps the ones before. */
type Step = 'streak' | 'word' | 'next';

/**
 * The page the verse ends on, in the prototype's own page rather than full
 * screen. Each Next adds a part under the ones there: that the verse is complete
 * and the streak it started, the word it gave them, then What's next. Built up
 * this way on day one, the whole page is nothing new to take in the day after.
 */
function VerseComplete({ reference, word, onLearn, onWhatsNext }: { reference: string; word: LearnedWord | undefined; onLearn: () => void; onWhatsNext: () => void }) {
  const translit = useTranslitShown();
  // The streak as one finished session today would start it. Nothing is saved: this shows what day one would.
  const [streak] = useState(() => {
    const today = dayKey(Date.now());
    return { before: deriveStreak({}, today), after: deriveStreak({ [today]: { lessons: 1, rounds: 0 } }, today) };
  });
  const { lesson, section } = useMemo(firstLesson, []);
  const [step, setStep] = useState<Step>('streak');
  /** What came in last, brought into view on a screen too short for it all. */
  const latest = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (step !== 'streak') latest.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' });
  }, [step]);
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
  const toLesson = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onLearn();
  };
  const nextButton = (
    <button type="button" className="primary votd-next votd-part-next" data-testid="votd-step-next" onClick={forward}>
      {copy('next')} <kbd>→</kbd>
    </button>
  );
  return (
    <div className="session-done votd-complete" data-testid="votd-complete" data-step={step} aria-live="polite">
      <p className="round-lesson">{reference}</p>
      <h2>{copy('complete')}</h2>
      <StreakUp state={streak.after} change={{ event: 'first', before: streak.before }} />
      {/* Next is in with the last part, so both are brought into view. */}
      {word && step !== 'streak' && (
        <div className="votd-part" data-testid="votd-collected" ref={step === 'word' ? latest : undefined}>
          <h3>{copy('collected-head')}</h3>
          <CollectedWord word={word} />
          {step === 'word' && nextButton}
        </div>
      )}
      {step === 'streak' && nextButton}
      {step === 'next' && (
        <div className="votd-part" data-testid="votd-whats-next" ref={latest}>
          <h3>{copy('whats-next')}</h3>
          <div className="home-cards">
            <a className="home-card" href={`/lessons/${lesson.id}`} data-testid="votd-first-lesson">
              <span className="home-card-label">{copy('lesson-label')}</span>
              {section && (
                <span className="home-card-where">
                  {section.title} · Lesson {lesson.number}
                </span>
              )}
              <span className="home-card-title">{lesson.title}</span>
              <span className="home-card-go">{copy('lesson-go')} →</span>
            </a>
            {word && (
              <a className="home-card" href={`/vocab/${word.id}`} onClick={toLesson} data-testid="votd-learn">
                <span className="home-card-label">{copy('word-label')}</span>
                <span className="home-card-title">
                  <He>{word.hebrew}</He> {translit && <span className="vocab-lesson-card-translit">{word.translit}</span>}
                </span>
                <span className="home-card-status">{copy('word-status')}</span>
                <span className="home-card-go">{copy('word-go')} →</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
