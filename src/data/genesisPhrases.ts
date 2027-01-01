import type { VerseText, WordBankEntry } from '../engine/types';

// Genesis 2:4–5:32 for the Bible reader: the Eden narrative, Cain and Abel and
// the line of Cain, and Adam to Noah. No reading practice reads them, only the
// reader (src/data/readerPassages.ts). They're laid out like the creation narrative
// in src/data/phrases.ts: read that file's notes for how `he` and `en` work.
//
// The Hebrew is the reader's own text (src/data/bible/genesis.json; a test
// checks), so it has a few things the reading practices' verses don't:
// - לַיהוָה, the ending ָיו, הִוא for הִיא, and a Vav with a Holam of its own
//   (עֲוֺנִי), which src/engine/pointedWords.ts knows how to read;
// - a dagesh in a word's first letter when it's said together with the word
//   before it (מַה־זֹּאת);
// - spellings the codex has and other editions don't: וְנָהָרּ (2:10) with a dot
//   in its Resh, and וּמְחִיּיָאֵל (4:18), right after מְחוּיָאֵל.
//
// Verses are cut in two at the atnah, and into phrases where the other
// cantillation marks pause. The English is a plain, close translation of our own,
// worded like the vocab verses' (src/data/vocabWords.ts) for the ones both have:
// הָאָדָם is "the human", until it's a name in 4:25.

