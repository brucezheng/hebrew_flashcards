// What a sentence's parts do, in colors, for a lesson page (Lesson.tsx): the
// subject (who did it), the verb (what happened), the object (what it was done
// to), and in Hebrew, the word that marks the object (אֵת).
//
//   EnglishOrderSteps   "The dog ate the food", a part at a time in order, then swapped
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
import type { Role, RolePhrase, Shown } from './words';

/** The order the parts are picked out in, a step each: the order they come in, in Genesis 1:4 and in English. */
const REVEAL: Role[] = ['verb', 'subject', 'object', 'marker'];
const ENGLISH_REVEAL: Role[] = ['subject', 'verb', 'object'];

const roleName = (role: Shown) => protoCopy('vocab', `role-${role}`).text.trim();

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
function Part({ role, on, children, gloss, stack = false, className = '', slide }: { role?: Shown; on: boolean; children: ReactNode; gloss?: ReactNode; stack?: boolean; className?: string; /** Its key, for useSlide. */ slide?: string }) {
  const shown = !!role && on;
  // Always laid out, so nothing jumps when it shows.
  const label = (
    <span className="role-label" aria-hidden={!shown}>
      {/* Stacked, a word to a line. */}
      <span>{!role ? ' ' : stack ? roleName(role).split(' ').flatMap((w, i) => (i ? [<br key={i} />, w] : [w])) : roleName(role)}</span>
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

const positions = (el: HTMLElement) => new Map([...el.querySelectorAll<HTMLElement>('[data-key]')].map((child) => [child.dataset.key!, child.getBoundingClientRect().left]));

/**
 * Slides the children of `row` with a `data-key` from where they were to where
 * they are, when their `order` changes. Only then: a part that moves because
 * the words around it got wider eases there by itself (vocab.css).
 */
function useSlide(row: RefObject<HTMLElement | null>, order: string) {
  const drawn = useRef(order);
  const before = useRef<Map<string, number> | null>(null);
  // Where they are now, before React moves them: read while rendering, since the page still shows the last order.
  if (order !== drawn.current && row.current) before.current = positions(row.current);
  useLayoutEffect(() => {
    if (order === drawn.current) return;
    drawn.current = order;
    const el = row.current;
    const from = before.current;
    before.current = null;
    if (!el || !from || reducedMotion() || !('animate' in Element.prototype)) return;
    const to = positions(el);
    for (const child of el.querySelectorAll<HTMLElement>('[data-key]')) {
      const dx = (from.get(child.dataset.key!) ?? 0) - (to.get(child.dataset.key!) ?? 0);
      if (Math.abs(dx) < 1) continue;
      // Ones swapping places go round each other, one over the top and one under, rather than through.
      const lift = Math.abs(dx) > child.offsetWidth / 2 ? Math.sign(dx) * child.offsetHeight * 0.55 : 0;
      child.animate([{ transform: `translate(${dx}px, 0)` }, { transform: `translate(${dx / 2}px, ${lift}px)` }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' });
    }
  }, [row, order]);
}

/** "The dog ate the food": the subject, then the verb, then the object, then the two swapped. */
export function EnglishOrderSteps({ copy }: { copy: Copy }) {
  const steps = stepsOf(copy);
  const row = useRef<HTMLParagraphElement>(null);
  const swapped = (step: number) => step >= steps.length - 1 && steps.length > 4;
  return (
    <Stepped label="The dog ate the food" steps={steps}>
      {(step) => {
        const s = swapped(step);
        const shown = new Set(ENGLISH_REVEAL.slice(0, s ? 3 : step));
        const noun = (what: 'dog' | 'food', first: boolean): [string, Role] => [`${first ? 'The' : 'the'} ${what}`, first ? 'subject' : 'object'];
        const parts: { key: string; text: string; role: Role }[] = [
          { key: 'dog', ...pair(noun('dog', !s)) },
          { key: 'ate', text: 'ate', role: 'verb' },
          { key: 'food', ...pair(noun('food', s)) },
        ];
        const order = s ? [parts[2], parts[1], parts[0]] : parts;
        return <EnglishRow row={row} order={order} shown={shown} />;
      }}
    </Stepped>
  );
}

const pair = ([text, role]: [string, Role]) => ({ text, role });

function EnglishRow({ row, order, shown }: { row: RefObject<HTMLParagraphElement | null>; order: { key: string; text: string; role: Role }[]; shown: Set<Role> }) {
  useSlide(
    row,
    order.map((p) => p.key).join(),
  );
  return (
    <p ref={row} className="role-english-big" aria-hidden="true">
      {order.map((p) => (
        <Part key={p.key} slide={p.key} role={p.role} on={shown.has(p.role)} className="role-word">
          <span className="role-text">{p.text}</span>
        </Part>
      ))}
    </p>
  );
}

/** A verse's words in their roles' colors, a part at a time with `steps` (what each picks out: `reveal`, or a role more each), or all at once. */
export function RolePhraseFigure({ phrase, steps, reveal }: { phrase: RolePhrase; steps?: Copy; reveal?: Shown[][] }) {
  const items = steps ? stepsOf(steps) : [];
  if (!items.length)
    return (
      <figure className="vocab-phrase role-steps">
        <RoleSentence phrase={phrase} shown={new Set(REVEAL)} />
      </figure>
    );
  return (
    <Stepped label={phrase.reference} steps={items}>
      {(step) => <RoleSentence phrase={phrase} shown={new Set(reveal ? reveal[step] : REVEAL.slice(0, step))} />}
    </Stepped>
  );
}

function RoleSentence({ phrase, shown }: { phrase: RolePhrase; shown: Set<Shown> }) {
  const translit = useTranslitShown();
  /** How a part shows: in its role, or as a noun while that's all that's known of it, or not yet. */
  const as = (role?: Role): Shown | undefined => (!role ? undefined : shown.has(role) ? role : (role === 'subject' || role === 'object') && shown.has('noun') ? 'noun' : undefined);
  return (
    <>
      <p className="role-hebrew" dir="rtl">
        {phrase.words.map((w, i) => (
          <Part
            key={i}
            role={as(w.role) ?? w.role}
            on={!!as(w.role)}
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
              <span className="role-piece" data-role={as(piece.role)}>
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
