// The `vav` demo, for the Holem Vav and Shureq lesson: one big ו, and a switch
// between Vav, Holem vav and Shureq. The dot fades in on top (o), in the middle
// (u), or out (v). Under it, the letter picked: its name (to hear),
// transliteration, sound, and its note from src/content/notes/letters.md.

import { useState } from 'react';
import { Markdown } from '../copy/Markdown';
import { courseLetters } from '../data/alphabet';
import { nfc } from '../engine/hebrew';
import type { DemoProps } from './demos';
import { PlayButton } from './Hebrew';
import { MarkFade } from './MarkFade';
import { Translit } from './Translit';

/** Vav, then Vav as a vowel letter: with a dot on top, and with a dot in it. */
export const VAV_FORMS = ['ו', 'וֹ', 'וּ'].map(nfc);

const CARDS = VAV_FORMS.map((form) => {
  const found = courseLetters.find((l) => nfc(l.letter) === form);
  if (!found) throw new Error(`No letter ${form} in the alphabet data`);
  return found;
});

export function VavDemo({ alt }: DemoProps) {
  const [picked, setPicked] = useState(0);
  const card = CARDS[picked];
  return (
    <div className="shin-sin vav-demo" role="group" aria-label={alt} data-picked={nfc(card.letter)}>
      <div className="segmented" role="group" aria-label="Letter">
        {CARDS.map((c, i) => (
          <button key={c.letter} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>
            {c.name}
          </button>
        ))}
      </div>
      <div className="shin-sin-glyph">
        <MarkFade forms={VAV_FORMS.slice(1)} shown={card.letter} className="shin-sin-letter" />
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
