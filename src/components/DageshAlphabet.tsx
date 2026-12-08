// The `dagesh-alphabet` demo: the whole alphabet chart, with a switch between
// "Without dagesh" and "With dagesh". The letters a dagesh hardens (ב כ פ) are
// in red, and the switch changes them from Vet v, Khaf kh, Fe f to Bet b, Kaf
// k, Pe p and back: their tiles stay where they are, the dagesh fades in or out
// (see DageshFade), and the name and sound under it change. Play says those
// three as they are.

import { useMemo, useState } from 'react';
import { letters } from '../data/alphabet';
import { alphabetChart } from '../engine/chart';
import { DAGESH, nfc, stripPoints } from '../engine/hebrew';
import { taughtLetter, type TaughtLetter } from '../engine/lessons';
import type { DemoProps } from './demos';
import { He } from './Hebrew';
import { LetterChart } from './LetterChart';

/** The letters whose sound a dagesh changes, in this app's transliteration (ג ד ת sound the same either way). */
export const HARDENED = ['ב', 'כ', 'פ'];

const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));

/** A letter as its own card, with or without the dagesh: ב Vet v, or בּ Bet b. */
function form(letter: string, dagesh: boolean): TaughtLetter {
  const found = taughtLetter(nfc(dagesh ? letter + DAGESH : letter), byLetter, true);
  if (!found) throw new Error(`No letter ${letter} in the alphabet data`);
  return found;
}

/**
 * A letter whose dagesh fades in and out: the letter with its dagesh laid over
 * the bare letter, the top one faded in or out, so just the dot comes and goes,
 * where the font draws it. Screen readers get the letter as it is.
 */
export function DageshFade({ letter, dagesh, className = '' }: { letter: string; dagesh: boolean; className?: string }) {
  const bare = stripPoints(letter);
  return (
    <He className={className}>
      <span className="dagesh-fade" aria-hidden="true">
        {bare}
        <span className="dagesh-fade-dotted" style={{ opacity: dagesh ? 1 : 0 }}>
          {nfc(bare + DAGESH)}
        </span>
      </span>
      <span className="visually-hidden">{nfc(dagesh ? bare + DAGESH : bare)}</span>
    </He>
  );
}

const CHOICES = [
  { label: 'Without dagesh', dagesh: false },
  { label: 'With dagesh', dagesh: true },
];

/** The Without dagesh / With dagesh switch both Dagesh demos use. */
export function DageshSwitch({ dagesh, onChange }: { dagesh: boolean; onChange: (dagesh: boolean) => void }) {
  return (
    <div className="segmented" role="group" aria-label="Dagesh">
      {CHOICES.map((c) => (
        <button key={c.label} type="button" aria-pressed={c.dagesh === dagesh} onClick={() => onChange(c.dagesh)}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export function DageshAlphabet({ alt }: DemoProps) {
  const [dagesh, setDagesh] = useState(false);
  const items = useMemo(
    () => alphabetChart(letters).map((l) => (HARDENED.includes(l.id) ? form(l.id, dagesh) : l)),
    [dagesh],
  );
  const marked = HARDENED.map((l) => form(l, dagesh).id);
  return (
    <div className="dagesh-alphabet" role="group" aria-label={alt} data-dagesh={dagesh}>
      <DageshSwitch dagesh={dagesh} onChange={setDagesh} />
      <LetterChart
        items={items}
        marked={marked}
        alphabet
        label={alt}
        // A tile per letter, with or without its dagesh, so switching changes it in place.
        tile={(item) => stripPoints(item.id)}
        glyph={(item) => (HARDENED.includes(stripPoints(item.id)) ? <DageshFade letter={item.id} dagesh={dagesh} /> : <He>{item.id}</He>)}
      />
    </div>
  );
}
