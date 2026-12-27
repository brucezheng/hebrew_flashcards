// The vocab prototype's words. One has a word lesson (elohim); the rest are
// samples, so a review has more than one word in it. Every word has a recording
// (public/audio/manifest.json), checked in vocab.test.ts.

export interface VocabWord {
  id: string;
  hebrew: string;
  translit: string;
  /** The main meaning, as the questions use it. */
  meaning: string;
  /** Its other meanings, shown on the card. */
  also?: string;
}

export const ELOHIM: VocabWord = {
  id: 'elohim',
  hebrew: 'אֱלֹהִים',
  translit: 'elohim',
  meaning: 'God',
  also: 'gods, spiritual beings',
};

export const SAMPLE_WORDS: VocabWord[] = [
  { id: 'melekh', hebrew: 'מֶלֶךְ', translit: 'melekh', meaning: 'king' },
  { id: 'erets', hebrew: 'אֶרֶץ', translit: 'erets', meaning: 'earth', also: 'land' },
  { id: 'or', hebrew: 'אוֹר', translit: 'or', meaning: 'light' },
  { id: 'tov', hebrew: 'טוֹב', translit: 'tov', meaning: 'good' },
  { id: 'yom', hebrew: 'יוֹם', translit: 'yom', meaning: 'day' },
  { id: 'nefesh', hebrew: 'נֶפֶשׁ', translit: 'nefesh', meaning: 'soul', also: 'life, living being' },
];

export const WORDS: VocabWord[] = [ELOHIM, ...SAMPLE_WORDS];
export const wordById = (id: string): VocabWord | undefined => WORDS.find((w) => w.id === id);

/** BibleProject's video on elohim: the Mux playback ID their own page plays (bibleproject.com/videos/elohim/). */
export const ELOHIM_VIDEO = { playbackId: 'N3AnsNCz1OIXI700w5rGO00JX01LmfzoRntluIj9NTH2HI', title: 'Elohim' };

export interface VerseWord {
  hebrew: string;
  translit: string;
  meaning: string;
}

/** Genesis 1:1, a word at a time. */
export const VERSE: { reference: string; words: VerseWord[] } = {
  reference: 'Genesis 1:1',
  words: [
    { hebrew: 'בְּרֵאשִׁית', translit: 'bereshit', meaning: 'in the beginning' },
    { hebrew: 'בָּרָא', translit: 'bara', meaning: 'he created' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'אֵת', translit: 'et', meaning: '' },
    { hebrew: 'הַשָּׁמַיִם', translit: 'hashamayim', meaning: 'the heavens' },
    { hebrew: 'וְאֵת', translit: "ve'et", meaning: 'and' },
    { hebrew: 'הָאָרֶץ', translit: "ha'arets", meaning: 'the earth' },
  ],
};
/** The whole verse, as its recording is listed. */
export const VERSE_TEXT = VERSE.words.map((w) => w.hebrew).join(' ');

/**
 * The lesson's practice, in order. Someone on their first day can't read Hebrew
 * yet, so nothing asks them to: they can go by ear, or by a word's shape.
 */
export type VocabQuestion =
  | { kind: 'meaning'; word: string; options: string[] }
  | { kind: 'listen'; word: string; options: string[] }
  /** `index`: which of the "## Quiz" questions in the word's copy file. */
  | { kind: 'true-false'; index: number }
  | { kind: 'verse'; word: string };

export const ELOHIM_QUESTIONS: VocabQuestion[] = [
  { kind: 'meaning', word: 'elohim', options: ['elohim', 'melekh', 'erets', 'or'] },
  { kind: 'true-false', index: 0 },
  { kind: 'listen', word: 'elohim', options: ['elohim', 'melekh', 'erets', 'nefesh'] },
  { kind: 'true-false', index: 1 },
  { kind: 'verse', word: 'elohim' },
];
