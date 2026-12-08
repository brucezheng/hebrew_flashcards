// The `vav` demo, for the Holem Vav and Shuruk lesson: one big ו, and a switch
// between Vav, Holem vav/male and Shuruk. Between Holem vav and Shuruk the dot
// slides from the top (o) to the middle (u) and back; to or from Vav it fades
// out or in where it is (v). Under it, the letter picked: its name (to hear),
// transliteration, sound, and its note from src/content/notes/letters.md.

import { useState } from 'react';
import { Markdown } from '../copy/Markdown';
import { courseLetters } from '../data/alphabet';
import { nfc } from '../engine/hebrew';
import type { DemoProps } from './demos';
import { He, PlayButton } from './Hebrew';
import { Translit } from './Translit';

/** Vav, then Vav as a vowel letter: with a dot on top, and with a dot in it. */
export const VAV_FORMS = ['ו', 'וֹ', 'וּ'].map(nfc);

const CARDS = VAV_FORMS.map((form) => {
  const found = courseLetters.find((l) => nfc(l.letter) === form);
  if (!found) throw new Error(`No letter ${form} in the alphabet data`);
  return found;
});

/**
 * Where the dot's middle is, in em from the top left of a bare ו set in Noto
 * Serif Hebrew with a line height of 1, for וֹ and וּ: measured from that font's
 * own, like DOT_LEFT in ShinSinDemo.tsx, so the moving dot lands where the real
 * one is drawn. Measure again if the Hebrew font changes.
 */
const DOT: Record<string, { left: number; top: number }> = {
  [VAV_FORMS[1]]: { left: 0.134, top: 0.089 },
  [VAV_FORMS[2]]: { left: 0.103, top: 0.502 },
};

export function VavDemo({ alt }: DemoProps) {
  /** The form picked, and the one before it (so the dot only slides from one place to the other, never while it fades in). */
  const [{ picked, from }, setPick] = useState({ picked: 0, from: 0 });
  /** Where the dot is: the vowel form picked, or with Vav, the last one (it fades out there). */
  const [place, setPlace] = useState(VAV_FORMS[1]);
  const pick = (i: number) => {
    setPick({ picked: i, from: picked });
    if (i > 0) setPlace(VAV_FORMS[i]);
  };
  const card = CARDS[picked];
  const dot = DOT[place];
  const slides = picked > 0 && from > 0;
  return (
    <div className="shin-sin vav-demo" role="group" aria-label={alt} data-picked={nfc(card.letter)}>
      <div className="segmented" role="group" aria-label="Letter">
        {CARDS.map((c, i) => (
          <button key={c.letter} type="button" aria-pressed={i === picked} onClick={() => pick(i)}>
            {c.name}
          </button>
        ))}
      </div>
      <div className="shin-sin-glyph">
        {/* A bare ו with a dot of its own, so the dot can move. Screen readers get the letter as written. */}
        <He className="shin-sin-letter">
          <span aria-hidden="true">
            ו
            <span
              className={`shin-sin-dot vav-dot${slides ? ' slides' : ''}`}
              style={{ left: `${dot.left}em`, top: `${dot.top - 0.039}em`, opacity: picked > 0 ? 1 : 0 }}
            />
          </span>
          <span className="visually-hidden">{card.letter}</span>
        </He>
      </div>
      <p className="shin-sin-name">
        {card.name}
        <PlayButton text={card.hebrewName} label={`Say ${card.name}`} />
      </p>
      <p className="shin-sin-sound" aria-live="polite">
        <Translit text={card.translit} /> {card.sound}
      </p>
      {card.note && <Markdown copy={card.note} className="shin-sin-note" />}
    </div>
  );
}
