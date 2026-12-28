// The pieces every question screen is made of, so they all look and act the same:
//
// - QuestionRun: a run of questions, with one bar and its count on top.
// - Question: what's asked, and what to answer it with, right on the page.
// - AnswerOption: one answer to pick, and how it looks once answered.
// - FeedbackSheet: everything said after an answer, in one sheet: a head, the
//   whole explanation, then the way on. At the foot of a phone's screen, and
//   right under the answers on a wider one.
// - CompareTiles, Tiles and Tile: the Hebrew inside an explanation.
//
// Letters to look at again (LetterRows, LookAlikeNote) are in LetterRows.tsx,
// and a lesson's own progress and Back and Next in LessonProgress.tsx.
//
// None of them handles keys: each screen does, so Enter goes on from the sheet.

import { useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { ui } from '../copy/content';
import { He } from './Hebrew';
import { usePinned } from './usePinned';

/** How an answer went. 'shown': "I don't know", so the answer was just shown. */
export type Result = 'right' | 'missed' | 'shown';

/** How far through a run of questions someone is (see progressThrough in engine/lessons.ts): never how many were right. */
export interface Progress {
  current: number;
  total: number;
  /** How much of the bar is filled, from 0 to 1. */
  fraction: number;
}

/** The bar over a run of questions, with its count beside it, then `end`: a small button or two, if the run has any (sound, help). */
export function RunProgress({ current, total, fraction, end }: Progress & { end?: ReactNode }) {
  return (
    <div className="run-progress">
      <div className="run-bar" aria-hidden="true">
        <div style={{ width: `${100 * fraction}%` }} />
      </div>
      <span className="count" data-testid="progress">
        {current} / {total}
      </span>
      {end}
    </div>
  );
}

/**
 * A run of questions. `label` is the practice's name, for screen readers: it
 * isn't shown. `end` goes after the count (RunProgress). Every run, like every
 * quick check, is as wide as the page's column, so the width doesn't change from
 * one practice to the next.
 */
export function QuestionRun({ label, progress, end, className = '', children, ...rest }: { label: string; progress: Progress; end?: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`session lesson question-run ${className}`} role="group" aria-label={label} {...rest}>
      <RunProgress {...progress} end={end} />
      {children}
    </div>
  );
}

/** What's asked and what to answer it with, on the page itself. `prompt` is the question's text, a Markdown of class `question-prompt`. */
export function Question({ prompt, className = '', children, ...rest }: { prompt: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`question ${className}`} {...rest}>
      {prompt}
      {children}
    </div>
  );
}

