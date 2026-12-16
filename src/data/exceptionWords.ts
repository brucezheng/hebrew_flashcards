import type { WordBankEntry } from '../engine/types';

// The words of Genesis 1 and Psalms 1 and 2 that Sight Reading Vowels leaves
// out (see src/data/vowelWords.ts), for the Exceptions to the Rules lesson's
// sight reading. Taken the same way as that bank, with the same Sheva codes
// (v vocal, s silent, m either), and one more: S, silent but shown, for the
// Sheva after a kamats katan, which is the clue to reading it `o`.
//
// A kamats katan is written with its own code point here, U+05C7 (ׇ), so the
// practice knows to read it `o`; it's shown as a plain Kamats, as the text has
// it. A furtive Patah needs nothing: a Patah under a final ח, ע or הּ after
// another vowel is always one. The divine name is read `adonay`.
//
// The lesson's file lists these words, spelled the same way (a test checks).

export const EXCEPTION_WORDS: (WordBankEntry & { shevas: string })[] = [
  // Furtive Patah
  { word: 'רוּחַ', count: 1, shevas: '' },
  { word: 'וְרוּחַ', count: 1, shevas: 'v' },
  { word: 'רָקִיעַ', count: 1, shevas: '' },
  { word: 'רְקִיעַ', count: 1, shevas: 'v' },
  { word: 'הָרָקִיעַ', count: 1, shevas: '' },
  { word: 'לָרָקִיעַ', count: 3, shevas: '' },
  { word: 'בִּרְקִיעַ', count: 3, shevas: 's' },
  { word: 'מַזְרִיעַ', count: 2, shevas: 's' },
  { word: 'זֹרֵעַ', count: 2, shevas: '' },
  { word: 'יוֹדֵעַ', count: 1, shevas: '' },
  { word: 'יַצְלִיחַ', count: 1, shevas: 's' },
  // Kamats katan
  { word: 'כׇּל', count: 8, shevas: '' },
  { word: 'כׇל', count: 1, shevas: '' },
  { word: 'וּבְכׇל', count: 3, shevas: 'v' },
  { word: 'וּלְכׇל', count: 2, shevas: 'v' },
  { word: 'לְאׇכְלָה', count: 2, shevas: 'vS' },
  { word: 'קׇדְשִׁי', count: 1, shevas: 'S' },
  // The divine name
  { word: 'יְהוָה', count: 5, shevas: 'v' },
];
