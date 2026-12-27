// Reading Practice: Genesis 1: read a verse a few words in a row, every mark shown
// (src/engine/phraseReading.ts).
//
// It's laid out for reading on, not for stopping at each word. One box stays
// where it is, with its button under it, and a mark (a tint) moves along the
// line: type how the marked word reads, press Space, and the mark is on the
// next one. There's no going back to it: each word is said as it goes in, so
// how it reads has been heard. Its English fills in underneath, in the order
// English says it, each piece keeping its place until its word is typed.
//
// Nothing is checked until the last word. Then every word shows how it reads,
// and the sheet at the foot of the screen (Question.tsx) has the way on.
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
import { lineScale } from '../engine/fitLine';
import { isPhraseHelpTipOff, turnOffPhraseHelpTip } from '../engine/phraseHelpTip';
import { progressThrough, type LessonItem } from '../engine/lessons';
import {
  answerPhrase,
  checkPhrase,
  englishOf,
  englishOwners,
  finishedVerse,
  isPhraseRoundOver,
  isRightOnLine,
  MAQAF,
  type Phrase,
  type PhrasePractice,
  type PhraseVerse,
  type PhraseWord,
} from '../engine/phraseReading';
import { isDivineNameSpelledOut, isLettersOnly } from '../engine/pointedWords';
import { normalizeAnswer, specialCharacters, type Reading, type WordItem, type WordLetter } from '../engine/words';
import { He, PlayButton, SpeakerIcon } from './Hebrew';
import { LessonFooter } from './LessonProgress';
import { FeedbackSheet, Question, QuestionRun } from './Question';
import { isTabbedButton, isTypingTarget } from './StudySession';
import { SpeakerOffIcon, WordQuestion } from './SyllableReading';
import { feedbackHead } from './TranslitAnswer';
import { SlipNote, wordFeedback } from './WordPractice';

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
}

