import type { WordBankEntry } from '../engine/types';

// The words of Genesis 1 and Psalms 1 and 2 that Sight Reading Vowels leaves
// out (see src/data/vowelWords.ts), for the Vowel Mark Exceptions lesson's
// sight reading. Taken the same way as that bank, with the same Sheva codes
// (v vocal, s silent, m either). Two more have a kamats katan, לְאׇכְלָה and
// קׇדְשִׁי, but they're left out: the silent Sheva after it is the clue to
// reading it `o`, and telling a silent Sheva from a vocal one waits for the
// syllable lessons. They're in KAMATS_KATAN_AFTER_SYLLABLES instead, for Full
// Sight Reading, after them.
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
  // The divine name
  { word: 'יְהוָה', count: 5, shevas: 'v' },
];

/**
 * The two words with a kamats katan that the lesson leaves out (see the top of
 * this file), since the silent Sheva after it is what gives it away. Full Sight
 * Reading, after the syllable lessons, reads them.
 */
export const KAMATS_KATAN_AFTER_SYLLABLES: (WordBankEntry & { shevas: string })[] = [
  { word: 'לְאׇכְלָה', count: 2, shevas: 'vs' },
  { word: 'קׇדְשִׁי', count: 1, shevas: 's' },
];
