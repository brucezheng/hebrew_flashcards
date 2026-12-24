// The Doubling Dagesh lesson's two stepped demos, each on one word:
//
// `demo:doubled-letter`, הַמַּיִם `hammayim`: the Mem with the dagesh comes apart
// into two Mems, then the first goes with the syllable before it and the second
// starts the next one, until the word is in its three syllables.
//
// `demo:swallowed-letter`, מִן יוֹם to מִיּוֹם `miyyom`: the two words join, the Nun
// turns into the Yod after it, and the two Yods become one with a dagesh.
//
// The text for each step is the numbered list written straight after it in the
// lesson, stepped through with tour.tsx's buttons (and ← and →) under the word,
// like the letter sounds (LetterSounds.tsx). Every part of every step is laid out
// all along: a step only changes how wide the gaps are and which parts show, and
// CSS moves between them (.doubling-*, still with reduced motion). SplitSteps.tsx
// is built from the same parts, and plays by itself.

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { AutoPlayBar, AutoPlayToggle, useAutoPlay } from './AutoPlay';
import type { DemoProps } from './demos';
import { TourNav, useTourSteps } from './tour';

/** How many steps each has. */
export const DOUBLING_STEPS = 4;

/** A part's classes: shown or faded out, and in red when it's what the step is about. */
export const part = (on: boolean, red = false, more = '') => `doubling-part${on ? '' : ' is-off'}${red ? ' is-red' : ''}${more && ` ${more}`}`;
/** A width in the Hebrew's em, which the parts beside it slide along with. */
export const wide = (em: number): CSSProperties => ({ width: `${em}em` });

interface SteppedProps extends Pick<DemoProps, 'alt' | 'steps'> {
  /** How many steps the picture has. */
  pictures?: number;
  /** Plays through the steps by itself, this many ms on each. Without it, only the buttons and arrow keys move it. */
  playMs?: number;
  children: (step: number) => ReactNode;
}

export function Stepped({ alt, steps, pictures = DOUBLING_STEPS, playMs, children }: SteppedProps) {
  const root = useRef<HTMLElement>(null);
  const count = steps.length || pictures;
  const { step, last, go, move, onKeyDown, onKeyUp } = useTourSteps(count);
  const auto = useAutoPlay(root, { count: playMs && steps.length ? count : 0, index: step, advance: go, ms: playMs });
  // With no steps written, it's the last one, standing still.
  const shown = steps.length ? Math.min(step, pictures - 1) : pictures - 1;
  // Start over plays it again from the start.
  const goTo = (to: number) => {
    go(to);
    if (playMs && to === 0 && step === last) auto.resume();
  };
  const text = (html: string) => <div className="card-tour-text markdown" dangerouslySetInnerHTML={{ __html: html }} />;
  return (
    // Focusable, so ← and → work once it's clicked or tabbed to, not only from its buttons.
    <figure className="card-tour doubling-steps" aria-label={alt} tabIndex={steps.length ? 0 : undefined} onKeyDown={onKeyDown} onKeyUp={onKeyUp} ref={root}>
      <div className="doubling-stage" data-step={shown + 1} aria-hidden="true">
        {children(shown)}
      </div>
      {steps.length > 0 && (
        <div className="card-tour-tip scroll-tour-under" data-side="under">
          {/* Every step's text takes up the same place, all but this one unseen, so the page doesn't jump. */}
          <div className="scroll-tour-texts">
            {/* Not read out while it's playing by itself, only when the learner moves it. */}
            <div aria-live={auto.playing ? 'off' : 'polite'}>{text(steps[step] ?? '')}</div>
            {steps.map((html, n) => (
              <div key={n} className="scroll-tour-sizer" aria-hidden="true" inert>
                {text(html)}
              </div>
            ))}
          </div>
          <TourNav step={step} count={count} go={goTo} move={move} />
          {playMs && <AutoPlayBar auto={auto} />}
        </div>
      )}
      {playMs && steps.length > 0 && (
        <div className="doubling-play">
          <AutoPlayToggle auto={auto} />
        </div>
      )}
    </figure>
  );
}

