// The `dagesh-notes` demo, for the Doubling Dagesh lesson: each of a dagesh's two
// jobs next to what it's like in written music. A card for each, with a switch
// that puts the dagesh in its letter and changes the note with it: a dagesh kal
// (ב `v` to בּ `b`) flattens a B, and a dagesh hazak (נ `n` to נּ `nn`) turns a
// quarter note into a half note. The flat, the hollow note and the dagesh are in
// red. The buttons play the note, on a piano, and the letter between two vowels
// (*ava*, *aba*, and the Italian *ono*, *onno*), each as it's written now.

import { useState } from 'react';
import { ui, type UiKey } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { DAGESH, nfc } from '../engine/hebrew';
import type { DemoProps } from './demos';
import { He } from './Hebrew';
import { SoundButton } from './SoundButton';
import { Switch } from './VowelMarks';

interface Card {
  name: string;
  letter: string;
  translit: { off: 'v' | 'n'; on: 'b' | 'nn' };
  says: { off: UiKey; on: UiKey };
  /** What the dagesh does to the note. */
  note: 'flat' | 'half';
}

const CARDS: Card[] = [
  { name: 'Dagesh kal', letter: 'ב', translit: { off: 'v', on: 'b' }, says: { off: 'dagesh-notes.kal-off', on: 'dagesh-notes.kal-on' }, note: 'flat' },
  { name: 'Dagesh hazak', letter: 'נ', translit: { off: 'n', on: 'nn' }, says: { off: 'dagesh-notes.hazak-off', on: 'dagesh-notes.hazak-on' }, note: 'half' },
];

/** A B on a staff: a quarter note, with a flat before it or its head hollow (a half note), either in red. */
function Staff({ flat, half }: { flat: boolean; half: boolean }) {
  const head = { cx: 56, cy: 42, rx: 7.4, ry: 5.2, transform: 'rotate(-20 56 42)' };
  return (
    <svg className="dagesh-notes-staff" viewBox="0 12 104 70" aria-hidden="true">
      {[22, 32, 42, 52, 62].map((y) => (
        <line key={y} className="staff-line" x1="2" x2="102" y1={y} y2={y} />
      ))}
      <path className={`staff-flat ${flat ? '' : 'is-off'}`} d="M0 14V51C6 47 11 42 10 37.5C9 33 3 34 0 38" transform="translate(30 0)" />
      <line className="staff-stem" x1="49" x2="49" y1="44" y2="78" />
      <ellipse className="staff-head" {...head} />
      <ellipse className={`staff-head-open ${half ? '' : 'is-off'}`} {...head} />
    </svg>
  );
}

function NoteCard({ card }: { card: Card }) {
  const [on, setOn] = useState(false);
  const flat = on && card.note === 'flat';
  const half = on && card.note === 'half';
  const dotted = nfc(card.letter + DAGESH);
  const translit = on ? card.translit.on : card.translit.off;
  return (
    <div className="dagesh-notes-card" role="group" aria-label={card.name}>
      <div className="dagesh-notes-head">
        <strong>{card.name}</strong>
        <Switch on={on} onChange={setOn} label={`${card.name}: dagesh`}>
          Dagesh
        </Switch>
      </div>
      <div className="dagesh-notes-pair">
        <div className="dagesh-notes-note">
          <Staff flat={flat} half={half} />
          <SoundButton sound={flat ? 'note:b-flat' : half ? 'note:b-half' : 'note:b'} label={`Play the note: ${flat ? 'B flat' : 'B'}, ${half ? 'a half note' : 'a quarter note'}`} />
        </div>
        <div className="dagesh-notes-sound">
          <div className="dagesh-notes-letter">
            <He className="dagesh-notes-he">
              {/* The letter with its dagesh in red, under the same letter without it in ink, so only the dagesh is red. */}
              <span className="mark-fade" aria-hidden="true">
                <span className="mark-fade-form is-red" style={{ opacity: on ? 1 : 0 }}>
                  {dotted}
                </span>
                <span className="dagesh-notes-bare">{card.letter}</span>
              </span>
              <span className="visually-hidden">{on ? dotted : card.letter}</span>
            </He>
            <span className="dagesh-notes-translit">{translit}</span>
          </div>
          <SoundButton sound={`letter:${translit}`} label={`Play its sound: ${translit}`} />
        </div>
      </div>
      <div aria-live="polite">
        <RichText text={ui(on ? card.says.on : card.says.off).text} className="dagesh-notes-says" />
      </div>
    </div>
  );
}

export function DageshNotes({ alt }: DemoProps) {
  return (
    <div className="dagesh-notes" role="group" aria-label={alt}>
      {CARDS.map((card) => (
        <NoteCard key={card.name} card={card} />
      ))}
      <Markdown copy={ui('dagesh-notes.credit')} className="dagesh-notes-credit" />
    </div>
  );
}
