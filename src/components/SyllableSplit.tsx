// Splitting words into syllables: a reading page's "## Syllable Split"
// (PageExercise 'split'), and the `syllables` demo a page can show.
//
// The practice shows a word as its letters, each with its vowel, with a gap
// between each two. Tapping a gap (or its number key) splits the word there;
// Check marks the splits. Every answer then shows the word's syllables, each
// with how it reads and whether it's open or closed, and a miss says why each
// split that's off is off (src/engine/syllables.ts). A missed word comes back a
// few words later. Nothing is counted but how far through the words it is.
//
// "## Open or Closed" (PageExercise 'open-closed') is the other way round: the
// word comes split, each syllable with how it reads, and each is to be marked
// open or closed: a tap marks it open, and the next switches it. A miss
// says how each syllable marked wrong ends.
//
// `demo:syllables?word=הָאָרֶץ` shows a word from Sight Reading Vowels' bank
// split into its syllables, the way the practice's answer does.

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ui, type UiKey } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { GLOSSES, POINTED_GLOSSES } from '../data/glosses';
import { nfc, stripPoints } from '../engine/hebrew';
import { progressThrough, RETRY_GAP } from '../engine/lessons';
import {
  advanceSplit,
  isUntouched,
  markOpenClosed,
  markSplit,
  syllableEnd,
  splitWord,
  startSplitPractice,
  syllablesIn,
  type SplitNote,
  type SplitWord,
  type Syllable,
} from '../engine/syllables';
import type { DemoProps } from './demos';
import { He, PlayButton } from './Hebrew';
import { demoWordItem } from './SightReadingDemo';
import { isTypingTarget } from './StudySession';
import { feedbackHead } from './TranslitAnswer';

/** A word's syllables side by side, right to left: each with how it reads, and open or closed. */
export function SyllableRow({ syllables }: { syllables: Syllable[] }) {
  return (
    <ol className="syllable-row" data-testid="syllable-row">
      {syllables.map((s, i) => (
        <li key={i} className={`syllable ${s.closed ? 'closed' : 'open'}`}>
          <He className="syllable-he">{s.form}</He>
          {/* Plain, not boxed like a single sound: every syllable here reads the same way. */}
          <span className="syllable-translit">{s.translit || '–'}</span>
          <span className="syllable-kind">{s.closed ? 'closed' : 'open'}</span>
        </li>
      ))}
    </ol>
  );
}

/** Why one split is off, as a sentence (split.missing and the like), with the letter it's before. */
function noteText(note: SplitNote): string {
  const key: UiKey =
    note.kind === 'missing'
      ? 'split.missing'
      : note.part.role === 'vowel-letter'
        ? 'split.extra-vowel-letter'
        : note.part.role === 'silent'
          ? 'split.extra-silent'
          : 'split.extra-closing';
  return ui(key).text.replaceAll('{letter}', note.part.form);
}

/** What a gap shows: nothing, a split picked before Check, or after it, right, extra (not a split) or missing. */
type GapState = '' | 'picked' | 'right' | 'extra' | 'missing';

/** The word as its letters with a gap between each two, each gap a button that splits the word there. */
function SplitWordView({
  word,
  picked,
  checked,
  onToggle,
}: {
  word: SplitWord;
  picked: number[];
  checked: boolean;
  onToggle: (at: number) => void;
}) {
  const right = new Set(word.breaks);
  const state = (at: number): GapState => {
    const on = picked.includes(at);
    if (!checked) return on ? 'picked' : '';
    if (on) return right.has(at) ? 'right' : 'extra';
    return right.has(at) ? 'missing' : '';
  };
  return (
    <div className="split-word" lang="he" dir="rtl" role="group" aria-label="The word, with a gap between each two letters">
      {word.parts.map((part, i) => (
        <span key={i} className="split-unit">
          {i > 0 && (
            <button
              type="button"
              className={`split-gap ${state(i)}`}
              aria-pressed={picked.includes(i)}
              aria-label={`Split before ${part.form}`}
              data-gap={i}
              disabled={checked}
              onClick={() => onToggle(i)}
            >
              {/* Numbered from the right, the way the word reads, for the number keys. */}
              {!checked && i <= 9 && <kbd className="split-gap-key">{i}</kbd>}
            </button>
          )}
          <span className="split-part he">{part.form}</span>
        </span>
      ))}
    </div>
  );
}

/** Over a practice: its title, how far through it is (see progressThrough), and the bar. */
function SessionHead({ title, answered, left }: { title: string; answered: number; left: number }) {
  const { current, total, fraction } = progressThrough(answered, left);
  return (
    <>
      <div className="session-bar">
        <span className="mode-badge">{title}</span>
        <span className="count" data-testid="progress">
          {current} / {total}
        </span>
      </div>
      <div className="progress" aria-hidden="true">
        <div style={{ width: `${100 * fraction}%` }} />
      </div>
    </>
  );
}

