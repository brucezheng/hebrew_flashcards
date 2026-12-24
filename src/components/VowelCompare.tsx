import type { ReactNode } from 'react';
import { ui } from '../copy/content';
import { vowels } from '../data/alphabet';
import { nfc, withoutVowel } from '../engine/hebrew';
import type { PointedPart } from '../engine/words';
import { He } from './Hebrew';

/** The right reading and the one typed, side by side, as a look-alike's note shows its two letters. */
export const Compare = ({ right, yours }: { right: ReactNode; yours: ReactNode }) => (
  <div className="compare">
    <figure>{right}</figure>
    <figure className="yours">{yours}</figure>
  </div>
);

/** A letter, or each that reads the same way, over its name and how it reads. Left to right, as the names are. */
export const FormsFigure = ({ forms, name, translit }: { forms: string[]; name: string; translit: string }) => (
  <>
    <span className="compare-forms" dir="ltr">
      {forms.map((form) => (
        <He key={form}>{form}</He>
      ))}
    </span>
    <figcaption>
      {name} <span className="word-translit">{translit}</span>
    </figcaption>
  </>
);

/** The vowel marks that say a vowel by themselves, to show which one says what was typed. */
const VOWEL_MARKS = vowels.filter((v) => v.kind === 'long' || v.kind === 'short');

/**
 * A vowel read as another, or left out: the letter with its own vowel mark, beside
 * it with each mark that says what was typed (Tsere, Seggol for `e`), or with none.
 * `form` is the letter with its vowel, as the word shows it.
 */
export function VowelCompare({ form, part, typed }: { form: string; part: PointedPart; typed: string }) {
  const vowel = part.vowel!;
  const bare = part.letter;
  // With its dagesh, so the vowel mark is all that's different.
  const letter = withoutVowel(form);
  const marks = VOWEL_MARKS.filter((v) => v.translit === typed);
  const reads = (sound: string) => (bare.also?.includes('') ? '' : bare.translit) + sound;
  return (
    <Compare
      right={<FormsFigure forms={[form]} name={vowel.name} translit={reads(vowel.translit)} />}
      yours={
        marks.length > 0 ? (
          <FormsFigure forms={marks.map((v) => nfc(letter + v.sign))} name={marks.map((v) => v.name).join(', ')} translit={reads(typed)} />
        ) : (
          <FormsFigure forms={[letter]} name={ui('by-syllable.no-vowel').text.trim()} translit={bare.translit} />
        )
      }
    />
  );
}
