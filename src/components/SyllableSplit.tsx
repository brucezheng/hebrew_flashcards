// Splitting words into syllables: a reading page's "## Syllable Split"
// (PageExercise 'split'), a syllable splitting practice's rounds (a words
// lesson with `split`), and the `syllables` demo a page can show.
//
// The practice shows a word as its letters, each with its vowel, with a gap
// between each two. Tapping a gap (or its number key) splits the word there.
// It's laid out like Sight Reading: the word is in a box where the text box
// goes, which stays as it was split after Check, green with a check when it's
// right and marked "Your answer" when it isn't. The feedback is in the sheet at
// the foot of the screen (Question.tsx). It shows the letters
// with a mark at each split, right, extra or missing, and says why each one
// that's off is off (src/engine/syllables.ts). "I don't know" shows the splits.
// A missed word comes back a few words later. Nothing is counted but how far
// through the words it is, and, for a syllable splitting practice's end of
// round, how many words were split and how long that took.
//
// In a practice with a doubled letter (הַמַּיִם), each letter with a dagesh is a
// button too: a tap splits it in two, half in one syllable and half in the next,
// and another puts it back together.
//
// "## Open or Closed" (PageExercise 'open-closed') is the other way round: the
// word comes split, each syllable with how it reads, and each is to be marked
// open or closed: a tap marks it open, and the next switches it. Its feedback
// has a tile for each syllable, with a check or what it was marked instead, and
// says how each of those ends.
//
// `demo:syllables?word=הָאָרֶץ` shows a word from Sight Reading Vowels' bank
// (or DEMO_WORDS, src/data/vowelWords.ts) split into its syllables, each with how it reads and whether it's open or closed.

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ui, type UiKey } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { GLOSSES, POINTED_GLOSSES } from '../data/glosses';
import { nfc, SHEWA, stripPoints, withoutVowel } from '../engine/hebrew';
import { progressThrough, RETRY_GAP } from '../engine/lessons';
import { MAX_READING_MS, type Reading } from '../engine/words';
import {
  advanceSplit,
  hasDoubled,
  hasSheva,
  isUntouched,
  markOpenClosed,
  markSplit,
  syllableEnd,
  splitPlaces,
  splitTranslit,
  splitWord,
  shevaIn,
  startSplitPractice,
  syllablesIn,
  through,
  type SplitMark,
  type SplitNote,
  type SplitPart,
  type SplitWord,
  type Syllable,
} from '../engine/syllables';
import { speaker } from '../audio/speaker';
import { syllableAt } from '../audio/syllableTimes';
import type { DemoProps } from './demos';
import { He, PlayButton, RedVowel } from './Hebrew';
import { CheckIcon, FeedbackSheet, Question, QuestionRun, Tile, Tiles, YoursLabel } from './Question';
import { demoWordItem } from './SightReadingDemo';
import { isTypingTarget } from './StudySession';
import { feedbackHead } from './TranslitAnswer';

/** A word or syllable with every Sheva in it in red. */
function RedSheva({ text, className }: { text: string; className: string }) {
  return text.includes(SHEWA) ? <RedVowel form={text} letter={text.replaceAll(SHEWA, '')} className={className} /> : <He className={className}>{text}</He>;
}

/**
 * A word's syllables side by side, right to left: each with how it reads, and
 * open or closed. A Sheva is red, as is the `e` it's said as, with a tag under
 * its syllable saying whether it's vocal or silent. While the word is being said,
 * `saying` is the syllable it's on, and the others fade back. `plain` leaves it
 * at the syllable and how it reads, and `marks` says how each was answered:
 * null for right, what was typed for it, '' for off when that can't be said, or
 * undefined for no mark.
 */
