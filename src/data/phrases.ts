import type { PhrasePassage, VerseText } from '../engine/types';

// The verses Reading Practice: Genesis 1 reads: Genesis 1:1–5, a phrase at a time,
// then a half verse, then the whole verse (src/engine/phraseReading.ts).
//
// The Hebrew is the text the pointed word bank was taken from (see
// src/data/vowelWords.ts): the Westminster Leningrad Codex, without its
// cantillation marks and meteg. Words are a space apart, or joined by a maqaf
// (־), which the practice shows and reads as two words. Every word has to be in
// the pointed bank, spelled the same way (a test checks), since that's where
// how its Shevas are said comes from.
//
// A verse is cut in two at its main pause (the atnah), and each half into
// phrases of a few words that go together. The cuts are ours.
//
// `en` is the phrase in English, in pieces, in the order English says them.
// Each piece has the number of the Hebrew word it translates, counted from 1
// in its phrase (a maqaf's two words count as two). So בְּרֵאשִׁית בָּרָא אֱלֹהִים
// is "In the beginning" (1) "God" (3) "created" (2). A word can have more than
// one piece ("And" … "said," are both וַיֹּאמֶר), and a piece with no number is a
// word English needs and Hebrew doesn't write ("was"). A Hebrew word no piece
// points to has no English of its own: אֵת, which marks what comes next as the
// object. The pieces of a verse, read in a row, are its translation: a plain,
// word-for-word one of our own, so the two lines line up.

/** The chapter the verses are from, and how many verses it has: the end of a round shows how much of it has been read. */
export const PHRASE_PASSAGE: PhrasePassage = { name: 'Genesis 1', verses: 31 };

export const PHRASE_VERSES: VerseText[] = [
  {
    ref: 'Genesis 1:1',
    halves: [
      [
        { he: 'בְּרֵאשִׁית בָּרָא אֱלֹהִים', en: [['In the beginning', 1], ['God', 3], ['created', 2]] },
      ],
      [
        { he: 'אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ', en: [['the heavens', 2], ['and', 3], ['the earth.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:2',
    halves: [
      [
        { he: 'וְהָאָרֶץ הָיְתָה תֹהוּ וָבֹהוּ', en: [['And the earth', 1], ['was', 2], ['formless', 3], ['and void,', 4]] },
        { he: 'וְחֹשֶׁךְ עַל־פְּנֵי תְהוֹם', en: [['and darkness', 1], ['was'], ['over', 2], ['the face of', 3], ['the deep.', 4]] },
      ],
      [
        { he: 'וְרוּחַ אֱלֹהִים מְרַחֶפֶת', en: [['And the Spirit of', 1], ['God', 2], ['was hovering', 3]] },
        { he: 'עַל־פְּנֵי הַמָּיִם', en: [['over', 1], ['the face of', 2], ['the waters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:3',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים יְהִי אוֹר', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let there be', 3], ['light,”', 4]] },
      ],
      [
        { he: 'וַיְהִי־אוֹר', en: [['and there was', 1], ['light.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:4',
    halves: [
      [
        { he: 'וַיַּרְא אֱלֹהִים אֶת־הָאוֹר', en: [['And', 1], ['God', 2], ['saw', 1], ['the light,', 4]] },
        { he: 'כִּי־טוֹב', en: [['that', 1], ['it was'], ['good.', 2]] },
      ],
      [
        { he: 'וַיַּבְדֵּל אֱלֹהִים', en: [['And', 1], ['God', 2], ['separated', 1]] },
        { he: 'בֵּין הָאוֹר וּבֵין הַחֹשֶׁךְ', en: [['between', 1], ['the light', 2], ['and', 3], ['the darkness.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:5',
    halves: [
      [
        { he: 'וַיִּקְרָא אֱלֹהִים לָאוֹר יוֹם', en: [['And', 1], ['God', 2], ['called', 1], ['the light', 3], ['Day,', 4]] },
        { he: 'וְלַחֹשֶׁךְ קָרָא לָיְלָה', en: [['and the darkness', 1], ['he called', 2], ['Night.', 3]] },
      ],
      [
        { he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר', en: [['And there was', 1], ['evening', 2], ['and there was', 3], ['morning,', 4]] },
        { he: 'יוֹם אֶחָד', en: [['one', 2], ['day.', 1]] },
      ],
    ],
  },
];
