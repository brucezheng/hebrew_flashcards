// Reading Practice: Genesis 1: read a verse a few words in a row, every mark shown
// (src/engine/phraseReading.ts).
//
// It's laid out for reading on, not for stopping at each word. One box stays
// where it is, and a mark (a tint) moves along the line: type how the marked
// word reads, press Space, and the mark is on the next one. There's no going
// back to it: each word is said as it goes in, so how it reads has been heard.
// Its English fills in underneath, in the order English says it, each piece
// keeping its place until its word is typed.
//
// The line is one row, at a size that's easy to read. Where that's wider than
// the screen (a phone, mostly), the line moves instead: the marked word is in
// the middle, the next one coming in from the left, and a drag looks ahead or
// back without changing which word the box is for (useLine).
//
// Nothing is checked until the last word, and only when asked: Space doesn't
// take the last word, Check (or Enter) does. Then every word shows how it
// reads, and the sheet (FeedbackSheet) has the way on.
//
// The first time, a guide opens over it before the box has the cursor
// (PhraseGuide). The ? opens it again. The ••• beside it has what can be
// changed: the sound, and whether there's a Next word button (a phone has
// Space under the thumb and little room, so it starts without one).
// Tapping a word, or a piece of the English, lights up the two together. A
// word that was missed has a small magnifying glass: tapping it puts the same
// letter-by-letter look that Sight Reading gives in the sheet, with what was
// typed over how it reads, and the word itself stays in sight above it.
//
// Once the rest of the verse is read, each missed word comes back on its own,
// asked just as Full Sight Reading does (WordQuestion).
//
// After a verse's last phrase comes the verse itself: all of it, its English,
// and a speaker button that says it, each word lit as it's said.

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { speaker } from '../audio/speaker';
import { useSpeaker } from '../audio/useSpeaker';
import { sayVerse } from '../audio/verseTimes';
import { isWordAutoPlayOn, setWordAutoPlay } from '../audio/wordAutoPlay';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { HET, HET_SHORTCUT, hasHetShortcut, turnOffHetTip, typeHetShortcut } from '../engine/hetShortcut';
import { lineFit, MIN_SCALE, panTo } from '../engine/fitLine';
import { isPhraseGuideSeen, markPhraseGuideSeen, nextButtonChoice, setNextButtonChoice } from '../engine/phraseOptions';
import { progressThrough, type LessonItem } from '../engine/lessons';
import {
  answerPhrase,
  checkPhrase,
  englishOf,
  englishOwners,
  partOf,
  isPhraseRoundOver,
  isRightOnLine,
  MAQAF,
  roundPlace,
  takeWords,
  type Phrase,
  type PhrasePractice,
  type PhraseWord,
  type RoundPlace,
} from '../engine/phraseReading';
import { isDivineNameSpelledOut, isLettersOnly } from '../engine/pointedWords';
import { specialCharacters, type Reading, type WordItem, type WordLetter } from '../engine/words';
import { He, PlayButton, SpeakerIcon } from './Hebrew';
import { LessonFooter } from './LessonProgress';
import { FeedbackSheet, Question, QuestionRun } from './Question';
import { isTabbedButton, isTypingTarget } from './keys';
import { WordQuestion } from './SyllableReading';
import { feedbackHead } from './TranslitAnswer';
import { useInPage } from './usePinned';
import { DivineNameSlip, SlipNote, wordFeedback } from './WordPractice';

/** The pause between two words said in a row, as a verse is: shorter than between words said on their own. */
const WORD_GAP_MS = 150;

interface Props {
  /** The round's lines, as it starts. Read once. */
  start: () => PhrasePractice;
  /** Every word the practice can ask, for the buttons beside the box. */
  words: WordItem[];
  /** Every letter taught so far, for spotting a look-alike in a missed word. */
  known: LessonItem[];
  lookAlikes: string[][];
  onFinish: (reading: Reading) => void;
  onExit: () => void;
  /** Where the round has got to, each time that changes: the Bible reader shows it in the passage too. */
  onPlace?: (place: RoundPlace) => void;
  /** Which word of the checked verse is being said as it plays, then null: lit in the passage too. */
  onSaying?: (word: number | null) => void;
  /** After the bar's count (RunProgress). */
  end?: ReactNode;
}