export function PhraseReadingSession({ start, words: bank, known: knownItems, lookAlikes, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(start);
  /** How each word so far was typed, in order. */
  const [typed, setTyped] = useState<string[]>([]);
  /** What's in the box: the marked word, as far as it's typed. */
  const [box, setBox] = useState('');
  /** Why what was typed wasn't taken (the task misread, not the Hebrew): shown under the box. */
  const [note, setNote] = useState<ReactNode | null>(null);
  /** Once every word is typed: the word that's lit, with its English. */
  const [lit, setLit] = useState<number | null>(null);
  const [help, setHelp] = useState(false);
  /** The bubble on the ? saying there's help behind it: until the help is opened or a first line is read, on this device. */
  const [helpTip, setHelpTip] = useState(() => !isPhraseHelpTipOff());
  const [sound, setSound] = useState(isWordAutoPlayOn);
  /** The word of the verse being said, as it plays. */
  const [saying, setSaying] = useState<number | null>(null);
  /** A verse whose last line was just read: it's shown whole, before `after` takes the round on. */
  const [finished, setFinished] = useState<{ verse: PhraseVerse; after: PhrasePractice } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const line = useRef<HTMLOListElement>(null);
  /** The line and its English, once they're on the page: what the sheet keeps in sight. */
  const [asked, setAsked] = useState<HTMLElement | null>(null);
  const helpBox = useRef<HTMLDivElement>(null);
  /** Where to put the cursor once a typed special character has rendered. */
  const cursor = useRef<number | null>(null);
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
  const done = typed.length >= phrase.words.length;
  const right = useMemo(() => (done ? checkPhrase(phrase, typed) : []), [done, phrase, typed]);
  // The verse's page comes after its last line: that line counts as read.
  const at = finished?.after ?? practice;

  // A new line: the clock starts, and the cursor is in the box. Straight away, so a phone keeps its keyboard up.
  useLayoutEffect(() => {
    shownAt.current = performance.now();
    input.current?.focus();
  }, [practice.answered]);

  useOneRow(line, finished ? null : phrase, typed);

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
    if (!help) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation(); // caught on the way down, before Esc = leave
      e.preventDefault();
      setHelp(false);
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      // The ? itself opens and closes it.
      if (helpBox.current?.contains(target) || target?.closest('[data-testid="phrase-help-toggle"]')) return;
      setHelp(false);
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [help]);

  // Leaving stops whatever is being said.
  useEffect(() => () => void speaker.stop(), []);

  // A first line read through: they've got the hang of it, so the bubble on the ? is gone for good.
  useEffect(() => {
    if (!done || isPhraseHelpTipOff()) return;
    turnOffPhraseHelpTip();
    setHelpTip(false);
  }, [done]);

  /**
   * Say some of `words` (those at `indices` that can be played), one after another. Unlit: they're the words just
   * typed, a word or two at a time, so which one is being said is plain (the verse's own page lights its words).
   */
  const sayOf = (words: PhraseWord[], indices: number[]) => {
    const playable = indices.map((i) => words[i].item.word).filter((text) => speaker.canPlay(text));
    if (playable.length === 0) return;
    speaker.speakEach(playable, () => {}, WORD_GAP_MS);
  };
  /** The finished verse, start to end, each word lit as it's said (sayVerse). A second press while it plays stops it. */
  const playVerse = () => {
    if (!finished) return;
    if (saying !== null) return void speaker.stop();
    sayVerse(finished.verse.verse, setSaying);
  };
  const toggleSound = () => {
    if (sound) speaker.stop();
    setWordAutoPlay(!sound);
    setSound(!sound);
  };

  /**
   * Take what's typed: `words` are finished (a space came after each), `rest`
   * is still being typed. Each finished word goes under the next word of the
   * line, until one is sent back or the line is full, and is said: right here,
   * in the key press, as some browsers only play sound from one. The last one
   * shows how the line reads.
   */
  const take = (words: string[], rest: string) => {
    const next = [...typed];
    /** The words of the line taken just now. */
    const taken: number[] = [];
    for (const [i, word] of words.entries()) {
      if (next.length >= phrase.words.length) break;
      const why = phraseSlip(phrase.words[next.length].item, word);
      if (why) {
        // Back in the box on its own; whatever came after it waits until it's fixed.
        setTyped(next);
        held.current = { words: words.slice(i + 1), rest };
        setBox(word);
        setNote(why);
        if (sound) sayOf(phrase.words, taken);
        return;
      }
      taken.push(next.length);
      next.push(normalizeAnswer(word));
    }
    const full = next.length >= phrase.words.length;
    setNote(null);
    setTyped(next);
    setBox(full ? '' : rest);
    if (full && !done) setReadMs(performance.now() - shownAt.current);
    if (sound) sayOf(phrase.words, taken);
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
    setHelp(false); // reading on: the popup is over the line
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
    if (!el || done) return;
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
    setFinished(null);
    setPractice(after);
    setSound(isWordAutoPlayOn()); // a missed word's sheet can turn it on or off too
    setTyped([]);
    setBox('');
    setNote(null);
    setLit(null);
    setSaying(null);
  };

  /** Past the current line, with which of its words were read right. */
  const answered = (right: boolean[]) => {
    const after = answerPhrase(practice, right, readMs);
    const verse = finishedVerse(after);
    if (!verse) return advance(after);
    // That was the verse's last line: the whole of it, to see and hear, before going on.
    setSound(isWordAutoPlayOn()); // a missed word's sheet can turn it on or off too
    speaker.stop();
    setSaying(null);
    setHelp(false);
    setFinished({ verse, after });
  };

  const proceed = () => {
    if (finished) advance(finished.after);
    else if (done) answered(right);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (box.trim()) take([box.trim()], '');
  };

  // Once the line is typed: Enter goes on and M turns the sound on or off. On a verse's page S says it. Esc leaves, as in the box.
  useEffect(() => {
    if (!done && !finished) return;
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
      if (key !== 'm' && !(key === 's' && finished)) return;
      e.preventDefault();
      if (key === 'm') toggleSound();
      else playVerse();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Keep focus (and the cursor) in the box.
  const keepFocus = (e: { preventDefault: () => void }) => e.preventDefault();
  /** Open or close the help. Once it's been opened, the bubble pointing at it is gone for good. */
  const openHelp = (open: boolean) => {
    if (open && helpTip) closeHelpTip();
    setHelp(open);
  };
  const closeHelpTip = () => {
    turnOffPhraseHelpTip();
    setHelpTip(false);
  };
  const light = (word: number) => setLit(lit === word ? null : word);
  /** The word the box is for is the line's last: its button checks. */
  const last = typed.length === phrase.words.length - 1;
  const hearVerse = ui('phrases.verse-play').text.trim();
  /** Which verse it's from: "Genesis 1:3". */
  const verseRef = finished?.verse.ref ?? phrase.ref;

  return (
    <QuestionRun
      label={verseRef}
      wide
      className="phrase-session"
      progress={progressThrough(at.answered, at.phrases.length - at.answered)}
      // Not on a missed word on its own: its sheet has its own Auto-play button, as in Full Sight Reading.
      end={(finished || !redo) && (
        <span className="phrase-tools">
          <button
            type="button"
            className={`phrase-tool ${sound ? 'on' : ''}`}
            data-testid="word-auto-play"
            aria-pressed={sound}
            aria-label={ui(sound ? 'by-syllable.auto-play-on' : 'by-syllable.auto-play-off').text.trim()}
            title={ui(sound ? 'by-syllable.auto-play-on' : 'by-syllable.auto-play-off').text.trim()}
            onMouseDown={keepFocus}
            onClick={toggleSound}
          >
            {sound ? <SpeakerIcon /> : <SpeakerOffIcon />}
          </button>
          {/* How it works is about typing a line: a verse's own page has no use for it. */}
          <button
            type="button"
            hidden={!!finished}
            className={`phrase-tool ${help ? 'on' : ''}`}
            data-testid="phrase-help-toggle"
            aria-haspopup="dialog"
            aria-expanded={help}
            aria-controls="phrase-help"
            aria-label="How this works"
            title="How this works"
            onMouseDown={keepFocus}
            onClick={() => openHelp(!help)}
          >
            ?
          </button>
          {/* Until the help has been opened once, or a first line read: a bubble under the ? that points at it. Tapping it opens the help. */}
          {helpTip && !help && !finished && (
            <div className="phrase-help-tip" data-testid="phrase-help-tip" role="status">
              <button type="button" className="phrase-help-tip-open" onMouseDown={keepFocus} onClick={() => openHelp(true)}>
                {ui('phrases.help-tip').text.trim()}
              </button>
            </div>
          )}
          {/* How it works: a popup under the ?, over the line, so nothing moves. The cursor stays in the box. */}
          {help && (
            <div ref={helpBox} className="phrase-help" id="phrase-help" data-testid="phrase-help" role="dialog" aria-labelledby="phrase-help-title">
              <div className="phrase-help-top">
                <strong id="phrase-help-title">How this works</strong>
                <button type="button" className="phrase-help-close" aria-label="Close" onMouseDown={keepFocus} onClick={() => setHelp(false)}>
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
              {/* Each line beside what it's about: the mark on the word, the key, the glass. */}
              <ul className="phrase-help-rows">
                <li>
                  <span className="phrase-help-sign" aria-hidden="true">
                    <He className="phrase-help-mark">א</He>
                  </span>
                  <Markdown copy={ui('phrases.help-type')} />
                </li>
                <li>
                  <span className="phrase-help-sign">
                    <kbd>Space</kbd>
                  </span>
                  <Markdown copy={ui('phrases.help-space')} />
                </li>
                <li>
                  <span className="phrase-help-sign" aria-hidden="true">
                    <GlassIcon />
                  </span>
                  <Markdown copy={ui('phrases.help-tap')} />
                </li>
              </ul>
            </div>
          )}
        </span>
      )}
    >
      {finished ? (
        <div className="phrase-verse" data-testid="phrase-verse" data-ref={finished.verse.ref}>
          <p className="phrase-verse-ref">{ui('phrases.verse-read').text.trim().replaceAll('{ref}', finished.verse.ref)}</p>
          {/* The verse as the text writes it: a maqaf keeps its two words together. */}
          <p className="he phrase-verse-he" lang="he" dir="rtl" data-testid="phrase-verse-he">
            {finished.verse.verse.words.map((w, i, all) => (
              <Fragment key={i}>
                <span className={saying === i ? 'saying' : undefined}>
                  {w.item.word}
                  {w.joined && MAQAF}
                </span>
                {!w.joined && i < all.length - 1 && ' '}
              </Fragment>
            ))}
          </p>
          {/* Its English, a piece for each word, so the piece lights up with its word as the verse is said. */}
          <p className="phrase-verse-en" lang="en" data-testid="phrase-verse-en">
            {finished.verse.verse.english.map((piece, i) => (
              <Fragment key={i}>
                {i > 0 && ' '}
                <span className={saying !== null && piece.word === saying ? 'saying' : undefined}>{piece.text}</span>
              </Fragment>
            ))}
          </p>
          <div className="phrase-verse-sound">
            {/* The whole verse, as a pill with its words: the round speaker button (PlayButton) is a word's. S plays it too. */}
            <button
              type="button"
              className="play-verse"
              data-testid="phrase-verse-play"
              aria-pressed={saying !== null}
              disabled={!finished.verse.verse.words.some((w) => speaker.canPlay(w.item.word))}
              onClick={playVerse}
            >
              <SpeakerIcon />
              {hearVerse} <kbd>S</kbd>
            </button>
          </div>
          <LessonFooter>
            <button type="button" className="primary" data-testid="phrase-continue" onClick={proceed}>
              Continue <kbd>Enter</kbd>
            </button>
          </LessonFooter>
        </div>
      ) : redo ? (
        <div className="phrase-redo">
          <PhraseRef verse={verseRef} />
          <WordQuestion key={practice.answered} item={redo} words={bank} known={known} lookAlikes={lookAlikes} full alsoRight={isRightOnLine} onDone={(right) => answered([right])} onExit={onExit} />
        </div>
      ) : (
        <Question prompt={<PhraseRef verse={verseRef} />} className="phrase-question" data-answer={phrase.words.map((w) => w.item.translit).join(' ')} data-done={done || undefined}>
          <div ref={setAsked}>
            <ol ref={line} className="phrase-line" dir="rtl" data-testid="phrase-line">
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
                return (
                  <li key={i} className={`phrase-word ${state} ${lit === i ? 'lit' : ''}`} data-testid="phrase-word" data-state={state} aria-current={state === 'current' || undefined}>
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
            {/* The English, in the order English says it, as one sentence. A piece is there from the start, unseen, so the line doesn't shift as it fills in. It's one colour whatever was typed: it's the translation, not a mark. */}
            <p className="phrase-english" lang="en" data-testid="phrase-english">
              {phrase.english.map((piece, i) => {
                const owner = owners[i];
                const shown = done || owner < typed.length;
                const cls = `phrase-piece ${shown ? 'shown' : ''} ${piece.word === null ? 'supplied' : ''} ${done && lit === owner ? 'lit' : ''}`;
                return (
                  <Fragment key={i}>
                    {i > 0 && ' '}
                    {done ? (
                      <button type="button" className={cls} aria-pressed={lit === owner} onMouseDown={keepFocus} onClick={() => light(owner)}>
                        {piece.text}
                      </button>
                    ) : (
                      <span className={cls} aria-hidden={!shown || undefined}>
                        {piece.text}
                      </span>
                    )}
                  </Fragment>
                );
              })}
            </p>
          </div>
          {!done && (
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
                  onChange={(e) => onType(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') onExit();
                  }}
                  aria-label={`How ${phrase.words[typed.length].item.word} reads`}
                  placeholder={ui('phrases.box').text.trim()}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="next"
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
              {/* Under the box, the button every practice has. While a word is being typed it takes the word, as Space does (and checks the line on
                  the last one); with nothing typed it waits, dimmed, without taking the cursor out of the box. */}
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
            </form>
          )}
          {note && !done && (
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
              known={known}
              lookAlikes={lookAlikes}
              keep={lit === null ? asked : asked?.querySelectorAll<HTMLElement>('.phrase-word')[lit]}
              onContinue={proceed}
            />
          )}
        </Question>
      )}
      {/* A missed word on its own says its own keys. */}
      <p className="keys-hint" hidden={!!redo && !finished}>
        {finished ? (
          <>
            <kbd>Enter</kbd> continue · <kbd>S</kbd> play the verse
          </>
        ) : done ? (
          <>
            <kbd>Enter</kbd> continue · <kbd>M</kbd> sound on or off
          </>
        ) : (
          <>
            <kbd>Space</kbd> next word
          </>
        )}{' '}
        · <kbd>Esc</kbd> leave
      </p>
    </QuestionRun>
  );
}

/** The Hebrew read, but the task misread: why, so they type the word again. Null to take it. */
export const phraseSlip = (item: WordItem, typed: string): ReactNode | null =>
  isDivineNameSpelledOut(item, typed) ? (
    <SlipNote copy="quiz.word-divine-name" testId="word-divine-name" />
  ) : isLettersOnly(item, typed) ? (
    <SlipNote copy="quiz.word-letters-only" testId="word-letters-only" />
  ) : null;

/** Over a line, or a missed word back on its own: the verse it's from. */
const PhraseRef = ({ verse }: { verse: string }) => (
  <p className="phrase-ref" data-testid="phrase-ref">
    {verse}
  </p>
);

/** The magnifying glass beside a missed word's reading, and the space before it. */
const GLASS_PX = 18;

/**
 * Shrinks a line's Hebrew a little when that keeps the whole line on one row
 * (lineScale). It's worked out from how every word reads, not only the ones
 * typed so far, so the line keeps its size as it's typed.
 */
function useOneRow(line: RefObject<HTMLOListElement | null>, phrase: Phrase | null, typed: string[]) {
  useLayoutEffect(() => {
    const el = line.current;
    if (!el || !phrase) return;
    const fit = () => {
      el.style.removeProperty('--line-scale'); // measured at full size
      const hebrew = [...el.querySelectorAll<HTMLElement>('.phrase-he')];
      const reading = el.querySelector('.phrase-reading');
      const context = document.createElement('canvas').getContext('2d');
      if (hebrew.length === 0 || !reading || !context) return;
      const under = getComputedStyle(reading);
      context.font = `700 ${under.fontSize} ${under.fontFamily}`;
      const widths = hebrew.map((he, i) => {
        const box = getComputedStyle(he.parentElement!);
        const around = parseFloat(box.paddingLeft) + parseFloat(box.paddingRight);
        const reads = Math.max(context.measureText(phrase.words[i].item.translit).width + GLASS_PX, context.measureText(typed[i] ?? '').width);
        return { hebrew: he.getBoundingClientRect().width, least: Math.max(reads, parseFloat(box.minWidth) - around), around };
      });
      // A pixel to spare, so rounding doesn't wrap it.
      const scale = lineScale(widths, el.clientWidth - 1, parseFloat(getComputedStyle(el).columnGap) || 0, parseFloat(getComputedStyle(hebrew[0]).fontSize));
      if (scale < 1) el.style.setProperty('--line-scale', scale.toFixed(4));
    };
    fit();
    let live = true;
    // The Hebrew font may still be loading, and the window can change size.
    void document.fonts?.ready.then(() => live && fit());
    let width = el.clientWidth;
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            if (el.clientWidth === width) return;
            width = el.clientWidth;
            fit();
          });
    observer?.observe(el);
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [line, phrase, typed]);
}

/** On a missed word, after how it reads: there's more to see, tap it. */
const GlassIcon = () => (
  <svg className="phrase-glass" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
    <path d="M15.5 15.5L21 21" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/**
 * What there is to say about a typed line: whether every word was read right.
 * The words themselves show how each reads, on the page; here a screen reader
 * gets the missed ones. With a missed word lit, it's all about that word: to
 * hear on its own, what it means, and what was typed over how it reads, then
 * letter by letter, as Sight Reading shows a miss (wordFeedback).
 */
export function LineFeedback({
  phrase,
  typed,
  right,
  lit,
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
  return (
    <FeedbackSheet result={missed.length === 0 ? 'right' : 'missed'} head={look?.head ?? feedbackHead(missed.length === 0, false)} keep={keep} onContinue={onContinue}>
      {item && look ? (
        <div key={looking} className="phrase-look" data-testid="phrase-look">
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
        missed.length > 0 && (
          <p className="visually-hidden" data-testid="phrase-status">
            {missed.map((w) => `${w.item.word} is ${w.item.translit}.`).join(' ')}
          </p>
        )
      )}
    </FeedbackSheet>
  );
}
