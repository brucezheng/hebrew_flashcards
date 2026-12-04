import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { findCopy, ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import type { Lesson } from '../engine/lessons';
import {
  answerWord,
  findDotReadings,
  findMixUp,
  findShapeReadings,
  findSlips,
  hasVowels,
  lookAlikeKey,
  isRight,
  isRoundOver,
  plannedRounds,
  specialCharacters,
  startWordPractice,
  type DotReading,
  type MixUp,
  type Slip,
  type WordItem,
  type WordLetter,
  type WordPractice,
} from '../engine/words';
import { He } from './Hebrew';
import { isTypingTarget } from './StudySession';

interface Props {
  lesson: Lesson;
  /** Words missed in earlier rounds; this round starts with them. */
  carried: string[];
  /** Rounds done before this one. The first ones are planned to cover every letter (see plannedRounds). */
  round: number;
  /** Groups of letters that are easy to misread for each other. */
  lookAlikes: string[][];
  onFinish: (result: WordPractice) => void;
  onExit: () => void;
}

/**
 * One round of a words lesson: type each word's transliteration. Enter checks,
 * then Enter again continues. There's no score: the bar shows how far through
 * the round you are, and a missed word is flagged and comes back next round.
 */
export function WordPracticeSession({ lesson, carried, round, lookAlikes, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(() =>
    startWordPractice(lesson.words, carried, Math.random, undefined, plannedRounds(lesson.words)[round]),
  );
  const [typed, setTyped] = useState('');
  /** The answer as submitted; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  /**
   * Why the last check was sent back instead of checked (vowels in it, a
   * letter read as its dotted form, or a silent final ה left out the way the
   * standard rules do): they try again, and it doesn't count.
   */
  const [retry, setRetry] = useState<{ kind: 'vowels' } | { kind: 'dots'; readings: DotReading[] } | { kind: 'final-h' } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  /** Where to put the cursor once a typed special character has rendered. */
  const cursor = useRef<number | null>(null);
  const specials = useMemo(() => specialCharacters(lesson.words), [lesson.words]);
  // Every letter taught so far, for spotting look-alike mix-ups, and each one's tip.
  const known = useMemo(
    () => lesson.known.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit })),
    [lesson.known],
  );
  const item = practice.words[practice.answered];
  /** Read letter by letter; otherwise a pointed word, phrase or sentence read whole. */
  const byLetter = item.answer === 'letters';
  const answered = answer !== null;
  const right = answered && isRight(item, answer);
  const mixUp = answered && !right && byLetter ? findMixUp(item, answer, known, lookAlikes) : null;
  // י typed as an apostrophe, which it looks like. (SHAPE_ALIKES has only י for now; its note is Yod's.)
  const shapes = answered && !right && !mixUp && byLetter ? findShapeReadings(item, answer) : null;
  // Read whole: right but for how a sound is written (ha'arets typed haarets).
  const slips = answered && !right && !byLetter ? findSlips(item, answer) : null;

  const proceed = () => {
    if (!answered) return;
    const after = answerWord(practice, right);
    if (isRoundOver(after)) return onFinish(after);
    setPractice(after);
    setTyped('');
    setAnswer(null);
    setRetry(null);
  };

  /** Don't check this answer: say why, and let them fix it. */
  const sendBack = (why: NonNullable<typeof retry>) => {
    setRetry(why);
    input.current?.focus();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answered) proceed();
    else if (!typed.trim()) return;
    else if (byLetter && hasVowels(typed)) sendBack({ kind: 'vowels' });
    else if (byLetter) {
      const readings = findDotReadings(item, typed, lesson.dotted);
      if (readings) sendBack({ kind: 'dots', readings });
      else setAnswer(typed);
    } else {
      // Only the final ה left out: that's the standard rules, not a misreading.
      const only = findSlips(item, typed);
      if (only?.length === 1 && only[0] === 'final-h') sendBack({ kind: 'final-h' });
      else setAnswer(typed);
    }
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

  // Keep the cursor in the box for each new word.
  useEffect(() => input.current?.focus(), [item]);

  // Enter continues even when focus has left the box (e.g. after clicking a button).
  useEffect(() => {
    if (!answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      e.preventDefault();
      proceed();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="session lesson">
      <div className="session-bar">
        <span className="mode-badge">{lesson.title}</span>
        <span className="count" data-testid="progress">
          {practice.answered + 1} / {practice.words.length}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${(100 * practice.answered) / practice.words.length}%` }} />
      </div>
      <div className="card quiz-card word-card" data-answer={item.translit}>
        <Markdown copy={ui(promptKey(item))} className="quiz-prompt" />
        <div className="card-front">
          <He className={`quiz-word ${item.answer === 'phrase' ? 'quiz-phrase' : ''}`}>{item.word}</He>
          {item.ref && <p className="passage-ref">{item.ref}</p>}
          {right && meaningOf(item) && (
            <p className="card-meaning" data-testid="word-meaning" lang="en">
              {meaningOf(item)}
            </p>
          )}
        </div>
        <form className="word-form" onSubmit={submit}>
          <input
            ref={input}
            className={`word-input ${answered ? (right ? 'right' : 'wrong') : ''}`}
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
            placeholder="Transliteration"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint={answered ? 'next' : 'done'}
          />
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
          <button type="submit" className="primary wide" disabled={!answered && !typed.trim()}>
            {answered ? 'Continue' : 'Check'} <kbd>Enter</kbd>
          </button>
        </form>
        {retry?.kind === 'vowels' && !answered && (
          <div className="feedback hint" data-testid="word-vowels" role="status">
            <Markdown copy={ui('quiz.word-vowels')} />
          </div>
        )}
        {retry?.kind === 'dots' && !answered && <DotsNote readings={retry.readings} />}
        {retry?.kind === 'final-h' && !answered && (
          <div className="feedback hint" data-testid="word-final-h" role="status">
            <Markdown copy={ui('quiz.word-final-h')} />
          </div>
        )}
        {answered && <WordFeedback item={item} answer={answer} right={right} mixUp={mixUp} shapes={!!shapes} slips={slips} />}
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

/**
 * What a real word, phrase or sentence means, shown under it after a right
 * answer: a word's gloss, a sentence's translation, or a phrase's word glosses
 * in reading order.
 */
function meaningOf(item: WordItem): string | undefined {
  if (item.translation) return item.translation;
  if (item.gloss) return item.gloss;
  const glosses = item.letters.map((l) => l.gloss).filter(Boolean);
  return glosses.length ? glosses.join(' · ') : undefined;
}

/** What to ask for: letters, a whole word, a phrase or a sentence. */
function promptKey(item: WordItem) {
  if (item.answer === 'word') return 'quiz.pointed-word-prompt';
  if (item.answer === 'phrase') return item.ref ? 'quiz.sentence-prompt' : 'quiz.phrase-prompt';
  return 'quiz.word-prompt';
}

/** The note for each slip in how a whole word was written. */
const SLIP_NOTE = {
  apostrophe: 'quiz.slip-apostrophe',
  'h-dot': 'quiz.slip-h-dot',
  doubling: 'quiz.slip-doubling',
  'final-h': 'quiz.slip-final-h',
} as const satisfies Record<Slip, string>;

/** How the breakdown under the answer is read, for screen readers. */
const BREAKDOWN_LABEL = {
  letters: 'quiz.breakdown-letters',
  word: 'quiz.breakdown-syllables',
  phrase: 'quiz.breakdown-words',
} as const;

/** The hint that tells a mix-up's two letters apart, from src/content/look-alikes.md. */
const mixUpHint = ({ letter, readAs }: MixUp) => findCopy('look-alikes.md', lookAlikeKey(letter.letter, readAs.letter));

function WordFeedback({
  item,
  answer,
  right,
  mixUp,
  shapes,
  slips,
}: {
  item: WordItem;
  answer: string;
  right: boolean;
  mixUp: MixUp | null;
  /** Yod typed as an apostrophe. */
  shapes: boolean;
  /** Read whole: what was written differently, if that's all that was. */
  slips: Slip[] | null;
}) {
  const hint = mixUp && mixUpHint(mixUp);
  const byLetter = item.answer === 'letters';
  const byWord = item.answer === 'phrase';
  // What each word means comes with a right answer: a little exposure each time, no drilling.
  const glossed = right && byWord && item.letters.some((l) => l.gloss);
  return (
    <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{right ? 'Correct' : mixUp || shapes || slips ? 'Close!' : 'Not quite'}</p>
      {slips && (
        <div className="word-mixup" data-testid="word-slips">
          <Markdown copy={ui('quiz.slip-lead')} />
          {slips.map((slip) => (
            <Markdown key={slip} copy={ui(SLIP_NOTE[slip])} className="word-mixup-tip" />
          ))}
        </div>
      )}
      {shapes && <Markdown copy={ui('quiz.word-yod-apostrophe')} className="word-mixup-tip" />}
      {mixUp && (
        <div className="word-mixup" data-testid="word-mixup">
          <p>
            You read <LetterRef letter={mixUp.letter} /> as <LetterRef letter={mixUp.readAs} />.
          </p>
          {hint && <Markdown copy={hint} className="word-mixup-tip" />}
        </div>
      )}
      <p>
        <He className="inline-he">{item.word}</He> is <strong className="word-translit">{item.translit}</strong>
        {!right && (
          <span className="muted">
            {' '}
            (you typed <span className="word-translit">{answer.trim()}</span>)
          </span>
        )}
      </p>
      {/* Letter by letter (or syllable by syllable, or word by word), right to left like the word. */}
      {(byLetter || item.letters.length > 1) && (
        <ol
          className={`breakdown ${byWord ? 'breakdown-words' : ''}`}
          dir="rtl"
          aria-label={ui(BREAKDOWN_LABEL[item.answer]).text.trim()}
        >
          {item.letters.map((l, i) => (
            <li key={i} title={l.name || undefined}>
              <He>{l.letter}</He>
              <span className="breakdown-translit" dir="ltr">
                {l.translit}
              </span>
              {glossed && l.gloss && (
                <span className="breakdown-gloss" dir="ltr">
                  {l.gloss}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** ח (Het ẖ) */
function LetterRef({ letter }: { letter: WordLetter }) {
  return (
    <>
      <He className="inline-he">{letter.letter}</He> ({letter.name} <span className="word-translit">{letter.translit}</span>)
    </>
  );
}

/** An answer that read letters as their dotted forms: the no-dots rule, then each letter, and try again. */
function DotsNote({ readings }: { readings: DotReading[] }) {
  // One line per letter, even if it comes up twice in the word.
  const seen = new Set<string>();
  const unique = readings.filter((r) => !seen.has(r.letter.letter) && seen.add(r.letter.letter));
  return (
    <div className="feedback hint" data-testid="word-dots" role="status">
      <Markdown copy={ui('quiz.word-dots')} />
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
