import type { PhrasePassage, VerseText } from '../engine/types';

// The verses Reading Practice: Genesis 1 reads: the whole creation narrative,
// Genesis 1:1–2:3, which ends with the seventh day, a phrase at a time,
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
// phrases of a few words that go together. The cuts are ours. A verse with no
// atnah (1:13, 1:19, 1:23, 2:1) is one half.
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

/** The passage the verses are, the creation narrative, and how many verses it has: the end of a round shows how much of it has been read. */
export const PHRASE_PASSAGE: PhrasePassage = { name: 'Genesis 1:1–2:3', verses: 34 };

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
        { he: 'וְהָאָרֶץ הָיְתָה תֹהוּ וָבֹהוּ', en: [['And the earth', 1], ['was', 2], ['uninhabitable', 3], ['and uninhabited,', 4]] },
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
  {
    ref: 'Genesis 1:6',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים יְהִי רָקִיעַ', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let there be', 3], ['an expanse', 4]] },
        { he: 'בְּתוֹךְ הַמָּיִם', en: [['in the midst of', 1], ['the waters,', 2]] },
      ],
      [
        { he: 'וִיהִי מַבְדִּיל', en: [['and let it be', 1], ['separating', 2]] },
        { he: 'בֵּין מַיִם לָמָיִם', en: [['between', 1], ['waters', 2], ['and waters.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:7',
    halves: [
      [
        { he: 'וַיַּעַשׂ אֱלֹהִים אֶת־הָרָקִיעַ', en: [['And', 1], ['God', 2], ['made', 1], ['the expanse,', 4]] },
        { he: 'וַיַּבְדֵּל בֵּין הַמַּיִם', en: [['and separated', 1], ['between', 2], ['the waters', 3]] },
        { he: 'אֲשֶׁר מִתַּחַת לָרָקִיעַ', en: [['which', 1], ['were'], ['under', 2], ['the expanse', 3]] },
        { he: 'וּבֵין הַמַּיִם', en: [['and between', 1], ['the waters', 2]] },
        { he: 'אֲשֶׁר מֵעַל לָרָקִיעַ', en: [['which', 1], ['were'], ['above', 2], ['the expanse.', 3]] },
      ],
      [
        { he: 'וַיְהִי־כֵן', en: [['And it was', 1], ['so.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:8',
    halves: [
      [
        { he: 'וַיִּקְרָא אֱלֹהִים לָרָקִיעַ שָׁמָיִם', en: [['And', 1], ['God', 2], ['called', 1], ['the expanse', 3], ['Heavens.', 4]] },
      ],
      [
        { he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר', en: [['And there was', 1], ['evening', 2], ['and there was', 3], ['morning,', 4]] },
        { he: 'יוֹם שֵׁנִי', en: [['a second', 2], ['day.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:9',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים יִקָּווּ הַמַּיִם', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let', 3], ['the waters', 4], ['be gathered', 3]] },
        { he: 'מִתַּחַת הַשָּׁמַיִם', en: [['under', 1], ['the heavens', 2]] },
        { he: 'אֶל־מָקוֹם אֶחָד', en: [['into', 1], ['one', 3], ['place,', 2]] },
        { he: 'וְתֵרָאֶה הַיַּבָּשָׁה', en: [['and let', 1], ['the dry land', 2], ['appear.”', 1]] },
      ],
      [
        { he: 'וַיְהִי־כֵן', en: [['And it was', 1], ['so.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:10',
    halves: [
      [
        { he: 'וַיִּקְרָא אֱלֹהִים לַיַּבָּשָׁה אֶרֶץ', en: [['And', 1], ['God', 2], ['called', 1], ['the dry land', 3], ['Earth,', 4]] },
        { he: 'וּלְמִקְוֵה הַמַּיִם קָרָא יַמִּים', en: [['and the gathering of', 1], ['the waters', 2], ['he called', 3], ['Seas.', 4]] },
      ],
      [
        { he: 'וַיַּרְא אֱלֹהִים כִּי־טוֹב', en: [['And', 1], ['God', 2], ['saw', 1], ['that', 3], ['it was'], ['good.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:11',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים תַּדְשֵׁא הָאָרֶץ דֶּשֶׁא', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let', 3], ['the earth', 4], ['sprout', 3], ['vegetation,', 5]] },
        { he: 'עֵשֶׂב מַזְרִיעַ זֶרַע', en: [['plants', 1], ['yielding', 2], ['seed,', 3]] },
        { he: 'עֵץ פְּרִי עֹשֶׂה פְּרִי לְמִינוֹ', en: [['fruit', 2], ['trees', 1], ['bearing', 3], ['fruit', 4], ['after their kind,', 5]] },
        { he: 'אֲשֶׁר זַרְעוֹ־בוֹ עַל־הָאָרֶץ', en: [['whose', 1], ['seed', 2], ['is'], ['in it,', 3], ['on', 4], ['the earth.”', 5]] },
      ],
      [
        { he: 'וַיְהִי־כֵן', en: [['And it was', 1], ['so.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:12',
    halves: [
      [
        { he: 'וַתּוֹצֵא הָאָרֶץ דֶּשֶׁא', en: [['And', 1], ['the earth', 2], ['brought forth', 1], ['vegetation,', 3]] },
        { he: 'עֵשֶׂב מַזְרִיעַ זֶרַע לְמִינֵהוּ', en: [['plants', 1], ['yielding', 2], ['seed', 3], ['after their kind,', 4]] },
        { he: 'וְעֵץ עֹשֶׂה־פְּרִי', en: [['and trees', 1], ['bearing', 2], ['fruit', 3]] },
        { he: 'אֲשֶׁר זַרְעוֹ־בוֹ לְמִינֵהוּ', en: [['whose', 1], ['seed', 2], ['is'], ['in it,', 3], ['after their kind.', 4]] },
      ],
      [
        { he: 'וַיַּרְא אֱלֹהִים כִּי־טוֹב', en: [['And', 1], ['God', 2], ['saw', 1], ['that', 3], ['it was'], ['good.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:13',
    halves: [
      [
        { he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר', en: [['And there was', 1], ['evening', 2], ['and there was', 3], ['morning,', 4]] },
        { he: 'יוֹם שְׁלִישִׁי', en: [['a third', 2], ['day.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:14',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים יְהִי מְאֹרֹת', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let there be', 3], ['lights', 4]] },
        { he: 'בִּרְקִיעַ הַשָּׁמַיִם', en: [['in the expanse of', 1], ['the heavens', 2]] },
        { he: 'לְהַבְדִּיל בֵּין הַיּוֹם וּבֵין הַלָּיְלָה', en: [['to separate', 1], ['between', 2], ['the day', 3], ['and between', 4], ['the night,', 5]] },
      ],
      [
        { he: 'וְהָיוּ לְאֹתֹת', en: [['and let them be', 1], ['for signs', 2]] },
        { he: 'וּלְמוֹעֲדִים וּלְיָמִים וְשָׁנִים', en: [['and for seasons,', 1], ['and for days', 2], ['and years.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:15',
    halves: [
      [
        { he: 'וְהָיוּ לִמְאוֹרֹת', en: [['And let them be', 1], ['for lights', 2]] },
        { he: 'בִּרְקִיעַ הַשָּׁמַיִם', en: [['in the expanse of', 1], ['the heavens', 2]] },
        { he: 'לְהָאִיר עַל־הָאָרֶץ', en: [['to give light', 1], ['on', 2], ['the earth.”', 3]] },
      ],
      [
        { he: 'וַיְהִי־כֵן', en: [['And it was', 1], ['so.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:16',
    halves: [
      [
        { he: 'וַיַּעַשׂ אֱלֹהִים', en: [['And', 1], ['God', 2], ['made', 1]] },
        { he: 'אֶת־שְׁנֵי הַמְּאֹרֹת הַגְּדֹלִים', en: [['the two', 2], ['great', 4], ['lights,', 3]] },
      ],
      [
        { he: 'אֶת־הַמָּאוֹר הַגָּדֹל', en: [['the greater', 3], ['light', 2]] },
        { he: 'לְמֶמְשֶׁלֶת הַיּוֹם', en: [['to rule', 1], ['the day,', 2]] },
        { he: 'וְאֶת־הַמָּאוֹר הַקָּטֹן', en: [['and', 1], ['the lesser', 3], ['light', 2]] },
        { he: 'לְמֶמְשֶׁלֶת הַלַּיְלָה', en: [['to rule', 1], ['the night,', 2]] },
        { he: 'וְאֵת הַכּוֹכָבִים', en: [['and', 1], ['the stars.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:17',
    halves: [
      [
        { he: 'וַיִּתֵּן אֹתָם אֱלֹהִים', en: [['And', 1], ['God', 3], ['set', 1], ['them', 2]] },
        { he: 'בִּרְקִיעַ הַשָּׁמָיִם', en: [['in the expanse of', 1], ['the heavens', 2]] },
      ],
      [
        { he: 'לְהָאִיר עַל־הָאָרֶץ', en: [['to give light', 1], ['on', 2], ['the earth,', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:18',
    halves: [
      [
        { he: 'וְלִמְשֹׁל בַּיּוֹם וּבַלַּיְלָה', en: [['and to rule', 1], ['over the day', 2], ['and over the night,', 3]] },
        { he: 'וּלֲהַבְדִּיל בֵּין הָאוֹר וּבֵין הַחֹשֶׁךְ', en: [['and to separate', 1], ['between', 2], ['the light', 3], ['and between', 4], ['the darkness.', 5]] },
      ],
      [
        { he: 'וַיַּרְא אֱלֹהִים כִּי־טוֹב', en: [['And', 1], ['God', 2], ['saw', 1], ['that', 3], ['it was'], ['good.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:19',
    halves: [
      [
        { he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר', en: [['And there was', 1], ['evening', 2], ['and there was', 3], ['morning,', 4]] },
        { he: 'יוֹם רְבִיעִי', en: [['a fourth', 2], ['day.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:20',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים יִשְׁרְצוּ הַמַּיִם', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let', 3], ['the waters', 4], ['swarm', 3]] },
        { he: 'שֶׁרֶץ נֶפֶשׁ חַיָּה', en: [['with swarms of', 1], ['living', 3], ['creatures,', 2]] },
      ],
      [
        { he: 'וְעוֹף יְעוֹפֵף עַל־הָאָרֶץ', en: [['and let', 2], ['birds', 1], ['fly', 2], ['above', 3], ['the earth,', 4]] },
        { he: 'עַל־פְּנֵי רְקִיעַ הַשָּׁמָיִם', en: [['across', 1], ['the face of', 2], ['the expanse of', 3], ['the heavens.”', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:21',
    halves: [
      [
        { he: 'וַיִּבְרָא אֱלֹהִים', en: [['And', 1], ['God', 2], ['created', 1]] },
        { he: 'אֶת־הַתַּנִּינִם הַגְּדֹלִים', en: [['the great', 3], ['sea creatures,', 2]] },
      ],
      [
        { he: 'וְאֵת כָּל־נֶפֶשׁ הַחַיָּה הָרֹמֶשֶׂת', en: [['and', 1], ['every', 2], ['living', 4], ['creature', 3], ['that moves,', 5]] },
        { he: 'אֲשֶׁר שָׁרְצוּ הַמַּיִם לְמִינֵהֶם', en: [['with which', 1], ['the waters', 3], ['swarmed,', 2], ['after their kind,', 4]] },
        { he: 'וְאֵת כָּל־עוֹף כָּנָף לְמִינֵהוּ', en: [['and', 1], ['every', 2], ['winged', 4], ['bird', 3], ['after its kind.', 5]] },
        { he: 'וַיַּרְא אֱלֹהִים כִּי־טוֹב', en: [['And', 1], ['God', 2], ['saw', 1], ['that', 3], ['it was'], ['good.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:22',
    halves: [
      [
        { he: 'וַיְבָרֶךְ אֹתָם אֱלֹהִים לֵאמֹר', en: [['And', 1], ['God', 3], ['blessed', 1], ['them,', 2], ['saying,', 4]] },
      ],
      [
        { he: 'פְּרוּ וּרְבוּ', en: [['“Be fruitful', 1], ['and multiply,', 2]] },
        { he: 'וּמִלְאוּ אֶת־הַמַּיִם בַּיַּמִּים', en: [['and fill', 1], ['the waters', 3], ['in the seas,', 4]] },
        { he: 'וְהָעוֹף יִרֶב בָּאָרֶץ', en: [['and let', 2], ['the birds', 1], ['multiply', 2], ['on the earth.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:23',
    halves: [
      [
        { he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר', en: [['And there was', 1], ['evening', 2], ['and there was', 3], ['morning,', 4]] },
        { he: 'יוֹם חֲמִישִׁי', en: [['a fifth', 2], ['day.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:24',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים תּוֹצֵא הָאָרֶץ', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let', 3], ['the earth', 4], ['bring forth', 3]] },
        { he: 'נֶפֶשׁ חַיָּה לְמִינָהּ', en: [['living', 2], ['creatures', 1], ['after their kind,', 3]] },
        { he: 'בְּהֵמָה וָרֶמֶשׂ', en: [['livestock', 1], ['and creeping things', 2]] },
        { he: 'וְחַיְתוֹ־אֶרֶץ לְמִינָהּ', en: [['and beasts of', 1], ['the earth', 2], ['after their kind.”', 3]] },
      ],
      [
        { he: 'וַיְהִי־כֵן', en: [['And it was', 1], ['so.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:25',
    halves: [
      [
        { he: 'וַיַּעַשׂ אֱלֹהִים', en: [['And', 1], ['God', 2], ['made', 1]] },
        { he: 'אֶת־חַיַּת הָאָרֶץ לְמִינָהּ', en: [['the beasts of', 2], ['the earth', 3], ['after their kind,', 4]] },
        { he: 'וְאֶת־הַבְּהֵמָה לְמִינָהּ', en: [['and', 1], ['the livestock', 2], ['after their kind,', 3]] },
        { he: 'וְאֵת כָּל־רֶמֶשׂ הָאֲדָמָה לְמִינֵהוּ', en: [['and', 1], ['every', 2], ['creeping thing of', 3], ['the ground', 4], ['after its kind.', 5]] },
      ],
      [
        { he: 'וַיַּרְא אֱלֹהִים כִּי־טוֹב', en: [['And', 1], ['God', 2], ['saw', 1], ['that', 3], ['it was'], ['good.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:26',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים נַעֲשֶׂה אָדָם', en: [['And', 1], ['God', 2], ['said,', 1], ['“Let us make', 3], ['man', 4]] },
        { he: 'בְּצַלְמֵנוּ כִּדְמוּתֵנוּ', en: [['in our image,', 1], ['after our likeness,', 2]] },
      ],
      [
        { he: 'וְיִרְדּוּ בִדְגַת הַיָּם', en: [['and let them rule', 1], ['over the fish of', 2], ['the sea', 3]] },
        { he: 'וּבְעוֹף הַשָּׁמַיִם', en: [['and over the birds of', 1], ['the heavens', 2]] },
        { he: 'וּבַבְּהֵמָה וּבְכָל־הָאָרֶץ', en: [['and over the livestock', 1], ['and over all', 2], ['the earth,', 3]] },
        { he: 'וּבְכָל־הָרֶמֶשׂ הָרֹמֵשׂ עַל־הָאָרֶץ', en: [['and over every', 1], ['creeping thing', 2], ['that creeps', 3], ['on', 4], ['the earth.”', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:27',
    halves: [
      [
        { he: 'וַיִּבְרָא אֱלֹהִים אֶת־הָאָדָם בְּצַלְמוֹ', en: [['And', 1], ['God', 2], ['created', 1], ['man', 4], ['in his image,', 5]] },
        { he: 'בְּצֶלֶם אֱלֹהִים בָּרָא אֹתוֹ', en: [['in the image of', 1], ['God', 2], ['he created', 3], ['him;', 4]] },
      ],
      [
        { he: 'זָכָר וּנְקֵבָה בָּרָא אֹתָם', en: [['male', 1], ['and female', 2], ['he created', 3], ['them.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:28',
    halves: [
      [
        { he: 'וַיְבָרֶךְ אֹתָם אֱלֹהִים', en: [['And', 1], ['God', 3], ['blessed', 1], ['them,', 2]] },
        { he: 'וַיֹּאמֶר לָהֶם אֱלֹהִים', en: [['and', 1], ['God', 3], ['said', 1], ['to them,', 2]] },
        { he: 'פְּרוּ וּרְבוּ', en: [['“Be fruitful', 1], ['and multiply,', 2]] },
        { he: 'וּמִלְאוּ אֶת־הָאָרֶץ וְכִבְשֻׁהָ', en: [['and fill', 1], ['the earth', 3], ['and subdue it,', 4]] },
      ],
      [
        { he: 'וּרְדוּ בִּדְגַת הַיָּם', en: [['and rule', 1], ['over the fish of', 2], ['the sea', 3]] },
        { he: 'וּבְעוֹף הַשָּׁמַיִם', en: [['and over the birds of', 1], ['the heavens', 2]] },
        { he: 'וּבְכָל־חַיָּה הָרֹמֶשֶׂת עַל־הָאָרֶץ', en: [['and over every', 1], ['living thing', 2], ['that moves', 3], ['on', 4], ['the earth.”', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:29',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֱלֹהִים הִנֵּה נָתַתִּי לָכֶם', en: [['And', 1], ['God', 2], ['said,', 1], ['“Behold,', 3], ['I have given', 4], ['you', 5]] },
        { he: 'אֶת־כָּל־עֵשֶׂב זֹרֵעַ זֶרַע', en: [['every', 2], ['plant', 3], ['yielding', 4], ['seed', 5]] },
        { he: 'אֲשֶׁר עַל־פְּנֵי כָל־הָאָרֶץ', en: [['that', 1], ['is'], ['on', 2], ['the face of', 3], ['all', 4], ['the earth,', 5]] },
        { he: 'וְאֶת־כָּל־הָעֵץ', en: [['and', 1], ['every', 2], ['tree', 3]] },
        { he: 'אֲשֶׁר־בּוֹ פְרִי־עֵץ זֹרֵעַ זָרַע', en: [['that', 1], ['has', 2], ['fruit', 3], ['of a tree', 4], ['yielding', 5], ['seed;', 6]] },
      ],
      [
        { he: 'לָכֶם יִהְיֶה לְאָכְלָה', en: [['it shall be', 2], ['to you', 1], ['for food.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:30',
    halves: [
      [
        { he: 'וּלְכָל־חַיַּת הָאָרֶץ', en: [['And to every', 1], ['beast of', 2], ['the earth,', 3]] },
        { he: 'וּלְכָל־עוֹף הַשָּׁמַיִם', en: [['and to every', 1], ['bird of', 2], ['the heavens,', 3]] },
        { he: 'וּלְכֹל רוֹמֵשׂ עַל־הָאָרֶץ', en: [['and to everything', 1], ['that creeps', 2], ['on', 3], ['the earth,', 4]] },
        { he: 'אֲשֶׁר־בּוֹ נֶפֶשׁ חַיָּה', en: [['that', 1], ['has', 2], ['a living', 4], ['soul,', 3]] },
        { he: 'אֶת־כָּל־יֶרֶק עֵשֶׂב לְאָכְלָה', en: [['I have given'], ['every', 2], ['green', 3], ['plant', 4], ['for food.”', 5]] },
      ],
      [
        { he: 'וַיְהִי־כֵן', en: [['And it was', 1], ['so.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 1:31',
    halves: [
      [
        { he: 'וַיַּרְא אֱלֹהִים', en: [['And', 1], ['God', 2], ['saw', 1]] },
        { he: 'אֶת־כָּל־אֲשֶׁר עָשָׂה', en: [['all', 2], ['that', 3], ['he had made,', 4]] },
        { he: 'וְהִנֵּה־טוֹב מְאֹד', en: [['and behold,', 1], ['it was'], ['very', 3], ['good.', 2]] },
      ],
      [
        { he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר', en: [['And there was', 1], ['evening', 2], ['and there was', 3], ['morning,', 4]] },
        { he: 'יוֹם הַשִּׁשִּׁי', en: [['the sixth', 2], ['day.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:1',
    halves: [
      [
        { he: 'וַיְכֻלּוּ הַשָּׁמַיִם וְהָאָרֶץ', en: [['And', 1], ['the heavens', 2], ['and the earth', 3], ['were finished,', 1]] },
        { he: 'וְכָל־צְבָאָם', en: [['and all', 1], ['their host.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:2',
    halves: [
      [
        { he: 'וַיְכַל אֱלֹהִים בַּיּוֹם הַשְּׁבִיעִי', en: [['And', 1], ['God', 2], ['finished', 1], ['on the seventh', 4], ['day', 3]] },
        { he: 'מְלַאכְתּוֹ אֲשֶׁר עָשָׂה', en: [['his work', 1], ['that', 2], ['he had done,', 3]] },
      ],
      [
        { he: 'וַיִּשְׁבֹּת בַּיּוֹם הַשְּׁבִיעִי', en: [['and he rested', 1], ['on the seventh', 3], ['day', 2]] },
        { he: 'מִכָּל־מְלַאכְתּוֹ אֲשֶׁר עָשָׂה', en: [['from all', 1], ['his work', 2], ['that', 3], ['he had done.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:3',
    halves: [
      [
        { he: 'וַיְבָרֶךְ אֱלֹהִים אֶת־יוֹם הַשְּׁבִיעִי', en: [['And', 1], ['God', 2], ['blessed', 1], ['the seventh', 5], ['day', 4]] },
        { he: 'וַיְקַדֵּשׁ אֹתוֹ', en: [['and made', 1], ['it', 2], ['holy,', 1]] },
      ],
      [
        { he: 'כִּי בוֹ שָׁבַת', en: [['because', 1], ['on it', 2], ['he rested', 3]] },
        { he: 'מִכָּל־מְלַאכְתּוֹ', en: [['from all', 1], ['his work', 2]] },
        { he: 'אֲשֶׁר־בָּרָא אֱלֹהִים לַעֲשׂוֹת', en: [['that', 1], ['God', 3], ['had created', 2], ['and made.', 4]] },
      ],
    ],
  },
];
