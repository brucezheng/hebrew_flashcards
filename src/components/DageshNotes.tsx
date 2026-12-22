// The `dagesh-notes` demo, for the Doubling Dagesh lesson: each of a dagesh's two
// jobs next to what it's like in written music. A card for each, with a switch
// that puts the dagesh in its letter and changes the note with it: a dagesh kal
// (ב `v` to בּ `b`) flattens a B, and a dagesh hazak (מ `m` to מּ `mm`) turns a
// quarter note into a half note. The flat, the hollow note and the dagesh are in
// red. The button by the note plays it on a piano, as it's written now.

import { useEffect, useRef, useState } from 'react';
import { ui, type UiKey } from '../copy/content';
import { Markdown, RichText } from '../copy/Markdown';
import { DAGESH, nfc } from '../engine/hebrew';
import type { DemoProps } from './demos';
import { He, SpeakerIcon } from './Hebrew';
import { Switch } from './VowelMarks';

/**
 * The notes, in public/audio/notes/: one recording of a piano, by Alexander Holm
 * (see `dagesh-notes.credit`), as a B or a B flat. A quarter note is held at
 * 150 bpm (0.4 seconds), and a half note is twice that.
 */
const NOTES = { b: 'b-quarter', flat: 'b-flat-quarter', half: 'b-half' };
type Note = keyof typeof NOTES;

interface Card {
  name: string;
  letter: string;
  translit: { off: string; on: string };
  says: { off: UiKey; on: UiKey };
  /** What the dagesh does to the note. */
  note: 'flat' | 'half';
}

const CARDS: Card[] = [
  { name: 'Dagesh kal', letter: 'ב', translit: { off: 'v', on: 'b' }, says: { off: 'dagesh-notes.kal-off', on: 'dagesh-notes.kal-on' }, note: 'flat' },
  { name: 'Dagesh hazak', letter: 'מ', translit: { off: 'm', on: 'mm' }, says: { off: 'dagesh-notes.hazak-off', on: 'dagesh-notes.hazak-on' }, note: 'half' },
];

/** Plays the notes, one at a time. They're loaded with the demo, so one plays as soon as it's pressed. */
function useNotes() {
  const loaded = useRef<Partial<Record<Note, HTMLAudioElement>>>({});
  useEffect(() => {
    const notes = loaded.current;
    for (const [note, file] of Object.entries(NOTES)) {
      const audio = new Audio(`${import.meta.env.BASE_URL}audio/notes/${file}.mp3`);
      audio.preload = 'auto';
      notes[note as Note] = audio;
    }
    return () => Object.values(notes).forEach((audio) => audio.pause());
  }, []);
  return (note: Note) => {
    Object.values(loaded.current).forEach((audio) => audio.pause());
    const audio = loaded.current[note];
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {}); // interrupted by another note, or it couldn't load
  };
}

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

function NoteCard({ card, play }: { card: Card; play: (note: Note) => void }) {
  const [on, setOn] = useState(false);
  const flat = on && card.note === 'flat';
  const half = on && card.note === 'half';
  const dotted = nfc(card.letter + DAGESH);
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
          <button type="button" className="play" aria-label={`Play the note: ${flat ? 'B flat' : 'B'}, ${half ? 'a half note' : 'a quarter note'}`} title="Play the note" onClick={() => play(flat ? 'flat' : half ? 'half' : 'b')}>
            <SpeakerIcon />
          </button>
        </div>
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
          <span className="dagesh-notes-translit">{on ? card.translit.on : card.translit.off}</span>
        </div>
      </div>
      <div aria-live="polite">
        <RichText text={ui(on ? card.says.on : card.says.off).text} className="dagesh-notes-says" />
      </div>
    </div>
  );
}

export function DageshNotes({ alt }: DemoProps) {
  const play = useNotes();
  return (
    <div className="dagesh-notes" role="group" aria-label={alt}>
      {CARDS.map((card) => (
        <NoteCard key={card.name} card={card} play={play} />
      ))}
      <Markdown copy={ui('dagesh-notes.credit')} className="dagesh-notes-credit" />
    </div>
  );
}
