import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ui, type UiKey } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { HET, HET_SHORTCUT, hasHet, hasHetShortcut, isDesktop, isHetTipOff, shouldShowHetTip, turnOffHetTip, typeHetShortcut } from '../engine/hetShortcut';
import { isMark, stripPoints } from '../engine/hebrew';
import { normalizeAnswer, readingsOf, shownReadings, type MixUp, type WordLetter } from '../engine/words';
import { He } from './Hebrew';
import { CheckIcon, FeedbackSheet, YoursLabel, type Feedback } from './Question';
import { isTabbedButton, isTypingTarget } from './keys';
import { useInPage } from './usePinned';

interface Props {
  /** The answer as submitted; null while still typing. */
  answer: string | null;
  /** Whether the submitted answer is right (marks the box). */
  right: boolean;
  /** Buttons for characters an English keyboard doesn't have (' and ẖ). */
  specials: { char: string }[];
  /**
   * Whether the right answer has ẖ (Het) in it. After such an answer, on a
   * computer, a tip now and then says x types it (src/engine/hetShortcut.ts).
   */
  het?: boolean;
  /**
   * Why a typed answer shouldn't be checked yet (the learner misread the task,
   * not the Hebrew), as a note to show under the box; null to check it. A
   * note means they try again, and it doesn't count.
   */
  sendBack: (typed: string) => ReactNode | null;
  /**
   * For a question that gives another try: what to say about the first miss,
   * or null to take the answer as it is. It shows as `sendBack`'s note does,
   * with the box emptied, and stays while they type the next one.
   */
  tryAgain?: (typed: string) => ReactNode | null;
  /**
   * For a question about one letter: whether what's typed so far is too long to
   * be a letter's transliteration. While it is, the box says so and there's
   * nothing to check, so a word, a name or "b or v" never counts as an answer.
   */
  tooLong?: (typed: string) => boolean;
  /** What the box says while the answer is too long (default: too long for one letter). */
  longNote?: UiKey;
  onAnswer: (typed: string) => void;
  /** If given, an "I don't know" button: answers with nothing, so the answer is shown. */
  onGiveUp?: () => void;
  onContinue: () => void;
  /** What the button says once answered; "Continue" if not given. */
  continueLabel?: string;
  onExit: () => void;
  /**
   * What to say about the answer, once there is one (undefined until then). It's
   * all in the sheet (FeedbackSheet), which has the way on.
   */
  feedback: Feedback | undefined;
  /** The feedback says what was typed itself ("you typed m"), so a wide screen doesn't add it as the sheet's first line. */
  saysTyped?: boolean;
}

/** How many characters fit in the middle of a phone's box, with "Your answer" beside them. */
const ROOM = 10;

/**
 * A box to type a transliteration in. Enter checks, then Enter again
 * continues. Give it a new `key` for each question, so it starts empty.
 */
