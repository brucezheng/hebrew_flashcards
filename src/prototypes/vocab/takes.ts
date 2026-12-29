// A prototype for comparing recordings of the verse of the day (Genesis 1:3):
// the app's own (Avri), and four takes of a person reading it, put through
// ElevenLabs' voice changer with its voice Roee. A panel on the verse picks
// which one plays, and whether the verse stops at its main pause or goes on to
// the end. Not meant to ship: it's for listening to them side by side.
//
// The takes are cut from one recording and leveled to the same loudness as
// Avri's (-19.7 LUFS). Each word's start is from the same forced aligner as
// src/data/verseTimes.json (scripts/syllable-times.py), checked against what
// the model hears and moved where it was clearly off.

import { useSyncExternalStore } from 'react';
import { speaker } from '../../audio/speaker';

export interface Take {
  id: string;
  label: string;
  /** Under public/audio/, or null for the app's own recording (the manifest's). */
  file: string | null;
  /** The second each of the verse's six words starts, or null for the app's own times. */
  starts: number[] | null;
}

export const TAKES: Take[] = [
  { id: 'avri', label: 'Avri (now)', file: null, starts: null },
  { id: 'take-1', label: 'Take 1', file: 'takes/genesis-1-3-roee-take-1.m4a', starts: [0.18, 1.38, 2.47, 3.11, 4.51, 5.58] },
  { id: 'take-2', label: 'Take 2', file: 'takes/genesis-1-3-roee-take-2.m4a', starts: [0.18, 1.1, 2.03, 2.75, 4.15, 5.0] },
  { id: 'take-3', label: 'Take 3', file: 'takes/genesis-1-3-roee-take-3.m4a', starts: [0.52, 1.2, 2.0, 2.56, 3.83, 4.67] },
  { id: 'take-4', label: 'Take 4', file: 'takes/genesis-1-3-roee-take-4.m4a', starts: [0.16, 1.05, 2.25, 2.87, 4.44, 5.32] },
];

speaker.addSounds(Object.fromEntries(TAKES.filter((t) => t.file).map((t) => [t.id, t.file!])));

interface Choice {
  take: string;
  whole: boolean;
}

const KEY = 'proto-verse-takes';
let choice: Choice = load();
const listeners = new Set<() => void>();

function load(): Choice {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Choice> | null;
    return { take: TAKES.some((t) => t.id === saved?.take) ? saved!.take! : 'avri', whole: !!saved?.whole };
  } catch {
    return { take: 'avri', whole: false };
  }
}

export function setChoice(change: Partial<Choice>): void {
  choice = { ...choice, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    // Not saved, which is fine.
  }
  for (const l of listeners) l();
}

export function currentTake(): Take {
  return TAKES.find((t) => t.id === choice.take) ?? TAKES[0];
}

export function useTakeChoice(): Choice {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => choice,
  );
}