/** The check on the right answer, so color isn't all that tells it apart. */
export const CheckIcon = ({ label = ui('quiz.the-answer').text.trim() }: { label?: string }) => (
  <svg className="check-icon" viewBox="0 0 24 24" width="20" height="20" role="img" aria-label={label}>
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** "Your answer", on what the learner answered when it was something else. */
export const YoursLabel = ({ id }: { id?: string }) => (
  <span className="yours-label" id={id}>
    {ui('quiz.your-answer').text.trim()}
  </span>
);

/** '' while asking; 'picked' for one picked but not checked yet; then the right one, the learner's missed pick, and the rest. */
export type OptionState = '' | 'picked' | 'right' | 'yours' | 'dim';

/** Where an option stands once `chosen` is picked (null while asking). */
export const optionState = <T,>(option: T, answer: T, chosen: T | null): OptionState => (chosen === null ? '' : option === answer ? 'right' : option === chosen ? 'yours' : 'dim');

/**
 * One answer to pick, inside `<div className="options">`: a column of them
 * (past a phone's width, two or three go in a row and four two by two), or with `options-letters` a grid of
 * Hebrew letters. `n` is its number key, hinted at until it's answered.
 */
export function AnswerOption({ state, n, className = '', children, ...rest }: { state: OptionState; n?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const asking = state === '' || state === 'picked';
  return (
    <button type="button" className={`option ${state} ${className}`} disabled={!asking} {...rest}>
      <span className="option-label">{children}</span>
      {asking && n !== undefined && <kbd>{n}</kbd>}
      {state === 'right' && <CheckIcon />}
      {state === 'yours' && <YoursLabel />}
    </button>
  );
}

/** What a sheet says: TranslitAnswer takes these to show the sheet for a typed answer. */
export interface Feedback {
  result: Result;
  /** "Correct", "Close!"… (feedbackHead in TranslitAnswer.tsx). */
  head?: ReactNode;
  /** The whole explanation. */
  children?: ReactNode;
}

/**
 * Everything there is to say after an answer, ending with the way on. Put it
 * right after the answers. On a wide screen that's where it shows, in the page,
 * all of it (SHEET_IN_PAGE). On a phone it's pinned to the foot of the screen,
 * as tall as what it says up to about two thirds of the screen: past that it
 * scrolls, with the way on still at its foot. The page moves up, if it can, so
 * the answers stay in sight over it, and moves back once it's gone. With `keep`,
 * that's what stays in sight instead (the word it's about), and again each time
 * it's another one.
 */
export function FeedbackSheet({
  result,
  head,
  children,
  aside,
  onContinue,
  continueLabel = 'Continue',
  continueRef,
  keep,
  testId = 'lesson-feedback',
}: Feedback & {
  /** Something that isn't about the answer (a tip), after the explanation. */
  aside?: ReactNode;
  onContinue: () => void;
  continueLabel?: ReactNode;
  continueRef?: Ref<HTMLButtonElement>;
  keep?: HTMLElement | null;
  testId?: string;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  /** Marks where the answers end. */
  const after = useRef<HTMLSpanElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const inPage = useSheetInPage();
  usePinned(
    sheet,
    () => {
      if (body.current) setScrolls(body.current.scrollHeight > body.current.clientHeight + 1);
    },
    !inPage,
  );

  /** Where the page was before it moved for the sheet. */
  const before = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!after.current || !sheet.current) return;
    // Another one: what's said about it starts at its top.
    if (body.current) body.current.scrollTop = 0;
    let by: number;
    if (inPage) by = scrollToSheet(after.current, sheet.current);
    else if (keep) by = scrollToShow(keep, sheet.current);
    else {
      const clear = scrollToClear(after.current, sheet.current);
      by = clear.by;
      if (clear.room !== null) sheet.current.style.setProperty('--room', `${clear.room}px`);
    }
    if (by === 0) return;
    before.current ??= window.scrollY;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: by, behavior: still ? 'instant' : 'smooth' });
  }, [keep, inPage]);
  useLayoutEffect(
    () => () => {
      if (before.current !== null) window.scrollTo({ top: before.current, behavior: 'instant' });
      before.current = null;
    },
    [],
  );

  return (
    <>
      <span ref={after} className="sheet-after" />
      <div ref={sheet} className={`sheet ${inPage ? 'in-page' : 'pinned'} ${result}`} data-result={result}>
        <div ref={body} className={`sheet-body ${scrolls && !inPage ? 'scrolls' : ''}`} tabIndex={scrolls && !inPage ? 0 : undefined}>
          <div className="sheet-said" data-testid={testId} role="status">
            {head && <p className="sheet-head">{head}</p>}
            {children}
          </div>
          {aside}
        </div>
        <button ref={continueRef} type="button" className="primary wide" onClick={onContinue} data-testid="continue">
          {continueLabel} <kbd>Enter</kbd>
        </button>
      </div>
    </>
  );
}

/** Wide enough that the sheet goes in the page, right under the answers, instead of being pinned to the foot of the screen. `.sheet.in-page` in styles.css is how it looks there. */
export const SHEET_IN_PAGE = '(min-width: 521px)';

/** Whether the screen is wide enough for the sheet to go in the page (SHEET_IN_PAGE), kept up to date as the window changes. */
function useSheetInPage(): boolean {
  const [inPage, setInPage] = useState(() => (typeof window !== 'undefined' && window.matchMedia?.(SHEET_IN_PAGE).matches) || false);
  useLayoutEffect(() => {
    const query = window.matchMedia?.(SHEET_IN_PAGE);
    if (!query) return;
    const changed = () => setInPage(query.matches);
    changed();
    query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
  }, []);
  return inPage;
}

/** The gap left between the answers and the sheet, and over them. */
const CLEAR = 12;

/** Where the sheet's top comes to rest, not where its way in has it now. */
const restingTop = (sheet: HTMLElement) => window.innerHeight - parseFloat(getComputedStyle(sheet).bottom || '0') - sheet.offsetHeight;

/** How far to scroll, up or down, so that `el` is between the top of the screen and the sheet: its top, if it doesn't all fit. */
function scrollToShow(el: HTMLElement, sheet: HTMLElement): number {
  const { top, bottom } = el.getBoundingClientRect();
  const over = top - CLEAR;
  return over < 0 ? over : Math.min(over, Math.max(0, bottom + CLEAR - restingTop(sheet)));
}

/**
 * In the page (a wide screen): how far to scroll down so the whole sheet, down
 * to its way on, is on screen, though never so far that the question itself
 * goes off the top (the bar over it can).
 */
