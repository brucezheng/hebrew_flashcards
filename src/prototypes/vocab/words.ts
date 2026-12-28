// The vocab prototype's words. One has a word lesson (elohim); the rest are
// samples, so a review has more than one word in it. Each has a verse to be
// found in, and everything here has a recording (public/audio/manifest.json).
// Checked in vocab.test.ts.

import { PHRASE_VERSES } from '../../data/phrases';
import { buildPhrases, MAQAF, type EnglishPart } from '../../engine/phraseReading';
import { shuffle } from '../../engine/srs';
import type { WordItem } from '../../engine/words';
import type { Reading } from './store';

export interface VerseWord {
  hebrew: string;
  translit: string;
  /** Empty for a word with no English of its own (אֵת). */
  meaning: string;
  /** Whether a maqaf joins it to the next word. */
  joined?: boolean;
}

export interface Verse {
  reference: string;
  words: VerseWord[];
  /** Its English in pieces, each tied to its Hebrew word, so the two light up together. */
  english: EnglishPart[];
}

/** A verse as it's written, which is how its recording is listed. */
export const verseText = (verse: Verse): string => verse.words.map((w, i) => w.hebrew + (i === verse.words.length - 1 ? '' : w.joined ? MAQAF : ' ')).join('');

/** A verse's English as one sentence. */
export const englishText = (verse: Verse): string => verse.english.map((piece) => piece.text).join(' ');

/**
 * A verse's English as Reading Practice has it (src/data/phrases.ts). A card puts a verse in "double quotes", so
 * what's said in it is in single ones.
 */
function inEnglish(reference: string): EnglishPart[] {
  const text = PHRASE_VERSES.filter((v) => v.ref === reference);
  // Only the English is used, so the words don't need anything more than their spelling.
  const [{ verse }] = buildPhrases(text, (word) => ({ word }) as WordItem);
  return verse.english.map((piece) => ({ ...piece, text: piece.text.replace(/[“”]/g, "'") }));
}

export interface VocabWord {
  id: string;
  hebrew: string;
  translit: string;
  /** What it means as a word, as the card and questions use it. A verse's own words have what they mean there. */
  meaning: string;
  /** Its other meanings, shown on the card. */
  also?: string;
}

/** A word that's learned and reviewed. */
export interface LearnedWord extends VocabWord {
  /** What kind of word it is, and anything else as short, for its card. */
  facts: string[];
  /** Where the review asks for it to be found. It's in there spelled just like `hebrew`, maybe more than once. */
  verse: Verse;
}

