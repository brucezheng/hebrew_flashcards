import type { VerseText, WordBankEntry } from '../engine/types';

// The verses of the verse of the day (src/vocab/days.ts) that no reading practice
// reads. Each is laid out like the creation narrative's in src/data/phrases.ts
// (read that file's notes for how `he` and `en` work), so the verse of the day can
// fill in each word's transliteration and English as it's said.
//
// The Hebrew is from the same text as the reading practices': the Westminster
// Leningrad Codex (the `morphhb` npm package), without its cantillation marks and
// meteg. A verse is cut in two at its main pause, as the reading practices cut
// theirs: the atnah. The English is a plain translation of our own, close enough to
// the Hebrew that each piece has a word to light up with.
//
// Verses are numbered as in the Hebrew Bible, which is a verse ahead of English
// Bibles in Psalms 19 and 34 (Psalm 34:9 is 34:8 in English, 19:2 is 19:1).

export const DAY_VERSES: VerseText[] = [
  {
    ref: 'Psalm 119:105',
    halves: [
      [{ he: 'נֵר־לְרַגְלִי דְבָרֶךָ', en: [['Your word', 3], ['is'], ['a lamp', 1], ['to my feet', 2]] }],
      [{ he: 'וְאוֹר לִנְתִיבָתִי', en: [['and a light', 1], ['to my path.', 2]] }],
    ],
  },
  {
    ref: 'Psalm 34:9',
    halves: [
      [
        { he: 'טַעֲמוּ וּרְאוּ', en: [['Taste', 1], ['and see', 2]] },
        { he: 'כִּי־טוֹב יְהוָה', en: [['that', 1], ['the LORD', 3], ['is'], ['good;', 2]] },
      ],
      [
        { he: 'אַשְׁרֵי הַגֶּבֶר', en: [['happy is', 1], ['the one', 2]] },
        { he: 'יֶחֱסֶה־בּוֹ', en: [['who takes refuge', 1], ['in him.', 2]] },
      ],
    ],
  },
  {
    ref: 'Deuteronomy 6:5',
    halves: [
      // אֵת marks what comes next as the object, so it has no English of its own.
      [{ he: 'וְאָהַבְתָּ אֵת יְהוָה אֱלֹהֶיךָ', en: [['Love', 1], ['the LORD', 3], ['your God', 4]] }],
      [
        { he: 'בְּכָל־לְבָבְךָ', en: [['with all', 1], ['your heart,', 2]] },
        { he: 'וּבְכָל־נַפְשְׁךָ', en: [['with all', 1], ['your soul', 2]] },
        { he: 'וּבְכָל־מְאֹדֶךָ', en: [['and with all', 1], ['your strength.', 2]] },
      ],
    ],
  },
  {
    ref: 'Psalm 24:1',
    halves: [
      [
        { he: 'לְדָוִד מִזְמוֹר', en: [['Of David,', 1], ['a psalm.', 2]] },
        { he: 'לַיהוָה הָאָרֶץ וּמְלוֹאָהּ', en: [['The earth', 2], ['is'], ['the LORD’s,', 1], ['and everything in it,', 3]] },
      ],
      [{ he: 'תֵּבֵל וְיֹשְׁבֵי בָהּ', en: [['the world', 1], ['and all who live', 2], ['in it.', 3]] }],
    ],
  },
  {
    ref: 'Psalm 19:2',
    halves: [
      [{ he: 'הַשָּׁמַיִם מְסַפְּרִים כְּבוֹד־אֵל', en: [['The heavens', 1], ['tell of', 2], ['the glory of', 3], ['God;', 4]] }],
      // One phrase, as English puts its subject first: "the sky" (4) "proclaims" (3) "the work of" (1) "his hands" (2).
      [{ he: 'וּמַעֲשֵׂה יָדָיו מַגִּיד הָרָקִיעַ', en: [['the sky', 4], ['proclaims', 3], ['the work of', 1], ['his hands.', 2]] }],
    ],
  },
];

/**
 * Their words that the pointed word bank (src/data/vowelWords.ts and the others phrases.ts uses) doesn't have,
 * with how their Shevas are said, by the same rules: v vocal, s silent. A Kamats said o is written as the bank
 * writes it, ׇ (בְּכׇל `bekhol`). `translit` is for the two the bank's rules don't read: the divine name with
 * ל on the front, and the ָיו ending, whose י isn't said.
 */
export const DAY_VERSE_WORDS: (WordBankEntry & { shevas: string; translit?: string })[] = [
  { word: 'נֵר', count: 1, shevas: '' },
  { word: 'לְרַגְלִי', count: 1, shevas: 'vs' },
  { word: 'דְבָרֶךָ', count: 1, shevas: 'v' },
  { word: 'וְאוֹר', count: 1, shevas: 'v' },
  { word: 'לִנְתִיבָתִי', count: 1, shevas: 's' },
  { word: 'טַעֲמוּ', count: 1, shevas: '' },
  { word: 'וּרְאוּ', count: 1, shevas: 'v' },
  { word: 'הַגֶּבֶר', count: 1, shevas: '' },
  { word: 'יֶחֱסֶה', count: 1, shevas: '' },
  { word: 'וְאָהַבְתָּ', count: 1, shevas: 'vs' },
  { word: 'אֱלֹהֶיךָ', count: 1, shevas: '' },
  { word: 'בְּכׇל', count: 1, shevas: 'v' },
  // After a Kamats that isn't stressed (le-va-ve-KHA), so said, as the course teaches; everyday reading drops it.
  { word: 'לְבָבְךָ', count: 1, shevas: 'vv' },
  { word: 'נַפְשְׁךָ', count: 1, shevas: 'sv' },
  { word: 'מְאֹדֶךָ', count: 1, shevas: 'v' },
  { word: 'לְדָוִד', count: 1, shevas: 'v' },
  { word: 'מִזְמוֹר', count: 1, shevas: 's' },
  { word: 'לַיהוָה', count: 1, shevas: '', translit: 'ladonay' },
  { word: 'וּמְלוֹאָהּ', count: 1, shevas: 'v' },
  { word: 'תֵּבֵל', count: 1, shevas: '' },
  // After a Holam with the stress, moved back before the one-syllable בָהּ (ve-YOSH-ve), so not said.
  { word: 'וְיֹשְׁבֵי', count: 1, shevas: 'vs' },
  { word: 'בָהּ', count: 1, shevas: '' },
  { word: 'מְסַפְּרִים', count: 1, shevas: 'vv' },
  { word: 'כְּבוֹד', count: 1, shevas: 'v' },
  { word: 'אֵל', count: 1, shevas: '' },
  { word: 'וּמַעֲשֵׂה', count: 1, shevas: '' },
  { word: 'יָדָיו', count: 1, shevas: '', translit: 'yadav' },
  { word: 'מַגִּיד', count: 1, shevas: '' },
];