export const GENESIS_VERSES: VerseText[] = [
  {
    ref: 'Genesis 2:4',
    halves: [
      [
        { he: 'אֵלֶּה תוֹלְדוֹת הַשָּׁמַיִם וְהָאָרֶץ בְּהִבָּרְאָם', en: [['These', 1], ['are'], ['the generations of', 2], ['the heavens', 3], ['and the earth', 4], ['when they were created,', 5]] },
      ],
      [
        { he: 'בְּיוֹם עֲשׂוֹת יְהוָה אֱלֹהִים', en: [['on the day', 1], ['the LORD', 3], ['God', 4], ['made', 2]] },
        { he: 'אֶרֶץ וְשָׁמָיִם', en: [['earth', 1], ['and heavens.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:5',
    halves: [
      [
        { he: 'וְכֹל שִׂיחַ הַשָּׂדֶה', en: [['Now no', 1], ['shrub of', 2], ['the field', 3]] },
        { he: 'טֶרֶם יִהְיֶה בָאָרֶץ', en: [['was', 2], ['yet', 1], ['on the earth,', 3]] },
        { he: 'וְכָל־עֵשֶׂב הַשָּׂדֶה', en: [['and no', 1], ['plant of', 2], ['the field', 3]] },
        { he: 'טֶרֶם יִצְמָח', en: [['had yet', 1], ['sprouted,', 2]] },
      ],
      [
        { he: 'כִּי לֹא הִמְטִיר יְהוָה אֱלֹהִים', en: [['for', 1], ['the LORD', 4], ['God', 5], ['had'], ['not', 2], ['sent rain', 3]] },
        { he: 'עַל־הָאָרֶץ', en: [['on', 1], ['the earth,', 2]] },
        { he: 'וְאָדָם אַיִן', en: [['and there was no', 2], ['human', 1]] },
        { he: 'לַעֲבֹד אֶת־הָאֲדָמָה', en: [['to work', 1], ['the ground.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:6',
    halves: [
      [
        { he: 'וְאֵד יַעֲלֶה מִן־הָאָרֶץ', en: [['But a mist', 1], ['would rise', 2], ['from', 3], ['the earth', 4]] },
      ],
      [
        { he: 'וְהִשְׁקָה', en: [['and water', 1]] },
        { he: 'אֶת־כָּל־פְּנֵי־הָאֲדָמָה', en: [['the whole', 2], ['face of', 3], ['the ground.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:7',
    halves: [
      [
        { he: 'וַיִּיצֶר יְהוָה אֱלֹהִים אֶת־הָאָדָם', en: [['And', 1], ['the LORD', 2], ['God', 3], ['formed', 1], ['the human', 5]] },
        { he: 'עָפָר מִן־הָאֲדָמָה', en: [['of dust', 1], ['from', 2], ['the ground,', 3]] },
        { he: 'וַיִּפַּח בְּאַפָּיו', en: [['and breathed', 1], ['into his nostrils', 2]] },
        { he: 'נִשְׁמַת חַיִּים', en: [['the breath of', 1], ['life,', 2]] },
      ],
      [
        { he: 'וַיְהִי הָאָדָם', en: [['and the human', 2], ['became', 1]] },
        { he: 'לְנֶפֶשׁ חַיָּה', en: [['a living', 2], ['being.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:8',
    halves: [
      [
        { he: 'וַיִּטַּע יְהוָה אֱלֹהִים', en: [['And', 1], ['the LORD', 2], ['God', 3], ['planted', 1]] },
        { he: 'גַּן־בְעֵדֶן מִקֶּדֶם', en: [['a garden', 1], ['in Eden,', 2], ['in the east,', 3]] },
      ],
      [
        { he: 'וַיָּשֶׂם שָׁם', en: [['and there', 2], ['he put', 1]] },
        { he: 'אֶת־הָאָדָם', en: [['the human', 2]] },
        { he: 'אֲשֶׁר יָצָר', en: [['whom', 1], ['he had formed.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:9',
    halves: [
      [
        { he: 'וַיַּצְמַח יְהוָה אֱלֹהִים מִן־הָאֲדָמָה', en: [['And', 1], ['the LORD', 2], ['God', 3], ['grew', 1], ['from', 4], ['the ground', 5]] },
        { he: 'כָּל־עֵץ נֶחְמָד לְמַרְאֶה', en: [['every', 1], ['tree', 2], ['desirable', 3], ['to look at', 4]] },
        { he: 'וְטוֹב לְמַאֲכָל', en: [['and good', 1], ['for food,', 2]] },
      ],
      [
        { he: 'וְעֵץ הַחַיִּים', en: [['and the tree of', 1], ['life', 2]] },
        { he: 'בְּתוֹךְ הַגָּן', en: [['in the middle of', 1], ['the garden,', 2]] },
        { he: 'וְעֵץ הַדַּעַת', en: [['and the tree of', 1], ['the knowledge of', 2]] },
        { he: 'טוֹב וָרָע', en: [['good', 1], ['and evil.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:10',
    halves: [
      [
        { he: 'וְנָהָרּ יֹצֵא מֵעֵדֶן', en: [['And a river', 1], ['flowed out', 2], ['of Eden', 3]] },
        { he: 'לְהַשְׁקוֹת אֶת־הַגָּן', en: [['to water', 1], ['the garden,', 3]] },
      ],
      [
        { he: 'וּמִשָּׁם יִפָּרֵד', en: [['and from there', 1], ['it divided', 2]] },
        { he: 'וְהָיָה לְאַרְבָּעָה רָאשִׁים', en: [['and became', 1], ['four', 2], ['rivers.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:11',
    halves: [
      [
        { he: 'שֵׁם הָאֶחָד פִּישׁוֹן', en: [['The name of', 1], ['the first', 2], ['is'], ['Pishon.', 3]] },
      ],
      [
        { he: 'הוּא הַסֹּבֵב', en: [['It', 1], ['is'], ['the one that winds around', 2]] },
        { he: 'אֵת כָּל־אֶרֶץ הַחֲוִילָה', en: [['the whole', 2], ['land of', 3], ['Havilah,', 4]] },
        { he: 'אֲשֶׁר־שָׁם הַזָּהָב', en: [['where', 1], ['there is', 2], ['gold.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:12',
    halves: [
      [
        { he: 'וּזֲהַב הָאָרֶץ הַהִוא טוֹב', en: [['And the gold of', 1], ['that', 3], ['land', 2], ['is'], ['good.', 4]] },
      ],
      [
        { he: 'שָׁם הַבְּדֹלַח', en: [['There,', 1], ['there is'], ['bdellium', 2]] },
        { he: 'וְאֶבֶן הַשֹּׁהַם', en: [['and onyx', 2], ['stone.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:13',
    halves: [
      [
        { he: 'וְשֵׁם־הַנָּהָר הַשֵּׁנִי גִּיחוֹן', en: [['And the name of', 1], ['the second', 3], ['river', 2], ['is'], ['Gihon.', 4]] },
      ],
      [
        { he: 'הוּא הַסּוֹבֵב', en: [['It', 1], ['is'], ['the one that winds around', 2]] },
        { he: 'אֵת כָּל־אֶרֶץ כּוּשׁ', en: [['the whole', 2], ['land of', 3], ['Cush.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:14',
    halves: [
      [
        { he: 'וְשֵׁם הַנָּהָר הַשְּׁלִישִׁי חִדֶּקֶל', en: [['And the name of', 1], ['the third', 3], ['river', 2], ['is'], ['Tigris.', 4]] },
        { he: 'הוּא הַהֹלֵךְ קִדְמַת אַשּׁוּר', en: [['It', 1], ['is'], ['the one that flows', 2], ['east of', 3], ['Asshur.', 4]] },
      ],
      [
        { he: 'וְהַנָּהָר הָרְבִיעִי', en: [['And the fourth', 2], ['river,', 1]] },
        { he: 'הוּא פְרָת', en: [['it', 1], ['is'], ['the Euphrates.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:15',
    halves: [
      [
        { he: 'וַיִּקַּח יְהוָה אֱלֹהִים אֶת־הָאָדָם', en: [['And', 1], ['the LORD', 2], ['God', 3], ['took', 1], ['the human', 5]] },
      ],
      [
        { he: 'וַיַּנִּחֵהוּ בְגַן־עֵדֶן', en: [['and settled him', 1], ['in the garden of', 2], ['Eden,', 3]] },
        { he: 'לְעָבְדָהּ וּלְשָׁמְרָהּ', en: [['to work it', 1], ['and to keep it.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:16',
    halves: [
      [
        { he: 'וַיְצַו יְהוָה אֱלֹהִים', en: [['And', 1], ['the LORD', 2], ['God', 3], ['commanded', 1]] },
        { he: 'עַל־הָאָדָם לֵאמֹר', en: [['the human,', 2], ['saying,', 3]] },
      ],
      [
        { he: 'מִכֹּל עֵץ־הַגָּן', en: [['“From every', 1], ['tree of', 2], ['the garden', 3]] },
        { he: 'אָכֹל תֹּאכֵל', en: [['you may freely', 1], ['eat.”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:17',
    halves: [
      [
        { he: 'וּמֵעֵץ הַדַּעַת', en: [['“But from the tree of', 1], ['the knowledge of', 2]] },
        { he: 'טוֹב וָרָע', en: [['good', 1], ['and evil,', 2]] },
        { he: 'לֹא תֹאכַל מִמֶּנּוּ', en: [['you will not', 1], ['eat', 2], ['from it,', 3]] },
      ],
      [
        { he: 'כִּי בְּיוֹם אֲכָלְךָ מִמֶּנּוּ', en: [['for', 1], ['on the day', 2], ['you eat', 3], ['from it', 4]] },
        { he: 'מוֹת תָּמוּת', en: [['you will surely', 1], ['die.”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:18',
    halves: [
      [
        { he: 'וַיֹּאמֶר יְהוָה אֱלֹהִים', en: [['And', 1], ['the LORD', 2], ['God', 3], ['said,', 1]] },
        { he: 'לֹא־טוֹב הֱיוֹת הָאָדָם לְבַדּוֹ', en: [['“It is'], ['not', 1], ['good', 2], ['for the human', 4], ['to be', 3], ['alone.', 5]] },
      ],
      [
        { he: 'אֶעֱשֶׂהּ־לּוֹ', en: [['I will make', 1], ['him', 2]] },
        { he: 'עֵזֶר כְּנֶגְדּוֹ', en: [['a helper', 1], ['to match him.”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:19',
    halves: [
      [
        { he: 'וַיִּצֶר יְהוָה אֱלֹהִים מִן־הָאֲדָמָה', en: [['And', 1], ['the LORD', 2], ['God', 3], ['formed', 1], ['from', 4], ['the ground', 5]] },
        { he: 'כָּל־חַיַּת הַשָּׂדֶה', en: [['every', 1], ['animal of', 2], ['the field', 3]] },
        { he: 'וְאֵת כָּל־עוֹף הַשָּׁמַיִם', en: [['and', 1], ['every', 2], ['bird of', 3], ['the heavens,', 4]] },
        { he: 'וַיָּבֵא אֶל־הָאָדָם', en: [['and he brought them', 1], ['to', 2], ['the human', 3]] },
        { he: 'לִרְאוֹת מַה־יִּקְרָא־לוֹ', en: [['to see', 1], ['what', 2], ['he would call', 3], ['them.', 4]] },
      ],
      [
        { he: 'וְכֹל אֲשֶׁר יִקְרָא־לוֹ הָאָדָם', en: [['And', 1], ['whatever', 2], ['the human', 5], ['called', 3], ['each', 4]] },
        { he: 'נֶפֶשׁ חַיָּה', en: [['living', 2], ['creature,', 1]] },
        { he: 'הוּא שְׁמוֹ', en: [['that', 1], ['was its name.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:20',
    halves: [
      [
        { he: 'וַיִּקְרָא הָאָדָם שֵׁמוֹת', en: [['And', 1], ['the human', 2], ['gave', 1], ['names', 3]] },
        { he: 'לְכָל־הַבְּהֵמָה וּלְעוֹף הַשָּׁמַיִם', en: [['to all', 1], ['the livestock,', 2], ['and to the birds of', 3], ['the heavens,', 4]] },
        { he: 'וּלְכֹל חַיַּת הַשָּׂדֶה', en: [['and to every', 1], ['animal of', 2], ['the field.', 3]] },
      ],
      [
        { he: 'וּלְאָדָם לֹא־מָצָא', en: [['But for the human,', 1], ['there was', 3], ['not', 2], ['found', 3]] },
        { he: 'עֵזֶר כְּנֶגְדּוֹ', en: [['a helper', 1], ['to match him.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:21',
    halves: [
      [
        { he: 'וַיַּפֵּל יְהוָה אֱלֹהִים', en: [['And', 1], ['the LORD', 2], ['God', 3], ['brought down', 1]] },
        { he: 'תַּרְדֵּמָה עַל־הָאָדָם וַיִּישָׁן', en: [['a deep sleep', 1], ['on', 2], ['the human,', 3], ['and he slept.', 4]] },
      ],
      [
        { he: 'וַיִּקַּח אַחַת מִצַּלְעֹתָיו', en: [['And he took', 1], ['one', 2], ['of his ribs', 3]] },
        { he: 'וַיִּסְגֹּר בָּשָׂר תַּחְתֶּנָּה', en: [['and closed up', 1], ['the flesh', 2], ['in its place.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:22',
    halves: [
      [
        { he: 'וַיִּבֶן יְהוָה אֱלֹהִים', en: [['And', 1], ['the LORD', 2], ['God', 3], ['built', 1]] },
        { he: 'אֶת־הַצֵּלָע אֲשֶׁר־לָקַח', en: [['the rib', 2], ['that', 3], ['he had taken', 4]] },
        { he: 'מִן־הָאָדָם לְאִשָּׁה', en: [['from', 1], ['the human', 2], ['into a woman,', 3]] },
      ],
      [
        { he: 'וַיְבִאֶהָ אֶל־הָאָדָם', en: [['and he brought her', 1], ['to', 2], ['the human.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:23',
    halves: [
      [
        { he: 'וַיֹּאמֶר הָאָדָם', en: [['And', 1], ['the human', 2], ['said,', 1]] },
        { he: 'זֹאת הַפַּעַם עֶצֶם מֵעֲצָמַי', en: [['“This one,', 1], ['at last,', 2], ['is'], ['bone', 3], ['from my bones', 4]] },
        { he: 'וּבָשָׂר מִבְּשָׂרִי', en: [['and flesh', 1], ['from my flesh.', 2]] },
      ],
      [
        { he: 'לְזֹאת יִקָּרֵא אִשָּׁה', en: [['This one', 1], ['will be called', 2], ['woman,', 3]] },
        { he: 'כִּי מֵאִישׁ לֻקֳחָה־זֹּאת', en: [['because', 1], ['from man', 2], ['this one', 4], ['was taken.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:24',
    halves: [
      [
        { he: 'עַל־כֵּן יַעֲזָב־אִישׁ', en: [['This is', 2], ['why', 1], ['a man', 4], ['leaves', 3]] },
        { he: 'אֶת־אָבִיו וְאֶת־אִמּוֹ', en: [['his father', 2], ['and', 3], ['his mother', 4]] },
      ],
      [
        { he: 'וְדָבַק בְּאִשְׁתּוֹ', en: [['and clings', 1], ['to his wife,', 2]] },
        { he: 'וְהָיוּ לְבָשָׂר אֶחָד', en: [['and they become', 1], ['one', 3], ['flesh.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 2:25',
    halves: [
      [
        { he: 'וַיִּהְיוּ שְׁנֵיהֶם עֲרוּמִּים', en: [['And the two of them', 2], ['were', 1], ['naked,', 3]] },
        { he: 'הָאָדָם וְאִשְׁתּוֹ', en: [['the human', 1], ['and his wife,', 2]] },
      ],
      [
        { he: 'וְלֹא יִתְבֹּשָׁשׁוּ', en: [['and they were'], ['not', 1], ['ashamed.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:1',
    halves: [
      [
        { he: 'וְהַנָּחָשׁ הָיָה עָרוּם', en: [['Now the snake', 1], ['was', 2], ['cleverer', 3]] },
        { he: 'מִכֹּל חַיַּת הַשָּׂדֶה', en: [['than any', 1], ['animal of', 2], ['the field', 3]] },
        { he: 'אֲשֶׁר עָשָׂה יְהוָה אֱלֹהִים', en: [['that', 1], ['the LORD', 3], ['God', 4], ['had made.', 2]] },
      ],
      [
        { he: 'וַיֹּאמֶר אֶל־הָאִשָּׁה', en: [['And it said', 1], ['to', 2], ['the woman,', 3]] },
        { he: 'אַף כִּי־אָמַר אֱלֹהִים', en: [['“Did'], ['God', 4], ['really', 1], ['say,', 3]] },
        { he: 'לֹא תֹאכְלוּ', en: [['‘Don’t', 1], ['eat', 2]] },
        { he: 'מִכֹּל עֵץ הַגָּן', en: [['from any', 1], ['tree of', 2], ['the garden’?”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:2',
    halves: [
      [
        { he: 'וַתֹּאמֶר הָאִשָּׁה אֶל־הַנָּחָשׁ', en: [['And', 1], ['the woman', 2], ['said', 1], ['to', 3], ['the snake,', 4]] },
      ],
      [
        { he: 'מִפְּרִי עֵץ־הַגָּן נֹאכֵל', en: [['“We may eat', 4], ['from the fruit of', 1], ['the trees of', 2], ['the garden.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:3',
    halves: [
      [
        { he: 'וּמִפְּרִי הָעֵץ אֲשֶׁר בְּתוֹךְ־הַגָּן', en: [['“But from the fruit of', 1], ['the tree', 2], ['that', 3], ['is'], ['in the middle of', 4], ['the garden,', 5]] },
        { he: 'אָמַר אֱלֹהִים', en: [['God', 2], ['said,', 1]] },
        { he: 'לֹא תֹאכְלוּ מִמֶּנּוּ', en: [['‘Do not', 1], ['eat', 2], ['from it,', 3]] },
        { he: 'וְלֹא תִגְּעוּ בּוֹ', en: [['and do not', 1], ['touch', 2], ['it,', 3]] },
      ],
      [
        { he: 'פֶּן־תְּמֻתוּן', en: [['or', 1], ['you will die.’”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:4',
    halves: [
      [
        { he: 'וַיֹּאמֶר הַנָּחָשׁ אֶל־הָאִשָּׁה', en: [['And', 1], ['the snake', 2], ['said', 1], ['to', 3], ['the woman,', 4]] },
      ],
      [
        { he: 'לֹא־מוֹת תְּמֻתוּן', en: [['“You will not', 1], ['surely', 2], ['die.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:5',
    halves: [
      [
        { he: 'כִּי יֹדֵעַ אֱלֹהִים', en: [['“For', 1], ['God', 3], ['knows', 2]] },
        { he: 'כִּי בְּיוֹם אֲכָלְכֶם מִמֶּנּוּ', en: [['that', 1], ['on the day', 2], ['you eat', 3], ['from it,', 4]] },
        { he: 'וְנִפְקְחוּ עֵינֵיכֶם', en: [['your eyes', 2], ['will be opened,', 1]] },
      ],
      [
        { he: 'וִהְיִיתֶם כֵּאלֹהִים', en: [['and you will be', 1], ['like God,', 2]] },
        { he: 'יֹדְעֵי טוֹב וָרָע', en: [['knowing', 1], ['good', 2], ['and evil.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:6',
    halves: [
      [
        { he: 'וַתֵּרֶא הָאִשָּׁה', en: [['And', 1], ['the woman', 2], ['saw', 1]] },
        { he: 'כִּי טוֹב הָעֵץ לְמַאֲכָל', en: [['that', 1], ['the tree', 3], ['was'], ['good', 2], ['to eat,', 4]] },
        { he: 'וְכִי תַאֲוָה־הוּא לָעֵינַיִם', en: [['that', 1], ['it', 3], ['was'], ['a delight', 2], ['to the eyes,', 4]] },
        { he: 'וְנֶחְמָד הָעֵץ לְהַשְׂכִּיל', en: [['and that'], ['the tree', 2], ['was desirable', 1], ['for gaining wisdom.', 3]] },
        { he: 'וַתִּקַּח מִפִּרְיוֹ וַתֹּאכַל', en: [['And she took', 1], ['some of its fruit', 2], ['and ate,', 3]] },
      ],
      [
        { he: 'וַתִּתֵּן גַּם־לְאִישָׁהּ עִמָּהּ וַיֹּאכַל', en: [['and she', 1], ['also', 2], ['gave some', 1], ['to her husband,', 3], ['who was with her,', 4], ['and he ate.', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:7',
    halves: [
      [
        { he: 'וַתִּפָּקַחְנָה עֵינֵי שְׁנֵיהֶם', en: [['And the eyes of', 2], ['both of them', 3], ['were opened,', 1]] },
        { he: 'וַיֵּדְעוּ כִּי עֵירֻמִּם הֵם', en: [['and they knew', 1], ['that', 2], ['they', 4], ['were'], ['naked.', 3]] },
      ],
      [
        { he: 'וַיִּתְפְּרוּ עֲלֵה תְאֵנָה', en: [['And they sewed', 1], ['fig', 3], ['leaves', 2]] },
        { he: 'וַיַּעֲשׂוּ לָהֶם חֲגֹרֹת', en: [['and made', 1], ['themselves', 2], ['coverings.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:8',
    halves: [
      [
        { he: 'וַיִּשְׁמְעוּ אֶת־קוֹל יְהוָה אֱלֹהִים', en: [['And they heard', 1], ['the sound of', 3], ['the LORD', 4], ['God', 5]] },
        { he: 'מִתְהַלֵּךְ בַּגָּן לְרוּחַ הַיּוֹם', en: [['walking', 1], ['in the garden', 2], ['in the breeze of', 3], ['the day,', 4]] },
      ],
      [
        { he: 'וַיִּתְחַבֵּא הָאָדָם וְאִשְׁתּוֹ', en: [['and', 1], ['the human', 2], ['and his wife', 3], ['hid', 1]] },
        { he: 'מִפְּנֵי יְהוָה אֱלֹהִים', en: [['from', 1], ['the LORD', 2], ['God', 3]] },
        { he: 'בְּתוֹךְ עֵץ הַגָּן', en: [['among', 1], ['the trees of', 2], ['the garden.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:9',
    halves: [
      [
        { he: 'וַיִּקְרָא יְהוָה אֱלֹהִים אֶל־הָאָדָם', en: [['And', 1], ['the LORD', 2], ['God', 3], ['called', 1], ['to', 4], ['the human,', 5]] },
      ],
      [
        { he: 'וַיֹּאמֶר לוֹ אַיֶּכָּה', en: [['and said', 1], ['to him,', 2], ['“Where are you?”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:10',
    halves: [
      [
        { he: 'וַיֹּאמֶר אֶת־קֹלְךָ שָׁמַעְתִּי בַּגָּן', en: [['And he said,', 1], ['“I heard', 4], ['the sound of you', 3], ['in the garden,', 5]] },
      ],
      [
        { he: 'וָאִירָא כִּי־עֵירֹם אָנֹכִי וָאֵחָבֵא', en: [['and I was afraid,', 1], ['because', 2], ['I', 4], ['am'], ['naked,', 3], ['so I hid.”', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:11',
    halves: [
      [
        { he: 'וַיֹּאמֶר מִי הִגִּיד לְךָ', en: [['And he said,', 1], ['“Who', 2], ['told', 3], ['you', 4]] },
        { he: 'כִּי עֵירֹם אָתָּה', en: [['that', 1], ['you’re', 3], ['naked?', 2]] },
      ],
      [
        { he: 'הֲמִן־הָעֵץ אֲשֶׁר צִוִּיתִיךָ', en: [['From', 1], ['the tree', 2], ['that', 3], ['I commanded you', 4]] },
        { he: 'לְבִלְתִּי אֲכָל־מִמֶּנּוּ אָכָלְתָּ', en: [['not', 1], ['to eat', 2], ['from,', 3], ['have you eaten?”', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:12',
    halves: [
      [
        { he: 'וַיֹּאמֶר הָאָדָם', en: [['And', 1], ['the human', 2], ['said,', 1]] },
      ],
      [
        { he: 'הָאִשָּׁה אֲשֶׁר נָתַתָּה עִמָּדִי', en: [['“The woman', 1], ['that', 2], ['you gave', 3], ['to be with me,', 4]] },
        { he: 'הִוא נָתְנָה־לִּי', en: [['she', 1], ['gave', 2], ['me some', 3]] },
        { he: 'מִן־הָעֵץ וָאֹכֵל', en: [['from', 1], ['the tree,', 2], ['and I ate.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:13',
    halves: [
      [
        { he: 'וַיֹּאמֶר יְהוָה אֱלֹהִים לָאִשָּׁה', en: [['And', 1], ['the LORD', 2], ['God', 3], ['said', 1], ['to the woman,', 4]] },
        { he: 'מַה־זֹּאת עָשִׂית', en: [['“What', 1], ['is this', 2], ['you have done?”', 3]] },
      ],
      [
        { he: 'וַתֹּאמֶר הָאִשָּׁה', en: [['And', 1], ['the woman', 2], ['said,', 1]] },
        { he: 'הַנָּחָשׁ הִשִּׁיאַנִי וָאֹכֵל', en: [['“The snake', 1], ['tricked me,', 2], ['and I ate.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:14',
    halves: [
      [
        { he: 'וַיֹּאמֶר יְהֹוָה אֱלֹהִים אֶל־הַנָּחָשׁ', en: [['And', 1], ['the LORD', 2], ['God', 3], ['said', 1], ['to', 4], ['the snake,', 5]] },
        { he: 'כִּי עָשִׂיתָ זֹּאת', en: [['“Because', 1], ['you have done', 2], ['this,', 3]] },
        { he: 'אָרוּר אַתָּה', en: [['cursed', 1], ['are you', 2]] },
        { he: 'מִכָּל־הַבְּהֵמָה', en: [['more than all', 1], ['the livestock', 2]] },
        { he: 'וּמִכֹּל חַיַּת הַשָּׂדֶה', en: [['and more than every', 1], ['animal of', 2], ['the field.', 3]] },
      ],
      [
        { he: 'עַל־גְּחֹנְךָ תֵלֵךְ', en: [['On', 1], ['your belly', 2], ['you will go,', 3]] },
        { he: 'וְעָפָר תֹּאכַל כָּל־יְמֵי חַיֶּיךָ', en: [['and dust', 1], ['you will eat', 2], ['all', 3], ['the days of', 4], ['your life.”', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:15',
    halves: [
      [
        { he: 'וְאֵיבָה אָשִׁית בֵּינְךָ וּבֵין הָאִשָּׁה', en: [['“And hostility', 1], ['I will put', 2], ['between you', 3], ['and', 4], ['the woman,', 5]] },
        { he: 'וּבֵין זַרְעֲךָ וּבֵין זַרְעָהּ', en: [['and between', 1], ['your offspring', 2], ['and', 3], ['her offspring.', 4]] },
      ],
      [
        { he: 'הוּא יְשׁוּפְךָ רֹאשׁ', en: [['He', 1], ['will strike your', 2], ['head,', 3]] },
        { he: 'וְאַתָּה תְּשׁוּפֶנּוּ עָקֵב', en: [['and you', 1], ['will strike his', 2], ['heel.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:16',
    halves: [
      [
        { he: 'אֶל־הָאִשָּׁה אָמַר', en: [['To', 1], ['the woman', 2], ['he said,', 3]] },
        { he: 'הַרְבָּה אַרְבֶּה עִצְּבוֹנֵךְ וְהֵרֹנֵךְ', en: [['“I will greatly', 1], ['increase', 2], ['your pain', 3], ['and your pregnancies.', 4]] },
        { he: 'בְּעֶצֶב תֵּלְדִי בָנִים', en: [['In pain', 1], ['you will give birth to', 2], ['children.', 3]] },
      ],
      [
        { he: 'וְאֶל־אִישֵׁךְ תְּשׁוּקָתֵךְ', en: [['And for', 1], ['your husband', 2], ['will be'], ['your longing,', 3]] },
        { he: 'וְהוּא יִמְשָׁל־בָּךְ', en: [['and he', 1], ['will rule', 2], ['over you.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:17',
    halves: [
      [
        { he: 'וּלְאָדָם אָמַר', en: [['And to the human', 1], ['he said,', 2]] },
        { he: 'כִּי־שָׁמַעְתָּ לְקוֹל אִשְׁתֶּךָ', en: [['“Because', 1], ['you listened', 2], ['to the voice of', 3], ['your wife', 4]] },
        { he: 'וַתֹּאכַל מִן־הָעֵץ', en: [['and ate', 1], ['from', 2], ['the tree', 3]] },
        { he: 'אֲשֶׁר צִוִּיתִיךָ לֵאמֹר', en: [['that', 1], ['I commanded you,', 2], ['saying,', 3]] },
        { he: 'לֹא תֹאכַל מִמֶּנּוּ', en: [['‘Do not', 1], ['eat', 2], ['from it,’', 3]] },
      ],
      [
        { he: 'אֲרוּרָה הָאֲדָמָה בַּעֲבוּרֶךָ', en: [['cursed', 1], ['is'], ['the ground', 2], ['because of you.', 3]] },
        { he: 'בְּעִצָּבוֹן תֹּאכֲלֶנָּה', en: [['In pain', 1], ['you will eat of it', 2]] },
        { he: 'כֹּל יְמֵי חַיֶּיךָ', en: [['all', 1], ['the days of', 2], ['your life.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:18',
    halves: [
      [
        { he: 'וְקוֹץ וְדַרְדַּר תַּצְמִיחַ לָךְ', en: [['“And thorns', 1], ['and thistles', 2], ['it will sprout', 3], ['for you,', 4]] },
      ],
      [
        { he: 'וְאָכַלְתָּ אֶת־עֵשֶׂב הַשָּׂדֶה', en: [['and you will eat', 1], ['the plants of', 3], ['the field.”', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:19',
    halves: [
      [
        { he: 'בְּזֵעַת אַפֶּיךָ תֹּאכַל לֶחֶם', en: [['“By the sweat of', 1], ['your face', 2], ['you will eat', 3], ['bread,', 4]] },
        { he: 'עַד שׁוּבְךָ אֶל־הָאֲדָמָה', en: [['until', 1], ['you return', 2], ['to', 3], ['the ground,', 4]] },
        { he: 'כִּי מִמֶּנָּה לֻקָּחְתָּ', en: [['because', 1], ['from it', 2], ['you were taken.', 3]] },
      ],
      [
        { he: 'כִּי־עָפָר אַתָּה', en: [['For', 1], ['you are', 3], ['dust,', 2]] },
        { he: 'וְאֶל־עָפָר תָּשׁוּב', en: [['and to', 1], ['dust', 2], ['you will return.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:20',
    halves: [
      [
        { he: 'וַיִּקְרָא הָאָדָם שֵׁם אִשְׁתּוֹ חַוָּה', en: [['And', 1], ['the human', 2], ['gave', 1], ['his wife', 4], ['the name', 3], ['Eve,', 5]] },
      ],
      [
        { he: 'כִּי הִוא הָיְתָה', en: [['because', 1], ['she', 2], ['was', 3]] },
        { he: 'אֵם כָּל־חָי', en: [['the mother of', 1], ['everyone', 2], ['alive.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:21',
    halves: [
      [
        { he: 'וַיַּעַשׂ יְהוָה אֱלֹהִים לְאָדָם וּלְאִשְׁתּוֹ', en: [['And', 1], ['the LORD', 2], ['God', 3], ['made,', 1], ['for the human', 4], ['and for his wife,', 5]] },
        { he: 'כָּתְנוֹת עוֹר וַיַּלְבִּשֵׁם', en: [['clothes of', 1], ['skin,', 2], ['and he dressed them.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:22',
    halves: [
      [
        { he: 'וַיֹּאמֶר יְהוָה אֱלֹהִים', en: [['And', 1], ['the LORD', 2], ['God', 3], ['said,', 1]] },
        { he: 'הֵן הָאָדָם הָיָה כְּאַחַד מִמֶּנּוּ', en: [['“Now', 1], ['the human', 2], ['has become', 3], ['like one', 4], ['of us,', 5]] },
        { he: 'לָדַעַת טוֹב וָרָע', en: [['knowing', 1], ['good', 2], ['and evil.', 3]] },
      ],
      [
        { he: 'וְעַתָּה פֶּן־יִשְׁלַח יָדוֹ', en: [['And now,', 1], ['what if', 2], ['he reaches out', 3], ['his hand', 4]] },
        { he: 'וְלָקַח גַּם מֵעֵץ הַחַיִּים', en: [['and takes', 1], ['also', 2], ['from the tree of', 3], ['life,', 4]] },
        { he: 'וְאָכַל וָחַי לְעֹלָם', en: [['and eats,', 1], ['and lives', 2], ['forever?”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:23',
    halves: [
      [
        { he: 'וַיְשַׁלְּחֵהוּ יְהוָה אֱלֹהִים מִגַּן־עֵדֶן', en: [['And', 1], ['the LORD', 2], ['God', 3], ['sent him out', 1], ['of the garden of', 4], ['Eden,', 5]] },
      ],
      [
        { he: 'לַעֲבֹד אֶת־הָאֲדָמָה', en: [['to work', 1], ['the ground', 3]] },
        { he: 'אֲשֶׁר לֻקַּח מִשָּׁם', en: [['that', 1], ['he was taken', 2], ['from.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 3:24',
    halves: [
      [
        { he: 'וַיְגָרֶשׁ אֶת־הָאָדָם', en: [['And he drove out', 1], ['the human.', 3]] },
      ],
      [
        { he: 'וַיַּשְׁכֵּן מִקֶּדֶם לְגַן־עֵדֶן', en: [['And he stationed,', 1], ['east', 2], ['of the garden of', 3], ['Eden,', 4]] },
        { he: 'אֶת־הַכְּרֻבִים', en: [['the cherubim', 2]] },
        { he: 'וְאֵת לַהַט הַחֶרֶב הַמִּתְהַפֶּכֶת', en: [['and', 1], ['the flame of', 2], ['the turning', 4], ['sword,', 3]] },
        { he: 'לִשְׁמֹר אֶת־דֶּרֶךְ עֵץ הַחַיִּים', en: [['to guard', 1], ['the way to', 3], ['the tree of', 4], ['life.', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:1',
    halves: [
      [
        { he: 'וְהָאָדָם יָדַע', en: [['And the human', 1], ['knew', 2]] },
        { he: 'אֶת־חַוָּה אִשְׁתּוֹ', en: [['Eve,', 2], ['his wife,', 3]] },
      ],
      [
        { he: 'וַתַּהַר וַתֵּלֶד', en: [['and she conceived', 1], ['and gave birth to', 2]] },
        { he: 'אֶת־קַיִן', en: [['Cain,', 2]] },
        { he: 'וַתֹּאמֶר קָנִיתִי', en: [['and she said,', 1], ['“I have made', 2]] },
        { he: 'אִישׁ אֶת־יְהוָה', en: [['a man', 1], ['with', 2], ['the LORD.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:2',
    halves: [
      [
        { he: 'וַתֹּסֶף לָלֶדֶת', en: [['And again', 1], ['she gave birth', 2]] },
        { he: 'אֶת־אָחִיו אֶת־הָבֶל', en: [['to his brother,', 2], ['Abel.', 4]] },
      ],
      [
        { he: 'וַיְהִי־הֶבֶל רֹעֵה צֹאן', en: [['And Abel', 2], ['was', 1], ['a shepherd of', 3], ['sheep,', 4]] },
        { he: 'וְקַיִן הָיָה עֹבֵד אֲדָמָה', en: [['and Cain', 1], ['was', 2], ['a worker of', 3], ['the ground.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:3',
    halves: [
      [
        { he: 'וַיְהִי מִקֵּץ יָמִים', en: [['And it happened', 1], ['after', 2], ['some time', 3]] },
      ],
      [
        { he: 'וַיָּבֵא קַיִן', en: [['that'], ['Cain', 2], ['brought', 1]] },
        { he: 'מִפְּרִי הָאֲדָמָה מִנְחָה לַיהוָה', en: [['some of the fruit of', 1], ['the ground', 2], ['as an offering', 3], ['to the LORD.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:4',
    halves: [
      [
        { he: 'וְהֶבֶל הֵבִיא גַם־הוּא', en: [['And Abel', 1], ['brought,', 2], ['he', 4], ['too,', 3]] },
        { he: 'מִבְּכֹרוֹת צֹאנוֹ וּמֵחֶלְבֵהֶן', en: [['some of the firstborn of', 1], ['his flock,', 2], ['and their fat.', 3]] },
      ],
      [
        { he: 'וַיִּשַׁע יְהוָה', en: [['And', 1], ['the LORD', 2], ['looked with favor', 1]] },
        { he: 'אֶל־הֶבֶל וְאֶל־מִנְחָתוֹ', en: [['on', 1], ['Abel', 2], ['and on', 3], ['his offering.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:5',
    halves: [
      [
        { he: 'וְאֶל־קַיִן וְאֶל־מִנְחָתוֹ', en: [['But on', 1], ['Cain', 2], ['and on', 3], ['his offering', 4]] },
        { he: 'לֹא שָׁעָה', en: [['he did not', 1], ['look with favor.', 2]] },
      ],
      [
        { he: 'וַיִּחַר לְקַיִן מְאֹד', en: [['And Cain', 2], ['was'], ['very', 3], ['angry,', 1]] },
        { he: 'וַיִּפְּלוּ פָּנָיו', en: [['and his face', 2], ['fell.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:6',
    halves: [
      [
        { he: 'וַיֹּאמֶר יְהוָה אֶל־קָיִן', en: [['And', 1], ['the LORD', 2], ['said', 1], ['to', 3], ['Cain,', 4]] },
      ],
      [
        { he: 'לָמָּה חָרָה לָךְ', en: [['“Why', 1], ['are you', 3], ['angry,', 2]] },
        { he: 'וְלָמָּה נָפְלוּ פָנֶיךָ', en: [['and why', 1], ['has'], ['your face', 3], ['fallen?”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:7',
    halves: [
      [
        { he: 'הֲלוֹא אִם־תֵּיטִיב שְׂאֵת', en: [['“If', 2], ['you do well,', 3], ['won’t', 1], ['you be lifted up?', 4]] },
        { he: 'וְאִם לֹא תֵיטִיב', en: [['And if', 1], ['you don’t', 2], ['do well,', 3]] },
        { he: 'לַפֶּתַח חַטָּאת רֹבֵץ', en: [['sin', 2], ['is crouching', 3], ['at the door.', 1]] },
      ],
      [
        { he: 'וְאֵלֶיךָ תְּשׁוּקָתוֹ', en: [['It longs', 2], ['for you,', 1]] },
        { he: 'וְאַתָּה תִּמְשָׁל־בּוֹ', en: [['but you', 1], ['can rule', 2], ['over it.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:8',
    halves: [
      [
        { he: 'וַיֹּאמֶר קַיִן אֶל־הֶבֶל אָחִיו', en: [['And', 1], ['Cain', 2], ['spoke', 1], ['to', 3], ['Abel,', 4], ['his brother.', 5]] },
      ],
      [
        { he: 'וַיְהִי בִּהְיוֹתָם בַּשָּׂדֶה', en: [['And', 1], ['when they were', 2], ['in the field,', 3]] },
        { he: 'וַיָּקָם קַיִן אֶל־הֶבֶל', en: [['Cain', 2], ['rose up', 1], ['against', 3], ['Abel,', 4]] },
        { he: 'אָחִיו וַיַּהַרְגֵהוּ', en: [['his brother,', 1], ['and killed him.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:9',
    halves: [
      [
        { he: 'וַיֹּאמֶר יְהוָה אֶל־קַיִן', en: [['And', 1], ['the LORD', 2], ['said', 1], ['to', 3], ['Cain,', 4]] },
        { he: 'אֵי הֶבֶל אָחִיךָ', en: [['“Where', 1], ['is'], ['Abel,', 2], ['your brother?”', 3]] },
      ],
      [
        { he: 'וַיֹּאמֶר לֹא יָדַעְתִּי', en: [['And he said,', 1], ['“I don’t', 2], ['know.', 3]] },
        { he: 'הֲשֹׁמֵר אָחִי אָנֹכִי', en: [['Am'], ['I', 3], ['my brother’s', 2], ['keeper?”', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:10',
    halves: [
      [
        { he: 'וַיֹּאמֶר מֶה עָשִׂיתָ', en: [['And he said,', 1], ['“What', 2], ['have you done?', 3]] },
      ],
      [
        { he: 'קוֹל דְּמֵי אָחִיךָ', en: [['The voice of', 1], ['your brother’s', 3], ['blood', 2]] },
        { he: 'צֹעֲקִים אֵלַי מִן־הָאֲדָמָה', en: [['is crying out', 1], ['to me', 2], ['from', 3], ['the ground.”', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:11',
    halves: [
      [
        { he: 'וְעַתָּה אָרוּר אָתָּה', en: [['“And now', 1], ['you are', 3], ['cursed', 2]] },
      ],
      [
        { he: 'מִן־הָאֲדָמָה', en: [['from', 1], ['the ground', 2]] },
        { he: 'אֲשֶׁר פָּצְתָה אֶת־פִּיהָ', en: [['that', 1], ['opened', 2], ['its mouth', 4]] },
        { he: 'לָקַחַת אֶת־דְּמֵי אָחִיךָ מִיָּדֶךָ', en: [['to take', 1], ['your brother’s', 4], ['blood', 3], ['from your hand.”', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:12',
    halves: [
      [
        { he: 'כִּי תַעֲבֹד אֶת־הָאֲדָמָה', en: [['“When', 1], ['you work', 2], ['the ground,', 4]] },
        { he: 'לֹא־תֹסֵף תֵּת־כֹּחָהּ לָךְ', en: [['it will not', 1], ['go on', 2], ['giving', 3], ['its strength', 4], ['to you.', 5]] },
      ],
      [
        { he: 'נָע וָנָד', en: [['A wanderer', 1], ['and a drifter', 2]] },
        { he: 'תִּהְיֶה בָאָרֶץ', en: [['you will be', 1], ['on the earth.”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:13',
    halves: [
      [
        { he: 'וַיֹּאמֶר קַיִן אֶל־יְהוָה', en: [['And', 1], ['Cain', 2], ['said', 1], ['to', 3], ['the LORD,', 4]] },
      ],
      [
        { he: 'גָּדוֹל עֲוֺנִי מִנְּשֹׂא', en: [['“My punishment', 2], ['is'], ['too great', 1], ['to bear.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:14',
    halves: [
      [
        { he: 'הֵן גֵּרַשְׁתָּ אֹתִי הַיּוֹם', en: [['“Now', 1], ['you have driven', 2], ['me out', 3], ['today', 4]] },
        { he: 'מֵעַל פְּנֵי הָאֲדָמָה', en: [['from', 1], ['the face of', 2], ['the ground,', 3]] },
        { he: 'וּמִפָּנֶיךָ אֶסָּתֵר', en: [['and from your face', 1], ['I will be hidden.', 2]] },
      ],
      [
        { he: 'וְהָיִיתִי נָע וָנָד בָּאָרֶץ', en: [['And I will be', 1], ['a wanderer', 2], ['and a drifter', 3], ['on the earth,', 4]] },
        { he: 'וְהָיָה כָל־מֹצְאִי יַהַרְגֵנִי', en: [['and', 1], ['anyone', 2], ['who finds me', 3], ['will kill me.”', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:15',
    halves: [
      [
        { he: 'וַיֹּאמֶר לוֹ יְהוָה', en: [['And', 1], ['the LORD', 3], ['said', 1], ['to him,', 2]] },
        { he: 'לָכֵן כָּל־הֹרֵג קַיִן', en: [['“In that case,', 1], ['anyone', 2], ['who kills', 3], ['Cain', 4]] },
        { he: 'שִׁבְעָתַיִם יֻקָּם', en: [['will pay for it', 2], ['seven times over.”', 1]] },
      ],
      [
        { he: 'וַיָּשֶׂם יְהוָה לְקַיִן אוֹת', en: [['And', 1], ['the LORD', 2], ['put', 1], ['a mark', 4], ['on Cain,', 3]] },
        { he: 'לְבִלְתִּי הַכּוֹת־אֹתוֹ כָּל־מֹצְאוֹ', en: [['so that no', 1], ['one', 4], ['who found him', 5], ['would kill', 2], ['him.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:16',
    halves: [
      [
        { he: 'וַיֵּצֵא קַיִן מִלִּפְנֵי יְהוָה', en: [['And', 1], ['Cain', 2], ['went out', 1], ['from before', 3], ['the LORD,', 4]] },
      ],
      [
        { he: 'וַיֵּשֶׁב בְּאֶרֶץ־נוֹד קִדְמַת־עֵדֶן', en: [['and he lived', 1], ['in the land of', 2], ['Nod,', 3], ['east of', 4], ['Eden.', 5]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:17',
    halves: [
      [
        { he: 'וַיֵּדַע קַיִן אֶת־אִשְׁתּוֹ', en: [['And', 1], ['Cain', 2], ['knew', 1], ['his wife,', 4]] },
        { he: 'וַתַּהַר וַתֵּלֶד אֶת־חֲנוֹךְ', en: [['and she conceived', 1], ['and gave birth to', 2], ['Enoch.', 4]] },
      ],
      [
        { he: 'וַיְהִי בֹּנֶה עִיר', en: [['And he was', 1], ['building', 2], ['a city,', 3]] },
        { he: 'וַיִּקְרָא שֵׁם הָעִיר', en: [['and he called', 1], ['the name of', 2], ['the city', 3]] },
        { he: 'כְּשֵׁם בְּנוֹ חֲנוֹךְ', en: [['after the name of', 1], ['his son,', 2], ['Enoch.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:18',
    halves: [
      [
        { he: 'וַיִּוָּלֵד לַחֲנוֹךְ אֶת־עִירָד', en: [['And', 1], ['to Enoch', 2], ['was born', 1], ['Irad,', 4]] },
        { he: 'וְעִירָד יָלַד אֶת־מְחוּיָאֵל', en: [['and Irad', 1], ['fathered', 2], ['Mehujael,', 4]] },
      ],
      [
        { he: 'וּמְחִיּיָאֵל יָלַד אֶת־מְתוּשָׁאֵל', en: [['and Mehujael', 1], ['fathered', 2], ['Methushael,', 4]] },
        { he: 'וּמְתוּשָׁאֵל יָלַד אֶת־לָמֶךְ', en: [['and Methushael', 1], ['fathered', 2], ['Lamech.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:19',
    halves: [
      [
        { he: 'וַיִּקַּח־לוֹ לֶמֶךְ שְׁתֵּי נָשִׁים', en: [['And', 1], ['Lamech', 3], ['took', 1], ['for himself', 2], ['two', 4], ['wives.', 5]] },
      ],
      [
        { he: 'שֵׁם הָאַחַת עָדָה', en: [['The name of', 1], ['one', 2], ['was'], ['Adah,', 3]] },
        { he: 'וְשֵׁם הַשֵּׁנִית צִלָּה', en: [['and the name of', 1], ['the other', 2], ['was'], ['Zillah.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:20',
    halves: [
      [
        { he: 'וַתֵּלֶד עָדָה אֶת־יָבָל', en: [['And', 1], ['Adah', 2], ['gave birth to', 1], ['Jabal.', 4]] },
      ],
      [
        { he: 'הוּא הָיָה אֲבִי', en: [['He', 1], ['was', 2], ['the father of', 3]] },
        { he: 'יֹשֵׁב אֹהֶל וּמִקְנֶה', en: [['those who live in', 1], ['tents', 2], ['and keep livestock.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:21',
    halves: [
      [
        { he: 'וְשֵׁם אָחִיו יוּבָל', en: [['And the name of', 1], ['his brother', 2], ['was'], ['Jubal.', 3]] },
      ],
      [
        { he: 'הוּא הָיָה אֲבִי', en: [['He', 1], ['was', 2], ['the father of', 3]] },
        { he: 'כָּל־תֹּפֵשׂ כִּנּוֹר וְעוּגָב', en: [['all', 1], ['who play', 2], ['the lyre', 3], ['and the pipe.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:22',
    halves: [
      [
        { he: 'וְצִלָּה גַם־הִוא', en: [['And Zillah,', 1], ['she', 3], ['too,', 2]] },
        { he: 'יָלְדָה אֶת־תּוּבַל קַיִן', en: [['gave birth to', 1], ['Tubal', 3], ['Cain,', 4]] },
        { he: 'לֹטֵשׁ כָּל־חֹרֵשׁ נְחֹשֶׁת וּבַרְזֶל', en: [['a forger of', 1], ['every', 2], ['tool of', 3], ['bronze', 4], ['and iron.', 5]] },
      ],
      [
        { he: 'וַאֲחוֹת תּוּבַל־קַיִן נַעֲמָה', en: [['And the sister of', 1], ['Tubal', 2], ['Cain', 3], ['was'], ['Naamah.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:23',
    halves: [
      [
        { he: 'וַיֹּאמֶר לֶמֶךְ לְנָשָׁיו', en: [['And', 1], ['Lamech', 2], ['said', 1], ['to his wives,', 3]] },
        { he: 'עָדָה וְצִלָּה שְׁמַעַן קוֹלִי', en: [['“Adah', 1], ['and Zillah,', 2], ['hear', 3], ['my voice;', 4]] },
        { he: 'נְשֵׁי לֶמֶךְ הַאְזֵנָּה אִמְרָתִי', en: [['wives of', 1], ['Lamech,', 2], ['listen to', 3], ['my words.', 4]] },
      ],
      [
        { he: 'כִּי אִישׁ הָרַגְתִּי לְפִצְעִי', en: [['For', 1], ['I have killed', 3], ['a man', 2], ['for wounding me,', 4]] },
        { he: 'וְיֶלֶד לְחַבֻּרָתִי', en: [['and a boy', 1], ['for bruising me.”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:24',
    halves: [
      [
        { he: 'כִּי שִׁבְעָתַיִם יֻקַּם־קָיִן', en: [['“If', 1], ['Cain', 4], ['is avenged', 3], ['seven times,', 2]] },
      ],
      [
        { he: 'וְלֶמֶךְ שִׁבְעִים וְשִׁבְעָה', en: [['then Lamech', 1], ['is'], ['seventy', 2], ['and seven.”', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:25',
    halves: [
      [
        { he: 'וַיֵּדַע אָדָם עוֹד אֶת־אִשְׁתּוֹ', en: [['And', 1], ['Adam', 2], ['knew', 1], ['his wife', 5], ['again,', 3]] },
        { he: 'וַתֵּלֶד בֵּן', en: [['and she gave birth to', 1], ['a son,', 2]] },
        { he: 'וַתִּקְרָא אֶת־שְׁמוֹ שֵׁת', en: [['and she called', 1], ['his name', 3], ['Seth,', 4]] },
      ],
      [
        { he: 'כִּי שָׁת־לִי אֱלֹהִים', en: [['“For', 1], ['God', 4], ['has given', 2], ['me', 3]] },
        { he: 'זֶרַע אַחֵר תַּחַת הֶבֶל', en: [['another', 2], ['child', 1], ['in place of', 3], ['Abel,', 4]] },
        { he: 'כִּי הֲרָגוֹ קָיִן', en: [['since', 1], ['Cain', 3], ['killed him.”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 4:26',
    halves: [
      [
        { he: 'וּלְשֵׁת גַּם־הוּא יֻלַּד־בֵּן', en: [['And to Seth,', 1], ['to him', 3], ['too,', 2], ['was born', 4], ['a son,', 5]] },
        { he: 'וַיִּקְרָא אֶת־שְׁמוֹ אֱנוֹשׁ', en: [['and he called', 1], ['his name', 3], ['Enosh.', 4]] },
      ],
      [
        { he: 'אָז הוּחַל', en: [['Then', 1], ['people'], ['began', 2]] },
        { he: 'לִקְרֹא בְּשֵׁם יְהוָה', en: [['to call', 1], ['on the name of', 2], ['the LORD.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:1',
    halves: [
      [
        { he: 'זֶה סֵפֶר תּוֹלְדֹת אָדָם', en: [['This', 1], ['is the book of', 2], ['the generations of', 3], ['Adam.', 4]] },
      ],
      [
        { he: 'בְּיוֹם בְּרֹא אֱלֹהִים אָדָם', en: [['On the day', 1], ['God', 3], ['created', 2], ['humans,', 4]] },
        { he: 'בִּדְמוּת אֱלֹהִים עָשָׂה אֹתוֹ', en: [['he made', 3], ['them', 4], ['in the likeness of', 1], ['God.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:2',
    halves: [
      [
        { he: 'זָכָר וּנְקֵבָה בְּרָאָם', en: [['Male', 1], ['and female', 2], ['he created them.', 3]] },
      ],
      [
        { he: 'וַיְבָרֶךְ אֹתָם', en: [['And he blessed', 1], ['them,', 2]] },
        { he: 'וַיִּקְרָא אֶת־שְׁמָם אָדָם', en: [['and he called', 1], ['their name', 3], ['Human', 4]] },
        { he: 'בְּיוֹם הִבָּרְאָם', en: [['on the day', 1], ['they were created.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:3',
    halves: [
      [
        { he: 'וַיְחִי אָדָם שְׁלֹשִׁים', en: [['And', 1], ['Adam', 2], ['lived', 1], ['thirty', 3]] },
        { he: 'וּמְאַת שָׁנָה', en: [['and a hundred', 1], ['years,', 2]] },
        { he: 'וַיּוֹלֶד בִּדְמוּתוֹ כְּצַלְמוֹ', en: [['and he had a son', 1], ['in his likeness,', 2], ['after his image,', 3]] },
      ],
      [
        { he: 'וַיִּקְרָא אֶת־שְׁמוֹ שֵׁת', en: [['and he called', 1], ['his name', 3], ['Seth.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:4',
    halves: [
      [
        { he: 'וַיִּהְיוּ יְמֵי־אָדָם', en: [['And the days of', 2], ['Adam', 3], ['were,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־שֵׁת', en: [['after', 1], ['he had', 2], ['Seth,', 4]] },
        { he: 'שְׁמֹנֶה מֵאֹת שָׁנָה', en: [['eight', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:5',
    halves: [
      [
        { he: 'וַיִּהְיוּ כָּל־יְמֵי אָדָם', en: [['And', 1], ['all', 2], ['the days of', 3], ['Adam', 4]] },
        { he: 'אֲשֶׁר־חַי', en: [['that', 1], ['he lived', 2]] },
        { he: 'תְּשַׁע מֵאוֹת שָׁנָה', en: [['were'], ['nine', 1], ['hundred', 2], ['years', 3]] },
        { he: 'וּשְׁלֹשִׁים שָׁנָה', en: [['and thirty', 1], ['years,', 2]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:6',
    halves: [
      [
        { he: 'וַיְחִי־שֵׁת', en: [['And', 1], ['Seth', 2], ['lived', 1]] },
        { he: 'חָמֵשׁ שָׁנִים', en: [['five', 1], ['years', 2]] },
        { he: 'וּמְאַת שָׁנָה', en: [['and a hundred', 1], ['years,', 2]] },
      ],
      [
        { he: 'וַיּוֹלֶד אֶת־אֱנוֹשׁ', en: [['and he had', 1], ['Enosh.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:7',
    halves: [
      [
        { he: 'וַיְחִי־שֵׁת', en: [['And', 1], ['Seth', 2], ['lived,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־אֱנוֹשׁ', en: [['after', 1], ['he had', 2], ['Enosh,', 4]] },
        { he: 'שֶׁבַע שָׁנִים', en: [['seven', 1], ['years', 2]] },
        { he: 'וּשְׁמֹנֶה מֵאוֹת שָׁנָה', en: [['and eight', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:8',
    halves: [
      [
        { he: 'וַיִּהְיוּ כָּל־יְמֵי־שֵׁת', en: [['And all', 2], ['the days of', 3], ['Seth', 4], ['were', 1]] },
        { he: 'שְׁתֵּים עֶשְׂרֵה שָׁנָה', en: [['twelve', 1], ['years', 3]] },
        { he: 'וּתְשַׁע מֵאוֹת שָׁנָה', en: [['and nine', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:9',
    halves: [
      [
        { he: 'וַיְחִי אֱנוֹשׁ תִּשְׁעִים שָׁנָה', en: [['And', 1], ['Enosh', 2], ['lived', 1], ['ninety', 3], ['years,', 4]] },
      ],
      [
        { he: 'וַיּוֹלֶד אֶת־קֵינָן', en: [['and he had', 1], ['Kenan.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:10',
    halves: [
      [
        { he: 'וַיְחִי אֱנוֹשׁ', en: [['And', 1], ['Enosh', 2], ['lived,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־קֵינָן', en: [['after', 1], ['he had', 2], ['Kenan,', 4]] },
        { he: 'חֲמֵשׁ עֶשְׂרֵה שָׁנָה', en: [['fifteen', 1], ['years', 3]] },
        { he: 'וּשְׁמֹנֶה מֵאוֹת שָׁנָה', en: [['and eight', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:11',
    halves: [
      [
        { he: 'וַיִּהְיוּ כָּל־יְמֵי אֱנוֹשׁ', en: [['And all', 2], ['the days of', 3], ['Enosh', 4], ['were', 1]] },
        { he: 'חָמֵשׁ שָׁנִים', en: [['five', 1], ['years', 2]] },
        { he: 'וּתְשַׁע מֵאוֹת שָׁנָה', en: [['and nine', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:12',
    halves: [
      [
        { he: 'וַיְחִי קֵינָן שִׁבְעִים שָׁנָה', en: [['And', 1], ['Kenan', 2], ['lived', 1], ['seventy', 3], ['years,', 4]] },
      ],
      [
        { he: 'וַיּוֹלֶד אֶת־מַהֲלַלְאֵל', en: [['and he had', 1], ['Mahalalel.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:13',
    halves: [
      [
        { he: 'וַיְחִי קֵינָן', en: [['And', 1], ['Kenan', 2], ['lived,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־מַהֲלַלְאֵל', en: [['after', 1], ['he had', 2], ['Mahalalel,', 4]] },
        { he: 'אַרְבָּעִים שָׁנָה', en: [['forty', 1], ['years', 2]] },
        { he: 'וּשְׁמֹנֶה מֵאוֹת שָׁנָה', en: [['and eight', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:14',
    halves: [
      [
        { he: 'וַיִּהְיוּ כָּל־יְמֵי קֵינָן', en: [['And all', 2], ['the days of', 3], ['Kenan', 4], ['were', 1]] },
        { he: 'עֶשֶׂר שָׁנִים', en: [['ten', 1], ['years', 2]] },
        { he: 'וּתְשַׁע מֵאוֹת שָׁנָה', en: [['and nine', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:15',
    halves: [
      [
        { he: 'וַיְחִי מַהֲלַלְאֵל', en: [['And', 1], ['Mahalalel', 2], ['lived', 1]] },
        { he: 'חָמֵשׁ שָׁנִים', en: [['five', 1], ['years', 2]] },
        { he: 'וְשִׁשִּׁים שָׁנָה', en: [['and sixty', 1], ['years,', 2]] },
      ],
      [
        { he: 'וַיּוֹלֶד אֶת־יָרֶד', en: [['and he had', 1], ['Jared.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:16',
    halves: [
      [
        { he: 'וַיְחִי מַהֲלַלְאֵל', en: [['And', 1], ['Mahalalel', 2], ['lived,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־יֶרֶד', en: [['after', 1], ['he had', 2], ['Jared,', 4]] },
        { he: 'שְׁלֹשִׁים שָׁנָה', en: [['thirty', 1], ['years', 2]] },
        { he: 'וּשְׁמֹנֶה מֵאוֹת שָׁנָה', en: [['and eight', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:17',
    halves: [
      [
        { he: 'וַיִּהְיוּ כָּל־יְמֵי מַהֲלַלְאֵל', en: [['And all', 2], ['the days of', 3], ['Mahalalel', 4], ['were', 1]] },
        { he: 'חָמֵשׁ וְתִשְׁעִים שָׁנָה', en: [['five', 1], ['and ninety', 2], ['years', 3]] },
        { he: 'וּשְׁמֹנֶה מֵאוֹת שָׁנָה', en: [['and eight', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:18',
    halves: [
      [
        { he: 'וַיְחִי־יֶרֶד', en: [['And', 1], ['Jared', 2], ['lived', 1]] },
        { he: 'שְׁתַּיִם וְשִׁשִּׁים שָׁנָה', en: [['two', 1], ['and sixty', 2], ['years', 3]] },
        { he: 'וּמְאַת שָׁנָה', en: [['and a hundred', 1], ['years,', 2]] },
      ],
      [
        { he: 'וַיּוֹלֶד אֶת־חֲנוֹךְ', en: [['and he had', 1], ['Enoch.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:19',
    halves: [
      [
        { he: 'וַיְחִי־יֶרֶד', en: [['And', 1], ['Jared', 2], ['lived,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־חֲנוֹךְ', en: [['after', 1], ['he had', 2], ['Enoch,', 4]] },
        { he: 'שְׁמֹנֶה מֵאוֹת שָׁנָה', en: [['eight', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:20',
    halves: [
      [
        { he: 'וַיִּהְיוּ כָּל־יְמֵי־יֶרֶד', en: [['And all', 2], ['the days of', 3], ['Jared', 4], ['were', 1]] },
        { he: 'שְׁתַּיִם וְשִׁשִּׁים שָׁנָה', en: [['two', 1], ['and sixty', 2], ['years', 3]] },
        { he: 'וּתְשַׁע מֵאוֹת שָׁנָה', en: [['and nine', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:21',
    halves: [
      [
        { he: 'וַיְחִי חֲנוֹךְ', en: [['And', 1], ['Enoch', 2], ['lived', 1]] },
        { he: 'חָמֵשׁ וְשִׁשִּׁים שָׁנָה', en: [['five', 1], ['and sixty', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד אֶת־מְתוּשָׁלַח', en: [['and he had', 1], ['Methuselah.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:22',
    halves: [
      [
        { he: 'וַיִּתְהַלֵּךְ חֲנוֹךְ אֶת־הָאֱלֹהִים', en: [['And', 1], ['Enoch', 2], ['walked', 1], ['with', 3], ['God,', 4]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־מְתוּשֶׁלַח', en: [['after', 1], ['he had', 2], ['Methuselah,', 4]] },
        { he: 'שְׁלֹשׁ מֵאוֹת שָׁנָה', en: [['three', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:23',
    halves: [
      [
        { he: 'וַיְהִי כָּל־יְמֵי חֲנוֹךְ', en: [['And all', 2], ['the days of', 3], ['Enoch', 4], ['were', 1]] },
      ],
      [
        { he: 'חָמֵשׁ וְשִׁשִּׁים שָׁנָה', en: [['five', 1], ['and sixty', 2], ['years', 3]] },
        { he: 'וּשְׁלֹשׁ מֵאוֹת שָׁנָה', en: [['and three', 1], ['hundred', 2], ['years.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:24',
    halves: [
      [
        { he: 'וַיִּתְהַלֵּךְ חֲנוֹךְ אֶת־הָאֱלֹהִים', en: [['And', 1], ['Enoch', 2], ['walked', 1], ['with', 3], ['God,', 4]] },
      ],
      [
        { he: 'וְאֵינֶנּוּ כִּי־לָקַח אֹתוֹ אֱלֹהִים', en: [['and then he was gone,', 1], ['because', 2], ['God', 5], ['took', 3], ['him.', 4]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:25',
    halves: [
      [
        { he: 'וַיְחִי מְתוּשֶׁלַח', en: [['And', 1], ['Methuselah', 2], ['lived', 1]] },
        { he: 'שֶׁבַע וּשְׁמֹנִים שָׁנָה', en: [['seven', 1], ['and eighty', 2], ['years', 3]] },
        { he: 'וּמְאַת שָׁנָה', en: [['and a hundred', 1], ['years,', 2]] },
      ],
      [
        { he: 'וַיּוֹלֶד אֶת־לָמֶךְ', en: [['and he had', 1], ['Lamech.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:26',
    halves: [
      [
        { he: 'וַיְחִי מְתוּשֶׁלַח', en: [['And', 1], ['Methuselah', 2], ['lived,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־לֶמֶךְ', en: [['after', 1], ['he had', 2], ['Lamech,', 4]] },
        { he: 'שְׁתַּיִם וּשְׁמוֹנִים שָׁנָה', en: [['two', 1], ['and eighty', 2], ['years', 3]] },
        { he: 'וּשְׁבַע מֵאוֹת שָׁנָה', en: [['and seven', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:27',
    halves: [
      [
        { he: 'וַיִּהְיוּ כָּל־יְמֵי מְתוּשֶׁלַח', en: [['And all', 2], ['the days of', 3], ['Methuselah', 4], ['were', 1]] },
        { he: 'תֵּשַׁע וְשִׁשִּׁים שָׁנָה', en: [['nine', 1], ['and sixty', 2], ['years', 3]] },
        { he: 'וּתְשַׁע מֵאוֹת שָׁנָה', en: [['and nine', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:28',
    halves: [
      [
        { he: 'וַיְחִי־לֶמֶךְ', en: [['And', 1], ['Lamech', 2], ['lived', 1]] },
        { he: 'שְׁתַּיִם וּשְׁמֹנִים שָׁנָה', en: [['two', 1], ['and eighty', 2], ['years', 3]] },
        { he: 'וּמְאַת שָׁנָה', en: [['and a hundred', 1], ['years,', 2]] },
      ],
      [
        { he: 'וַיּוֹלֶד בֵּן', en: [['and he had', 1], ['a son.', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:29',
    halves: [
      [
        { he: 'וַיִּקְרָא אֶת־שְׁמוֹ נֹחַ לֵאמֹר', en: [['And he called', 1], ['his name', 3], ['Noah,', 4], ['saying,', 5]] },
      ],
      [
        { he: 'זֶה יְנַחֲמֵנוּ מִמַּעֲשֵׂנוּ וּמֵעִצְּבוֹן', en: [['“This one', 1], ['will comfort us', 2], ['from our work', 3], ['and from the pain of', 4]] },
        { he: 'יָדֵינוּ מִן־הָאֲדָמָה', en: [['our hands,', 1], ['from', 2], ['the ground', 3]] },
        { he: 'אֲשֶׁר אֵרְרָהּ יְהוָה', en: [['that', 1], ['the LORD', 3], ['has cursed.”', 2]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:30',
    halves: [
      [
        { he: 'וַיְחִי־לֶמֶךְ', en: [['And', 1], ['Lamech', 2], ['lived,', 1]] },
        { he: 'אַחֲרֵי הוֹלִידוֹ אֶת־נֹחַ', en: [['after', 1], ['he had', 2], ['Noah,', 4]] },
        { he: 'חָמֵשׁ וְתִשְׁעִים שָׁנָה', en: [['five', 1], ['and ninety', 2], ['years', 3]] },
        { he: 'וַחֲמֵשׁ מֵאֹת שָׁנָה', en: [['and five', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיּוֹלֶד בָּנִים וּבָנוֹת', en: [['and he had', 1], ['sons', 2], ['and daughters.', 3]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:31',
    halves: [
      [
        { he: 'וַיְהִי כָּל־יְמֵי־לֶמֶךְ', en: [['And all', 2], ['the days of', 3], ['Lamech', 4], ['were', 1]] },
        { he: 'שֶׁבַע וְשִׁבְעִים שָׁנָה', en: [['seven', 1], ['and seventy', 2], ['years', 3]] },
        { he: 'וּשְׁבַע מֵאוֹת שָׁנָה', en: [['and seven', 1], ['hundred', 2], ['years,', 3]] },
      ],
      [
        { he: 'וַיָּמֹת', en: [['and he died.', 1]] },
      ],
    ],
  },
  {
    ref: 'Genesis 5:32',
    halves: [
      [
        { he: 'וַיְהִי־נֹחַ', en: [['And Noah', 2], ['was', 1]] },
        { he: 'בֶּן־חֲמֵשׁ מֵאוֹת שָׁנָה', en: [['five', 2], ['hundred', 3], ['years', 4], ['old,', 1]] },
      ],
      [
        { he: 'וַיּוֹלֶד נֹחַ', en: [['and', 1], ['Noah', 2], ['had', 1]] },
        { he: 'אֶת־שֵׁם אֶת־חָם וְאֶת־יָפֶת', en: [['Shem,', 2], ['Ham,', 4], ['and', 5], ['Japheth.', 6]] },
      ],
    ],
  },
];

/**
 * Their words that the pointed word bank (src/data/vowelWords.ts and the others phrases.ts uses) doesn't have, with
 * how their Shevas are said, by the same rules: v vocal, s silent, e silent but said by some readers. A Kamats said
 * o is written as the bank writes it, ׇ (לְכׇל `lekhol`).
 */
const WORDS: [word: string, count: number, shevas: string][] = [
  ['אֵלֶּה', 1, ''], ['תוֹלְדוֹת', 1, 'v'], ['בְּהִבָּרְאָם', 1, 'vv'], ['בְּיוֹם', 5, 'v'], ['עֲשׂוֹת', 1, ''], ['וְשָׁמָיִם', 1, 'v'],
  ['שִׂיחַ', 1, ''], ['הַשָּׂדֶה', 7, ''], ['טֶרֶם', 2, ''], ['בָאָרֶץ', 2, ''], ['יִצְמָח', 1, 's'], ['הִמְטִיר', 1, 's'],
  ['וְאָדָם', 1, 'v'], ['אַיִן', 1, ''], ['לַעֲבֹד', 2, ''], ['וְאֵד', 1, 'v'], ['יַעֲלֶה', 1, ''], ['מִן', 10, ''],
  ['וְהִשְׁקָה', 1, 'vs'], ['וַיִּיצֶר', 1, ''], ['עָפָר', 3, ''], ['וַיִּפַּח', 1, ''], ['בְּאַפָּיו', 1, 'v'], ['נִשְׁמַת', 1, 's'],
  ['חַיִּים', 1, ''], ['לְנֶפֶשׁ', 1, 'v'], ['וַיִּטַּע', 1, ''], ['גַּן', 1, ''], ['בְעֵדֶן', 1, 'v'], ['מִקֶּדֶם', 2, ''],
  ['וַיָּשֶׂם', 2, ''], ['שָׁם', 3, ''], ['יָצָר', 1, ''], ['וַיַּצְמַח', 1, 's'], ['נֶחְמָד', 1, 's'], ['לְמַרְאֶה', 1, 'vs'],
  ['וְטוֹב', 1, 'v'], ['לְמַאֲכָל', 2, 'v'], ['הַחַיִּים', 3, ''], ['הַגָּן', 7, ''], ['הַדַּעַת', 2, ''], ['וָרָע', 4, ''],
  ['וְנָהָרּ', 1, 'v'], ['יֹצֵא', 1, ''], ['מֵעֵדֶן', 1, ''], ['לְהַשְׁקוֹת', 1, 'vs'], ['וּמִשָּׁם', 1, ''], ['יִפָּרֵד', 1, ''],
  ['לְאַרְבָּעָה', 1, 'vs'], ['רָאשִׁים', 1, ''], ['שֵׁם', 5, ''], ['הָאֶחָד', 1, ''], ['פִּישׁוֹן', 1, ''], ['הוּא', 11, ''],
  ['הַסֹּבֵב', 1, ''], ['הַחֲוִילָה', 1, ''], ['הַזָּהָב', 1, ''], ['וּזֲהַב', 1, ''], ['הַהִוא', 1, ''], ['הַבְּדֹלַח', 1, 'v'],
  ['וְאֶבֶן', 1, 'v'], ['הַשֹּׁהַם', 1, ''], ['וְשֵׁם', 4, 'v'], ['הַנָּהָר', 2, ''], ['הַשֵּׁנִי', 1, ''], ['גִּיחוֹן', 1, ''],
  ['הַסּוֹבֵב', 1, ''], ['כּוּשׁ', 1, ''], ['הַשְּׁלִישִׁי', 1, 'v'], ['חִדֶּקֶל', 1, ''], ['הַהֹלֵךְ', 1, 's'], ['קִדְמַת', 2, 's'],
  ['אַשּׁוּר', 1, ''], ['וְהַנָּהָר', 1, 'v'], ['הָרְבִיעִי', 1, 'v'], ['פְרָת', 1, 'v'], ['וַיִּקַּח', 3, ''], ['וַיַּנִּחֵהוּ', 1, ''],
  ['בְגַן', 1, 'v'], ['עֵדֶן', 4, ''], ['לְעׇבְדָהּ', 1, 've'], ['וּלְשׇׁמְרָהּ', 1, 'vs'], ['וַיְצַו', 1, 's'], ['מִכֹּל', 3, ''],
  ['אָכֹל', 1, ''], ['תֹּאכֵל', 1, ''], ['וּמֵעֵץ', 1, ''], ['תֹאכַל', 2, ''], ['אֲכׇלְךָ', 1, 'e'], ['מוֹת', 2, ''],
  ['תָּמוּת', 1, ''], ['הֱיוֹת', 1, ''], ['לְבַדּוֹ', 1, 'v'], ['אֶעֱשֶׂהּ', 1, ''], ['לּוֹ', 1, ''], ['עֵזֶר', 2, ''],
  ['כְּנֶגְדּוֹ', 2, 'vs'], ['וַיִּצֶר', 1, ''], ['וַיָּבֵא', 2, ''], ['לִרְאוֹת', 1, 's'], ['מַה', 2, ''], ['יִּקְרָא', 1, 's'],
  ['לוֹ', 5, ''], ['יִקְרָא', 1, 's'], ['שְׁמוֹ', 5, 'v'], ['שֵׁמוֹת', 1, ''], ['לְכׇל', 1, 'v'], ['וּלְעוֹף', 1, 'v'],
  ['וּלְאָדָם', 2, 'v'], ['מָצָא', 1, ''], ['וַיַּפֵּל', 1, ''], ['תַּרְדֵּמָה', 1, 's'], ['וַיִּישָׁן', 1, ''], ['אַחַת', 1, ''],
  ['מִצַּלְעֹתָיו', 1, 's'], ['וַיִּסְגֹּר', 1, 's'], ['בָּשָׂר', 1, ''], ['תַּחְתֶּנָּה', 1, 's'], ['וַיִּבֶן', 1, ''], ['הַצֵּלָע', 1, ''],
  ['לָקַח', 2, ''], ['לְאִשָּׁה', 1, 'v'], ['וַיְבִאֶהָ', 1, 'e'], ['זֹאת', 1, ''], ['הַפַּעַם', 1, ''], ['עֶצֶם', 1, ''],
  ['מֵעֲצָמַי', 1, ''], ['וּבָשָׂר', 1, ''], ['מִבְּשָׂרִי', 1, 'v'], ['לְזֹאת', 1, 'v'], ['יִקָּרֵא', 1, ''], ['אִשָּׁה', 1, ''],
  ['מֵאִישׁ', 1, ''], ['לֻקֳחָה', 1, ''], ['זֹּאת', 3, ''], ['יַעֲזׇב', 1, ''], ['אִישׁ', 3, ''], ['אָבִיו', 1, ''], ['אִמּוֹ', 1, ''],
  ['וְדָבַק', 1, 'v'], ['בְּאִשְׁתּוֹ', 1, 'vs'], ['לְבָשָׂר', 1, 'v'], ['וַיִּהְיוּ', 9, 's'], ['שְׁנֵיהֶם', 2, 'v'], ['עֲרוּמִּים', 1, ''],
  ['וְאִשְׁתּוֹ', 2, 'vs'], ['וְלֹא', 2, 'v'], ['יִתְבֹּשָׁשׁוּ', 1, 's'], ['וְהַנָּחָשׁ', 1, 'v'], ['הָיָה', 5, ''], ['עָרוּם', 1, ''],
  ['הָאִשָּׁה', 8, ''], ['אַף', 1, ''], ['תֹאכְלוּ', 2, 'v'], ['וַתֹּאמֶר', 3, ''], ['הַנָּחָשׁ', 4, ''], ['מִפְּרִי', 2, 'v'],
  ['נֹאכֵל', 1, ''], ['וּמִפְּרִי', 1, 'v'], ['תִגְּעוּ', 1, 'v'], ['תְּמֻתוּן', 2, 'v'], ['יֹדֵעַ', 1, ''], ['אֲכׇלְכֶם', 1, 'e'],
  ['וְנִפְקְחוּ', 1, 'vsv'], ['עֵינֵיכֶם', 1, ''], ['וִהְיִיתֶם', 1, 's'], ['כֵּאלֹהִים', 1, ''], ['יֹדְעֵי', 1, 'v'], ['וַתֵּרֶא', 1, ''],
  ['וְכִי', 1, 'v'], ['תַאֲוָה', 1, ''], ['לָעֵינַיִם', 1, ''], ['וְנֶחְמָד', 1, 'vs'], ['לְהַשְׂכִּיל', 1, 'vs'], ['וַתִּקַּח', 1, ''],
  ['מִפִּרְיוֹ', 1, 's'], ['וַתֹּאכַל', 2, ''], ['וַתִּתֵּן', 1, ''], ['גַּם', 3, ''], ['לְאִישָׁהּ', 1, 'v'], ['עִמָּהּ', 1, ''],
  ['וַיֹּאכַל', 1, ''], ['וַתִּפָּקַחְנָה', 1, 's'], ['עֵינֵי', 1, ''], ['וַיֵּדְעוּ', 1, 'v'], ['עֵירֻמִּם', 1, ''], ['הֵם', 1, ''],
  ['וַיִּתְפְּרוּ', 1, 'sv'], ['עֲלֵה', 1, ''], ['תְאֵנָה', 1, 'v'], ['וַיַּעֲשׂוּ', 1, ''], ['חֲגֹרֹת', 1, ''], ['וַיִּשְׁמְעוּ', 1, 'sv'],
  ['קוֹל', 2, ''], ['מִתְהַלֵּךְ', 1, 'ss'], ['בַּגָּן', 2, ''], ['לְרוּחַ', 1, 'v'], ['וַיִּתְחַבֵּא', 1, 's'], ['מִפְּנֵי', 1, 'v'],
  ['אַיֶּכָּה', 1, ''], ['קֹלְךָ', 1, 'v'], ['שָׁמַעְתִּי', 1, 's'], ['וָאִירָא', 1, ''], ['עֵירֹם', 2, ''], ['אָנֹכִי', 2, ''],
  ['וָאֵחָבֵא', 1, ''], ['מִי', 1, ''], ['הִגִּיד', 1, ''], ['לְךָ', 1, 'v'], ['אָתָּה', 2, ''], ['הֲמִן', 1, ''], ['צִוִּיתִיךָ', 2, ''],
  ['לְבִלְתִּי', 2, 'vs'], ['אֲכׇל', 1, ''], ['אָכָלְתָּ', 1, 's'], ['נָתַתָּה', 1, ''], ['עִמָּדִי', 1, ''], ['הִוא', 3, ''],
  ['נָתְנָה', 1, 'v'], ['לִּי', 1, ''], ['וָאֹכֵל', 2, ''], ['לָאִשָּׁה', 1, ''], ['עָשִׂית', 1, ''], ['הִשִּׁיאַנִי', 1, ''],
  ['יְהֹוָה', 1, 'v'], ['עָשִׂיתָ', 2, ''], ['אָרוּר', 2, ''], ['וּמִכֹּל', 1, ''], ['גְּחֹנְךָ', 1, 'vv'], ['תֵלֵךְ', 1, 's'],
  ['וְעָפָר', 1, 'v'], ['תֹּאכַל', 2, ''], ['יְמֵי', 12, 'v'], ['חַיֶּיךָ', 2, ''], ['וְאֵיבָה', 1, 'v'], ['אָשִׁית', 1, ''],
  ['בֵּינְךָ', 1, 'v'], ['זַרְעֲךָ', 1, 's'], ['זַרְעָהּ', 1, 's'], ['יְשׁוּפְךָ', 1, 'vv'], ['רֹאשׁ', 1, ''], ['וְאַתָּה', 2, 'v'],
  ['תְּשׁוּפֶנּוּ', 1, 'v'], ['עָקֵב', 1, ''], ['הַרְבָּה', 1, 's'], ['אַרְבֶּה', 1, 's'], ['עִצְּבוֹנֵךְ', 1, 'vs'], ['וְהֵרֹנֵךְ', 1, 'vs'],
  ['בְּעֶצֶב', 1, 'v'], ['תֵּלְדִי', 1, 'v'], ['בָנִים', 1, ''], ['וְאֶל', 5, 'v'], ['אִישֵׁךְ', 1, 's'], ['תְּשׁוּקָתֵךְ', 1, 'vs'],
  ['וְהוּא', 1, 'v'], ['יִמְשׇׁל', 1, 's'], ['בָּךְ', 1, 's'], ['שָׁמַעְתָּ', 1, 's'], ['לְקוֹל', 1, 'v'], ['אִשְׁתֶּךָ', 1, 's'],
  ['אֲרוּרָה', 1, ''], ['בַּעֲבוּרֶךָ', 1, ''], ['בְּעִצָּבוֹן', 1, 'v'], ['תֹּאכֲלֶנָּה', 1, ''], ['כֹּל', 1, ''], ['וְקוֹץ', 1, 'v'],
  ['וְדַרְדַּר', 1, 'vs'], ['תַּצְמִיחַ', 1, 's'], ['לָךְ', 3, 's'], ['וְאָכַלְתָּ', 1, 'vs'], ['בְּזֵעַת', 1, 'v'], ['אַפֶּיךָ', 1, ''],
  ['לֶחֶם', 1, ''], ['עַד', 1, ''], ['שׁוּבְךָ', 1, 'v'], ['מִמֶּנָּה', 1, ''], ['לֻקָּחְתָּ', 1, 's'], ['תָּשׁוּב', 1, ''],
  ['אִשְׁתּוֹ', 4, 's'], ['חַוָּה', 2, ''], ['אֵם', 1, ''], ['חָי', 1, ''], ['לְאָדָם', 1, 'v'], ['וּלְאִשְׁתּוֹ', 1, 'vs'],
  ['כׇּתְנוֹת', 1, 's'], ['עוֹר', 1, ''], ['וַיַּלְבִּשֵׁם', 1, 's'], ['הֵן', 2, ''], ['כְּאַחַד', 1, 'v'], ['לָדַעַת', 1, ''],
  ['יִשְׁלַח', 1, 's'], ['יָדוֹ', 1, ''], ['וְלָקַח', 1, 'v'], ['מֵעֵץ', 1, ''], ['וְאָכַל', 1, 'v'], ['וָחַי', 1, ''],
  ['לְעֹלָם', 1, 'v'], ['וַיְשַׁלְּחֵהוּ', 1, 'sv'], ['מִגַּן', 1, ''], ['לֻקַּח', 1, ''], ['מִשָּׁם', 1, ''], ['וַיְגָרֶשׁ', 1, 'e'],
  ['וַיַּשְׁכֵּן', 1, 's'], ['לְגַן', 1, 'v'], ['הַכְּרֻבִים', 1, 'v'], ['לַהַט', 1, ''], ['הַחֶרֶב', 1, ''], ['הַמִּתְהַפֶּכֶת', 1, 's'],
  ['לִשְׁמֹר', 1, 's'], ['וְהָאָדָם', 1, 'v'], ['יָדַע', 1, ''], ['וַתַּהַר', 2, ''], ['וַתֵּלֶד', 4, ''], ['קַיִן', 12, ''],
  ['קָנִיתִי', 1, ''], ['וַתֹּסֶף', 1, ''], ['לָלֶדֶת', 1, ''], ['אָחִיו', 4, ''], ['הָבֶל', 1, ''], ['הֶבֶל', 6, ''], ['רֹעֵה', 1, ''],
  ['צֹאן', 1, ''], ['וְקַיִן', 1, 'v'], ['עֹבֵד', 1, ''], ['אֲדָמָה', 1, ''], ['מִקֵּץ', 1, ''], ['יָמִים', 1, ''],
  ['מִנְחָה', 1, 's'], ['לַיהוָה', 1, ''], ['וְהֶבֶל', 1, 'v'], ['הֵבִיא', 1, ''], ['גַם', 2, ''], ['מִבְּכֹרוֹת', 1, 'v'],
  ['צֹאנוֹ', 1, ''], ['וּמֵחֶלְבֵהֶן', 1, 'e'], ['וַיִּשַׁע', 1, ''], ['מִנְחָתוֹ', 2, 's'], ['שָׁעָה', 1, ''], ['וַיִּחַר', 1, ''],
  ['לְקַיִן', 2, 'v'], ['וַיִּפְּלוּ', 1, 'v'], ['פָּנָיו', 1, ''], ['קָיִן', 3, ''], ['חָרָה', 1, ''], ['וְלָמָּה', 1, 'v'],
  ['נָפְלוּ', 1, 'v'], ['פָנֶיךָ', 1, ''], ['הֲלוֹא', 1, ''], ['תֵּיטִיב', 1, ''], ['שְׂאֵת', 1, 'v'], ['וְאִם', 1, 'v'],
  ['תֵיטִיב', 1, ''], ['לַפֶּתַח', 1, ''], ['חַטָּאת', 1, ''], ['רֹבֵץ', 1, ''], ['וְאֵלֶיךָ', 1, 'v'], ['תְּשׁוּקָתוֹ', 1, 'v'],
  ['תִּמְשׇׁל', 1, 's'], ['בִּהְיוֹתָם', 1, 's'], ['בַּשָּׂדֶה', 1, ''], ['וַיָּקׇם', 1, ''], ['וַיַּהַרְגֵהוּ', 1, 'e'], ['אֵי', 1, ''],
  ['אָחִיךָ', 3, ''], ['יָדַעְתִּי', 1, 's'], ['הֲשֹׁמֵר', 1, ''], ['אָחִי', 1, ''], ['מֶה', 1, ''], ['דְּמֵי', 2, 'v'],
  ['צֹעֲקִים', 1, ''], ['פָּצְתָה', 1, 'v'], ['פִּיהָ', 1, ''], ['לָקַחַת', 1, ''], ['מִיָּדֶךָ', 1, ''], ['תַעֲבֹד', 1, ''],
  ['תֹסֵף', 1, ''], ['תֵּת', 1, ''], ['כֹּחָהּ', 1, ''], ['נָע', 2, ''], ['וָנָד', 2, ''], ['תִּהְיֶה', 1, 's'], ['גָּדוֹל', 1, ''],
  ['עֲוֺנִי', 1, ''], ['מִנְּשֹׂא', 1, 'v'], ['גֵּרַשְׁתָּ', 1, 's'], ['אֹתִי', 1, ''], ['וּמִפָּנֶיךָ', 1, ''], ['אֶסָּתֵר', 1, ''],
  ['וְהָיִיתִי', 1, 'v'], ['מֹצְאִי', 1, 'v'], ['יַהַרְגֵנִי', 1, 'e'], ['לָכֵן', 1, ''], ['הֹרֵג', 1, ''], ['שִׁבְעָתַיִם', 2, 's'],
  ['יֻקָּם', 1, ''], ['אוֹת', 1, ''], ['הַכּוֹת', 1, ''], ['מֹצְאוֹ', 1, 'v'], ['וַיֵּצֵא', 1, ''], ['מִלִּפְנֵי', 1, 's'],
  ['וַיֵּשֶׁב', 1, ''], ['בְּאֶרֶץ', 1, 'v'], ['נוֹד', 1, ''], ['וַיֵּדַע', 2, ''], ['חֲנוֹךְ', 8, 's'], ['בֹּנֶה', 1, ''],
  ['עִיר', 1, ''], ['הָעִיר', 1, ''], ['כְּשֵׁם', 1, 'v'], ['בְּנוֹ', 1, 'v'], ['וַיִּוָּלֵד', 1, ''], ['לַחֲנוֹךְ', 1, 's'],
  ['עִירָד', 1, ''], ['וְעִירָד', 1, 'v'], ['יָלַד', 3, ''], ['מְחוּיָאֵל', 1, 'v'], ['וּמְחִיּיָאֵל', 1, 'v'], ['מְתוּשָׁאֵל', 1, 'v'],
  ['וּמְתוּשָׁאֵל', 1, 'v'], ['לָמֶךְ', 2, 's'], ['לֶמֶךְ', 7, 's'], ['שְׁתֵּי', 1, 'v'], ['נָשִׁים', 1, ''], ['הָאַחַת', 1, ''],
  ['עָדָה', 3, ''], ['הַשֵּׁנִית', 1, ''], ['צִלָּה', 1, ''], ['יָבָל', 1, ''], ['אֲבִי', 2, ''], ['יֹשֵׁב', 1, ''], ['אֹהֶל', 1, ''],
  ['וּמִקְנֶה', 1, 's'], ['יוּבָל', 1, ''], ['תֹּפֵשׂ', 1, ''], ['כִּנּוֹר', 1, ''], ['וְעוּגָב', 1, 'v'], ['וְצִלָּה', 2, 'v'],
  ['יָלְדָה', 1, 'v'], ['תּוּבַל', 2, ''], ['לֹטֵשׁ', 1, ''], ['חֹרֵשׁ', 1, ''], ['נְחֹשֶׁת', 1, 'v'], ['וּבַרְזֶל', 1, 's'],
  ['וַאֲחוֹת', 1, ''], ['נַעֲמָה', 1, ''], ['לְנָשָׁיו', 1, 'v'], ['שְׁמַעַן', 1, 'v'], ['קוֹלִי', 1, ''], ['נְשֵׁי', 1, 'v'],
  ['הַאְזֵנָּה', 1, 's'], ['אִמְרָתִי', 1, 's'], ['הָרַגְתִּי', 1, 's'], ['לְפִצְעִי', 1, 'vs'], ['וְיֶלֶד', 1, 'v'], ['לְחַבֻּרָתִי', 1, 'v'],
  ['יֻקַּם', 1, ''], ['וְלֶמֶךְ', 1, 'vs'], ['שִׁבְעִים', 2, 's'], ['וְשִׁבְעָה', 1, 'vs'], ['עוֹד', 1, ''], ['בֵּן', 3, ''],
  ['וַתִּקְרָא', 1, 's'], ['שֵׁת', 6, ''], ['שָׁת', 1, ''], ['לִי', 1, ''], ['אַחֵר', 1, ''], ['תַּחַת', 1, ''], ['הֲרָגוֹ', 1, ''],
  ['וּלְשֵׁת', 1, 'v'], ['יֻלַּד', 1, ''], ['אֱנוֹשׁ', 6, ''], ['הוּחַל', 1, ''], ['לִקְרֹא', 1, 's'], ['בְּשֵׁם', 1, 'v'],
  ['זֶה', 2, ''], ['סֵפֶר', 1, ''], ['תּוֹלְדֹת', 1, 'v'], ['בְּרֹא', 1, 'v'], ['בִּדְמוּת', 1, 's'], ['בְּרָאָם', 1, 'v'],
  ['שְׁמָם', 1, 'v'], ['הִבָּרְאָם', 1, 'v'], ['וַיְחִי', 16, 's'], ['שְׁלֹשִׁים', 2, 'v'], ['וּמְאַת', 5, 'v'], ['שָׁנָה', 43, ''],
  ['וַיּוֹלֶד', 19, ''], ['בִּדְמוּתוֹ', 1, 's'], ['כְּצַלְמוֹ', 1, 'vs'], ['אַחֲרֵי', 9, ''], ['הוֹלִידוֹ', 9, ''], ['שְׁמֹנֶה', 2, 'v'],
  ['מֵאֹת', 2, ''], ['בָּנִים', 9, ''], ['וּבָנוֹת', 9, ''], ['חַי', 1, ''], ['תְּשַׁע', 1, 'v'], ['מֵאוֹת', 17, ''],
  ['וּשְׁלֹשִׁים', 1, 'v'], ['וַיָּמֹת', 8, ''], ['חָמֵשׁ', 7, ''], ['שָׁנִים', 5, ''], ['שֶׁבַע', 3, ''], ['וּשְׁמֹנֶה', 5, 'v'],
  ['שְׁתֵּים', 1, 'v'], ['עֶשְׂרֵה', 2, 's'], ['וּתְשַׁע', 5, 'v'], ['תִּשְׁעִים', 1, 's'], ['קֵינָן', 5, ''], ['חֲמֵשׁ', 2, ''],
  ['מַהֲלַלְאֵל', 5, 's'], ['אַרְבָּעִים', 1, 's'], ['עֶשֶׂר', 1, ''], ['וְשִׁשִּׁים', 6, 'v'], ['יָרֶד', 1, ''], ['יֶרֶד', 4, ''],
  ['וְתִשְׁעִים', 2, 'vs'], ['שְׁתַּיִם', 4, 'v'], ['מְתוּשָׁלַח', 1, 'v'], ['וַיִּתְהַלֵּךְ', 2, 'ss'], ['הָאֱלֹהִים', 2, ''],
  ['מְתוּשֶׁלַח', 4, 'v'], ['שְׁלֹשׁ', 1, 'v'], ['וּשְׁלֹשׁ', 1, 'v'], ['וְאֵינֶנּוּ', 1, 'v'], ['וּשְׁמֹנִים', 2, 'v'], ['וּשְׁמוֹנִים', 1, 'v'],
  ['וּשְׁבַע', 2, 'v'], ['תֵּשַׁע', 1, ''], ['נֹחַ', 4, ''], ['יְנַחֲמֵנוּ', 1, 'v'], ['מִמַּעֲשֵׂנוּ', 1, ''], ['וּמֵעִצְּבוֹן', 1, 'v'],
  ['יָדֵינוּ', 1, ''], ['אֵרְרָהּ', 1, 'v'], ['וַחֲמֵשׁ', 1, ''], ['וְשִׁבְעִים', 1, 'vs'], ['בֶּן', 1, ''], ['חָם', 1, ''],
  ['יָפֶת', 1, ''],
];

export const GENESIS_WORDS: (WordBankEntry & { shevas: string })[] = WORDS.map(([word, count, shevas]) => ({ word, count, shevas }));