const GENESIS_1_1: Verse = {
  reference: 'Genesis 1:1',
  english: inEnglish('Genesis 1:1'),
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

const GENESIS_1_3: Verse = {
  reference: 'Genesis 1:3',
  english: inEnglish('Genesis 1:3'),
  words: [
    { hebrew: 'וַיֹּאמֶר', translit: 'vayomer', meaning: 'and he said' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'יְהִי', translit: 'yehi', meaning: 'let there be' },
    { hebrew: 'אוֹר', translit: 'or', meaning: 'light' },
    { hebrew: 'וַיְהִי', translit: 'vayhi', meaning: 'and there was', joined: true },
    { hebrew: 'אוֹר', translit: 'or', meaning: 'light' },
  ],
};

const GENESIS_1_4: Verse = {
  reference: 'Genesis 1:4',
  english: inEnglish('Genesis 1:4'),
  words: [
    { hebrew: 'וַיַּרְא', translit: 'vayar', meaning: 'and he saw' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'אֶת', translit: 'et', meaning: '', joined: true },
    { hebrew: 'הָאוֹר', translit: "ha'or", meaning: 'the light' },
    { hebrew: 'כִּי', translit: 'ki', meaning: 'that', joined: true },
    { hebrew: 'טוֹב', translit: 'tov', meaning: 'good' },
    { hebrew: 'וַיַּבְדֵּל', translit: 'vayavdel', meaning: 'and he separated' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'בֵּין', translit: 'ben', meaning: 'between' },
    { hebrew: 'הָאוֹר', translit: "ha'or", meaning: 'the light' },
    { hebrew: 'וּבֵין', translit: 'uven', meaning: 'and between' },
    { hebrew: 'הַחֹשֶׁךְ', translit: 'haẖoshekh', meaning: 'the darkness' },
  ],
};

const GENESIS_1_10: Verse = {
  reference: 'Genesis 1:10',
  english: inEnglish('Genesis 1:10'),
  words: [
    { hebrew: 'וַיִּקְרָא', translit: 'vayikra', meaning: 'and he called' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'לַיַּבָּשָׁה', translit: 'layabasha', meaning: 'the dry land' },
    { hebrew: 'אֶרֶץ', translit: 'erets', meaning: 'earth' },
    { hebrew: 'וּלְמִקְוֵה', translit: 'ulemikve', meaning: 'and the gathering of' },
    { hebrew: 'הַמַּיִם', translit: 'hamayim', meaning: 'the waters' },
    { hebrew: 'קָרָא', translit: 'kara', meaning: 'he called' },
    { hebrew: 'יַמִּים', translit: 'yamim', meaning: 'seas' },
    { hebrew: 'וַיַּרְא', translit: 'vayar', meaning: 'and he saw' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'כִּי', translit: 'ki', meaning: 'that', joined: true },
    { hebrew: 'טוֹב', translit: 'tov', meaning: 'good' },
  ],
};

/** "And there was evening and there was morning, …", as each day of creation ends. */
const dayEnds = (reference: string, last: VerseWord): Verse => ({
  reference,
  english: inEnglish(reference),
  words: [
    { hebrew: 'וַיְהִי', translit: 'vayhi', meaning: 'and there was', joined: true },
    { hebrew: 'עֶרֶב', translit: 'erev', meaning: 'evening' },
    { hebrew: 'וַיְהִי', translit: 'vayhi', meaning: 'and there was', joined: true },
    { hebrew: 'בֹקֶר', translit: 'voker', meaning: 'morning' },
    { hebrew: 'יוֹם', translit: 'yom', meaning: 'day' },
    last,
  ],
});

export const ELOHIM: LearnedWord = {
  id: 'elohim',
  hebrew: 'אֱלֹהִים',
  translit: 'elohim',
  meaning: 'God / spiritual being(s)',
  facts: ['noun', 'about 2,600 times in the Hebrew Bible'],
  verse: GENESIS_1_1,
};

export const SAMPLE_WORDS: LearnedWord[] = [
  { id: 'erets', hebrew: 'אֶרֶץ', translit: 'erets', meaning: 'earth', also: 'land', facts: ['noun'], verse: GENESIS_1_10 },
  { id: 'or', hebrew: 'אוֹר', translit: 'or', meaning: 'light', facts: ['noun'], verse: GENESIS_1_3 },
  { id: 'tov', hebrew: 'טוֹב', translit: 'tov', meaning: 'good', facts: ['adjective'], verse: GENESIS_1_4 },
  { id: 'yom', hebrew: 'יוֹם', translit: 'yom', meaning: 'day', facts: ['noun'], verse: dayEnds('Genesis 1:13', { hebrew: 'שְׁלִישִׁי', translit: 'shelishi', meaning: 'third' }) },
  { id: 'erev', hebrew: 'עֶרֶב', translit: 'erev', meaning: 'evening', facts: ['noun'], verse: dayEnds('Genesis 1:19', { hebrew: 'רְבִיעִי', translit: "revi'i", meaning: 'fourth' }) },
  { id: 'bara', hebrew: 'בָּרָא', translit: 'bara', meaning: 'he created', facts: ['verb'], verse: GENESIS_1_1 },
];

/** The words that can be learned and reviewed. */
export const WORDS: LearnedWord[] = [ELOHIM, ...SAMPLE_WORDS];
export const wordById = (id: string): LearnedWord | undefined => WORDS.find((w) => w.id === id);

/** Words that are only ever another choice. */
export const OTHER_WORDS: VocabWord[] = [
  { id: 'melekh', hebrew: 'מֶלֶךְ', translit: 'melekh', meaning: 'king' },
  { id: 'nefesh', hebrew: 'נֶפֶשׁ', translit: 'nefesh', meaning: 'soul' },
];
export const choiceById = (id: string): VocabWord | undefined => wordById(id) ?? OTHER_WORDS.find((w) => w.id === id);

/** BibleProject's video on elohim: the Mux playback ID their own page plays (bibleproject.com/videos/elohim/). */
export const ELOHIM_VIDEO = { playbackId: 'N3AnsNCz1OIXI700w5rGO00JX01LmfzoRntluIj9NTH2HI', title: 'Elohim' };

/** A question about a word (its ID). `options` are the IDs of the words to pick from. */
export type VocabQuestion = { word: string } & (
  | { kind: 'meaning'; options: string[] }
  | { kind: 'listen'; options: string[] }
  /** `index`: which of the "## Quiz" questions in the word's copy file. */
  | { kind: 'true-false'; index: number }
  | { kind: 'verse' }
  /** To type out (ReadWord.tsx). */
  | { kind: 'read'; how: Reading }
);

/**
 * The lesson's practice, in order. Someone on their first day can't read Hebrew
 * yet, so nothing asks them to: they can go by ear, or by a word's shape.
 */
export const ELOHIM_QUESTIONS: VocabQuestion[] = [
  { kind: 'meaning', word: 'elohim', options: ['elohim', 'melekh', 'erets', 'or'] },
  { kind: 'true-false', word: 'elohim', index: 0 },
  { kind: 'listen', word: 'elohim', options: ['elohim', 'melekh', 'erets', 'nefesh'] },
  { kind: 'true-false', word: 'elohim', index: 1 },
  { kind: 'verse', word: 'elohim' },
];

/** How many meanings a review's question has to pick from. */
export const REVIEW_CHOICES = 4;

/**
 * A review's questions: each word to read, if the learner is ready for that
 * (`reading`), then what each means, then each again, to be found in its verse.
 * Reading comes first, since the answers after it say how the word sounds. The
 * other meanings to pick from are words the learner has (`mine`), then any others.
 */
export function reviewQuestions(ids: string[], mine: string[], reading: Reading | null = null, random: () => number = Math.random): VocabQuestion[] {
  const all = [...WORDS, ...OTHER_WORDS].map((w) => w.id);
  const options = (id: string) => {
    const others = all.filter((o) => o !== id);
    const known = (o: string) => mine.includes(o);
    return [id, ...shuffle(others.filter(known), random), ...shuffle(others.filter((o) => !known(o)), random)].slice(0, REVIEW_CHOICES);
  };
  const read = reading ? ids.map((word): VocabQuestion => ({ kind: 'read', word, how: reading })) : [];
  return [...read, ...ids.map((word): VocabQuestion => ({ kind: 'meaning', word, options: options(word) })), ...ids.map((word): VocabQuestion => ({ kind: 'verse', word }))];
}
