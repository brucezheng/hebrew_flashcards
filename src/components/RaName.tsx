// The `ra-name` demo, in the Alphabets lesson: how Egyptian wrote Ra's name,
// one character at a time. The name is three characters, a mouth, an arm and
// the sun, left to right:
//
//   1. All three, counted 1, 2, 3 under them. Nothing moves yet: the learner is
//      likely still scrolling to it.
//   2. The mouth in red, the others faded back, with its sound under it: r.
//   3. The arm in red, with its sound: a. The mouth keeps its r.
//   4. The sun in red, with its meaning, "sun", and "not pronounced".
//   5. The point: the mouth and the arm together are the sound, ra*, and the sun
//      is only a meaning.
//   6. Something everyday that works the same way: a brand name next to its logo
//      (Nike and its swoosh), with a ? under the swoosh. Is it pronounced?
//   7. No: the name is the sound, NY-kee, and the swoosh is only a meaning.
//   8. The two side by side: NIKE over the mouth and the arm, under "sound",
//      and the swoosh over the sun, under "only a meaning".
//
// The text for each step is the numbered list written straight after
// `![…](demo:ra-name)` in the lesson. Like the abjad steps (AbjadSteps.tsx), it
// steps with tour.tsx's buttons (and ← and →), with the step's text under it.
// Nothing moves from place to place here, so each step is only which parts show
// and which character is red (data-step on the stage, in styles.css), and CSS
// fades between them, in either direction. With reduced motion the step just
// shows.

import '@fontsource/noto-sans-egyptian-hieroglyphs/egyptian-hieroglyphs-400.css';
import type { DemoProps } from './demos';
import { TourNav, useTourSteps } from './tour';

/** The characters of Ra's name, in writing order, and what each one gives it. */
export const RA_NAME = [
  { id: 'mouth', glyph: '𓂋', sound: 'r' },
  { id: 'arm', glyph: '𓂝', sound: 'a' },
  { id: 'sun', glyph: '𓇳', meaning: 'sun' },
] as const;

/** How many steps it has: the three characters, each one in turn, the point, the logo and its answer, then the two side by side. */
export const RA_STEPS = 8;

/** A swoosh, roughly like Nike's, in a 100 × 40 box. */
const SWOOSH = 'M 12 14 C 2 26, 4 38, 22 36 C 34 35, 60 22, 99 4 C 62 18, 36 28, 26 29 C 14 30, 9 24, 12 14 Z';

export function RaName({ alt, steps }: DemoProps) {
  const count = steps.length || RA_STEPS;
  const { step, go, move, onKeyDown, onKeyUp } = useTourSteps(count);
  // With no steps written, it's the last step, standing still.
  const shown = steps.length ? Math.min(step, RA_STEPS - 1) : RA_STEPS - 1;
  const text = (html: string) => <div className="card-tour-text markdown" dangerouslySetInnerHTML={{ __html: html }} />;

  return (
    // Focusable, so ← and → work once it's clicked or tabbed to, not only from its buttons.
    <figure className="card-tour ra-name" aria-label={alt} tabIndex={steps.length ? 0 : undefined} onKeyDown={onKeyDown} onKeyUp={onKeyUp}>
      <div className="ra-stages" data-step={shown + 1} aria-hidden="true">
        <div className="ra-stage ra-glyphs">
          {RA_NAME.map((c, i) => (
            <div key={c.id} className="ra-glyph" data-ra={c.id} style={{ gridColumn: i + 1 }}>
              {c.glyph}
            </div>
          ))}
          {RA_NAME.map((c, i) => (
            <div key={c.id} className="ra-count" data-ra={c.id} style={{ gridColumn: i + 1 }}>
              {i + 1}
            </div>
          ))}
          {RA_NAME.map((c, i) =>
            'sound' in c ? (
              <div key={c.id} className="ra-sound" data-ra={c.id} style={{ gridColumn: i + 1 }}>
                {c.sound}
              </div>
            ) : (
              <div key={c.id} className="ra-meaning" data-ra={c.id} style={{ gridColumn: i + 1 }}>
                "{c.meaning}"
              </div>
            ),
          )}
          <div className="ra-sound ra-whole">
            ra<sup>*</sup>
          </div>
          <div className="ra-note ra-silent">not pronounced</div>
          <div className="ra-note ra-kind ra-kind-sound">a sound</div>
          <div className="ra-note ra-kind ra-kind-meaning">only a meaning</div>
        </div>
        {/* The same idea in a logo: the name is read out loud, the swoosh isn't. */}
        <div className="ra-stage ra-logo">
          <div className="ra-brand">NIKE</div>
          <svg className="ra-swoosh" viewBox="0 0 100 40">
            <path d={SWOOSH} fill="currentColor" />
          </svg>
          <div className="ra-sound ra-brand-sound">NY-kee</div>
          <div className="ra-ask">?</div>
          <div className="ra-note ra-brand-kind">a sound</div>
          <div className="ra-note ra-swoosh-kind">only a meaning</div>
        </div>
        {/* Both together: the logo over Ra's name, the sound on one side, the meaning on the other. */}
        <div className="ra-stage ra-compare">
          <div className="ra-head">sound</div>
          <div className="ra-head ra-right">only a meaning</div>
          <div className="ra-brand">NIKE</div>
          <svg className="ra-swoosh ra-right" viewBox="0 0 100 40">
            <path d={SWOOSH} fill="currentColor" />
          </svg>
          <div className="ra-pair">
            {RA_NAME.filter((c) => 'sound' in c).map((c) => (
              <span key={c.id} className="ra-glyph">
                {c.glyph}
              </span>
            ))}
          </div>
          <div className="ra-glyph ra-right">{RA_NAME[2].glyph}</div>
          <div className="ra-divider" />
        </div>
      </div>
      {steps.length > 0 && (
        <div className="card-tour-tip scroll-tour-under" data-side="under">
          {/* Every step's text takes up the same place, all but this one unseen, so the page doesn't jump. */}
          <div className="scroll-tour-texts">
            <div aria-live="polite">{text(steps[step] ?? '')}</div>
            {steps.map((html, n) => (
              <div key={n} className="scroll-tour-sizer" aria-hidden="true" inert>
                {text(html)}
              </div>
            ))}
          </div>
          <TourNav step={step} count={count} go={go} move={move} />
        </div>
      )}
    </figure>
  );
}
