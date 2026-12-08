// The `dagesh-letter?letter=ב` demo, for a letter's page in the Dagesh lesson:
// the same Without dagesh / With dagesh switch as the alphabet, on one big
// letter whose dagesh fades in and out. Under it, the form picked: its name (to
// hear), transliteration, sound, and its note from the Letters cards.

import { useState } from 'react';
import { Markdown } from '../copy/Markdown';
import { letters } from '../data/alphabet';
import { DAGESH, nfc } from '../engine/hebrew';
import { HARDENED } from './DageshAlphabet';
import type { DemoProps } from './demos';
import { He, PlayButton } from './Hebrew';
import { Translit } from './Translit';

const card = (letter: string) => letters.find((l) => nfc(l.letter) === nfc(letter));

const CHOICES = [
  { label: 'Without dagesh', dagesh: false },
  { label: 'With dagesh', dagesh: true },
];

export function DageshLetter({ alt, params }: DemoProps) {
  const [dagesh, setDagesh] = useState(false);
  const letter = nfc(params.letter ?? '');
  const soft = card(letter);
  const hard = card(letter + DAGESH);
  if (!HARDENED.includes(letter) || !soft || !hard) return null; // a typo in the copy: the content tests catch it
  const shown = dagesh ? hard : soft;
  return (
    <div className="shin-sin dagesh-letter" role="group" aria-label={alt} data-dagesh={dagesh}>
      <div className="segmented" role="group" aria-label="Dagesh">
        {CHOICES.map((c) => (
          <button key={c.label} type="button" aria-pressed={c.dagesh === dagesh} onClick={() => setDagesh(c.dagesh)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="shin-sin-glyph">
        {/* The letter with its dagesh laid over it bare: fading that in and out fades just the dot, where the font draws it. */}
        <He className="shin-sin-letter">
          <span aria-hidden="true">
            {soft.letter}
            <span className="dagesh-letter-dotted" style={{ opacity: dagesh ? 1 : 0 }}>
              {hard.letter}
            </span>
          </span>
          <span className="visually-hidden">{shown.letter}</span>
        </He>
      </div>
      <p className="shin-sin-name">
        {shown.name}
        <PlayButton text={shown.hebrewName} label={`Say ${shown.name}`} />
      </p>
      <p className="shin-sin-sound" aria-live="polite">
        <Translit text={shown.translit} /> {shown.sound}
      </p>
      {shown.note && <Markdown copy={shown.note} className="shin-sin-note" />}
    </div>
  );
}
