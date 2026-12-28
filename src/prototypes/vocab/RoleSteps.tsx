// What a sentence's parts do, in colors, for a lesson page (Lesson.tsx): the
// subject (who did it), the verb (what happened), the object (what it was done
// to), and in Hebrew, the word that marks the object (אֵת).
//
//   EnglishOrderSteps   "The dog saw the cat", a part at a time, then swapped
//                       around: in English, the order says who did what.
//   RolePhraseFigure    A few words of a verse in the same colors, with the
//                       English under them. Stepped through a part at a time
//                       with `steps`, or all at once without.
//
// The text for each step is a numbered list in the word's copy, one item per
// step, stepped through with tour.tsx's buttons (and ← and → once it has
// focus), as the Doubling Dagesh lesson's demos are (DoublingSteps.tsx).

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { He } from '../../components/Hebrew';
import { TourNav, useTourSteps } from '../../components/tour';
import { RichText } from '../../copy/Markdown';
import type { Copy } from '../../engine/types';
import { MAQAF } from '../../engine/phraseReading';
import { protoCopy } from './copy';
import { NO_ENGLISH, useTranslitShown } from './translit';
import type { Role, RolePhrase } from './words';

/** The order the parts are picked out in, a step each. */
const REVEAL: Role[] = ['verb', 'subject', 'object', 'marker'];

const roleName = (role: Role) => protoCopy('vocab', `role-${role}`).text.trim();

/** A numbered list's items. */
export const stepsOf = (copy: Copy): string[] =>
  copy.text
    .trim()
    .split(/\n(?=\d+\.\s)/)
    .map((item) => item.replace(/^\d+\.\s*/, '').trim());

/**
 * A part of a sentence, in its role's colors once `on`, with its gloss and what
 * it is under it. `stack`: the gloss and the label share a place, the label
 * taking it once `on`, for a word with no English (אֵת), so its longer label
 * doesn't make the part any taller or wider.
 */
function Part({ role, on, children, gloss, stack = false, className = '', slide }: { role?: Role; on: boolean; children: ReactNode; gloss?: ReactNode; stack?: boolean; className?: string; /** Its key, for useSlide. */ slide?: string }) {
  const shown = !!role && on;
  // Always laid out, so nothing jumps when it shows.
  const label = (
    <span className="role-label" aria-hidden={!shown}>
      {role ? roleName(role) : ' '}
    </span>
  );
  return (
    <span className={`role-part ${className}`} data-role={shown ? role : undefined} data-key={slide}>
      {children}
      {stack ? (
        <span className="role-foot">
          {gloss}
          {label}
        </span>
      ) : (
        <>
          {gloss}
          {label}
        </>
      )}
    </span>
  );
}

