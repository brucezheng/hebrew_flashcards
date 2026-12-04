import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { findCopy, ui, type UiKey } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { lookAlikeKey, type DotReading, type MixUp, type WordLetter } from '../engine/words';
import { He } from './Hebrew';
import { isTypingTarget } from './StudySession';

interface Props {
  /** The answer as submitted; null while still typing. */
  answer: string | null;
  /** Whether the submitted answer is right (colours the box). */
  right: boolean;
  /** Buttons for characters an English keyboard doesn't have (' and ẖ). */
  specials: { char: string }[];
  /**
   * Why a typed answer shouldn't be checked yet (the learner misread the task,
   * not the Hebrew), as a note to show under the box; null to check it. A
   * note means they try again, and it doesn't count.
   */
  sendBack: (typed: string) => ReactNode | null;
  onAnswer: (typed: string) => void;
  /** If given, an "I don't know" button: answers with nothing, so the answer is shown. */
  onGiveUp?: () => void;
  onContinue: () => void;
  onExit: () => void;
}

/**
 * A box to type a transliteration in. Enter checks, then Enter again
 * continues. Give it a new `key` for each question, so it starts empty.
 */
export function TranslitAnswer({ answer, right, specials, sendBack, onAnswer, onGiveUp, onContinue, onExit }: Props) {
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<ReactNode | null>(null);
  const input = useRef<HTMLInputElement>(null);
  /** Where to put the cursor once a typed special character has rendered. */
  const cursor = useRef<number | null>(null);
  const answered = answer !== null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answered) return onContinue();
    if (!typed.trim()) return;
    const why = sendBack(typed);
    if (why) {
      setNote(why);
      input.current?.focus();
    } else {
      setNote(null);
      onAnswer(typed);
    }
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

  // The cursor starts in the box.
  useEffect(() => input.current?.focus(), []);

  // Enter continues even when focus has left the box (e.g. after clicking a button).
  useEffect(() => {
    if (!answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      e.preventDefault();
      onContinue();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <form className="word-form" onSubmit={submit}>
        <input
          ref={input}
          // Nothing typed ("I don't know"): nothing to colour.
          className={`word-input ${answered ? (right ? 'right' : answer ? 'wrong' : '') : ''}`}
          data-testid="word-input"
          type="text"
          dir="ltr"
          lang="en"
          value={typed}
          readOnly={answered}
          onChange={(e) => setTyped(e.target.value)}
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
        {specials.length > 0 && (
          <div className="special-keys" role="group" aria-label="Special characters">
            {specials.map(({ char }) => (
              <button
                key={char}
                type="button"
                className="special-key"
                disabled={answered}
                aria-label={`Type ${char}`}
                // Keep focus (and the cursor) in the box.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insert(char)}
              >
                <span className="special-char">{char}</span>
              </button>
            ))}
          </div>
        )}
        <button type="submit" className="primary wide" disabled={!answered && !typed.trim()}>
          {answered ? 'Continue' : 'Check'} <kbd>Enter</kbd>
        </button>
        {onGiveUp && !answered && (
          <button type="button" className="secondary wide" data-testid="give-up" onClick={giveUp}>
            I don't know
          </button>
        )}
      </form>
      {note && !answered && (
        <div className="feedback hint" data-testid="answer-note" role="status">
          {note}
        </div>
      )}
    </>
  );
}

/** The feedback head: a near miss (a look-alike, or Yod typed as ') is "Close!". */
export const feedbackHead = (right: boolean, near: boolean) => (right ? 'Correct' : near ? 'Close!' : 'Not quite');

/** One letter read as a look-alike: which, and the hint that tells them apart (src/content/look-alikes.md). */
export function MixUpNote({ mixUp }: { mixUp: MixUp }) {
  const hint = findCopy('look-alikes.md', lookAlikeKey(mixUp.letter.letter, mixUp.readAs.letter));
  return (
    <div className="word-mixup" data-testid="word-mixup">
      <p>
        You read <LetterRef letter={mixUp.letter} /> as <LetterRef letter={mixUp.readAs} />.
      </p>
      {hint && <Markdown copy={hint} className="word-mixup-tip" />}
    </div>
  );
}

/** Yod typed as an apostrophe, which it looks like. */
export function YodNote() {
  return <Markdown copy={ui('quiz.word-yod-apostrophe')} className="word-mixup-tip" />;
}

/** ח (Het ẖ) */
export function LetterRef({ letter }: { letter: WordLetter }) {
  return (
    <>
      <He className="inline-he">{letter.letter}</He> ({letter.name} <span className="word-translit">{letter.translit}</span>)
    </>
  );
}

/** Letters read as their dotted forms: the no-dots rule (`rule`), then each letter. */
export function DotsNote({ rule, readings }: { rule: UiKey; readings: DotReading[] }) {
  // One line per letter, even if it comes up twice in the word.
  const seen = new Set<string>();
  const unique = readings.filter((r) => !seen.has(r.letter.letter) && seen.add(r.letter.letter));
  return (
    <div data-testid="word-dots">
      <Markdown copy={ui(rule)} />
      {unique.map(({ letter, readAs }) => (
        <p key={letter.letter}>
          <He className="inline-he">{letter.letter}</He> is <span className="word-translit">{letter.translit}</span> here.{' '}
          <span className="word-translit">{readAs.translit}</span> is for <He className="inline-he">{readAs.letter}</He>
          {readAs.name !== letter.name && ` (${readAs.name})`}, with a dot.
        </p>
      ))}
    </div>
  );
}
