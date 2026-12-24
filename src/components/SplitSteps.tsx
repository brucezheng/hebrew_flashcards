// The Syllable Splitting practice's intro demo, `demo:split-steps`: how to split
// a word, on הַמְּאֹרֹת `hamme'orot`, which has a vocal Sheva, a doubled letter and a
// closed syllable at the end.
//
// 1. Its vowels turn red: four of them, so four syllables.
// 2. A split fades in before each letter with a vowel, but the first.
// 3. The doubled Mem comes apart, so its split goes through it.
// 4. The Tav, with no vowel, closes the last syllable, and each syllable gets
//    how it reads and whether it's open or closed.
//
// It plays by itself, a step at a time, and can be stepped through with its
// buttons too. The text for each step is the numbered list written straight
// after it in the lesson. The parts and how they move are DoublingSteps.tsx's.

import type { DemoProps } from './demos';
import { Reads, Red, Stepped, part, wide } from './DoublingSteps';
import { He, RedVowel } from './Hebrew';

/** How many steps it has. */
export const SPLIT_STEPS = 4;

/** Long enough to read a step's text and look at the word, in ms. */
const STEP_MS = 7000;

/** A letter whose vowel mark turns red: the one in red fades in over the one in ink. */
function Marked({ letter, form, red }: { letter: string; form: string; red: boolean }) {
  return (
    <span className="doubling-group">
      <He>{form}</He>
      <span className={part(red, false, 'doubling-over')}>
        <RedVowel form={form} letter={letter} className="" />
      </span>
    </span>
  );
}

/** Where a split goes: a gap that opens as its line fades in. */
const Split = ({ on }: { on: boolean }) => (
  <span className="doubling-slot" style={wide(on ? 0.5 : 0)}>
    <span className={`split-steps-line${on ? '' : ' is-off'}`} />
  </span>
);

export function SplitStepsDemo({ alt, steps }: DemoProps) {
  return (
    <Stepped alt={alt} steps={steps} pictures={SPLIT_STEPS} playMs={STEP_MS}>
      {(s) => {
        const vowels = s < 2;
        const done = s === 3;
        return (
          <>
            <div className="doubling-word he split-steps-word" dir="rtl" lang="he">
              <span className="doubling-group">
                <Marked letter="ה" form="הַ" red={vowels} />
                <span className="doubling-slot" style={wide(s > 1 ? 0.73 : 0)}>
                  <span className={part(s > 1, s === 2, 'doubling-over')}>מ</span>
                </span>
                <Reads on={done} kind="closed">
                  ham
                </Reads>
              </span>
              <Split on={s > 0} />
              <span className="doubling-group">
                {/* Without its dagesh once it's in two. */}
                <span className={part(s > 1, s === 2)}>מְ</span>
                <span className={part(s < 2, false, 'doubling-over')}>
                  <Marked letter="מּ" form="מְּ" red={vowels} />
                </span>
                <Reads on={done} kind="open">
                  me
                </Reads>
              </span>
              <Split on={s > 0} />
              <span className="doubling-group">
                <Marked letter="א" form="אֹ" red={vowels} />
                <Reads on={done} kind="open">
                  'o
                </Reads>
              </span>
              <Split on={s > 0} />
              <span className="doubling-group">
                <Marked letter="ר" form="רֹ" red={vowels} />
                <span className={part(true, done)}>ת</span>
                <Reads on={done} kind="closed">
                  ro<Red>t</Red>
                </Reads>
              </span>
            </div>
            <div className={part(!done, false, 'doubling-under')}>
              <span className="doubling-translit">
                h<Red when={vowels}>a</Red>
                <Red when={s === 2}>mm</Red>
                <Red when={vowels}>e</Red>'<Red when={vowels}>o</Red>r<Red when={vowels}>o</Red>t
              </span>
              <span className="doubling-gloss">"the lights"</span>
            </div>
          </>
        );
      }}
    </Stepped>
  );
}
