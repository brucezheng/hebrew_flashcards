import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import type { Lesson } from '../engine/lessons';
import { answerWord, isRight, specialCharacters, startWordPractice, type WordItem, type WordPractice } from '../engine/words';
import { He } from './Hebrew';
import { isTypingTarget } from './StudySession';

interface Props {
  lesson: Lesson;
  onFinish: (result: WordPractice) => void;
  onExit: () => void;
}

/** A words lesson's practice: type each word's transliteration. Enter checks, then Enter again continues. */
export function WordPracticeSession({ lesson, onFinish, onExit }: Props) {
  const [practice, setPractice] = useState(() => startWordPractice(lesson.words));
  const [typed, setTyped] = useState('');
  /** The answer as submitted; null while still typing. */
  const [answer, setAnswer] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  /** Where to put the cursor once a typed special character has rendered. */
  const cursor = useRef<number | null>(null);
  const specials = useMemo(() => specialCharacters(lesson.words), [lesson.words]);
  const item = practice.queue[0];
  const answered = answer !== null;
  const right = answered && isRight(item, answer);

  const proceed = () => {
    if (!answered) return;
    const after = answerWord(practice, right);
    if (after.queue.length === 0) return onFinish(after);
    setPractice(after);
    setTyped('');
    setAnswer(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answered) proceed();
    else if (typed.trim()) setAnswer(typed);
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
          {practice.correct} / {practice.total}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${(100 * practice.correct) / practice.total}%` }} />
      </div>
      <div className="card quiz-card word-card" data-answer={item.translit}>
        <Markdown copy={ui('quiz.word-prompt')} className="quiz-prompt" />
        <div className="card-front">
          <He className="quiz-word">{item.word}</He>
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
            {specials.map(({ char, letters }) => (
              <button
                key={char}
                type="button"
                className="special-key"
                disabled={answered}
                title={`Type ${char} (for ${letters.join(' and ')})`}
                // Keep focus (and the cursor) in the box.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insert(char)}
              >
                <span className="special-char">{char}</span>
                <He className="special-letters">{letters.join(' ')}</He>
              </button>
            ))}
          </div>
          <button type="submit" className="primary wide" disabled={!answered && !typed.trim()}>
            {answered ? 'Continue' : 'Check'} <kbd>Enter</kbd>
          </button>
        </form>
        {answered && <WordFeedback item={item} answer={answer} right={right} />}
      </div>
      <p className="keys-hint">
        <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

function WordFeedback({ item, answer, right }: { item: WordItem; answer: string; right: boolean }) {
  return (
    <div className={`feedback ${right ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
      <p className="feedback-head">{right ? 'Correct' : 'Not quite'}</p>
      <p>
        <He className="inline-he">{item.word}</He> is <strong className="word-translit">{item.translit}</strong>
        {!right && (
          <span className="muted">
            {' '}
            (you typed <span className="word-translit">{answer.trim()}</span>)
          </span>
        )}
      </p>
      {/* Letter by letter, right to left like the word. */}
      <ol className="breakdown" dir="rtl" aria-label="Letter by letter">
        {item.letters.map((l, i) => (
          <li key={i} title={l.name}>
            <He>{l.letter}</He>
            <span className="breakdown-translit" dir="ltr">
              {l.translit}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
