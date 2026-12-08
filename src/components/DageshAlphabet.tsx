// The `dagesh-alphabet` demo: the whole alphabet chart, with a switch between
// "Without dagesh" and "With dagesh". The letters a dagesh hardens (ב כ פ) are
// in red, and the switch changes them from Vet v, Khaf kh, Fe f to Bet b, Kaf
// k, Pe p and back. Play says those three as they are.

import { useMemo, useState } from 'react';
import { letters } from '../data/alphabet';
import { alphabetChart } from '../engine/chart';
import { DAGESH, nfc } from '../engine/hebrew';
import { taughtLetter, type TaughtLetter } from '../engine/lessons';
import type { DemoProps } from './demos';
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

const CHOICES = [
  { label: 'Without dagesh', dagesh: false },
  { label: 'With dagesh', dagesh: true },
];

export function DageshAlphabet({ alt }: DemoProps) {
  const [dagesh, setDagesh] = useState(false);
  const items = useMemo(
    () => alphabetChart(letters).map((l) => (HARDENED.includes(l.id) ? form(l.id, dagesh) : l)),
    [dagesh],
  );
  const marked = HARDENED.map((l) => form(l, dagesh).id);
  return (
    <div className="dagesh-alphabet" role="group" aria-label={alt} data-dagesh={dagesh}>
      <div className="segmented" role="group" aria-label="Dagesh">
        {CHOICES.map((c) => (
          <button key={c.label} type="button" aria-pressed={c.dagesh === dagesh} onClick={() => setDagesh(c.dagesh)}>
            {c.label}
          </button>
        ))}
      </div>
      <LetterChart items={items} marked={marked} alphabet label={alt} />
    </div>
  );
}
