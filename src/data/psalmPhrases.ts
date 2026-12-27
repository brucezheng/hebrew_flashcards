import type { PhrasePassage, VerseText, WordBankEntry } from '../engine/types';

// The verses Reading Practice: Psalms 1 and 2 reads, a phrase at a time, then a
// half verse, then the whole verse (src/engine/phraseReading.ts), laid out the
// same way as the creation narrative in src/data/phrases.ts: read that file's
// notes for how `he` and `en` work.
//
// The Hebrew is from the same text as the pointed word bank (src/data/vowelWords.ts):
// the Westminster Leningrad Codex (the `morphhb` npm package, wlc/Ps.xml),
// without its cantillation marks, meteg and paseq.
//
// The Psalms are poetry, and mark their pauses differently from Genesis: the
// strongest is a mark called oleh we-yored, where a verse has one (1:1, 1:2,
// 1:3, 2:7), and the atnah otherwise. A verse is cut in two there. The phrases
// within each half, and the English, are ours: a plain, word-for-word
// translation, so the two lines line up. יְהוָה is "the LORD", and is read
// `adonay`, as the Divine Name lesson teaches.

/** The passage, and how many verses it has. Its rounds read five verses from the start: the creation narrative builds up to that first. */
export const PSALMS_PASSAGE: PhrasePassage = { name: 'Psalms 1–2', verses: 18, ramp: [] };

/**
 * The one word of Psalms 1 and 2 the pointed word bank doesn't have as the text writes it: דֶרֶךְ (2:12), which it
 * lists as דֶּרֶךְ, since the two look the same once a dagesh that only changes ד's sound is hidden. A phrase shows
 * every mark, so it needs its own.
 */
export const PSALM_WORDS: (WordBankEntry & { shevas: string })[] = [{ word: 'דֶרֶךְ', count: 1, shevas: 's', gloss: 'way' }];