function scrollToSheet(end: HTMLElement, sheet: HTMLElement): number {
  // Where it comes to rest: its way in moves it (a transform), which offsetHeight and the end of the answers leave out.
  const gap = parseFloat(getComputedStyle(sheet).marginTop || '0');
  const by = Math.max(0, end.getBoundingClientRect().bottom + gap + sheet.offsetHeight + CLEAR - window.innerHeight);
  const head = end.closest('.question');
  return head ? Math.min(by, Math.max(0, head.getBoundingClientRect().top - CLEAR)) : by;
}

/**
 * How far to scroll so that what comes before `end` is clear of the sheet. When
 * there isn't room for all of it, the answers that matter are (the right one and
 * the learner's own), or as many as fit from the top. It never scrolls the
 * question's bar and prompt off the top: when that's what it would take, it
 * stops with them at the top and gives the sheet `room`, how tall it can be with
 * those answers still clear of it (the sheet keeps to about 40% of the screen at
 * least, and scrolls inside).
 */
function scrollToClear(end: HTMLElement, sheet: HTMLElement): { by: number; room: number | null } {
  const top = restingTop(sheet);
  const under = end.getBoundingClientRect().top + CLEAR - top;
  const marked = [...(end.parentElement?.querySelectorAll('.option.right, .option.yours, .word-entry, .answer-box') ?? [])].map((el) => el.getBoundingClientRect());
  let by = under;
  /** Where what matters ends, before scrolling. */
  let last = end.getBoundingClientRect().top;
  if (marked.length > 0) {
    /** As far as it can go with the first of them still on screen. */
    const first = Math.min(...marked.map((r) => r.top)) - CLEAR;
    last = Math.max(...marked.map((r) => r.bottom));
    if (under > first) by = Math.min(last + CLEAR - top, first);
  }
  by = Math.max(0, by);
  const head = end.closest('.question-run')?.querySelector('.run-progress') ?? end.closest('.question');
  if (!head) return { by, room: null };
  const most = Math.max(0, head.getBoundingClientRect().top - CLEAR);
  if (by <= most) return { by, room: null };
  const foot = parseFloat(getComputedStyle(sheet).bottom || '0');
  return { by: most, room: Math.floor(window.innerHeight - foot - (last - most) - CLEAR) };
}

/**
 * The answer and what the learner answered instead, side by side, the same
 * size, so the difference shows. Each is a TileFigure, or anything else that
 * goes in a figure.
 */
export function CompareTiles({ right, yours }: { right: ReactNode; yours: ReactNode }) {
  return (
    <div className="compare-tiles">
      <figure className="right">{right}</figure>
      <figure className="yours">
        {yours}
        <YoursLabel />
      </figure>
    </div>
  );
}

/** A letter (or anything drawn big) over its name, and how it reads. */
export function TileFigure({ glyph, name, reads }: { glyph: ReactNode; name: ReactNode; reads?: ReactNode }) {
  return (
    <>
      <span className="compare-glyph">{glyph}</span>
      <figcaption>
        <strong>{name}</strong> {reads}
      </figcaption>
    </>
  );
}

/** A word's letters or syllables, each on a tile, right to left. */
export function Tiles({ label, children, testId }: { label: string; children: ReactNode; testId?: string }) {
  return (
    <ol className="tiles" dir="rtl" aria-label={label} data-testid={testId}>
      {children}
    </ol>
  );
}

/**
 * One tile: a letter or syllable over how it reads. Read right, it has a check;
 * missed, "you: h" says what was answered for it. '' marks neither. `label` says
 * all of it to a screen reader.
 */
export function Tile({ hebrew, reads, detail, state, yours, label, title }: { hebrew: ReactNode; reads: ReactNode; detail?: ReactNode; state: '' | 'right' | 'yours'; yours?: ReactNode; label: string; title?: string }) {
  return (
    <li className={`tile ${state}`} data-state={state === 'yours' ? 'missed' : state || 'shown'} aria-label={label} title={title}>
      <He>{hebrew}</He>
      <span className="tile-reads" dir="ltr">
        {reads}
      </span>
      {detail && (
        <span className="tile-detail" dir="ltr">
          {detail}
        </span>
      )}
      <TileMark state={state} yours={yours} />
    </li>
  );
}

/** Under a tile: a check, or "you: h". What it stands for is in the tile's own label. */
export function TileMark({ state, yours }: { state: '' | 'right' | 'yours'; yours?: ReactNode }) {
  if (state === '') return null;
  if (state === 'right') {
    return (
      <span className="tile-mark" aria-hidden="true">
        <CheckIcon />
      </span>
    );
  }
  const [before, after] = ui('quiz.tile-yours').text.trim().split('{typed}');
  return (
    <span className="tile-yours" dir="ltr" aria-hidden="true">
      {before}
      {yours}
      {after}
    </span>
  );
}
