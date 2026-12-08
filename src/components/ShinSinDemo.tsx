// The `shin-sin` demo: one ש, and a switch between Shin and Sin that slides its
// dot from the right arm to the left one and back. Under it, the letter picked:
// its name (to hear), transliteration, sound, and its note from the Letters
// cards (src/content/notes/letters.md).

import { useState } from 'react';
import { Markdown } from '../copy/Markdown';
import { letters } from '../data/alphabet';
import { nfc } from '../engine/hebrew';
import type { DemoProps } from './demos';
import { He, PlayButton } from './Hebrew';
import { Translit } from './Translit';

/**
 * Where the dot's middle is, in em from the left of a bare ש set in Noto Serif
 * Hebrew (the app's Hebrew font) with a line height of 1: measured from that
 * font's own שׁ and שׂ, so the moving dot lands where the real one is drawn.
 */
const DOT_LEFT = { shin: 0.627, sin: 0.168 };

const card = (letter: string) => {
  const found = letters.find((l) => nfc(l.letter) === nfc(letter));
  if (!found) throw new Error(`No letter ${letter} in the alphabet data`);
  return found;
};

// Sin on the left of the switch, the side its dot is on. Shin is still the one
// shown first.
const CHOICES = [
  { id: 'sin', card: card('שׂ') },
  { id: 'shin', card: card('שׁ') },
] as const;
const FIRST = CHOICES.findIndex((c) => c.id === 'shin');

export function ShinSinDemo({ alt }: DemoProps) {
  const [picked, setPicked] = useState(FIRST);
  const { id, card } = CHOICES[picked];
  return (
    <div className="shin-sin" role="group" aria-label={alt} data-picked={id}>
      <div className="segmented" role="group" aria-label="Letter">
        {CHOICES.map((c, i) => (
          <button key={c.id} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>
            {c.card.name}
          </button>
        ))}
      </div>
      <div className="shin-sin-glyph">
        {/* A bare ש with a dot of its own on top, so the dot can move. Screen readers get the letter as written. */}
        <He className="shin-sin-letter">
          <span aria-hidden="true">
            ש
            <span className="shin-sin-dot" style={{ left: `${DOT_LEFT[id]}em` }} />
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