export const PSALMS_VERSES: VerseText[] = [
  {
    ref: 'Psalm 1:1',
    halves: [
      [
        { he: 'אַשְׁרֵי־הָאִישׁ', en: [['Blessed is', 1], ['the man', 2]] },
        { he: 'אֲשֶׁר לֹא הָלַךְ', en: [['who', 1], ['has'], ['not', 2], ['walked', 3]] },
        { he: 'בַּעֲצַת רְשָׁעִים', en: [['in the counsel of', 1], ['the wicked,', 2]] },
      ],
      [
        { he: 'וּבְדֶרֶךְ חַטָּאִים לֹא עָמָד', en: [['and', 1], ['has'], ['not', 3], ['stood', 4], ['in the way of', 1], ['sinners,', 2]] },
        { he: 'וּבְמוֹשַׁב לֵצִים לֹא יָשָׁב', en: [['and', 1], ['has'], ['not', 3], ['sat', 4], ['in the seat of', 1], ['mockers.', 2]] },
      ],
    ],
  },
  {
    ref: 'Psalm 1:2',
    halves: [
      [
        { he: 'כִּי אִם בְּתוֹרַת יְהוָה חֶפְצוֹ', en: [['But', 1], ['rather', 2], ['in the law of', 3], ['the LORD', 4], ['is'], ['his delight,', 5]] },
      ],
      [
        { he: 'וּבְתוֹרָתוֹ יֶהְגֶּה', en: [['and on his law', 1], ['he meditates', 2]] },
        { he: 'יוֹמָם וָלָיְלָה', en: [['by day', 1], ['and night.', 2]] },
      ],
    ],
  },
  {
    ref: 'Psalm 1:3',
    halves: [
      [
        { he: 'וְהָיָה כְּעֵץ שָׁתוּל', en: [['And he will be', 1], ['like a tree', 2], ['planted', 3]] },
        { he: 'עַל־פַּלְגֵי מָיִם', en: [['by', 1], ['streams of', 2], ['water,', 3]] },
      ],
      [
        { he: 'אֲשֶׁר פִּרְיוֹ יִתֵּן בְּעִתּוֹ', en: [['that', 1], ['gives', 3], ['its fruit', 2], ['in its season,', 4]] },
        { he: 'וְעָלֵהוּ לֹא־יִבּוֹל', en: [['and its leaf', 1], ['does'], ['not', 2], ['wither,', 3]] },
        { he: 'וְכֹל אֲשֶׁר־יַעֲשֶׂה יַצְלִיחַ', en: [['and all', 1], ['that', 2], ['he does', 3], ['prospers.', 4]] },
      ],
    ],
  },
  {
    ref: 'Psalm 1:4',
    halves: [
      [
        { he: 'לֹא־כֵן הָרְשָׁעִים', en: [['Not', 1], ['so', 2], ['the wicked,', 3]] },
      ],
      [
        { he: 'כִּי אִם־כַּמֹּץ', en: [['but', 1], ['rather', 2], ['like chaff', 3]] },
        { he: 'אֲשֶׁר־תִּדְּפֶנּוּ רוּחַ', en: [['that', 1], ['the wind', 3], ['drives away.', 2]] },
      ],
    ],
  },
  {
    ref: 'Psalm 1:5',
    halves: [
      [
        { he: 'עַל־כֵּן', en: [['Because of', 1], ['this', 2]] },
        { he: 'לֹא־יָקֻמוּ רְשָׁעִים בַּמִּשְׁפָּט', en: [['the wicked', 3], ['will'], ['not', 1], ['stand', 2], ['in the judgment,', 4]] },
      ],
      [
        { he: 'וְחַטָּאִים בַּעֲדַת צַדִּיקִים', en: [['nor', 1], ['sinners', 1], ['in the assembly of', 2], ['the righteous.', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 1:6',
    halves: [
      [
        { he: 'כִּי־יוֹדֵעַ יְהוָה', en: [['For', 1], ['the LORD', 3], ['knows', 2]] },
        { he: 'דֶּרֶךְ צַדִּיקִים', en: [['the way of', 1], ['the righteous,', 2]] },
      ],
      [
        { he: 'וְדֶרֶךְ רְשָׁעִים תֹּאבֵד', en: [['but the way of', 1], ['the wicked', 2], ['will perish.', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:1',
    halves: [
      [
        { he: 'לָמָּה רָגְשׁוּ גוֹיִם', en: [['Why', 1], ['do'], ['the nations', 3], ['rage,', 2]] },
      ],
      [
        { he: 'וּלְאֻמִּים יֶהְגּוּ־רִיק', en: [['and the peoples', 1], ['plot', 2], ['in vain?', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:2',
    halves: [
      [
        { he: 'יִתְיַצְּבוּ מַלְכֵי־אֶרֶץ', en: [['The kings of', 2], ['the earth', 3], ['take their stand,', 1]] },
        { he: 'וְרוֹזְנִים נוֹסְדוּ־יָחַד', en: [['and the rulers', 1], ['take counsel', 2], ['together,', 3]] },
      ],
      [
        { he: 'עַל־יְהוָה וְעַל־מְשִׁיחוֹ', en: [['against', 1], ['the LORD', 2], ['and against', 3], ['his anointed:', 4]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:3',
    halves: [
      [
        { he: 'נְנַתְּקָה אֶת־מוֹסְרוֹתֵימוֹ', en: [['“Let us tear off', 1], ['their bonds,', 3]] },
      ],
      [
        { he: 'וְנַשְׁלִיכָה מִמֶּנּוּ עֲבֹתֵימוֹ', en: [['and throw off', 1], ['from us', 2], ['their cords.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:4',
    halves: [
      [
        { he: 'יוֹשֵׁב בַּשָּׁמַיִם יִשְׂחָק', en: [['He who sits', 1], ['in the heavens', 2], ['laughs;', 3]] },
      ],
      [
        { he: 'אֲדֹנָי יִלְעַג־לָמוֹ', en: [['the Lord', 1], ['mocks', 2], ['them.', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:5',
    halves: [
      [
        { he: 'אָז יְדַבֵּר אֵלֵימוֹ בְאַפּוֹ', en: [['Then', 1], ['he will speak', 2], ['to them', 3], ['in his anger,', 4]] },
      ],
      [
        { he: 'וּבַחֲרוֹנוֹ יְבַהֲלֵמוֹ', en: [['and in his fury', 1], ['he will terrify them:', 2]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:6',
    halves: [
      [
        { he: 'וַאֲנִי נָסַכְתִּי מַלְכִּי', en: [['“But I', 1], ['have set', 2], ['my king', 3]] },
      ],
      [
        { he: 'עַל־צִיּוֹן הַר־קָדְשִׁי', en: [['on', 1], ['Zion,', 2], ['my holy', 4], ['mountain.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:7',
    halves: [
      [
        { he: 'אֲסַפְּרָה אֶל חֹק', en: [['I will tell', 1], ['of', 2], ['the decree:', 3]] },
      ],
      [
        { he: 'יְהוָה אָמַר אֵלַי', en: [['The LORD', 1], ['said', 2], ['to me,', 3]] },
        { he: 'בְּנִי אַתָּה', en: [['“You', 2], ['are'], ['my son;', 1]] },
        { he: 'אֲנִי הַיּוֹם יְלִדְתִּיךָ', en: [['today', 2], ['I', 1], ['have fathered you.', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:8',
    halves: [
      [
        { he: 'שְׁאַל מִמֶּנִּי', en: [['Ask', 1], ['of me,', 2]] },
        { he: 'וְאֶתְּנָה גוֹיִם נַחֲלָתֶךָ', en: [['and I will give', 1], ['the nations', 2], ['as your inheritance,', 3]] },
      ],
      [
        { he: 'וַאֲחֻזָּתְךָ אַפְסֵי־אָרֶץ', en: [['and as your possession', 1], ['the ends of', 2], ['the earth.', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:9',
    halves: [
      [
        { he: 'תְּרֹעֵם בְּשֵׁבֶט בַּרְזֶל', en: [['You will break them', 1], ['with a rod of', 2], ['iron;', 3]] },
      ],
      [
        { he: 'כִּכְלִי יוֹצֵר תְּנַפְּצֵם', en: [['like a vessel of', 1], ['a potter', 2], ['you will shatter them.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:10',
    halves: [
      [
        { he: 'וְעַתָּה מְלָכִים הַשְׂכִּילוּ', en: [['And now,', 1], ['kings,', 2], ['be wise;', 3]] },
      ],
      [
        { he: 'הִוָּסְרוּ שֹׁפְטֵי אָרֶץ', en: [['be warned,', 1], ['judges of', 2], ['the earth.', 3]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:11',
    halves: [
      [
        { he: 'עִבְדוּ אֶת־יְהוָה בְּיִרְאָה', en: [['Serve', 1], ['the LORD', 3], ['with fear,', 4]] },
      ],
      [
        { he: 'וְגִילוּ בִּרְעָדָה', en: [['and rejoice', 1], ['with trembling.', 2]] },
      ],
    ],
  },
  {
    ref: 'Psalm 2:12',
    halves: [
      [
        { he: 'נַשְּׁקוּ־בַר', en: [['Kiss', 1], ['the son,', 2]] },
        { he: 'פֶּן־יֶאֱנַף', en: [['lest', 1], ['he be angry', 2]] },
        { he: 'וְתֹאבְדוּ דֶרֶךְ', en: [['and you perish', 1], ['in the way,', 2]] },
        { he: 'כִּי־יִבְעַר כִּמְעַט אַפּוֹ', en: [['for', 1], ['his anger', 4], ['flares up', 2], ['quickly.', 3]] },
      ],
      [
        { he: 'אַשְׁרֵי כָּל־חוֹסֵי בוֹ', en: [['Blessed are', 1], ['all', 2], ['who take refuge', 3], ['in him.', 4]] },
      ],
    ],
  },
];