/** What a syllable reads, under it, and whether it's open or closed. */
export function Reads({ on, kind, children }: { on: boolean; kind?: string; children: ReactNode }) {
  return (
    <span className={part(on, false, 'doubling-reads')} dir="ltr">
      <span className="doubling-translit">{children}</span>
      {kind && <span className="doubling-kind">{kind}</span>}
    </span>
  );
}

export const Red = ({ when = true, children }: { when?: boolean; children: ReactNode }) => <span className={when ? 'is-red' : undefined}>{children}</span>;

export function DoubledLetterDemo({ alt, steps }: DemoProps) {
  return (
    <Stepped alt={alt} steps={steps}>
      {(s) => (
        <>
          <div className="doubling-word he" dir="rtl" lang="he">
            <span className="doubling-group">
              הַ
              <span className="doubling-slot" style={wide(s > 0 ? 0.73 : 0)}>
                <span className={part(s > 0, s === 1 || s === 2, 'doubling-over')}>מ</span>
              </span>
              <Reads on={s > 1} kind="closed">
                ha<Red when={s === 2}>m</Red>
              </Reads>
            </span>
            <span className="doubling-slot" style={wide(s > 1 ? 0.73 : 0)} />
            <span className="doubling-group">
              <span className="doubling-group">
                <span className={part(s > 0, s === 1 || s === 3)}>מַ</span>
                <span className={part(s === 0, true, 'doubling-over')}>מַּ</span>
                <Reads on={s > 2} kind="open">
                  <Red when={s === 3}>m</Red>a
                </Reads>
              </span>
              <span className="doubling-slot" style={wide(s > 2 ? 0.67 : 0)} />
              <span className="doubling-group">
                יִם
                <Reads on={s > 2} kind="closed">
                  yim
                </Reads>
              </span>
              <Reads on={s === 2}>mayim</Reads>
            </span>
          </div>
          <div className={part(s < 2, false, 'doubling-under')}>
            <span className="doubling-translit">
              ha<Red>mm</Red>ayim
            </span>
            <span className="doubling-gloss">"the water"</span>
          </div>
        </>
      )}
    </Stepped>
  );
}

export function SwallowedLetterDemo({ alt, steps }: DemoProps) {
  return (
    <Stepped alt={alt} steps={steps}>
      {(s) => (
        <>
          <div className="doubling-word he" dir="rtl" lang="he">
            <span className="doubling-group">
              מִ
              {/* The Nun: final on its own, then in the middle of a word, then a Yod like the one after it, then gone. */}
              <span className="doubling-slot" style={wide([0.4, 0.57, 0.37, 0][s])}>
                <span className={part(s === 0, false, 'doubling-over')}>ן</span>
                <span className={part(s === 1, true, 'doubling-over')}>נ</span>
                <span className={part(s === 2, true, 'doubling-over')}>י</span>
              </span>
              <Reads on={s === 0} kind={'"from"'}>
                min
              </Reads>
            </span>
            <span className="doubling-slot" style={wide(s > 0 ? 0 : 0.93)} />
            <span className="doubling-group">
              <span className="doubling-group">
                <span className={part(s < 3)}>י</span>
                <span className={part(s === 3, true, 'doubling-over')}>יּ</span>
              </span>
              וֹם
              <Reads on={s === 0} kind={'"day"'}>
                yom
              </Reads>
            </span>
          </div>
          <div className={part(s > 0, false, 'doubling-under')}>
            <span className="doubling-translit">
              mi
              <span className="doubling-turns">
                <span className={part(s <= 1, true)}>n</span>
                <span className={part(s > 1, true, 'doubling-over')}>y</span>
              </span>
              <Red when={s === 3}>y</Red>om
            </span>
            <span className="doubling-gloss">"from the day"</span>
          </div>
        </>
      )}
    </Stepped>
  );
}