export function SyllableRow({ syllables, saying = null, plain = false, marks }: { syllables: Syllable[]; saying?: number | null; plain?: boolean; marks?: (string | null | undefined)[] | null }) {
  if (plain) {
    return (
      <ol className="syllable-row" aria-label="Syllable by syllable" data-testid="syllable-row">
        {syllables.map((s, i) => {
          const mark = marks?.[i];
          const state = mark === undefined ? 'plain' : mark === null ? 'right' : 'missed';
          return (
            <li key={i} className={`syllable ${state}${saying !== null && saying !== i ? ' unsaid' : ''}`} data-state={state} aria-label={`${s.form}, ${s.translit}${state === 'plain' ? '' : state === 'right' ? ': read right' : mark ? `: you typed ${mark}` : ': look at this one again'}`}>
              <He className="syllable-he">{s.form}</He>
              <span className="syllable-translit">{s.translit}</span>
              {state === 'right' && (
                <span className="breakdown-mark" aria-hidden="true">
                  ✓
                </span>
              )}
              {mark && (
                <span className="breakdown-typed" dir="ltr" aria-hidden="true">
                  {mark}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <ol className={`syllable-row${syllables.some(shevaIn) ? ' with-shevas' : ''}`} data-testid="syllable-row">
      {syllables.map((s, i) => {
        const sheva = shevaIn(s);
        return (
          <li key={i} className={`syllable ${s.closed ? 'closed' : 'open'}${saying !== null && saying !== i ? ' unsaid' : ''}`}>
            <RedSheva text={s.form} className="syllable-he" />
            {/* Plain, not boxed like a single sound: every syllable here reads the same way. */}
            <span className="syllable-translit">
              {sheva?.vocal ? s.parts.map((p, j) => (p === sheva.part ? <SaidSheva key={j} translit={p.translit} /> : p.translit)) : s.translit || '–'}
            </span>
            <span className="syllable-kind">{s.closed ? 'closed' : 'open'}</span>
            {sheva && <span className={`sheva-tag ${sheva.vocal ? 'vocal' : 'silent'}`}>{ui(sheva.vocal ? 'sheva.tag-vocal' : 'sheva.tag-silent').text}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** How a letter with a vocal Sheva reads (`be`), with the Sheva's `e` in red. */
const SaidSheva = ({ translit }: { translit: string }) => (
  <>
    {translit.slice(0, -1)}
    <span className="sheva-said">{translit.slice(-1)}</span>
  </>
);

/**
 * Enter (or Space) on the page: check, then continue. A button reached with Tab keeps them for its own click.
 * But Enter on one of the question's own answers (`answers`, a selector) checks, as everywhere else: one that was
 * just clicked still has the focus, and Enter would take the pick back. Space or a click changes it.
 */
export const ownKey = (e: KeyboardEvent, answers?: string) =>
  e.target instanceof HTMLButtonElement && !(e.key === 'Enter' && answers && e.target.matches(answers)) && e.target.matches(':focus-visible');

/** The number keys a question takes, for the keys hint: 1–4, or just 1. */
function NumberKeys({ last }: { last: number }) {
  return (
    <>
      <kbd>1</kbd>
      {last > 1 && (
        <>
          –<kbd>{Math.min(9, last)}</kbd>
        </>
      )}
    </>
  );
}

/** Where a question is: being answered, checked, or shown after "I don't know". */
type Phase = 'asking' | 'checked' | 'shown';

/** How an answer went, for marking the box it's in: right, or the learner's own; '' while asking, or after "I don't know". */
const boxState = (phase: Phase, mark: SplitMark) => (phase !== 'checked' ? '' : mark === 'right' ? 'right' : 'yours');

/** The mark in the corner of the box: a check, or "Your answer". */
const BoxMark = ({ state }: { state: ReturnType<typeof boxState> }) =>
  state && <span className="answer-box-mark" dir="ltr" lang="en">{state === 'right' ? <CheckIcon /> : <YoursLabel />}</span>;

/** Under the box while it's being answered, as in Sight Reading (TranslitAnswer): Check, and "I don't know". */
function AnswerButtons({ canCheck = true, onCheck, onGiveUp }: { canCheck?: boolean; onCheck: () => void; onGiveUp: () => void }) {
  return (
    <div className="split-buttons">
      <button type="button" className="primary wide" disabled={!canCheck} onClick={onCheck}>
        Check <kbd>Enter</kbd>
      </button>
      <button type="button" className="link give-up" data-testid="give-up" onClick={onGiveUp}>
        I don't know
      </button>
    </div>
  );
}

/**
 * The feedback, laid out as Sight Reading's: a small head, how the word reads
 * with a dash between its syllables, its letters or syllables with the marks on
 * them, then a line on each thing that was off. Its meaning comes with a right answer.
 */
function SplitFeedback({ word, phase, mark, shownHead, notes, children, onContinue }: { word: SplitWord; phase: Phase; mark: SplitMark; shownHead: UiKey; notes: string[]; children: ReactNode; onContinue: () => void }) {
  const right = phase === 'checked' && mark === 'right';
  return (
    <FeedbackSheet result={phase === 'shown' ? 'shown' : right ? 'right' : 'missed'} head={phase === 'shown' ? ui(shownHead).text : feedbackHead(right, mark === 'close')} onContinue={onContinue}>
      <SplitReads word={word} gloss={right} />
      {children}
      {notes.map((text) => (
        <RichText key={text} text={text} className="split-note" />
      ))}
    </FeedbackSheet>
  );
}

/** "הָאָרֶץ is ha-a-rets", and with `gloss`, what it means. */
export const SplitReads = ({ word, gloss }: { word: SplitWord; gloss: boolean }) => (
  <p className="word-answer split-reads">
    <He className="inline-he">{word.word}</He> is <strong className="word-translit">{splitTranslit(word)}</strong>
    {gloss && word.gloss && <span className="muted split-gloss"> "{word.gloss}"</span>}
  </p>
);

/** What a checked split says: which of its splits are off, and why. */
export function SplitResult({ word, picked, phase, onContinue }: { word: SplitWord; picked: number[]; phase: Exclude<Phase, 'asking'>; onContinue: () => void }) {
  const result = markSplit(word, picked);
  return (
    <SplitFeedback word={word} phase={phase} mark={result.mark} shownHead="split.shown" notes={phase === 'shown' ? splitRules(word) : result.notes.map(noteText)} onContinue={onContinue}>
      <MarkedSplits word={word} picked={picked} phase={phase} />
    </SplitFeedback>
  );
}

/** A letter's tile in the feedback: the letter with its vowel, over how it reads. */
function LetterTile({ part }: { part: SplitPart }) {
  return (
    <span className="split-tile">
      <He>{part.form}</He>
      <span className="breakdown-translit" dir="ltr">
        {part.translit || '–'}
      </span>
    </span>
  );
}

/** Why one split is off, as a sentence (split.missing and the like), with the letter it's before. */
export function noteText(note: SplitNote): string {
  // A letter with a Sheva: whether it's said is what decides (a vocal one counts as a vowel, a silent one closes).
  if ((note.kind === 'missing' && note.part.sheva?.said === 'vocal') || (note.kind === 'extra' && note.part.sheva?.said === 'silent')) {
    return ui(note.kind === 'missing' ? 'split.missing-sheva' : 'split.extra-sheva').text.replaceAll('{letter}', withoutVowel(note.part.form));
  }
  const key: UiKey =
    note.kind !== 'missing' && note.kind !== 'extra'
      ? `split.${note.kind}`
      : note.kind === 'missing'
        ? 'split.missing'
        : note.part.role === 'vowel-letter'
          ? 'split.extra-vowel-letter'
          : note.part.role === 'silent'
            ? 'split.extra-silent'
            : note.part.furtive
              ? 'split.extra-furtive'
              : 'split.extra-closing';
  // About its dagesh, not its vowel: the letter without one (מּ).
  const form = note.kind === 'missing' || note.kind === 'extra' ? note.part.form : withoutVowel(note.part.form);
  return ui(key).text.replaceAll('{letter}', form);
}

/** The rules behind how a word splits, for "I don't know": the main one, then its Shevas and its furtive Patah, if it has any. */
export function splitRules(word: SplitWord): string[] {
  const furtive = word.parts.findIndex((part) => part.furtive);
  return [
    ui(hasDoubled([word]) ? 'split.rule-doubled' : 'split.rule').text,
    ...(hasSheva(word) ? [ui('split.rule-sheva').text] : []),
    ...(furtive >= 0 ? [noteText({ kind: 'extra', at: furtive, part: word.parts[furtive] })] : []),
  ];
}

/** About how wide a letter is, in ems, with the space round it (.split-part). */
const letterEms = (form: string) => (/^[גוזינן]/.test(form) ? 0.48 : /^ש/.test(form) ? 0.84 : 0.72);

/**
 * The room a word needs in the box however it's split, for its letters' size
 * (.split-part). It counts both halves of every letter that could come apart, so
 * the letters stay the same size as splits come and go.
 */
export function roomFor(word: SplitWord, letters: boolean) {
  const halved = letters ? word.parts.filter((p) => p.dagesh) : [];
  const ems = [...word.parts, ...halved].reduce((sum, p) => sum + letterEms(p.form), 0);
  return { '--ems': ems.toFixed(2), '--gaps': word.parts.length - 1, '--halved': halved.length } as CSSProperties;
}

/**
 * The word in a box, where Sight Reading has its text box: its letters with a gap
 * between each two, each gap a button that splits the word there. With `letters`,
 * so is each letter with a dagesh, which comes apart in two. Once answered, it's
 * the word the way it was split.
 */
function SplitBox({ word, picked, phase, state, letters, onToggle }: { word: SplitWord; picked: number[]; phase: Phase; state: ReturnType<typeof boxState>; letters: boolean; onToggle: (at: number) => void }) {
  // Numbered from the right, the way the word reads, for the number keys.
  const places = splitPlaces(word, letters);
  const keyFor = (at: number) => {
    const n = places.indexOf(at) + 1;
    return n <= 9 && <kbd className="split-gap-key">{n}</kbd>;
  };
  return (
    <div className={`split-box answer-box split-word ${state}`} style={roomFor(word, letters)} lang="he" dir="rtl" role="group" aria-label="The word, with a gap between each two letters">
      {word.parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 &&
            (phase === 'asking' ? (
              <button
                type="button"
                className={`split-gap ${picked.includes(i) ? 'picked' : ''}`}
                aria-pressed={picked.includes(i)}
                aria-label={`Split before ${part.form}`}
                data-gap={i}
                onClick={() => onToggle(i)}
              >
                {keyFor(i)}
              </button>
            ) : (
              picked.includes(i) && <span className="split-cut" aria-hidden="true" />
            ))}
          <SplitLetter part={part} at={through(i)} inTwo={picked.includes(through(i))} tappable={letters && phase === 'asking'} hint={keyFor(through(i))} onToggle={onToggle} />
        </Fragment>
      ))}
      <BoxMark state={state} />
    </div>
  );
}

/** A letter in the box: whole, or the two halves it was split in. With a dagesh, it's a button that does that. */
function SplitLetter({ part, at, inTwo, tappable, hint, onToggle }: { part: SplitPart; at: number; inTwo: boolean; tappable: boolean; hint: ReactNode; onToggle: (at: number) => void }) {
  const letter =
    inTwo && part.dagesh ? (
      <>
        <span className="split-part he">{part.dagesh.halves[0].form}</span>
        <span className="split-cut" aria-hidden="true" />
        <span className="split-part he">{part.dagesh.halves[1].form}</span>
      </>
    ) : (
      <span className="split-part he">{part.form}</span>
    );
  if (!part.dagesh || !tappable) return letter;
  return (
    <button type="button" className={`split-through ${inTwo ? 'picked' : ''}`} aria-pressed={inTwo} aria-label={`Split ${part.form} in two`} data-gap={at} onClick={() => onToggle(at)}>
      {letter}
      {hint}
    </button>
  );
}

/** What each mark on a split says to a screen reader, and shows. */
const SPLIT_MARKS = {
  right: { label: 'Split here', mark: '✓' },
  extra: { label: 'No split here', mark: '✕' },
  missing: { label: 'A split goes here', mark: '✕' },
  shown: { label: 'Split here', mark: '' },
};

/** The word's letters, with a mark at each split: right, extra or missing. Where it splits, after "I don't know". A letter split in two, or that should be, is two tiles. */
function MarkedSplits({ word, picked, phase }: { word: SplitWord; picked: number[]; phase: Phase }) {
  const markAt = (at: number): keyof typeof SPLIT_MARKS | null => {
    const splits = word.breaks.includes(at);
    if (phase === 'shown') return splits ? 'shown' : null;
    if (picked.includes(at)) return splits ? 'right' : 'extra';
    return splits ? 'missing' : null;
  };
  const tiles = word.parts.flatMap((part, i): { part: SplitPart; at: number }[] =>
    part.dagesh && markAt(through(i))
      ? [
          { part: part.dagesh.halves[0], at: i },
          { part: part.dagesh.halves[1], at: through(i) },
        ]
      : [{ part, at: i }],
  );
  return (
    <ol className="split-marks" dir="rtl" aria-label="Letter by letter, with each split" data-testid="split-marks">
      {tiles.map(({ part, at }) => {
        const mark = at > 0 ? markAt(at) : null;
        return (
          <Fragment key={at}>
            {mark && (
              <li className={`split-mark ${mark}`} data-state={mark} aria-label={SPLIT_MARKS[mark].label}>
                <span aria-hidden="true">{SPLIT_MARKS[mark].mark}</span>
              </li>
            )}
            <li className="split-letter">
              <LetterTile part={part} />
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

/**
 * A syllable split: `words`, in order, or with `start`, the words it gives (a
 * round of a syllable splitting practice, from its bank, `words`). Whether
 * letters with a dagesh can be split goes by `words`, so it's the same every
 * round. It finishes with how many words were split, how many syllables they
 * had, and how long that took:
 * every word checked counts, right or not, but not "I don't know" or a word
 * asked again, as in Sight Reading (answerWord).
 */
export function SyllableSplitSession({
  title,
  words,
  start,
  header,
  onFinish,
}: {
  title: string;
  words: SplitWord[];
  start?: () => SplitWord[];
  header?: ReactNode;
  onFinish: (reading: Reading) => void;
}) {
  const [practice, setPractice] = useState(() => startSplitPractice(start ? start() : words));
  /** The words split so far, the syllables in them, and the time spent on them; letters aren't counted, as none are read. */
  const [reading, setReading] = useState<Reading>({ words: 0, letters: 0, ms: 0, syllables: 0 });
  /** Words already answered (or shown), so one asked again doesn't count twice. */
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  /** When the word on screen appeared. */
  const shownAt = useRef(performance.now());
  const [picked, setPicked] = useState<number[]>([]);
  const [phase, setPhase] = useState<Phase>('asking');
  /** A note that the task was misread, shown with another try (see isUntouched). */
  const [nudge, setNudge] = useState(false);
  /** Whether the learner has split anything yet in this practice. */
  const [everSplit, setEverSplit] = useState(false);
  const word = practice.queue[0];
  const asking = phase === 'asking';
  const result = markSplit(word, picked);
  /** Whether letters with a dagesh can be split too: only once a practice has a doubled one. */
  const doubling = useMemo(() => hasDoubled(words), [words]);
  const places = splitPlaces(word, doubling);

  const toggle = (at: number) => {
    if (!asking) return;
    setEverSplit(true);
    setNudge(false);
    setPicked((now) => (now.includes(at) ? now.filter((b) => b !== at) : [...now, at]));
  };
  const check = () => {
    // A splitting practice's words all have a split, so nothing split is never an answer there, only a stray Enter.
    if (isUntouched(word, picked, everSplit && !start)) return setNudge(true);
    setNudge(false);
    setPhase('checked');
    if (answered.has(word.word)) return;
    setAnswered(new Set([...answered, word.word]));
    setReading((r) => ({ ...r, words: r.words + 1, syllables: (r.syllables ?? 0) + word.breaks.length + 1, ms: r.ms + Math.min(Math.max(performance.now() - shownAt.current, 0), MAX_READING_MS) }));
  };
  const giveUp = () => {
    setNudge(false);
    setPicked([]);
    setPhase('shown');
    setAnswered(new Set([...answered, word.word]));
  };
  const proceed = () => {
    const after = advanceSplit(practice, phase === 'checked' && result.mark === 'right', RETRY_GAP);
    if (after.queue.length === 0) return onFinish(reading);
    setPractice(after);
    setPicked([]);
    setPhase('asking');
    shownAt.current = performance.now();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const n = Number(e.key);
      if (asking && Number.isInteger(n) && n >= 1 && n <= places.length) {
        e.preventDefault();
        toggle(places[n - 1]);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (ownKey(e, '.split-gap, .split-through')) return;
        e.preventDefault();
        if (asking) check();
        else proceed();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <QuestionRun label={title} progress={progressThrough(practice.correct + practice.missed, practice.queue.length)}>
      {header}
      <Question prompt={<Markdown copy={ui('split.prompt')} className="question-prompt" />} data-answer={word.breaks.join(' ')}>
        <SplitBox word={word} picked={picked} phase={phase} state={boxState(phase, result.mark)} letters={doubling} onToggle={toggle} />
        {/* On the first word only, and not over the note that says the same. */}
        {doubling && asking && !nudge && practice.correct + practice.missed === 0 && <Markdown copy={ui('split.doubled-hint')} className="split-hint" />}
        {asking && <AnswerButtons onCheck={check} onGiveUp={giveUp} />}
        {nudge && (
          <div className="feedback hint" role="status" data-testid="split-nudge">
            <Markdown copy={ui(doubling ? 'split.untouched-doubled' : 'split.untouched')} />
          </div>
        )}
        {phase !== 'asking' && <SplitResult word={word} picked={picked} phase={phase} onContinue={proceed} />}
      </Question>
      <p className="keys-hint">
        <NumberKeys last={places.length} /> split · <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </QuestionRun>
  );
}

/** Why a syllable is open or closed, as a sentence (open-closed.vowel and the like). */
function endText(s: Syllable): string {
  const end = syllableEnd(s);
  const key: UiKey =
    end === 'vowel' ? 'open-closed.vowel' : end === 'silent' ? 'open-closed.silent' : end === 'vowel-letter' ? 'open-closed.vowel-letter' : s.parts.at(-1)!.furtive ? 'open-closed.furtive' : 'open-closed.closing';
  return ui(key).text.replaceAll('{syllable}', s.form).replaceAll('{letter}', s.parts.at(-1)!.form);
}

const kindOf = (closed: boolean) => (closed ? 'closed' : 'open');

/**
 * The word's syllables, each on a tile like a Sight Reading letter's: how it
 * reads, whether it's open or closed, and a check, or what it was marked
 * instead. No mark after "I don't know".
 */
function SyllableCards({ syllables, wrong, phase }: { syllables: Syllable[]; wrong: number[]; phase: Phase }) {
  return (
    <Tiles label="Syllable by syllable" testId="syllable-cards">
      {syllables.map((s, i) => {
        const missed = phase !== 'shown' && wrong.includes(i);
        const kind = kindOf(s.closed);
        const said = phase === 'shown' ? '' : missed ? `, you marked it ${kindOf(!s.closed)}` : ', marked right';
        return (
          <Tile
            key={i}
            hebrew={s.form}
            reads={s.translit || '–'}
            detail={kind}
            state={phase === 'shown' ? '' : missed ? 'yours' : 'right'}
            yours={kindOf(!s.closed)}
            label={`${s.form}, ${s.translit}: ${kind}${said}`}
          />
        );
      })}
    </Tiles>
  );
}

/** What checked syllables say: which were marked the other way, and how each of those ends. */
export function OpenClosedResult({ word, marked, phase, onContinue }: { word: SplitWord; marked: boolean[]; phase: Exclude<Phase, 'asking'>; onContinue: () => void }) {
  const syllables = syllablesIn(word);
  const result = markOpenClosed(word, marked);
  return (
    <SplitFeedback word={word} phase={phase} mark={result.mark} shownHead="open-closed.shown" notes={(phase === 'shown' ? syllables : result.wrong.map((i) => syllables[i])).map(endText)} onContinue={onContinue}>
      <SyllableCards syllables={syllables} wrong={result.wrong} phase={phase} />
    </SplitFeedback>
  );
}

export function OpenClosedSession({ title, words, header, onFinish }: { title: string; words: SplitWord[]; header?: ReactNode; onFinish: () => void }) {
  const [practice, setPractice] = useState(() => startSplitPractice(words));
  /** Each syllable marked closed (true) or open (false), or not yet (undefined). */
  const [marked, setMarked] = useState<(boolean | undefined)[]>([]);
  const [phase, setPhase] = useState<Phase>('asking');
  const word = practice.queue[0];
  const syllables = syllablesIn(word);
  const allMarked = syllables.every((_, i) => marked[i] !== undefined);
  const asking = phase === 'asking';
  const result = markOpenClosed(word, marked as boolean[]);
  const box = boxState(phase, result.mark);

  const mark = (i: number, closed: boolean) => {
    if (asking) setMarked((now) => Object.assign([...now], { [i]: closed }));
  };
  /** A tap: open first, then back and forth between closed and open. */
  const toggle = (i: number) => mark(i, marked[i] === false);
  const check = () => {
    if (allMarked) setPhase('checked');
  };
  const giveUp = () => {
    setMarked([]);
    setPhase('shown');
  };
  const proceed = () => {
    const after = advanceSplit(practice, phase === 'checked' && result.mark === 'right', RETRY_GAP);
    if (after.queue.length === 0) return onFinish();
    setPractice(after);
    setMarked([]);
    setPhase('asking');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      // A syllable's number taps it; O and C mark the first syllable not marked yet, in reading order.
      const key = e.key.toLowerCase();
      const n = Number(e.key);
      const next = syllables.findIndex((_, i) => marked[i] === undefined);
      if (asking && Number.isInteger(n) && n >= 1 && n <= syllables.length) {
        e.preventDefault();
        toggle(n - 1);
      } else if (asking && (key === 'o' || key === 'c') && next >= 0) {
        e.preventDefault();
        mark(next, key === 'c');
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (ownKey(e, '.open-closed-syllable')) return;
        e.preventDefault();
        if (asking) check();
        else proceed();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <QuestionRun label={title} progress={progressThrough(practice.correct + practice.missed, practice.queue.length)}>
      {header}
      <Question prompt={<Markdown copy={ui('open-closed.prompt')} className="question-prompt" />} data-answer={syllables.map((s) => (s.closed ? 'c' : 'o')).join(' ')}>
        {/* The syllables in a box, where Sight Reading has its text box. Once checked, they stay as they were marked, the right ones green. */}
        <div className={`split-box answer-box ${box}`}>
          <ol className="open-closed-row" dir="rtl">
            {syllables.map((s, i) => {
              const on = marked[i];
              const kind = on === undefined ? '' : kindOf(on);
              const answered = phase !== 'checked' ? '' : result.wrong.includes(i) ? 'yours' : 'right';
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={`syllable open-closed-syllable ${kind} ${answered}`}
                    data-syllable={i}
                    aria-label={`${s.form}, ${s.translit}: ${kind || 'not marked'}${asking ? '. Tap to switch.' : ''}`}
                    disabled={!asking}
                    onClick={() => toggle(i)}
                  >
                    <He className="syllable-he">{s.form}</He>
                    <span className="syllable-translit">{s.translit || '–'}</span>
                    <span className={`syllable-kind ${kind ? '' : 'open-closed-unset'}`}>{kind || (asking ? 'Tap' : '–')}</span>
                    {asking && i < 9 && <kbd className="open-closed-key">{i + 1}</kbd>}
                  </button>
                </li>
              );
            })}
          </ol>
          <BoxMark state={box} />
        </div>
        {asking && <AnswerButtons canCheck={allMarked} onCheck={check} onGiveUp={giveUp} />}
        {phase !== 'asking' && <OpenClosedResult word={word} marked={marked as boolean[]} phase={phase} onContinue={proceed} />}
      </Question>
      <p className="keys-hint">
        <NumberKeys last={syllables.length} /> switch · <kbd>o</kbd> open · <kbd>c</kbd> closed · <kbd>Enter</kbd> check, then continue · <kbd>Esc</kbd> leave
      </p>
    </QuestionRun>
  );
}

/** A word from Sight Reading Vowels' bank, the exceptions or DEMO_WORDS split into its syllables, or null if it can't be. */
export function demoSplitWord(word: string): SplitWord | null {
  const item = demoWordItem(nfc(word), true, true);
  if (!item) return null;
  try {
    return { ...splitWord(item), gloss: POINTED_GLOSSES[nfc(word)] ?? GLOSSES[stripPoints(word)] ?? item.gloss };
  } catch {
    return null;
  }
}

/**
 * `demo:syllables?word=הָאָרֶץ`: the word whole, then split into its syllables.
 * Playing it steps through the syllables as they're said, in a recording whose
 * times are known (src/data/syllableTimes.json).
 */
export function SyllablesDemo({ alt, params }: DemoProps) {
  const word = useMemo(() => demoSplitWord(params.word ?? ''), [params.word]);
  const [saying, setSaying] = useState<number | null>(null);
  if (!word) return null;
  const play = () => speaker.speakTimed(word.word, (seconds) => setSaying(seconds === null ? null : syllableAt(word.word, seconds)));
  return (
    <figure className="syllables-demo" aria-label={alt}>
      <p className="syllables-demo-word">
        <RedSheva text={word.word} className="syllables-demo-he" /> <span className="word-translit">{word.translit}</span>
        {word.gloss && <span className="muted"> "{word.gloss}"</span>} <PlayButton text={word.word} onPlay={play} />
      </p>
      <SyllableRow syllables={syllablesIn(word)} saying={saying} />
    </figure>
  );
}
