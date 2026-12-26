import type { WordBankEntry } from '../engine/types';

// The words of Genesis 2:1–3 that the Genesis 1 and Psalms banks (vowelWords.ts,
// exceptionWords.ts) don't have, for Reading Practice: Genesis 1, which reads the
// whole creation narrative, Genesis 1:1–2:3 (src/data/phrases.ts). Taken the same
// way as those banks, from the Westminster Leningrad Codex (the `morphhb` npm
// package, wlc/Gen.xml), with the Shevas marked the same way: v vocal, s silent,
// e silent but said by some readers. A Kamats said o (kamats katan) is written
// with its own code point (U+05C7), as in exceptionWords.ts. No other practice
// asks them, so they have no recordings: they're said with the device's voice.

export const CREATION_WORDS: (WordBankEntry & { shevas: string })[] = [
  { word: 'וַיְכֻלּוּ', count: 1, shevas: 'e', gloss: 'and they were finished' },
  { word: 'וְכׇל', count: 1, shevas: 'v', gloss: 'and all' },
  { word: 'צְבָאָם', count: 1, shevas: 'v', gloss: 'their host' },
  { word: 'וַיְכַל', count: 1, shevas: 'e', gloss: 'and he finished' },
  { word: 'הַשְּׁבִיעִי', count: 3, shevas: 'v', gloss: 'the seventh' },
  { word: 'מְלַאכְתּוֹ', count: 3, shevas: 'vs', gloss: 'his work' },
  { word: 'וַיִּשְׁבֹּת', count: 1, shevas: 's', gloss: 'and he rested' },
  { word: 'מִכׇּל', count: 2, shevas: '', gloss: 'from all' },
  { word: 'וַיְקַדֵּשׁ', count: 1, shevas: 's', gloss: 'and he made holy' },
  { word: 'שָׁבַת', count: 1, shevas: '', gloss: 'he rested' },
  { word: 'לַעֲשׂוֹת', count: 1, shevas: '', gloss: 'to make' },
];
