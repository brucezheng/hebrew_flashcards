// Vocab's words. Most have a word lesson (LESSONS), in the order the
// verse of the day brings them in (the launch list in src/data/vocabWords.ts);
// the rest are samples, so a review has more than one word in it. Each has a
// verse to be found in, and everything here has a recording
// (public/audio/manifest.json). Checked in vocab.test.ts.

import { PHRASE_VERSES } from '../data/phrases';
import { buildPhrases, MAQAF, type EnglishPart } from '../engine/phraseReading';
import { shuffle } from '../engine/srs';
import type { WordItem } from '../engine/words';
import { toLearn, type Reading, type VocabState } from './store';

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
  /** Where the review asks for it to be found: the verse src/data/vocabWords.ts gives it, if it has one there. */
  verse: Verse;
  /** How the verse spells it, when that isn't just `hebrew`: with "the" on the front (הָאוֹר), or a vowel that changes (אֶת). */
  form?: string;
  /** Other words of the verse that are this word too, with something more on the front (וַיִּקְרָא, לָמָיִם): they're right in its verse as well. */
  alsoIn?: string[];
}

/** The words of its verse that are this word: in blue on its card, and right when it's asked to be found there. */
export const formsInVerse = (word: LearnedWord): string[] => [word.form ?? word.hebrew, ...(word.alsoIn ?? [])];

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

const GENESIS_1_5: Verse = {
  reference: 'Genesis 1:5',
  english: inEnglish('Genesis 1:5'),
  words: [
    { hebrew: 'וַיִּקְרָא', translit: 'vayikra', meaning: 'and he called' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'לָאוֹר', translit: "la'or", meaning: 'the light' },
    { hebrew: 'יוֹם', translit: 'yom', meaning: 'Day' },
    { hebrew: 'וְלַחֹשֶׁךְ', translit: 'velaẖoshekh', meaning: 'and the darkness' },
    { hebrew: 'קָרָא', translit: 'kara', meaning: 'he called' },
    { hebrew: 'לָיְלָה', translit: 'layla', meaning: 'Night' },
    { hebrew: 'וַיְהִי', translit: 'vayhi', meaning: 'and there was', joined: true },
    { hebrew: 'עֶרֶב', translit: 'erev', meaning: 'evening' },
    { hebrew: 'וַיְהִי', translit: 'vayhi', meaning: 'and there was', joined: true },
    { hebrew: 'בֹקֶר', translit: 'voker', meaning: 'morning' },
    { hebrew: 'יוֹם', translit: 'yom', meaning: 'day' },
    { hebrew: 'אֶחָד', translit: 'eẖad', meaning: 'one' },
  ],
};