/** Enter (or Space) on the page: check, then continue. A button reached with Tab keeps them for its own click. */
const ownKey = (e: KeyboardEvent) => e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible');

export function SyllableSplitSession({ title, words, header, onFinish }: { title: string; words: SplitWord[]; header?: ReactNode; onFinish: () => void }) {
  const [practice, setPractice] = useState(() => startSplitPractice(words));
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  /** A note that the task was misread, shown with another try (see isUntouched). */
  const [nudge, setNudge] = useState(false);
  /** Whether the learner has split anything yet in this practice. */
  const [everSplit, setEverSplit] = useState(false);
  const word = practice.queue[0];

  const toggle = (at: number) => {
    if (checked || at < 1 || at >= word.parts.length) return;
    setEverSplit(true);
    setNudge(false);
    setPicked((now) => (now.includes(at) ? now.filter((b) => b !== at) : [...now, at]));
  };
  const check = () => {
    if (checked) return;
    if (isUntouched(word, picked, everSplit)) return setNudge(true);
    setNudge(false);
    setChecked(true);
  };
  const proceed = () => {
    if (!checked) return;
    const after = advanceSplit(practice, markSplit(word, picked).mark === 'right', RETRY_GAP);
    if (after.queue.length === 0) return onFinish();
    setPractice(after);
    setPicked([]);
    setChecked(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const n = Number(e.key);
      if (!checked && Number.isInteger(n) && n >= 1 && n < word.parts.length) {
        e.preventDefault();
        toggle(n);
      } else if (e.key === 'Enter' || e.key === ' ') {
        // A button reached with Tab: its own click. But Enter on a gap checks, as everywhere else (Space or a click splits there).
        const onGap = e.target instanceof Element && e.target.closest('.split-gap') !== null && e.key === 'Enter';
        if (!onGap && ownKey(e)) return;
        e.preventDefault();
        if (checked) proceed();
        else check();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const result = checked ? markSplit(word, picked) : null;
  const syllables = syllablesIn(word);
  return (
    <div className="session lesson">
      <SessionHead title={title} answered={practice.correct + practice.missed} left={practice.queue.length} />
      {header}
      <div className="card quiz-card split-card" data-answer={word.breaks.join(' ')}>
        <Markdown copy={ui('split.prompt')} className="quiz-prompt" />
        <SplitWordView word={word} picked={picked} checked={checked} onToggle={toggle} />
        {nudge && (
          <div className="feedback hint" role="status" data-testid="split-nudge">
            <Markdown copy={ui('split.untouched')} />
          </div>
        )}
        {result && (
          <div className={`feedback ${result.mark === 'right' ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
            <p className="feedback-head">{feedbackHead(result.mark === 'right', result.mark === 'close')}</p>
            <p className="word-answer">
              <He className="inline-he">{word.word}</He> <span className="word-translit">{word.translit}</span>
              {word.gloss && <span className="muted"> "{word.gloss}"</span>} <PlayButton text={word.word} />
            </p>
            <SyllableRow syllables={syllables} />
            {result.notes.map((note) => (
              <RichText key={`${note.kind}-${note.at}`} text={noteText(note)} className="split-note" />
            ))}
          </div>
        )}
      </div>
      <div className="actions">
        {checked ? (
          <button type="button" className="primary wide" onClick={proceed}>
            Continue <kbd>Enter</kbd>
          </button>
        ) : (
          <button type="button" className="primary wide" onClick={check}>
            Check <kbd>Enter</kbd>
          </button>
        )}
      </div>
      <p className="keys-hint">
        <kbd>1</kbd>–<kbd>{Math.min(9, word.parts.length - 1)}</kbd> split · <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

/** Why a syllable is open or closed, as a sentence (open-closed.vowel and the like). */
function endText(s: Syllable): string {
  const end = syllableEnd(s);
  const key: UiKey = end === 'vowel' ? 'open-closed.vowel' : end === 'silent' ? 'open-closed.silent' : end === 'vowel-letter' ? 'open-closed.vowel-letter' : 'open-closed.closing';
  return ui(key).text.replaceAll('{syllable}', s.form).replaceAll('{letter}', s.parts.at(-1)!.form);
}

export function OpenClosedSession({ title, words, header, onFinish }: { title: string; words: SplitWord[]; header?: ReactNode; onFinish: () => void }) {
  const [practice, setPractice] = useState(() => startSplitPractice(words));
  /** Each syllable marked closed (true) or open (false), or not yet (undefined). */
  const [marked, setMarked] = useState<(boolean | undefined)[]>([]);
  const [checked, setChecked] = useState(false);
  const word = practice.queue[0];
  const syllables = syllablesIn(word);
  const allMarked = syllables.every((_, i) => marked[i] !== undefined);

  const mark = (i: number, closed: boolean) => {
    if (checked) return;
    setMarked((now) => Object.assign([...now], { [i]: closed }));
  };
  /** A tap: open first, then back and forth between closed and open. */
  const toggle = (i: number) => mark(i, marked[i] === false);
  const check = () => {
    if (!checked && allMarked) setChecked(true);
  };
  const proceed = () => {
    if (!checked) return;
    const after = advanceSplit(practice, markOpenClosed(word, marked as boolean[]).mark === 'right', RETRY_GAP);
    if (after.queue.length === 0) return onFinish();
    setPractice(after);
    setMarked([]);
    setChecked(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      // A syllable's number taps it; O and C mark the first syllable not marked yet, in reading order.
      const key = e.key.toLowerCase();
      const n = Number(e.key);
      const next = syllables.findIndex((_, i) => marked[i] === undefined);
      if (!checked && Number.isInteger(n) && n >= 1 && n <= syllables.length) {
        e.preventDefault();
        toggle(n - 1);
      } else if (!checked && (key === 'o' || key === 'c') && next >= 0) {
        e.preventDefault();
        mark(next, key === 'c');
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (ownKey(e)) return;
        e.preventDefault();
        if (checked) proceed();
        else check();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const result = checked ? markOpenClosed(word, marked as boolean[]) : null;
  return (
    <div className="session lesson">
      <SessionHead title={title} answered={practice.correct + practice.missed} left={practice.queue.length} />
      {header}
      <div className="card quiz-card split-card open-closed-card" data-answer={syllables.map((s) => (s.closed ? 'c' : 'o')).join(' ')}>
        <Markdown copy={ui('open-closed.prompt')} className="quiz-prompt" />
        <ol className="open-closed-row" dir="rtl">
          {syllables.map((s, i) => {
            const on = marked[i];
            // Marked, it looks like the answer's syllable: blue for open, ink for closed. After Check, tinted right or wrong.
            const kind = on === undefined ? '' : on ? 'closed' : 'open';
            const state = !checked ? '' : on === s.closed ? 'right' : 'wrong';
            const label = on === undefined ? 'Open or closed?' : on ? 'Closed' : 'Open';
            return (
              <li key={i}>
                <button
                  type="button"
                  className={`syllable open-closed-syllable ${kind} ${state}`}
                  data-syllable={i}
                  aria-label={`${s.form}, ${s.translit}: ${on === undefined ? 'not marked yet' : label.toLowerCase()}. Tap to switch.`}
                  disabled={checked}
                  onClick={() => toggle(i)}
                >
                  <He className="syllable-he">{s.form}</He>
                  <span className="syllable-translit">{s.translit || '–'}</span>
                  <span className={on === undefined ? 'open-closed-unset' : 'syllable-kind'}>{label}</span>
                  {!checked && i < 9 && <kbd className="open-closed-key">{i + 1}</kbd>}
                </button>
              </li>
            );
          })}
        </ol>
        {result && (
          <div className={`feedback ${result.mark === 'right' ? 'right' : 'wrong'}`} data-testid="lesson-feedback" role="status">
            <p className="feedback-head">{feedbackHead(result.mark === 'right', result.mark === 'close')}</p>
            <p className="word-answer">
              <He className="inline-he">{word.word}</He> <span className="word-translit">{word.translit}</span>
              {word.gloss && <span className="muted"> "{word.gloss}"</span>} <PlayButton text={word.word} />
            </p>
            <SyllableRow syllables={syllables} />
            {result.wrong.map((i) => (
              <RichText key={i} text={endText(syllables[i])} className="split-note" />
            ))}
          </div>
        )}
      </div>
      <div className="actions">
        {checked ? (
          <button type="button" className="primary wide" onClick={proceed}>
            Continue <kbd>Enter</kbd>
          </button>
        ) : (
          <button type="button" className="primary wide" disabled={!allMarked} onClick={check}>
            Check <kbd>Enter</kbd>
          </button>
        )}
      </div>
      <p className="keys-hint">
        <kbd>1</kbd>–<kbd>{Math.min(9, syllables.length)}</kbd> switch · <kbd>o</kbd> open · <kbd>c</kbd> closed · <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

/** A word from Sight Reading Vowels' bank split into its syllables, or null if it can't be. */
export function demoSplitWord(word: string): SplitWord | null {
  const item = demoWordItem(nfc(word), true);
  if (!item) return null;
  try {
    return { ...splitWord(item), gloss: POINTED_GLOSSES[nfc(word)] ?? GLOSSES[stripPoints(word)] };
  } catch {
    return null;
  }
}

/** `demo:syllables?word=הָאָרֶץ`: the word whole, then split into its syllables. */
export function SyllablesDemo({ alt, params }: DemoProps) {
  const word = useMemo(() => demoSplitWord(params.word ?? ''), [params.word]);
  if (!word) return null;
  return (
    <figure className="syllables-demo" aria-label={alt}>
      <p className="syllables-demo-word">
        <He className="syllables-demo-he">{word.word}</He> <span className="word-translit">{word.translit}</span>
        {word.gloss && <span className="muted"> "{word.gloss}"</span>} <PlayButton text={word.word} />
      </p>
      <SyllableRow syllables={syllablesIn(word)} />
    </figure>
  );
}