export function PhraseReadingSession({ start, words: bank, known: knownItems, lookAlikes, onFinish, onExit, onPlace, onSaying, end }: Props) {
  const [practice, setPractice] = useState(start);
  /** How each word so far was typed, in order. */
  const [typed, setTyped] = useState<string[]>([]);
  /** What's in the box: the marked word, as far as it's typed. */
  const [box, setBox] = useState('');
  /** Why what was typed wasn't taken (the task misread, not the Hebrew): shown under the box. */
  const [note, setNote] = useState<ReactNode | null>(null);
  /**
   * Every word is typed, and the whole verse is shown, checked. Not straight away: the last word fills in under the
   * line like any other first, with its English, and the way on from there shows the verse.
   */
  const [shown, setShown] = useState(false);
  /** Once the verse is shown: the word that's lit, with its English. */
  const [lit, setLit] = useState<number | null>(null);
  /** How it works, over the page: 'first' the time it opens by itself, before the first line, and 'again' from the ?. */
  const [guide, setGuide] = useState<'first' | 'again' | null>(() => (isPhraseGuideSeen() ? null : 'first'));
  /** What can be changed, in a popup under the •••. */
  const [menu, setMenu] = useState(false);
  const [sound, setSound] = useState(isWordAutoPlayOn);
  /** Whether there's a Next word button: as chosen, or until then, only where the screen has room for one. */
  const [nextChoice, setNextChoice] = useState(nextButtonChoice);
  const roomy = useInPage();
  const showNext = nextChoice ?? roomy;
  /** The word of the verse being said, as it plays. */
  const [saying, setSaying] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const line = useRef<HTMLOListElement>(null);
  /** The line and its English, once they're on the page: what the sheet keeps in sight. */
  const [asked, setAsked] = useState<HTMLElement | null>(null);
  const menuBox = useRef<HTMLDivElement>(null);
  /** Where to put the cursor once a typed special character has rendered. */
  const cursor = useRef<number | null>(null);
  /** A keyboard is putting a word together (as some do, letter by letter): what's in the box isn't typed yet. */
  const composing = useRef(false);
  /**
   * Words typed after one that was sent back (pasted or typed together): kept aside while it's fixed, so a key
   * press in the box doesn't take them, and taken after it once it's done.
   */
  const held = useRef<{ words: string[]; rest: string }>({ words: [], rest: '' });
  /** When the line appeared, and how long it took to type its last word: the time spent reading it. */
  const shownAt = useRef(performance.now());
  const [readMs, setReadMs] = useState(0);
  useSpeaker();

  const specials = useMemo(() => specialCharacters(bank), [bank]);
  const known = useMemo(() => knownItems.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also })), [knownItems]);
  const phrase = practice.phrases[practice.answered];
  /** A missed word back on its own: asked as Full Sight Reading does. */
  const redo = phrase.level === 'word' ? phrase.words[0].item : null;
  const owners = useMemo(() => englishOwners(phrase), [phrase]);
  /** Every word is typed: nothing more to type. */
  const full = typed.length >= phrase.words.length;
  /** And the whole verse is shown, each word right or not. */
  const done = full && shown;
  /** The part of the verse (its phrase) the box is in: what the screen shows at a time, where there's room for one. */
  const part = phrase.parts[partOf(phrase, Math.min(typed.length, phrase.words.length - 1))];
  /** And the part whose English shows: the one the word last typed is in, so a phrase's English is whole before the next one's starts. */
  const told = phrase.parts[partOf(phrase, Math.max(0, typed.length - 1))];
  const toldOwners = useMemo(() => englishOwners(told.phrase), [told]);
  const right = useMemo(() => (done ? checkPhrase(phrase, typed) : []), [done, phrase, typed]);

  // A new line: the clock starts, and the cursor is in the box. Straight away, so a phone keeps its keyboard up.
  // Not under the guide: it's read first, and its button puts the cursor there.
  useLayoutEffect(() => {
    shownAt.current = performance.now();
    if (!guide) input.current?.focus();
  }, [practice.answered]);

  /** The word the line shows in the middle when it's wider than the screen: the one to type, then the first one missed. */
  const missedAt = right.indexOf(false);
  const at = done ? (missedAt === -1 ? phrase.words.length - 1 : missedAt) : Math.min(typed.length, phrase.words.length - 1);
  const { pans, wraps, away, back } = useLine(line, redo ? null : phrase, typed, at, done, [part.at, part.at + part.phrase.words.length - 1]);

  // Before it's drawn, so the two never show different words.
  const place = useMemo(() => roundPlace(practice, typed.length, shown), [practice, typed.length, shown]);
  useLayoutEffect(() => onPlace?.(place), [place]);
  useLayoutEffect(() => onSaying?.(saying), [saying]);

  // Straight after rendering, before the next key press: back into the box, just after the character.
  useLayoutEffect(() => {
    const el = input.current;
    if (!el || cursor.current === null) return;
    el.focus();
    el.setSelectionRange(cursor.current, cursor.current);
    cursor.current = null;
  }, [box]);

  // The popup closes on Escape (which then doesn't leave the practice) and on a tap anywhere else.
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // caught on the way down, before Esc = leave
      e.preventDefault();
      setMenu(false);
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      // The ••• itself opens and closes it.
      if (menuBox.current?.contains(target) || target?.closest('[data-testid="phrase-options-toggle"]')) return;
      setMenu(false);
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [menu]);

  // Leaving stops whatever is being said.
  useEffect(() => () => void speaker.stop(), []);

  /**
   * Say some of `words` (those at `indices` that can be played), one after another. Unlit: they're the words just
   * typed, a word or two at a time, so which one is being said is plain (the verse's own page lights its words).
   */
  const sayOf = (words: PhraseWord[], indices: number[]) => {
    const playable = indices.map((i) => words[i].item.word).filter((text) => speaker.canPlay(text));
    if (playable.length === 0) return;
    speaker.speakEach(playable, () => {}, WORD_GAP_MS);
  };
  /** The verse, once it's checked, start to end, each word lit as it's said (sayVerse). A second press while it plays stops it. */
  const playVerse = () => {
    if (!done || redo) return;
    if (saying !== null) return void speaker.stop();
    sayVerse(phrase, setSaying);
  };
  const toggleSound = () => {
    if (sound) speaker.stop();
    setWordAutoPlay(!sound);
    setSound(!sound);
  };

  /**
   * Take what's typed: `words` are finished (a space came after each), `rest`
   * is still being typed (takeWords). Each finished word goes under the next
   * word of the line, until one is sent back or the line is full, and is said:
   * right here, in the key press, as some browsers only play sound from one.
   * The line's last word is only taken with `check`, and shows how the line reads.
   */
  const take = (words: string[], rest: string, check = false) => {
    const got = takeWords(phrase, typed, words, rest, { check, slips: (item, word) => phraseSlip(item, word) !== null });
    if (got.sentBack !== null) {
      // Back in the box on its own; whatever came after it waits until it's fixed.
      held.current = { words: words.slice(got.sentBack + 1), rest };
      setNote(phraseSlip(phrase.words[got.typed.length].item, got.box));
    } else {
      // A space after the last word: it's still in the box, and what to press is said.
      setNote(got.waits ? <SlipNote copy="phrases.last-word" testId="phrase-last-word" /> : null);
    }
    setTyped(got.typed);
    setBox(got.box);
    if (got.typed.length >= phrase.words.length && !full) setReadMs(performance.now() - shownAt.current);
    if (sound) sayOf(phrase.words, got.taken);
  };

  const onType = (value: string) => {
    let text = value;
    if (hasHetShortcut(text)) {
      // x types ẖ. The same length, so the cursor stays where it was.
      cursor.current = input.current?.selectionStart ?? text.length;
      turnOffHetTip(); // they know the shortcut
      text = typeHetShortcut(text);
    }
    setNote(null); // it was about what was typed before
    setMenu(false); // reading on: the popup is over the line
    // A space ends a word. More than one at once (pasted, or dictated) is each taken in turn.
    if (!/\s/.test(text)) return setBox(text);
    const parts = text.split(/\s+/);
    cursor.current = null;
    // A sent-back word is done: the words held back after it go in after it.
    const { words: after, rest } = held.current;
    held.current = { words: [], rest: '' };
    take([...parts.slice(0, -1).filter(Boolean), ...after], rest || parts[parts.length - 1]);
  };

  /** Type a character at the cursor, as if from the keyboard. */
  const insert = (char: string) => {
    const el = input.current;
    if (!el || full) return;
    const at = el.selectionStart ?? box.length;
    const end = el.selectionEnd ?? box.length;
    cursor.current = at + char.length;
    setBox(box.slice(0, at) + char + box.slice(end));
    setNote(null);
  };

  /** On to the next line, or the end of the round. */
  const advance = (after: PhrasePractice) => {
    speaker.stop();
    held.current = { words: [], rest: '' };
    if (isPhraseRoundOver(after)) return onFinish(after.reading);
    setPractice(after);
    setSound(isWordAutoPlayOn()); // a missed word's sheet can turn it on or off too
    setTyped([]);
    setShown(false);
    setBox('');
    setNote(null);
    setLit(null);
    setSaying(null);
  };

  /** Past the current line, with which of its words were read right. */
  const answered = (right: boolean[]) => advance(answerPhrase(practice, right, readMs));

  /** On a phone a missed word's sheet covers the verse, so its button closes it; where the sheet is in the page, under the verse, it goes on as ever. */
  const closes = !roomy && lit !== null && !right[lit];
  /**
   * The way on, and Enter. With the last word just typed, it shows the whole verse. From there a missed word being
   * looked at on a phone is closed, back to the verse; otherwise it's on to the next.
   */
  const proceed = () => {
    if (!full) return;
    if (!shown) {
      setMenu(false);
      return setShown(true);
    }
    if (closes) return setLit(null);
    answered(right);
  };

  /** Enter, or the button: the word in the box is taken, and on the last word the line is checked. */
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const words = box.trim().split(/\s+/).filter(Boolean);
    if (words.length > 0) take(words, '', true);
  };

  // Once the verse is typed: Enter goes on and M turns the sound on or off. Once it's shown whole, S says it. Esc leaves, as in the box.
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (isTypingTarget(e.target) && !(e.target as HTMLInputElement).readOnly) return;
      const key = e.key.toLowerCase();
      if (key === 'escape') return onExit();
      if (key === 'enter') {
        if (isTabbedButton(e.target)) return;
        e.preventDefault();
        return proceed();
      }
      if (key !== 'm' && !(key === 's' && done)) return;
      e.preventDefault();
      if (key === 'm') toggleSound();
      else playVerse();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Keep focus (and the cursor) in the box.
  const keepFocus = (e: { preventDefault: () => void }) => e.preventDefault();
  /**
   * The guide is closed (and its dialog with it, so the cursor can go where it's sent). The first time, and from its
   * own button, reading goes on: the cursor is in the box, which on a phone brings the keyboard up. Closed any other
   * way (×, Esc), the cursor is back where it was before the ? was pressed, which the browser sees to.
   */
  const closeGuide = (toBox: boolean) => {
    const first = guide === 'first';
    markPhraseGuideSeen();
    setGuide(null);
    if (!first && !toBox) return;
    // Nothing of the line was read under the guide: its clock starts now.
    if (first && typed.length === 0) shownAt.current = performance.now();
    input.current?.focus();
  };
  const toggleNext = () => {
    setNextButtonChoice(!showNext);
    setNextChoice(!showNext);
  };
  const light = (word: number) => setLit(lit === word ? null : word);
  /** Whether a piece of the checked verse's English is lit: with the word being said as the verse plays, or with the word that's lit. */
  const litPiece = (i: number) => (saying !== null ? phrase.english[i].word === saying : lit === owners[i]);
  /** The word the box is for is the line's last: its button checks. */
  const last = typed.length === phrase.words.length - 1;
  const hearVerse = ui('phrases.verse-play').text.trim();
  /** Which verse it's from: "Genesis 1:3". */
  const verseRef = phrase.ref;
  const options = ui('phrases.options').text.trim();
  /** Where the box is in the line: "Word 2 of 3". How far along, not how it's going. */
  const wordOf = ui('phrases.word-of')
    .text.trim()
    .replace('{n}', String(Math.min(typed.length + 1, phrase.words.length)))
    .replace('{total}', String(phrase.words.length));

  return (
    <QuestionRun label={verseRef} className="phrase-session" progress={progressThrough(practice.answered, practice.phrases.length - practice.answered)} end={end}>
      {/* Under the bar: which verse it is, and beside it what the reader can change or look up. */}
      <div className="phrase-top">
        <PhraseRef verse={verseRef} />
        {/* Not on a missed word on its own: its sheet has its own Auto-play button, as in Full Sight Reading. */}
        {!redo && (
          <span className="phrase-tools">
            <button
              type="button"
              className={`phrase-tool ${menu ? 'on' : ''}`}
              data-testid="phrase-options-toggle"
              aria-expanded={menu}
              aria-controls="phrase-options"
              aria-label={options}
              title={options}
              onMouseDown={keepFocus}
              onClick={() => setMenu(!menu)}
            >
              <DotsIcon />
            </button>
            <button
              type="button"
              className="phrase-tool"
              data-testid="phrase-help-toggle"
              aria-haspopup="dialog"
              aria-label="How this works"
              title="How this works"
              onMouseDown={keepFocus}
              onClick={() => {
                setMenu(false);
                setGuide('again');
              }}
            >
              ?
            </button>
            {/* A popup under the •••, over the line, so nothing moves. The cursor stays in the box. */}
            {menu && (
              <div ref={menuBox} className="phrase-menu" id="phrase-options" data-testid="phrase-options" role="group" aria-label={options}>
                <button type="button" role="switch" aria-checked={sound} className="phrase-option" data-testid="word-auto-play" onMouseDown={keepFocus} onClick={toggleSound}>
                  <span className="phrase-option-name">
                    {ui('phrases.option-sound').text.trim()} <kbd>M</kbd>
                  </span>
                  <span className="phrase-switch" aria-hidden="true" />
                </button>
                <button type="button" role="switch" aria-checked={showNext} className="phrase-option" data-testid="phrase-next-option" onMouseDown={keepFocus} onClick={toggleNext}>
                  <span className="phrase-option-name">{ui('phrases.option-next').text.trim()}</span>
                  <span className="phrase-switch" aria-hidden="true" />
                </button>
              </div>
            )}
          </span>
        )}
      </div>
      {guide && !redo && <PhraseGuide first={guide === 'first'} onClose={closeGuide} />}
      {redo ? (
        <div className="phrase-redo">
          <WordQuestion key={practice.answered} item={redo} words={bank} known={known} lookAlikes={lookAlikes} full alsoRight={isRightOnLine} onDone={(right) => answered([right])} onExit={onExit} />
        </div>
      ) : (
        <Question
          prompt={
            // Where the box is in the line, which a line wider than the screen doesn't show. Once it's typed: what a tap does.
            <p className="phrase-place" data-testid="phrase-place">
              <span role="status">{done ? ui('phrases.tap-word').text.trim() : wordOf}</span>
              {/* The line was dragged away from the word the box is for: the way back to it. */}
              {away && !full && (
                <button type="button" className="link phrase-back" data-testid="phrase-back" onMouseDown={keepFocus} onClick={back}>
                  {ui('phrases.back-to-word').text.trim()}
                </button>
              )}
            </p>
          }
          className="phrase-question"
          data-answer={phrase.words.map((w) => w.item.translit).join(' ')}
          data-done={done || undefined}
        >
          <div ref={setAsked} className="phrase-asked">
            {/* A press on the line (to drag it) leaves the cursor in the box. */}
            <ol ref={line} className={`phrase-line ${pans ? 'pans' : ''} ${wraps ? 'wraps' : ''} ${full && !done ? 'typed' : ''}`} dir="rtl" data-testid="phrase-line" data-pans={pans || undefined} onMouseDown={keepFocus}>
              {phrase.words.map((w, i) => {
                const english = englishOf(phrase, i);
                const state = done ? (right[i] ? 'right' : 'missed') : i === typed.length ? 'current' : i < typed.length ? 'typed' : 'ahead';
                const inside = (
                  <>
                    <He className="phrase-he">
                      {w.item.word}
                      {w.joined && MAQAF}
                    </He>
                    {/* How it reads: as typed, until the line is checked. Then a missed word shows how it does read. */}
                    <span className="phrase-reading" dir="ltr" lang="en" data-testid="phrase-reading">
                      {done && !right[i] ? w.item.translit : (typed[i] ?? '')}
                      {done && !right[i] && <GlassIcon />}
                    </span>
                  </>
                );
                // In the phrase the box is in.
                const near = !done && i >= part.at && i < part.at + part.phrase.words.length;
                return (
                  <li key={i} className={`phrase-word ${state} ${near ? 'near' : ''} ${(saying ?? lit) === i ? 'lit' : ''}`} data-testid="phrase-word" data-state={state} aria-current={state === 'current' || undefined}>
                    {done ? (
                      <button
                        type="button"
                        className="phrase-word-tap"
                        aria-pressed={lit === i}
                        aria-label={`${w.item.word}: ${w.item.translit}${english ? `, ${english}` : ''}${right[i] ? '' : '. Look closer'}`}
                        // Doesn't take focus, so Enter still continues.
                        onMouseDown={keepFocus}
                        onClick={() => light(i)}
                      >
                        {inside}
                      </button>
                    ) : (
                      <span className="phrase-word-tap">{inside}</span>
                    )}
                  </li>
                );
              })}
            </ol>
            {/* The English, in the order English says it. While the verse is typed it's a phrase at a time (the one the word last typed is in): a piece is
                there from the start, unseen, so the line doesn't shift as it fills in. Checked, it's the whole verse. It's one colour whatever was typed:
                it's the translation, not a mark. */}
            {done ? (
              <p className="phrase-english" lang="en" data-testid="phrase-english">
                {phrase.english.map((piece, i) => {
                  const owner = owners[i];
                  const on = litPiece(i);
                  // Pieces lit side by side are one tinted stretch, the space between them too, not a box each.
                  const [joinsBefore, joinsAfter] = [on && i > 0 && litPiece(i - 1), on && i < phrase.english.length - 1 && litPiece(i + 1)];
                  return (
                    <Fragment key={i}>
                      {i > 0 && (joinsBefore ? <span className="phrase-gap"> </span> : ' ')}
                      <button
                        type="button"
                        className={`phrase-piece shown ${piece.word === null ? 'supplied' : ''} ${on ? 'lit' : ''} ${joinsBefore ? 'joins-before' : ''} ${joinsAfter ? 'joins-after' : ''}`}
                        aria-pressed={lit === owner}
                        onMouseDown={keepFocus}
                        onClick={() => light(owner)}
                      >
                        {piece.text}
                      </button>
                    </Fragment>
                  );
                })}
              </p>
            ) : (
              <p key={told.at} className="phrase-english typing" lang="en" data-testid="phrase-english">
                {told.phrase.english.map((piece, i) => {
                  const shown = told.at + toldOwners[i] < typed.length;
                  return (
                    <Fragment key={i}>
                      {i > 0 && ' '}
                      <span className={`phrase-piece ${shown ? 'shown' : ''} ${piece.word === null ? 'supplied' : ''}`} aria-hidden={!shown || undefined}>
                        {piece.text}
                      </span>
                    </Fragment>
                  );
                })}
              </p>
            )}
            {/* Checked: the whole verse, to hear. A pill with its words: the round speaker button (PlayButton) is a word's. S plays it too. */}
            {done && (
              <div className="phrase-verse-sound">
                <button
                  type="button"
                  className="play-verse"
                  data-testid="phrase-verse-play"
                  aria-pressed={saying !== null}
                  disabled={!phrase.words.some((w) => speaker.canPlay(w.item.word))}
                  onMouseDown={keepFocus}
                  onClick={playVerse}
                >
                  <SpeakerIcon />
                  {hearVerse} <kbd>S</kbd>
                </button>
              </div>
            )}
          </div>
          {/* The way on, once there's nothing more to type. The last word is under the line like the rest: it shows the whole verse. From the whole
              verse, it goes on. On a phone it's a button at the foot of the screen, as a lesson's is: a sheet comes up only for a missed word that's
              tapped, since that's when there's something to say. On a wider screen it's in the page, where the box was, until the verse is shown
              (then it's the sheet's, in the page too). */}
          {full && !roomy && !closes && (
            <LessonFooter>
              <button type="button" className="primary" data-testid={done ? 'continue' : 'phrase-continue'} onClick={proceed}>
                Continue <kbd>Enter</kbd>
              </button>
            </LessonFooter>
          )}
          {full && !done && roomy && (
            <div className="phrase-form on">
              <button type="button" className="primary wide" data-testid="phrase-continue" onClick={proceed}>
                Continue <kbd>Enter</kbd>
              </button>
            </div>
          )}
          {!full && (
            <form className="phrase-form" onSubmit={submit}>
              <div className="word-entry">
                <input
                  ref={input}
                  className="word-input"
                  data-testid="word-input"
                  type="text"
                  dir="ltr"
                  lang="en"
                  value={box}
                  // While a keyboard is still putting a word together, what's in the box isn't typed yet: it's read once it is.
                  onChange={(e) => (composing.current ? setBox(e.target.value) : onType(e.target.value))}
                  onCompositionStart={() => (composing.current = true)}
                  onCompositionEnd={(e) => {
                    composing.current = false;
                    onType(e.currentTarget.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') onExit();
                  }}
                  aria-label={`How ${phrase.words[typed.length].item.word} reads`}
                  placeholder={ui('phrases.box').text.trim()}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  // A phone's own Enter key says what it does: on, or (the last word) done.
                  enterKeyHint={last ? 'done' : 'next'}
                />
                {specials.length > 0 && (
                  <div className="special-keys" role="group" aria-label="Special characters">
                    {specials.map(({ char }) => (
                      <button
                        key={char}
                        type="button"
                        className="special-key"
                        aria-label={`Type ${char}`}
                        title={char === HET ? `Type ${char} (or press ${HET_SHORTCUT})` : undefined}
                        onMouseDown={keepFocus}
                        onClick={() => insert(char)}
                      >
                        <span className="special-char">{char}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {/* Under the box, the button every practice has. While a word is being typed it takes the word, as Space does; with nothing typed it
                  waits, dimmed, without taking the cursor out of the box. On the last word it's Check, which is always there: Space doesn't check
                  a line. Before that it's Next word, where there's room or it's been asked for (showNext). */}
              {(last || showNext) && (
                <button type="submit" className="primary wide" data-testid="phrase-next" aria-disabled={!box.trim() || undefined} onMouseDown={keepFocus}>
                  {last ? (
                    <>
                      Check <kbd>Enter</kbd>
                    </>
                  ) : (
                    <>
                      {ui('phrases.next').text.trim()} <kbd>Space</kbd>
                    </>
                  )}
                </button>
              )}
            </form>
          )}
          {note && !full && (
            <div className="feedback hint" data-testid="answer-note" role="status">
              {note}
            </div>
          )}
          {done && (
            <LineFeedback
              phrase={phrase}
              typed={typed}
              right={right}
              lit={lit}
              closes={closes}
              bare={!roomy && !closes}
              known={known}
              lookAlikes={lookAlikes}
              keep={lit === null ? asked : asked?.querySelectorAll<HTMLElement>('.phrase-word')[lit]}
              onContinue={proceed}
            />
          )}
        </Question>
      )}
    </QuestionRun>
  );
}

/** The Hebrew read, but the task misread: why, so they type the word again. Null to take it. */
export const phraseSlip = (item: WordItem, typed: string): ReactNode | null =>
  isDivineNameSpelledOut(item, typed) ? (
    <DivineNameSlip item={item} />
  ) : isLettersOnly(item, typed) ? (
    <SlipNote copy="quiz.word-letters-only" testId="word-letters-only" />
  ) : null;

/** Under the bar, whatever the practice is showing: the verse it's from. */
const PhraseRef = ({ verse }: { verse: string }) => (
  <p className="phrase-ref" data-testid="phrase-ref">
    {verse}
  </p>
);

/**
 * How it works, over the page: opened by itself the first time, before the
 * first line, and from the ? after that. A dialog of the browser's own, so
 * Tab stays inside it, Esc closes it and the page under it can't be reached.
 * Keys are its own while it's open: the practice under it doesn't see them.
 * `onClose(true)` is its button (on with the reading), `onClose(false)` its ×
 * and Esc.
 */
function PhraseGuide({ first, onClose }: { first: boolean; onClose: (toBox: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!el.open) el.showModal();
    // Read from its title down, whatever a screen reader would have started on.
    title.current?.focus({ preventScroll: true });
    return () => {
      if (el.open) el.close();
    };
  }, []);

  // Pressed or released: Space here presses its button, and isn't a word typed or a shortcut of the line's.
  useEffect(() => {
    const hold = (e: KeyboardEvent) => {
      if (dialog.current?.open) e.stopPropagation();
    };
    window.addEventListener('keydown', hold, true);
    window.addEventListener('keyup', hold, true);
    return () => {
      window.removeEventListener('keydown', hold, true);
      window.removeEventListener('keyup', hold, true);
    };
  }, []);

  /** Closed here first, so the cursor can leave it for wherever it's sent next. */
  const close = (toBox: boolean) => {
    if (dialog.current?.open) dialog.current.close();
    onClose(toBox);
  };

  return (
    <dialog
      ref={dialog}
      className="phrase-guide"
      aria-labelledby="phrase-guide-title"
      data-testid="phrase-guide"
      onCancel={(e) => {
        e.preventDefault();
        close(false);
      }}
    >
      <div className="phrase-guide-top">
        <h2 ref={title} id="phrase-guide-title" tabIndex={-1}>
          {ui('phrases.guide-title').text.trim()}
        </h2>
        <button type="button" className="icon-button" aria-label="Close" data-testid="phrase-guide-close" onClick={() => close(false)}>
          ×
        </button>
      </div>
      <GuideDemo />
      <Markdown copy={ui('phrases.guide-type')} />
      <Markdown copy={ui('phrases.guide-again')} className="phrase-guide-again" />
      <button type="button" className="primary wide" data-testid="phrase-guide-start" onClick={() => close(true)}>
        {ui(first ? 'phrases.guide-start' : 'phrases.guide-back').text.trim()}
      </button>
    </dialog>
  );
}

/** How long each letter of the guide's example takes to be typed, and how long it rests before and after its Space. */
const DEMO_LETTER_MS = 170;
const DEMO_REST_MS = 600;
const DEMO_SPACE_MS = 350;

/** The guide's example words, from copy: each line a Hebrew word and how it's typed. */
function demoWords(): { he: string; typed: string }[] {
  return ui('phrases.guide-example')
    .text.split('\n')
    .map((line) => line.match(/^\s*(\S+)\s+`([^`]+)`/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => ({ he: m[1], typed: m[2] }));
}

/**
 * The guide's moving picture: a word is typed into a box a letter at a time, Space is pressed, and the mark moves
 * left to the next word. Round and round. Someone who asked for less motion sees the first word typed, standing still.
 */
function GuideDemo() {
  const words = useMemo(demoWords, []);
  // Where it is: the marked word, how many of its letters are typed, and whether Space is down.
  const [step, setStep] = useState({ at: 0, letters: 0, space: false });
  const still = useMemo(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useEffect(() => {
    if (still || words.length === 0) return;
    const word = words[step.at].typed;
    let next = step;
    let wait = DEMO_LETTER_MS;
    if (step.space) {
      next = { at: (step.at + 1) % words.length, letters: 0, space: false };
      wait = DEMO_SPACE_MS;
    } else if (step.letters < word.length) {
      next = { ...step, letters: step.letters + 1 };
      if (step.letters === 0) wait = DEMO_REST_MS;
    } else {
      next = { ...step, space: true };
      wait = DEMO_REST_MS;
    }
    const timer = window.setTimeout(() => setStep(next), wait);
    return () => window.clearTimeout(timer);
  }, [step, still, words]);

  // The marked word is in the middle: the row slides under the mark, as the line does on a phone.
  const strip = useRef<HTMLDivElement>(null);
  const marked = still ? 0 : step.at;
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el) return;
    const slide = () => {
      const word = el.children[marked] as HTMLElement | undefined;
      if (word) el.style.transform = `translateX(${el.offsetWidth / 2 - (word.offsetLeft + word.offsetWidth / 2)}px)`;
    };
    slide();
    // Measured again once the dialog shows it (it's laid out after this runs the first time) and when its font arrives.
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(slide);
    observer?.observe(el);
    return () => observer?.disconnect();
  }, [marked, words]);

  if (words.length === 0) return null;
  const typed = still ? words[0].typed : words[step.at].typed.slice(0, step.letters);
  // The key last pressed, lit on the little keyboard.
  const key = step.space ? ' ' : typed.slice(-1);
  return (
    <div className="phrase-guide-show" aria-hidden="true" data-testid="phrase-guide-demo">
      <div className="phrase-guide-words" dir="rtl" lang="he">
        <div ref={strip} className="phrase-guide-strip">
          {words.map((word, i) => (
            <span key={i} className={`he${i === marked ? ' current' : ''}`}>
              {word.he}
            </span>
          ))}
        </div>
      </div>
      <span className="phrase-guide-box">
        {typed}
        <span className="phrase-guide-caret" />
      </span>
      <div className="phrase-guide-keyboard">
        {DEMO_KEYS.map((row) => (
          <div key={row}>
            {[...row].map((k) => (
              <span key={k} className={`phrase-guide-key${!still && k === key ? ' down' : ''}`}>
                {k}
              </span>
            ))}
          </div>
        ))}
        <div>
          <span className={`phrase-guide-key space${step.space ? ' down' : ''}`}>Space</span>
        </div>
      </div>
    </div>
  );
}

/** The letter rows of the guide's little keyboard. */
const DEMO_KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** The magnifying glass beside a missed word's reading, and the space before it. */
const GLASS_PX = 18;
/** How far in from the screen's right edge a word wider than the screen starts (panTo). */
const EDGE_PX = 16;
/** How far a press has to move before it's a drag of the line, not a tap on a word. */
const DRAG_PX = 5;

/**
 * Keeps a line on one row. Its Hebrew is a little smaller when that's all it
 * takes to fit (lineFit, worked out from how every word reads, not only the
 * ones typed so far, so the line keeps its size as it's typed). A line that
 * would have to be too small is at full size instead, wider than the screen,
 * and `pans`: word `at` is put in the middle (panTo), straight away on a new
 * line and gliding from word to word after that.
 *
 * Which word the box is for never depends on where the line has been moved
 * to. It's moved by the browser's own scrolling (a finger, a trackpad), or
 * with a mouse by dragging it, and only that: `away` says the reader has moved
 * it off word `at`, and `back` puts it there again.
 */
function useLine(line: RefObject<HTMLOListElement | null>, phrase: Phrase | null, typed: string[], at: number, done: boolean, part: [number, number]) {
  const [pans, setPans] = useState(false);
  /** Checked, and too long for a row: the whole line, smaller, on as many rows as it takes. */
  const [wraps, setWraps] = useState(false);
  /** The slide under way, to stop it when the reader takes hold of the line or it's sent somewhere else. */
  const slide = useRef(0);
  const landing = useRef(0);
  /** Where the word in the middle was, and how wide, just before the line zoomed out: what the zoom starts from. */
  const zoomFrom = useRef<{ index: number; x: number; y: number; width: number } | null>(null);
  const [away, setAway] = useState(false);
  /** Whether the reader has moved the line since it was last put in place: only then can it be `away`. */
  const byHand = useRef(false);
  /** The line last put in place: a new one starts there, with no glide from where the last one was left. */
  const placed = useRef<Phrase | null>(null);
  const word = useRef(at);
  word.current = at;
  /** The first and last word of the phrase word `at` is in. */
  const span = useRef(part);
  span.current = part;

  /** Put word `at` where it's read. */
  const place = (smooth: boolean) => {
    const el = line.current;
    const li = el?.children[word.current];
    if (!el || !li) return;
    byHand.current = false;
    setAway(false);
    // How far it can be moved either way: until its first word is in the middle, and until its last one is, exactly, and no further. The room
    // before the first word and after the last is what that takes: half of what shows, less half the word, less the gap that's already there.
    // A word wider than what shows stops at the edge it's read from.
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const spare = (of: Element | undefined) => {
      if (!of) return null;
      const width = (of as HTMLElement).offsetWidth;
      const room = width > el.clientWidth - 2 * EDGE_PX ? EDGE_PX : (el.clientWidth - width) / 2;
      return Math.max(0, room - gap);
    };
    const [lead, trail] = [spare(el.children[0]), spare(el.children[el.children.length - 1])];
    if (lead !== null) el.style.setProperty('--lead', `${lead}px`);
    if (trail !== null) el.style.setProperty('--trail', `${trail}px`);
    // Where a word is, at its full size: the others sit back smaller, and grow as the line comes to them.
    const box = (of: Element | undefined) => {
      if (!of) return null;
      const r = of.getBoundingClientRect();
      const [middle, half] = [(r.left + r.right) / 2, (of as HTMLElement).offsetWidth / 2];
      return { left: middle - half, right: middle + half };
    };
    const view = el.getBoundingClientRect();
    const [first, last] = [box(el.children[span.current[0]]), box(el.children[span.current[1]])];
    // Its whole phrase, in the middle, where there's room for it (read from the right: its first word is its right edge). If not, the word itself.
    const whole = first && last && first.right - last.left <= view.width - 2 * EDGE_PX ? { left: last.left, right: first.right } : null;
    const by = panTo(whole ?? box(li)!, view, EDGE_PX);
    if (Math.abs(by) < 1) return;
    cancelAnimationFrame(slide.current);
    window.clearTimeout(landing.current);
    if (!smooth || lessMotion()) {
      el.scrollBy({ left: by, behavior: 'instant' });
      return;
    }
    // Its own slide, not the browser's: the same on every device, quick off the mark and settling a touch past where it stops.
    const from = el.scrollLeft;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SLIDE_MS);
      el.scrollLeft = from + by * easeOutBack(t);
      if (t < 1) slide.current = requestAnimationFrame(step);
    };
    slide.current = requestAnimationFrame(step);
    // Where it ends up, whatever becomes of the slide: a page that isn't being drawn (in the background) gets no frames.
    landing.current = window.setTimeout(() => {
      cancelAnimationFrame(slide.current);
      if (!byHand.current) el.scrollLeft = from + by;
    }, SLIDE_MS + 80);
  };
  const put = useRef(place);
  put.current = place;

  useLayoutEffect(() => {
    const el = line.current;
    // The room there is: its box's (roomIn), which doesn't change with how the line is laid out.
    const around = el?.parentElement;
    if (!el || !around || !phrase) return;
    const fit = () => {
      // About to zoom out: where the word in the middle is now.
      if (done && el.classList.contains('pans') && !lessMotion()) {
        const view = el.getBoundingClientRect();
        const middle = (view.left + view.right) / 2;
        let near = -1;
        let best = Infinity;
        [...el.children].forEach((li, i) => {
          const r = li.getBoundingClientRect();
          const off = Math.abs((r.left + r.right) / 2 - middle);
          if (off < best) [near, best] = [i, off];
        });
        const r = el.children[near]?.getBoundingClientRect();
        if (r) zoomFrom.current = { index: near, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, width: r.width };
      }
      el.style.removeProperty('--line-scale'); // measured at full size
      const hebrew = [...el.querySelectorAll<HTMLElement>('.phrase-he')];
      const reading = el.querySelector('.phrase-reading');
      const context = document.createElement('canvas').getContext('2d');
      if (hebrew.length === 0 || !reading || !context) return;
      const under = getComputedStyle(reading);
      context.font = `700 ${under.fontSize} ${under.fontFamily}`;
      // A word that sits back on a moving line is drawn smaller, and the line itself is as it zooms out: its Hebrew is measured as it's laid out, not as it's drawn.
      const drawn = scaleOf(el);
      const widths = hebrew.map((he, i) => {
        const box = getComputedStyle(he.parentElement!);
        const around = parseFloat(box.paddingLeft) + parseFloat(box.paddingRight);
        const reads = Math.max(context.measureText(phrase.words[i].item.translit).width + GLASS_PX, context.measureText(typed[i] ?? '').width);
        const word = he.closest<HTMLElement>('.phrase-word');
        const width = he.getBoundingClientRect().width / (drawn * (word ? scaleOf(word) : 1));
        return { hebrew: width, least: Math.max(reads, parseFloat(box.minWidth) - around), around };
      });
      const style = getComputedStyle(el);
      // A pixel to spare, so rounding doesn't push it over. How small it may get is the stylesheet's to say (a phone keeps it bigger).
      const fitted = lineFit(widths, roomIn(around) - 1, parseFloat(style.columnGap) || 0, parseFloat(style.getPropertyValue('--line-least')) || MIN_SCALE);
      // Checked, with no keyboard in the way: a line too long for a row is all there at once, smaller and on as many rows as it takes.
      const all = done && fitted.pans;
      const scale = all ? MIN_SCALE : fitted.scale;
      if (scale < 1) el.style.setProperty('--line-scale', scale.toFixed(4));
      setPans(fitted.pans && !done);
      setWraps(all);
    };
    fit();
    let live = true;
    // The Hebrew font may still be loading, and the window can change size (a phone turned on its side): the same word stays in the middle.
    const again = () => {
      if (!live) return;
      fit();
      put.current(false);
    };
    // Only while it's loading: once it's there, a word typed mustn't put the line in place again and cut its slide short.
    if (document.fonts && document.fonts.status !== 'loaded') void document.fonts.ready.then(again);
    let width = roomIn(around);
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            if (roomIn(around) === width) return;
            width = roomIn(around);
            again();
          });
    observer?.observe(around);
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [line, phrase, typed, done]);

  // Zoomed out: from the word that was in the middle, at its size, out to the whole line.
  useLayoutEffect(() => {
    const el = line.current;
    const from = zoomFrom.current;
    if (!el || !wraps || !from) return;
    zoomFrom.current = null;
    cancelAnimationFrame(slide.current);
    const r = el.children[from.index]?.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    if (!r || r.width === 0) return;
    const by = from.width / r.width;
    const [x, y] = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
    el.animate(
      [
        { transformOrigin: `${x - box.left}px ${y - box.top}px`, transform: `translate(${from.x - x}px, ${from.y - y}px) scale(${by})` },
        { transformOrigin: `${x - box.left}px ${y - box.top}px`, transform: 'none' },
      ],
      { duration: ZOOM_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  }, [line, wraps]);

  // The word to read is in the middle: on a new line at once, and from a word to the next with a glide.
  useLayoutEffect(() => {
    if (!pans || !phrase || done) return;
    put.current(placed.current === phrase);
    placed.current = phrase;
  }, [pans, phrase, at, done]);

  // Moved by hand: whether word `at` is still in sight. And a mouse, which can't scroll sideways, drags it.
  useEffect(() => {
    const el = line.current;
    if (!el || !pans || !phrase) return;
    let frame = 0;
    let drag: { x: number; moved: boolean } | null = null;
    let dragged = false;
    const hand = () => {
      byHand.current = true;
      cancelAnimationFrame(slide.current);
      window.clearTimeout(landing.current);
    };
    const scrolled = () => {
      if (!byHand.current || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const li = el.children[word.current];
        if (!li) return;
        const w = li.getBoundingClientRect();
        const view = el.getBoundingClientRect();
        // Less than half of it shows.
        setAway(Math.min(w.right, view.right) - Math.max(w.left, view.left) < w.width / 2);
      });
    };
    const down = (e: PointerEvent) => {
      hand();
      dragged = false;
      if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const by = e.clientX - drag.x;
      if (!drag.moved && Math.abs(by) < DRAG_PX) return;
      drag.moved = true;
      drag.x = e.clientX;
      el.scrollBy({ left: -by, behavior: 'instant' });
    };
    const up = () => {
      dragged = !!drag?.moved;
      drag = null;
    };
    // The click that ends a drag isn't a tap on the word under it.
    const click = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.stopPropagation();
      e.preventDefault();
    };
    el.addEventListener('scroll', scrolled, { passive: true });
    el.addEventListener('wheel', hand, { passive: true });
    el.addEventListener('touchstart', hand, { passive: true });
    el.addEventListener('pointerdown', down);
    el.addEventListener('click', click, true);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', scrolled);
      el.removeEventListener('wheel', hand);
      el.removeEventListener('touchstart', hand);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('click', click, true);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [line, pans, phrase]);

  return { pans, wraps, away: pans && away, back: () => put.current(true) };
}

/** How long the line takes to slide from a word to the next, and to zoom out to all of it once it's checked. */
const SLIDE_MS = 460;
const ZOOM_MS = 520;

/** Fast, then a touch past the end and back: 0 to 1. */
function easeOutBack(t: number): number {
  const c = 1.2;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

/**
 * The room a box has for what's in it, in pixels: its width without its padding. The line's box has padding only
 * while the checked verse is wrapped in it (styles.css), which mustn't count as more room to fit the line in.
 */
function roomIn(box: HTMLElement): number {
  const style = getComputedStyle(box);
  return box.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
}

/** How much wider or narrower than its layout an element is drawn, by its own transform (1 with none), as it is right now, mid-transition too. */
function scaleOf(el: Element): number {
  const transform = getComputedStyle(el).transform;
  if (!transform || transform === 'none' || typeof DOMMatrixReadOnly === 'undefined') return 1;
  return Math.abs(new DOMMatrixReadOnly(transform).a) || 1;
}

/** Whether the reader asked for less motion. */
function lessMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** The ••• that opens what can be changed. */
const DotsIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <circle cx="5" cy="12" r="2" fill="currentColor" />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
    <circle cx="19" cy="12" r="2" fill="currentColor" />
  </svg>
);

/** On a missed word, after how it reads: there's more to see, tap it. */
const GlassIcon = () => (
  <svg className="phrase-glass" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
    <path d="M15.5 15.5L21 21" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/**
 * What there is to say about a typed line. The words themselves show how each
 * reads and which were read right, on the page, so the sheet has no head:
 * it's just the way on. A screen reader gets how the line went, and the missed
 * words. With a missed word lit, it's all about that word: to hear on its own,
 * what it means, and what was typed over how it reads, then letter by letter,
 * as Sight Reading shows a miss (wordFeedback). With one lit that was read
 * right, there's nothing to say.
 */
export function LineFeedback({
  phrase,
  typed,
  right,
  lit,
  closes = false,
  bare = false,
  known,
  lookAlikes,
  keep,
  onContinue,
}: {
  phrase: Phrase;
  /** How each word was typed, and whether that was right. */
  typed: string[];
  right: boolean[];
  /** The word that's lit, if one is. */
  lit: number | null;
  /** The button closes the missed word being looked at (onContinue does), and says so: on a phone, where its sheet covers the verse. */
  closes?: boolean;
  /** No sheet: the way on is a button of the page's own (a phone, with no missed word open). What a screen reader hears is still said. */
  bare?: boolean;
  known: WordLetter[];
  lookAlikes: string[][];
  keep?: HTMLElement | null;
  onContinue: () => void;
}) {
  const missed = phrase.words.filter((_, i) => !right[i]);
  const looking = lit !== null && !right[lit] ? lit : null;
  const item = looking === null ? null : phrase.words[looking].item;
  const look = item && wordFeedback({ item, answer: typed[looking!].replaceAll('-', ''), compare: true, known, lookAlikes });
  const english = looking === null ? '' : englishOf(phrase, looking);
  /** A word that was read right is lit: "Not quite", about the line, would read as if it were about that word. */
  const quiet = lit !== null && looking === null;
  const status = [`${feedbackHead(missed.length === 0, false)}.`, ...missed.map((w) => `${w.item.word} is ${w.item.translit}.`)].join(' ');
  if (bare) {
    return quiet ? null : (
      <p className="visually-hidden" data-testid="phrase-status" role="status">
        {status}
      </p>
    );
  }
  return (
    <FeedbackSheet result={missed.length === 0 ? 'right' : 'missed'} keep={keep} reveal={looking !== null} onContinue={onContinue} continueLabel={closes && item && look ? ui('phrases.close').text.trim() : undefined}>
      {item && look ? (
        <div key={looking} className="phrase-look" data-testid="phrase-look">
          <p className="visually-hidden">{look.head}</p>
          <div className="phrase-look-top">
            <He className="phrase-look-word">{item.word}</He>
            <PlayButton text={item.word} label={`Hear ${item.word}`} />
            {english && (
              <span className="phrase-look-en" lang="en">
                {english}
              </span>
            )}
          </div>
          {look.children}
        </div>
      ) : (
        !quiet && (
          <p className="visually-hidden" data-testid="phrase-status">
            {status}
          </p>
        )
      )}
    </FeedbackSheet>
  );
}