const GENESIS_1_6: Verse = {
  reference: 'Genesis 1:6',
  english: inEnglish('Genesis 1:6'),
  words: [
    { hebrew: 'וַיֹּאמֶר', translit: 'vayomer', meaning: 'and he said' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'יְהִי', translit: 'yehi', meaning: 'let there be' },
    { hebrew: 'רָקִיעַ', translit: 'rakia', meaning: 'a vault' },
    { hebrew: 'בְּתוֹךְ', translit: 'betokh', meaning: 'in the midst of' },
    { hebrew: 'הַמָּיִם', translit: 'hamayim', meaning: 'the waters' },
    { hebrew: 'וִיהִי', translit: 'vihi', meaning: 'and let it be' },
    { hebrew: 'מַבְדִּיל', translit: 'mavdil', meaning: 'separating' },
    { hebrew: 'בֵּין', translit: 'ben', meaning: 'between' },
    { hebrew: 'מַיִם', translit: 'mayim', meaning: 'waters' },
    { hebrew: 'לָמָיִם', translit: 'lamayim', meaning: 'and waters' },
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

const GENESIS_1_16: Verse = {
  reference: 'Genesis 1:16',
  english: inEnglish('Genesis 1:16'),
  words: [
    { hebrew: 'וַיַּעַשׂ', translit: "vaya'as", meaning: 'and he made' },
    { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God' },
    { hebrew: 'אֶת', translit: 'et', meaning: '', joined: true },
    { hebrew: 'שְׁנֵי', translit: 'shene', meaning: 'the two' },
    { hebrew: 'הַמְּאֹרֹת', translit: "hame'orot", meaning: 'lights' },
    { hebrew: 'הַגְּדֹלִים', translit: 'hagedolim', meaning: 'great' },
    { hebrew: 'אֶת', translit: 'et', meaning: '', joined: true },
    { hebrew: 'הַמָּאוֹר', translit: "hama'or", meaning: 'light' },
    { hebrew: 'הַגָּדֹל', translit: 'hagadol', meaning: 'the greater' },
    { hebrew: 'לְמֶמְשֶׁלֶת', translit: 'lememshelet', meaning: 'to rule' },
    { hebrew: 'הַיּוֹם', translit: 'hayom', meaning: 'the day' },
    { hebrew: 'וְאֶת', translit: "ve'et", meaning: 'and', joined: true },
    { hebrew: 'הַמָּאוֹר', translit: "hama'or", meaning: 'light' },
    { hebrew: 'הַקָּטֹן', translit: 'hakaton', meaning: 'the lesser' },
    { hebrew: 'לְמֶמְשֶׁלֶת', translit: 'lememshelet', meaning: 'to rule' },
    { hebrew: 'הַלַּיְלָה', translit: 'halayla', meaning: 'the night' },
    { hebrew: 'וְאֵת', translit: "ve'et", meaning: 'and' },
    { hebrew: 'הַכּוֹכָבִים', translit: 'hakokhavim', meaning: 'the stars' },
  ],
};

const GENESIS_1_18: Verse = {
  reference: 'Genesis 1:18',
  english: inEnglish('Genesis 1:18'),
  words: [
    { hebrew: 'וְלִמְשֹׁל', translit: 'velimshol', meaning: 'and to rule' },
    { hebrew: 'בַּיּוֹם', translit: 'bayom', meaning: 'over the day' },
    { hebrew: 'וּבַלַּיְלָה', translit: 'uvalayla', meaning: 'and over the night' },
    { hebrew: 'וּלֲהַבְדִּיל', translit: 'ulahavdil', meaning: 'and to separate' },
    { hebrew: 'בֵּין', translit: 'ben', meaning: 'between' },
    { hebrew: 'הָאוֹר', translit: "ha'or", meaning: 'the light' },
    { hebrew: 'וּבֵין', translit: 'uven', meaning: 'and between' },
    { hebrew: 'הַחֹשֶׁךְ', translit: 'haẖoshekh', meaning: 'the darkness' },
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

/** About how many times a word is in the Hebrew Bible, as its card says. */
const times = (n: string) => `about ${n} times in the Hebrew Bible`;

export const ELOHIM: LearnedWord = {
  id: 'elohim',
  hebrew: 'אֱלֹהִים',
  translit: 'elohim',
  meaning: 'God / spiritual being(s)',
  facts: ['noun', times('2,600')],
  verse: GENESIS_1_1,
};

const OR: LearnedWord = { id: 'or', hebrew: 'אוֹר', translit: 'or', meaning: 'light', facts: ['noun', times('120')], verse: GENESIS_1_4, form: 'הָאוֹר' };
const TOV: LearnedWord = { id: 'tov', hebrew: 'טוֹב', translit: 'tov', meaning: 'good', facts: ['adjective', times('560')], verse: GENESIS_1_18 };
/** It has no English word, so its card and questions say what it does. */
const ET: LearnedWord = { id: 'et', hebrew: 'אֵת', translit: 'et', meaning: 'object marker', facts: ['particle', times('11,000')], verse: GENESIS_1_4, form: 'אֶת' };
const ERETS: LearnedWord = { id: 'erets', hebrew: 'אֶרֶץ', translit: 'erets', meaning: 'earth', also: 'land, country', facts: ['noun', times('2,500')], verse: GENESIS_1_10 };
const SHAMAYIM: LearnedWord = { id: 'shamayim', hebrew: 'שָׁמַיִם', translit: 'shamayim', meaning: 'heavens', also: 'sky', facts: ['noun', times('420')], verse: GENESIS_1_1, form: 'הַשָּׁמַיִם' };
const KARA: LearnedWord = { id: 'kara', hebrew: 'קָרָא', translit: 'kara', meaning: 'he called', also: 'he named, he read aloud', facts: ['verb', times('740')], verse: GENESIS_1_5, alsoIn: ['וַיִּקְרָא'] };
const YOM: LearnedWord = { id: 'yom', hebrew: 'יוֹם', translit: 'yom', meaning: 'day', facts: ['noun', times('2,300')], verse: dayEnds('Genesis 1:13', { hebrew: 'שְׁלִישִׁי', translit: 'shelishi', meaning: 'third' }) };
const LAYLA: LearnedWord = { id: 'layla', hebrew: 'לַיְלָה', translit: 'layla', meaning: 'night', facts: ['noun', times('230')], verse: GENESIS_1_16, form: 'הַלַּיְלָה' };
const KI: LearnedWord = { id: 'ki', hebrew: 'כִּי', translit: 'ki', meaning: 'that, because', facts: ['conjunction', times('4,500')], verse: GENESIS_1_4 };
const MAYIM: LearnedWord = { id: 'mayim', hebrew: 'מַיִם', translit: 'mayim', meaning: 'water', facts: ['noun', times('580')], verse: GENESIS_1_6, alsoIn: ['הַמָּיִם', 'לָמָיִם'] };

/** Words with no lesson yet, so a review has more in it. */
const EREV: LearnedWord = { id: 'erev', hebrew: 'עֶרֶב', translit: 'erev', meaning: 'evening', facts: ['noun'], verse: dayEnds('Genesis 1:19', { hebrew: 'רְבִיעִי', translit: "revi'i", meaning: 'fourth' }) };
const BARA: LearnedWord = { id: 'bara', hebrew: 'בָּרָא', translit: 'bara', meaning: 'he created', facts: ['verb'], verse: GENESIS_1_1 };

/** Words the prototype's controls can add at once, as if learned. */
export const SAMPLE_WORDS: LearnedWord[] = [ERETS, OR, TOV, YOM, EREV, BARA];

/** A BibleProject video: the Mux playback ID their own page plays (Video.tsx). */
export interface LessonVideo {
  playbackId: string;
  title: string;
  /**
   * Seconds in where its closing credits start, for a video that has them (the
   * one-minute word videos end on a verse instead): from there it counts as
   * watched, and a "Skip credits" button under it jumps to its last frame.
   */
  credits?: number;
}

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

/** What a word does in its sentence, as a lesson page colors it (RoleSteps.tsx). `marker`: אֵת, which marks the object. */
export type Role = 'subject' | 'verb' | 'object' | 'marker';

/** A few words from a verse on a lesson page, each with what it does, and their English in pieces, each with what it does. */
export interface RolePhrase {
  reference: string;
  words: (VerseWord & { role?: Role })[];
  english: { text: string; role?: Role }[];
}

/**
 * A part of a lesson page: a section of the word's copy; "The dog ate the food",
 * stepped through with the numbered list in a section of its copy; or a phrase,
 * stepped through the same way, or all at once without `steps`.
 */
/** What a step of a stepped phrase picks out: roles, or `noun` for the subject and object while it isn't yet clear which is which. */
export type Shown = Role | 'noun';
export type PageBlock = { copy: string } | { englishSteps: string } | { phrase: RolePhrase; steps?: string; /** What each step picks out, one entry per step of `steps`. */ reveal?: Shown[][] };

/**
 * A word lesson: a video, if there's one on the word, or a page that teaches it,
 * then its card, then a few questions. Its copy is src/content/vocab/<word id>.md.
 */
export interface WordLesson {
  word: LearnedWord;
  video?: LessonVideo;
  /** In place of a video: what the word does, for one that needs more than a card to explain. */
  page?: PageBlock[];
  /** The practice, in order. */
  questions: VocabQuestion[];
}

/**
 * A lesson's practice: what it means, true or false, which word you hear, true
 * or false again, and finding it in its verse. Someone on their first day can't
 * read Hebrew yet, so nothing asks them to: they can go by ear, or by a word's
 * shape. `meaning` and `listen` are the other words to pick from: words that
 * mean something else, and for listening, ones that don't sound alike. `more`:
 * more of its true-or-false questions, by their place in its copy.
 */
function practice(word: LearnedWord, meaning: string[], listen: string[], more: number[] = []): VocabQuestion[] {
  const trueFalse = (index: number): VocabQuestion => ({ kind: 'true-false', word: word.id, index });
  return [
    { kind: 'meaning', word: word.id, options: [word.id, ...meaning] },
    trueFalse(0),
    { kind: 'listen', word: word.id, options: [word.id, ...listen] },
    ...more.map(trueFalse),
    trueFalse(1),
    { kind: 'verse', word: word.id },
  ];
}

/** What אֵת does: it marks what a verb acts on, which in English the order of the words shows, and only something specific. */
const ET_PAGE: PageBlock[] = [
  { englishSteps: 'English order' },
  { copy: 'Order matters' },
  {
    phrase: {
      reference: 'Genesis 1:4',
      words: [
        { hebrew: 'וַיַּרְא', translit: 'vayar', meaning: 'and he saw', role: 'verb' },
        { hebrew: 'אֱלֹהִים', translit: 'elohim', meaning: 'God', role: 'subject' },
        { hebrew: 'אֶת', translit: 'et', meaning: '', joined: true, role: 'marker' },
        { hebrew: 'הָאוֹר', translit: "ha'or", meaning: 'the light', role: 'object' },
      ],
      english: [
        { text: 'And', role: 'verb' },
        { text: 'God', role: 'subject' },
        { text: 'saw', role: 'verb' },
        { text: 'the light', role: 'object' },
      ],
    },
    steps: 'Hebrew order',
    // The verb, then the two nouns, not yet telling which is which; then אֶת says which one is the object, so the other is the subject.
    reveal: [[], ['verb'], ['verb', 'noun'], ['verb', 'noun', 'marker'], ['verb', 'noun', 'marker', 'object'], ['verb', 'marker', 'object', 'subject']],
  },
  { copy: 'English has its own ways' },
  { copy: "It's not always used" },
  {
    phrase: {
      reference: 'Genesis 1:11',
      words: [
        { hebrew: 'תַּדְשֵׁא', translit: 'tadshe', meaning: 'let it sprout', role: 'verb' },
        { hebrew: 'הָאָרֶץ', translit: "ha'arets", meaning: 'the earth', role: 'subject' },
        { hebrew: 'דֶּשֶׁא', translit: 'deshe', meaning: 'vegetation', role: 'object' },
      ],
      english: [
        { text: 'Let', role: 'verb' },
        { text: 'the earth', role: 'subject' },
        { text: 'sprout', role: 'verb' },
        { text: 'vegetation', role: 'object' },
      ],
    },
  },
  { copy: 'Not any one' },
];

/** The word lessons, in the order the verse of the day brings their words in. Their videos are BibleProject's (bibleproject.com/videos/…). */
export const LESSONS: WordLesson[] = [
  { word: ELOHIM, video: { playbackId: 'N3AnsNCz1OIXI700w5rGO00JX01LmfzoRntluIj9NTH2HI', title: 'Elohim', credits: 149.5 }, questions: practice(ELOHIM, ['melekh', 'erets', 'or'], ['melekh', 'erets', 'nefesh']) },
  { word: OR, questions: practice(OR, ['yom', 'mayim', 'melekh'], ['erets', 'tov', 'elohim']) },
  { word: TOV, video: { playbackId: 'cVSEMJhzuhINDaf006Y25VsQXKS0102wghdSs1s5LPO1KA', title: 'Tov / Good' }, questions: practice(TOV, ['or', 'erets', 'melekh'], ['elohim', 'mayim', 'or']) },
  {
    word: ET,
    page: ET_PAGE,
    // Its page has more to check than most: what the "by" comparison, English's pronouns and leaving אֵת out teach.
    questions: practice(ET, ['ki', 'tov', 'or'], ['tov', 'mayim', 'or'], [2, 3, 4]),
  },
  { word: ERETS, video: { playbackId: 'p6sgzpA7blvqk3DgK58R00YCWFSNYxREh02YvSLpxgO6U', title: 'Erets / Land' }, questions: practice(ERETS, ['shamayim', 'mayim', 'or'], ['elohim', 'tov', 'nefesh']) },
  { word: SHAMAYIM, video: { playbackId: 'pupUVtpvn00u1rd02tUrinAXiA9Ap1cvrOnr21Q01a3Q24', title: 'Shamayim / Skies' }, questions: practice(SHAMAYIM, ['erets', 'mayim', 'layla'], ['elohim', 'erets', 'melekh']) },
  { word: KARA, questions: practice(KARA, ['bara', 'tov', 'or'], ['layla', 'yom', 'elohim']) },
  { word: YOM, questions: practice(YOM, ['layla', 'or', 'erets'], ['layla', 'mayim', 'kara']) },
  { word: LAYLA, questions: practice(LAYLA, ['yom', 'shamayim', 'tov'], ['elohim', 'mayim', 'kara']) },
  { word: KI, questions: practice(KI, ['et', 'tov', 'or'], ['et', 'yom', 'tov']) },
  { word: MAYIM, questions: practice(MAYIM, ['shamayim', 'erets', 'layla'], ['layla', 'elohim', 'ki']) },
];
export const lessonFor = (id: string): WordLesson | undefined => LESSONS.find((l) => l.word.id === id);

/**
 * The lesson Home offers: a word collected in the verse of the day comes first,
 * then the first one not learned yet, in the order they're taught. Once all are
 * learned, the first again.
 */
export function nextLesson(state: VocabState): WordLesson {
  const collected = toLearn(state);
  return LESSONS.find((l) => collected.includes(l.word.id)) ?? LESSONS.find((l) => !state.words[l.word.id]) ?? LESSONS[0];
}

/** The words that can be learned and reviewed. */
export const WORDS: LearnedWord[] = [...LESSONS.map((l) => l.word), EREV, BARA];
export const wordById = (id: string): LearnedWord | undefined => WORDS.find((w) => w.id === id);

/** Words that are only ever another choice. */
export const OTHER_WORDS: VocabWord[] = [
  { id: 'melekh', hebrew: 'מֶלֶךְ', translit: 'melekh', meaning: 'king' },
  { id: 'nefesh', hebrew: 'נֶפֶשׁ', translit: 'nefesh', meaning: 'soul' },
];
export const choiceById = (id: string): VocabWord | undefined => wordById(id) ?? OTHER_WORDS.find((w) => w.id === id);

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