/** A stepped explainer in a card: what's drawn at step `s`, then that step's text and the buttons. */
function Stepped({ label, steps, children }: { label: string; steps: string[]; children: (step: number) => ReactNode }) {
  const { step, go, move, onKeyDown, onKeyUp } = useTourSteps(steps.length);
  const text = (src: string) => <RichText text={src} className="card-tour-text" />;
  return (
    <figure className="card-tour vocab-phrase role-steps" aria-label={label} tabIndex={0} onKeyDown={onKeyDown} onKeyUp={onKeyUp} data-step={step + 1}>
      <div className="role-stage">{children(step)}</div>
      <div className="card-tour-tip scroll-tour-under" data-side="under">
        <div className="scroll-tour-texts">
          <div aria-live="polite">{text(steps[step] ?? '')}</div>
          {steps.map((src, n) => (
            <div key={n} className="scroll-tour-sizer" aria-hidden="true" inert>
              {text(src)}
            </div>
          ))}
        </div>
        <TourNav step={step} count={steps.length} go={go} move={move} />
      </div>
    </figure>
  );
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Slides the children of `row` with a `data-key` from where they were to where they are, when `at` changes. */
function useSlide(row: RefObject<HTMLElement | null>, at: unknown) {
  const last = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const now = new Map<string, number>();
    for (const child of el.querySelectorAll<HTMLElement>('[data-key]')) now.set(child.dataset.key!, child.getBoundingClientRect().left);
    if (!reducedMotion() && 'animate' in Element.prototype)
      for (const child of el.querySelectorAll<HTMLElement>('[data-key]')) {
        const before = last.current.get(child.dataset.key!);
        const after = now.get(child.dataset.key!)!;
        if (before !== undefined && before !== after) child.animate([{ transform: `translateX(${before - after}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
      }
    last.current = now;
  }, [row, at]);
}

/** "The dog saw the cat": the verb, then the subject, then the object, then the two swapped. */
export function EnglishOrderSteps({ copy }: { copy: Copy }) {
  const steps = stepsOf(copy);
  const row = useRef<HTMLParagraphElement>(null);
  const swapped = (step: number) => step >= steps.length - 1 && steps.length > 4;
  return (
    <Stepped label="The dog saw the cat" steps={steps}>
      {(step) => {
        const s = swapped(step);
        const shown = new Set(REVEAL.slice(0, s ? 3 : step));
        const animal = (who: 'dog' | 'cat', first: boolean): [string, Role] => [`${first ? 'The' : 'the'} ${who}`, first ? 'subject' : 'object'];
        const parts: { key: string; text: string; role: Role }[] = [
          { key: 'dog', ...pair(animal('dog', !s)) },
          { key: 'saw', text: 'saw', role: 'verb' },
          { key: 'cat', ...pair(animal('cat', s)) },
        ];
        const order = s ? [parts[2], parts[1], parts[0]] : parts;
        return <EnglishRow row={row} step={step} order={order} shown={shown} />;
      }}
    </Stepped>
  );
}

const pair = ([text, role]: [string, Role]) => ({ text, role });

function EnglishRow({ row, step, order, shown }: { row: RefObject<HTMLParagraphElement | null>; step: number; order: { key: string; text: string; role: Role }[]; shown: Set<Role> }) {
  useSlide(row, step);
  return (
    <p ref={row} className="role-english-big" aria-hidden="true" data-lit={shown.size > 0 || undefined}>
      {order.map((p) => (
        <Part key={p.key} slide={p.key} role={p.role} on={shown.has(p.role)} className="role-word">
          <span className="role-text">{p.text}</span>
        </Part>
      ))}
    </p>
  );
}

/** A verse's words in their roles' colors, a part at a time with `steps`, or all at once. */
export function RolePhraseFigure({ phrase, steps }: { phrase: RolePhrase; steps?: Copy }) {
  const items = steps ? stepsOf(steps) : [];
  if (!items.length)
    return (
      <figure className="vocab-phrase role-steps">
        <RoleSentence phrase={phrase} shown={new Set(REVEAL)} />
      </figure>
    );
  return (
    <Stepped label={phrase.reference} steps={items}>
      {(step) => <RoleSentence phrase={phrase} shown={new Set(REVEAL.slice(0, step))} />}
    </Stepped>
  );
}

function RoleSentence({ phrase, shown }: { phrase: RolePhrase; shown: Set<Role> }) {
  const translit = useTranslitShown();
  const on = (role?: Role) => !!role && shown.has(role);
  return (
    <>
      <p className="role-hebrew" dir="rtl" data-lit={shown.size > 0 || undefined}>
        {phrase.words.map((w, i) => (
          <Part
            key={i}
            role={w.role}
            on={on(w.role)}
            className="role-word"
            stack={!w.meaning}
            gloss={
              <span className="role-gloss" dir="ltr">
                {w.meaning || NO_ENGLISH}
              </span>
            }
          >
            <He className="role-he">{w.joined ? w.hebrew + MAQAF : w.hebrew}</He>
            {translit && (
              <span className="role-translit" dir="ltr">
                {w.translit}
              </span>
            )}
          </Part>
        ))}
      </p>
      <p className="role-english">
        <span>
          <span className="role-quote">"</span>
          {phrase.english.map((piece, i) => (
            <span key={i}>
              {i > 0 && ' '}
              <span className="role-piece" data-role={on(piece.role) ? piece.role : undefined}>
                {piece.text}
              </span>
            </span>
          ))}
          <span className="role-quote">"</span>
        </span>
        <span className="vocab-phrase-ref">{phrase.reference}</span>
      </p>
    </>
  );
}