export function TranslitAnswer({ answer, right, specials, het = false, sendBack, tryAgain, tooLong, longNote = 'quiz.letter-long', onAnswer, onGiveUp, onContinue, continueLabel = 'Continue', onExit, feedback, saysTyped = false }: Props) {
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<ReactNode | null>(null);
  /** The first miss has had its other try (`tryAgain`), and whether the note is the one about it. */
  const [tried, setTried] = useState(false);
  const [retrying, setRetrying] = useState(false);
  /** Showing the tip that x types ẖ. */
  const [hetTip, setHetTip] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  /** Where to put the cursor once a typed special character has rendered. */
  const cursor = useRef<number | null>(null);
  const answered = answer !== null;
  /** On a wide screen, once answered, the sheet's head stands where the box was. */
  const inPage = useInPage();
  const long = !answered && !!tooLong?.(typed);
  /** A miss stays in the box, marked as theirs. ("I don't know" leaves it empty: nothing to mark.) */
  const yours = !right && !!answer;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answered) return onContinue();
    if (!typed.trim() || long) return;
    const why = sendBack(typed);
    const again = why || tried ? null : tryAgain?.(typed);
    if (why) {
      setNote(why);
      setRetrying(false);
      input.current?.focus();
    } else if (again) {
      setNote(again);
      setRetrying(true);
      setTried(true);
      setTyped('');
      input.current?.focus();
    } else {
      setNote(null);
      onAnswer(typed);
      if (shouldShowHetTip({ het: het || hasHet(normalizeAnswer(typed)), desktop: isDesktop(), off: isHetTipOff(), roll: Math.random() })) setHetTip(true);
    }
  };

  /** The tip's button: it won't show again on this device. */
  const dismissHetTip = () => {
    turnOffHetTip();
    setHetTip(false);
  };

  const giveUp = () => {
    if (answered || !onGiveUp) return;
    setNote(null);
    onGiveUp();
    input.current?.focus(); // so Enter continues
  };

  /** Type a character at the cursor, as if from the keyboard. */
  const insert = (char: string) => {
    const el = input.current;
    if (!el || answered) return;
    const start = el.selectionStart ?? typed.length;
    const end = el.selectionEnd ?? typed.length;
    cursor.current = start + char.length;
    setTyped(typed.slice(0, start) + char + typed.slice(end));
  };

  // Straight after rendering, before the next key press: back into the box, just after the character.
  useLayoutEffect(() => {
    const el = input.current;
    if (!el || cursor.current === null) return;
    el.focus();
    el.setSelectionRange(cursor.current, cursor.current);
    cursor.current = null;
  }, [typed]);

  // The tip is about the answer just given: it goes with it.
  useEffect(() => {
    if (!answered) setHetTip(false);
  }, [answered]);

  // The cursor starts in the box.
  useEffect(() => input.current?.focus(), []);

  // Enter continues even when focus has left the box (e.g. after clicking a button). On a button reached with Tab, it presses that button.
  useEffect(() => {
    if (!answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || isTabbedButton(e.target)) return;
      e.preventDefault();
      onContinue();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const tip = hetTip && (
    <div className="het-tip" data-testid="het-tip" role="status">
      <Markdown copy={ui('quiz.het-tip')} />
      <button
        type="button"
        className="het-tip-dismiss"
        data-testid="het-tip-dismiss"
        // Keep focus in the box, so Enter still continues.
        onMouseDown={(e) => e.preventDefault()}
        onClick={dismissHetTip}
      >
        Got it
      </button>
    </div>
  );

  return (
    <>
      {/* Once answered, a wide screen shows the sheet's head in the box's place (.word-form.answered in styles.css). */}
      <form className={`word-form ${answered ? 'answered' : ''}`} onSubmit={submit}>
        {/* The box, with the keys for ' and ẖ beside it, as in the reading practice. */}
        <div className="word-entry">
          <input
            ref={input}
            className={['word-input', right && 'right', yours && 'yours', yours && typed.length > ROOM && 'long', long && 'too-long'].filter(Boolean).join(' ')}
            aria-invalid={long || undefined}
            aria-describedby={long ? 'word-input-too-long' : yours ? 'word-input-yours' : undefined}
            data-testid="word-input"
            type="text"
            dir="ltr"
            lang="en"
            value={typed}
            readOnly={answered}
            onChange={(e) => {
              const value = e.target.value;
              if (hasHetShortcut(value)) {
                // x types ẖ. The same length, so the cursor stays where it was.
                cursor.current = e.target.selectionStart ?? value.length;
                turnOffHetTip(); // they know the shortcut
                setTyped(typeHetShortcut(value));
              } else {
                setTyped(value);
              }
              if (!retrying) setNote(null); // it was about what was typed before
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onExit();
            }}
            aria-label="Transliteration"
            placeholder={answered ? '' : 'Transliteration'}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint={answered ? 'next' : 'done'}
          />
          {yours && <YoursLabel id="word-input-yours" />}
          {right && <CheckIcon />}
          {specials.length > 0 && !answered && (
            <div className="special-keys" role="group" aria-label="Special characters">
              {specials.map(({ char }) => (
                <button
                  key={char}
                  type="button"
                  className="special-key"
                  aria-label={`Type ${char}`}
                  title={char === HET ? `Type ${char} (or press ${HET_SHORTCUT})` : undefined}
                  // Keep focus (and the cursor) in the box.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insert(char)}
                >
                  <span className="special-char">{char}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {/* A validation line under the box, as a sign-up form has; the note below the form is for after Check. */}
        {long && (
          <div id="word-input-too-long" className="word-input-hint" data-testid="answer-too-long" role="status">
            <Markdown copy={ui(longNote)} />
          </div>
        )}
        {/* Once answered, the way on is in the sheet; this one is only so Enter in the box still goes on. */}
        <button type="submit" className="primary wide" hidden={answered} disabled={!answered && (!typed.trim() || long)}>
          Check <kbd>Enter</kbd>
        </button>
        {onGiveUp && !answered && (
          <button type="button" className="link give-up" data-testid="give-up" onClick={giveUp}>
            I don't know
          </button>
        )}
      </form>
      {note && !answered && !long && (
        <div className="feedback hint" data-testid="answer-note" role="status">
          {note}
        </div>
      )}
      {feedback && (
        <FeedbackSheet {...feedback} aside={tip} onContinue={onContinue} continueLabel={continueLabel}>
          {/* The box isn't on a wide screen any more, so a miss is the sheet's first line, marked as it was in the box. The box still says it to a screen reader. */}
          {inPage && yours && !saysTyped && (
            <p className="answer-box yours sheet-typed" dir="ltr" lang="en" data-testid="sheet-typed" aria-hidden="true">
              <span>{answer}</span>
              <YoursLabel />
            </p>
          )}
          {feedback.children}
        </FeedbackSheet>
      )}
    </>
  );
}

/** The feedback head: a near miss (a look-alike, or Yod typed as ') is "Close!". */
export const feedbackHead = (right: boolean, near: boolean) => (right ? 'Correct' : near ? 'Close!' : 'Not quite');

/**
 * A letter read as its own variant, the same letter with or without a mark
 * (בּ read as ב, שׂ as שׁ): once marks are written, the mark says which to type.
 */
export const isVariantMixUp = (mixUp: MixUp) =>
  mixUp.letter.letter !== mixUp.readAs.letter &&
  stripPoints(mixUp.letter.letter) === stripPoints(mixUp.readAs.letter) &&
  // Only about a letter that has the diacritic: a bare ב read as בּ has nothing to point to.
  Array.from(mixUp.letter.letter).some(isMark);

/** "…you have to type `b` for Bet!", for a letter read as its own variant. Filled in, so not editable in place. */
export function VariantNote({ mixUp }: { mixUp: MixUp }) {
  const { letter } = mixUp;
  const text = ui('quiz.word-variant-sound').text.replaceAll('{translit}', readingsOf(letter)[0]).replaceAll('{name}', letter.name);
  return <RichText text={text} className="word-mixup-tip" />;
}

/** Yod typed as an apostrophe, which it looks like. */
export function YodNote() {
  return <Markdown copy={ui('quiz.word-yod-apostrophe')} className="word-mixup-tip" />;
}

/** ח (Het ẖ), ב (Bet b/v) */
export function LetterRef({ letter }: { letter: WordLetter }) {
  return (
    <>
      <He className="inline-he">{letter.letter}</He> ({letter.name} <span className="word-translit">{shownReadings(letter).join('/')}</span>)
    </>
  );
}
