// The recordings the Doubling Dagesh lesson plays, in public/audio/ (its credits
// are `italian-words.credit` and `dagesh-notes.credit` in ui.md):
//
// - notes/: one piano note, as a B or a B flat (a half step lower). A quarter
//   note is held at 150 bpm (0.4 seconds), and a half note is twice that.
// - letters/: a consonant between two a's (*ava*, *aba*, *ama*), from the
//   recordings Wikipedia's IPA articles use. *amma* is *ama* with its m held
//   for longer.
// - italian/: one Italian speaker saying *nono* and *nonno*, and the same two
//   recordings without their first n, *ono* and *onno*.

/** Every recording's file in public/audio/, by the key the speaker plays it by (`speaker.addSounds`). */
export const LESSON_SOUNDS = {
  'note:b': 'notes/b-quarter.mp3',
  'note:b-flat': 'notes/b-flat-quarter.mp3',
  'note:b-half': 'notes/b-half.mp3',
  'letter:v': 'letters/ava.mp3',
  'letter:b': 'letters/aba.mp3',
  'letter:m': 'letters/ama.mp3',
  'letter:mm': 'letters/amma.mp3',
  'italian:nono': 'italian/nono.mp3',
  'italian:nonno': 'italian/nonno.mp3',
  'italian:ono': 'italian/ono.mp3',
  'italian:onno': 'italian/onno.mp3',
} satisfies Record<string, string>;

export type LessonSound = keyof typeof LESSON_SOUNDS;

export interface ItalianWord {
  word: string;
  meaning: string;
  sound: LessonSound;
  /** The word without its first n, where the only n left is the one that differs. */
  rest: LessonSound;
  /** The sounds of `rest`, in order, and how long each lasts in the recording, in milliseconds. */
  sounds: { text: string; ms: number }[];
}

export const ITALIAN_WORDS: ItalianWord[] = [
  { word: 'nono', meaning: 'ninth', sound: 'italian:nono', rest: 'italian:ono', sounds: [{ text: 'o', ms: 210 }, { text: 'n', ms: 50 }, { text: 'o', ms: 165 }] },
  { word: 'nonno', meaning: 'grandfather', sound: 'italian:nonno', rest: 'italian:onno', sounds: [{ text: 'o', ms: 140 }, { text: 'nn', ms: 160 }, { text: 'o', ms: 175 }] },
];
