import type { VerseText } from '../engine/types';

// The words the app launches with as vocabulary, and the verses that show them in use.
//
// Each word is in the form its card shows: a noun on its own, a verb as "he did". יָחַל `yaẖal`
// is the dictionary's form, which the Bible itself never uses: there it's always another stem.
// `verse` is where a learner meets it: a verse one of the reading practices reads
// (src/data/phrases.ts, src/data/psalmPhrases.ts), or one of VOCAB_VERSES below. A word
// with no verse is collected from a lesson. Both are recorded (scripts/record-audio.mjs).
//
// The Hebrew of the verses is from the same text as the reading practices': the
// Westminster Leningrad Codex (the `morphhb` npm package), without its cantillation
// marks, meteg and paseq, and with what's read (the qere) where that isn't what's
// written (Psalm 100:3). Verses are numbered as in the Hebrew Bible, which is a verse
// off from English Bibles in a few places (Genesis 32:31, Psalms 6:10, 18:47 and 51:12).
// Exodus 20:8 has two sets of cantillation marks; its pauses follow the first.

export interface VocabWord {
  word: string;
  translit: string;
  /** Where it's shown in use: "Genesis 1:4". Left out for a word from a lesson. */
  verse?: string;
}

export interface VocabVerse {
  ref: string;
  /** The verse, cut in two at its main pause (the atnah, or in the Psalms the oleh we-yored if it has one). A verse with neither is one piece. */
  halves: string[];
  /** A plain translation of our own. */
  english: string;
}

export const VOCAB_WORDS: VocabWord[] = [
  { word: 'אֵת', translit: 'et', verse: 'Genesis 1:4' },
  { word: 'אֲשֶׁר', translit: 'asher', verse: 'Genesis 2:3' },
  { word: 'כָּל', translit: 'kol' },
  { word: 'לֹא', translit: 'lo', verse: 'Psalm 1:4' },
  { word: 'כִּי', translit: 'ki', verse: 'Genesis 1:4' },
  { word: 'אִם', translit: 'im', verse: 'Genesis 4:7' },
  { word: 'הִנֵּה', translit: 'hinne', verse: 'Genesis 1:29' },
  { word: 'שָׁם', translit: 'sham', verse: 'Genesis 2:8' },
  { word: 'אֵין', translit: 'en', verse: 'Genesis 11:30' },
  { word: 'כֵּן', translit: 'ken', verse: 'Genesis 1:7' },
  { word: 'גַּם', translit: 'gam', verse: 'Genesis 3:6' },
  { word: 'אַל', translit: 'al', verse: 'Genesis 15:1' },
  { word: 'כֹּה', translit: 'ko', verse: 'Exodus 4:22' },
  { word: 'עַתָּה', translit: 'atta', verse: 'Psalm 2:10' },
  { word: 'עַל', translit: 'al', verse: 'Genesis 1:17' },
  { word: 'אֶל', translit: 'el', verse: 'Genesis 1:9' },
  { word: 'עַד', translit: 'ad', verse: 'Psalm 90:2' },
  { word: 'מִן', translit: 'min' },
  { word: 'עִם', translit: 'im', verse: 'Deuteronomy 18:13' },
  { word: 'לִפְנֵי', translit: 'lifne', verse: 'Genesis 6:11' },
  { word: 'אַחֲרֵי', translit: 'aẖare', verse: 'Genesis 25:11' },
  { word: 'תַּחַת', translit: 'taẖat', verse: 'Genesis 18:4' },
  { word: 'בֵּין', translit: 'ben', verse: 'Genesis 1:4' },
  { word: 'הוּא', translit: 'hu', verse: 'Psalm 100:3' },
  { word: 'זֶה', translit: 'ze', verse: 'Genesis 5:1' },
  { word: 'אֲנִי', translit: 'ani', verse: 'Psalm 2:7' },
  { word: 'אַתָּה', translit: 'atta', verse: 'Psalm 2:7' },
  { word: 'מָה', translit: 'ma', verse: 'Genesis 3:13' },
  { word: 'אֵלֶּה', translit: 'elle', verse: 'Genesis 2:4' },
  { word: 'זֹאת', translit: 'zot', verse: 'Genesis 2:23' },
  { word: 'הִיא', translit: 'hi', verse: 'Proverbs 3:18' },
  { word: 'מִי', translit: 'mi', verse: 'Genesis 3:11' },
  { word: 'אֶחָד', translit: 'eẖad', verse: 'Genesis 1:5' },
  { word: 'שְׁנַיִם', translit: 'shenayim', verse: 'Genesis 7:9' },
  { word: 'שָׁלֹשׁ', translit: 'shalosh', verse: 'Exodus 23:14' },
  { word: 'שֶׁבַע', translit: 'sheva', verse: 'Genesis 41:29' },
  { word: 'אָמַר', translit: 'amar', verse: 'Psalm 2:7' },
  { word: 'הָיָה', translit: 'haya', verse: 'Genesis 3:1' },
  { word: 'עָשָׂה', translit: 'asa', verse: 'Genesis 2:2' },
  { word: 'בָּא', translit: 'ba', verse: 'Genesis 6:13' },
  { word: 'נָתַן', translit: 'natan', verse: 'Psalm 115:16' },
  { word: 'הָלַךְ', translit: 'halakh', verse: 'Psalm 1:1' },
  { word: 'רָאָה', translit: "ra'a", verse: 'Psalm 114:3' },
  { word: 'שָׁמַע', translit: 'shama', verse: 'Psalm 6:10' },
  { word: 'יָשַׁב', translit: 'yashav', verse: 'Psalm 1:1' },
  { word: 'יָצָא', translit: 'yatsa', verse: 'Genesis 19:23' },
  { word: 'לָקַח', translit: 'lakaẖ', verse: 'Genesis 5:24' },
  { word: 'יָדַע', translit: 'yada', verse: 'Genesis 4:1' },
  { word: 'שָׁלַח', translit: 'shalaẖ', verse: 'Psalm 105:26' },
  { word: 'אָכַל', translit: 'akhal', verse: 'Exodus 34:28' },
  { word: 'קָרָא', translit: 'kara', verse: 'Genesis 1:5' },
  { word: 'שָׁמַר', translit: 'shamar', verse: 'Genesis 37:11' },
  { word: 'עָבַד', translit: 'avad', verse: '2 Kings 10:18' },
  { word: 'חָטָא', translit: 'ẖata', verse: 'Exodus 32:31' },
  { word: 'זָכַר', translit: 'zakhar', verse: 'Psalm 105:8' },
  { word: 'אָהַב', translit: 'ahav', verse: 'Genesis 37:3' },
  { word: 'גָּאַל', translit: "ga'al", verse: 'Isaiah 48:20' },
  { word: 'בָּרָא', translit: 'bara', verse: 'Genesis 1:27' },
  { word: 'יָחַל', translit: 'yaẖal', verse: 'Psalm 130:7' },
  { word: 'נִסָּה', translit: 'nissa', verse: 'Genesis 22:1' },
  { word: 'יְהוָה', translit: 'adonay' },
  { word: 'אֱלֹהִים', translit: 'elohim', verse: 'Genesis 1:3' },
  { word: 'רוּחַ', translit: 'ruaẖ', verse: 'Genesis 1:2' },
  { word: 'בְּרִית', translit: 'berit', verse: 'Genesis 15:18' },
  { word: 'חֶסֶד', translit: 'ẖesed' },
  { word: 'שָׁלוֹם', translit: 'shalom', verse: 'Numbers 6:26' },
  { word: 'עָוֺן', translit: 'avon', verse: 'Exodus 34:7' },
  { word: 'תּוֹרָה', translit: 'tora', verse: 'Deuteronomy 33:4' },
  { word: 'כָּבוֹד', translit: 'kavod', verse: 'Psalm 24:10' },
  { word: 'מִשְׁכָּן', translit: 'mishkan', verse: 'Exodus 40:34' },
  { word: 'אֱמֶת', translit: 'emet', verse: 'Exodus 34:6' },
  { word: 'פֶּשַׁע', translit: 'pesha', verse: 'Exodus 34:7' },
  { word: 'חֵן', translit: 'ẖen', verse: 'Genesis 6:8' },
  { word: 'פֶּסַח', translit: 'pesaẖ', verse: 'Exodus 12:11' },
  { word: 'רַחֲמִים', translit: 'raẖamim', verse: 'Psalm 103:4' },
  { word: 'אַהֲבָה', translit: 'ahava', verse: 'Song of Songs 2:4' },
  { word: 'כֹּפֶר', translit: 'kofer', verse: 'Proverbs 13:8' },
  { word: 'אֶרֶךְ אַפַּיִם', translit: 'erekh appayim', verse: 'Exodus 34:6' },
  { word: 'בֵּן', translit: 'ben' },
  { word: 'מֶלֶךְ', translit: 'melekh' },
  { word: 'אִישׁ', translit: 'ish', verse: 'Psalm 1:1' },
  { word: 'עַם', translit: 'am', verse: 'Genesis 11:6' },
  { word: 'אָב', translit: 'av' },
  { word: 'עֶבֶד', translit: 'eved', verse: 'Genesis 24:34' },
  { word: 'אִשָּׁה', translit: 'isha', verse: 'Genesis 3:2' },
  { word: 'כֹּהֵן', translit: 'kohen', verse: 'Genesis 14:18' },
  { word: 'אָח', translit: 'aẖ', verse: 'Proverbs 17:17' },
  { word: 'בַּת', translit: 'bat', verse: 'Genesis 24:23' },
  { word: 'אָדָם', translit: 'adam', verse: 'Genesis 1:26' },
  { word: 'אֵם', translit: 'em', verse: 'Genesis 3:20' },
  { word: 'פָּנִים', translit: 'panim', verse: 'Genesis 32:31' },
  { word: 'יָד', translit: 'yad' },
  { word: 'עַיִן', translit: 'ayin' },
  { word: 'נֶפֶשׁ', translit: 'nefesh', verse: 'Genesis 1:20' },
  { word: 'רֹאשׁ', translit: 'rosh' },
  { word: 'לֵב', translit: 'lev', verse: 'Psalm 51:12' },
  { word: 'פֶּה', translit: 'pe', verse: 'Psalm 115:5' },
  { word: 'דָּם', translit: 'dam', verse: 'Genesis 37:22' },
  { word: 'בָּשָׂר', translit: 'basar', verse: 'Genesis 2:24' },
  { word: 'אֶרֶץ', translit: 'erets', verse: 'Genesis 1:10' },
  { word: 'מַיִם', translit: 'mayim', verse: 'Genesis 1:6' },
  { word: 'הַר', translit: 'har', verse: 'Psalm 2:6' },
  { word: 'שָׁמַיִם', translit: 'shamayim', verse: 'Genesis 1:1' },
  { word: 'יָם', translit: 'yam', verse: 'Genesis 1:26' },
  { word: 'עֵץ', translit: 'ets', verse: 'Genesis 1:11' },
  { word: 'מִדְבָּר', translit: 'midbar', verse: 'Isaiah 40:3' },
  { word: 'זֶרַע', translit: 'zera', verse: 'Genesis 1:11' },
  { word: 'אֲדָמָה', translit: 'adama', verse: 'Genesis 1:25' },
  { word: 'אוֹר', translit: 'or', verse: 'Genesis 1:4' },
  { word: 'תַּנִּין', translit: 'tannin', verse: 'Job 7:12' },
  { word: 'יוֹם', translit: 'yom', verse: 'Genesis 1:13' },
  { word: 'שָׁנָה', translit: 'shana', verse: 'Genesis 21:5' },
  { word: 'עוֹלָם', translit: 'olam' },
  { word: 'חֹדֶשׁ', translit: 'ẖodesh' },
  { word: 'לַיְלָה', translit: 'layla', verse: 'Genesis 1:16' },
  { word: 'בֹּקֶר', translit: 'boker', verse: 'Genesis 1:23' },
  { word: 'עֶרֶב', translit: 'erev', verse: 'Genesis 1:19' },
  { word: 'שַׁבָּת', translit: 'shabbat', verse: 'Exodus 20:8' },
  { word: 'בַּיִת', translit: 'bayit' },
  { word: 'דָּבָר', translit: 'davar', verse: 'Genesis 18:14' },
  { word: 'עִיר', translit: 'ir', verse: 'Genesis 11:4' },
  { word: 'שֵׁם', translit: 'shem' },
  { word: 'דֶּרֶךְ', translit: 'derekh', verse: 'Psalm 1:6' },
  { word: 'קוֹל', translit: 'kol', verse: 'Genesis 3:8' },
  { word: 'מָקוֹם', translit: 'makom', verse: 'Genesis 1:9' },
  { word: 'לֶחֶם', translit: 'leẖem', verse: 'Genesis 3:19' },
  { word: 'אוֹת', translit: 'ot', verse: 'Genesis 9:12' },
  { word: 'צְעָקָה', translit: "tse'aka", verse: 'Exodus 11:6' },
  { word: 'רַע', translit: 'ra', verse: 'Genesis 6:5' },
  { word: 'טוֹב', translit: 'tov', verse: 'Genesis 1:18' },
  { word: 'גָּדוֹל', translit: 'gadol', verse: 'Genesis 1:16' },
  { word: 'חַי', translit: 'ẖay', verse: 'Psalm 18:47' },
  { word: 'רַב', translit: 'rav', verse: 'Psalm 103:8' },
  { word: 'מְאֹד', translit: "me'od", verse: 'Genesis 1:31' },
  { word: 'קָדוֹשׁ', translit: 'kadosh', verse: 'Isaiah 6:3' },
];

/** The verses of VOCAB_WORDS that no reading practice reads. */
export const VOCAB_VERSES: VocabVerse[] = [
  {
    ref: 'Genesis 2:4',
    halves: [
      'אֵלֶּה תוֹלְדוֹת הַשָּׁמַיִם וְהָאָרֶץ בְּהִבָּרְאָם',
      'בְּיוֹם עֲשׂוֹת יְהוָה אֱלֹהִים אֶרֶץ וְשָׁמָיִם',
    ],
    english: 'These are the generations of the heavens and the earth when they were created, on the day the LORD God made earth and heavens.',
  },
  {
    ref: 'Genesis 2:8',
    halves: [
      'וַיִּטַּע יְהוָה אֱלֹהִים גַּן־בְעֵדֶן מִקֶּדֶם',
      'וַיָּשֶׂם שָׁם אֶת־הָאָדָם אֲשֶׁר יָצָר',
    ],
    english: 'And the LORD God planted a garden in Eden, in the east, and there he put the human he had formed.',
  },
  {
    ref: 'Genesis 2:23',
    halves: [
      'וַיֹּאמֶר הָאָדָם זֹאת הַפַּעַם עֶצֶם מֵעֲצָמַי וּבָשָׂר מִבְּשָׂרִי',
      'לְזֹאת יִקָּרֵא אִשָּׁה כִּי מֵאִישׁ לֻקֳחָה־זֹּאת',
    ],
    english: 'And the human said, “This one, at last, is bone from my bones and flesh from my flesh. This one will be called woman, because from man this one was taken.”',
  },
  {
    ref: 'Genesis 2:24',
    halves: [
      'עַל־כֵּן יַעֲזָב־אִישׁ אֶת־אָבִיו וְאֶת־אִמּוֹ',
      'וְדָבַק בְּאִשְׁתּוֹ וְהָיוּ לְבָשָׂר אֶחָד',
    ],
    english: 'This is why a man leaves his father and his mother and clings to his wife, and they become one flesh.',
  },
  {
    ref: 'Genesis 3:1',
    halves: [
      'וְהַנָּחָשׁ הָיָה עָרוּם מִכֹּל חַיַּת הַשָּׂדֶה אֲשֶׁר עָשָׂה יְהוָה אֱלֹהִים',
      'וַיֹּאמֶר אֶל־הָאִשָּׁה אַף כִּי־אָמַר אֱלֹהִים לֹא תֹאכְלוּ מִכֹּל עֵץ הַגָּן',
    ],
    english: 'Now the snake was cleverer than any animal of the field that the LORD God had made. And it said to the woman, “Did God really say, ‘Don’t eat from any tree of the garden’?”',
  },
  {
    ref: 'Genesis 3:2',
    halves: [
      'וַתֹּאמֶר הָאִשָּׁה אֶל־הַנָּחָשׁ',
      'מִפְּרִי עֵץ־הַגָּן נֹאכֵל',
    ],
    english: 'And the woman said to the snake, “We may eat from the fruit of the trees of the garden.”',
  },
  {
    ref: 'Genesis 3:6',
    halves: [
      'וַתֵּרֶא הָאִשָּׁה כִּי טוֹב הָעֵץ לְמַאֲכָל וְכִי תַאֲוָה־הוּא לָעֵינַיִם וְנֶחְמָד הָעֵץ לְהַשְׂכִּיל וַתִּקַּח מִפִּרְיוֹ וַתֹּאכַל',
      'וַתִּתֵּן גַּם־לְאִישָׁהּ עִמָּהּ וַיֹּאכַל',
    ],
    english: 'And the woman saw that the tree was good to eat, that it was a delight to the eyes, and that the tree was desirable for gaining wisdom. And she took some of its fruit and ate, and she also gave some to her husband, who was with her, and he ate.',
  },
  {
    ref: 'Genesis 3:8',
    halves: [
      'וַיִּשְׁמְעוּ אֶת־קוֹל יְהוָה אֱלֹהִים מִתְהַלֵּךְ בַּגָּן לְרוּחַ הַיּוֹם',
      'וַיִּתְחַבֵּא הָאָדָם וְאִשְׁתּוֹ מִפְּנֵי יְהוָה אֱלֹהִים בְּתוֹךְ עֵץ הַגָּן',
    ],
    english: 'And they heard the sound of the LORD God walking in the garden in the breeze of the day, and the human and his wife hid from the LORD God among the trees of the garden.',
  },
  {
    ref: 'Genesis 3:11',
    halves: [
      'וַיֹּאמֶר מִי הִגִּיד לְךָ כִּי עֵירֹם אָתָּה',
      'הֲמִן־הָעֵץ אֲשֶׁר צִוִּיתִיךָ לְבִלְתִּי אֲכָל־מִמֶּנּוּ אָכָלְתָּ',
    ],
    english: 'And he said, “Who told you that you’re naked? Have you eaten from the tree I commanded you not to eat from?”',
  },
  {
    ref: 'Genesis 3:13',
    halves: [
      'וַיֹּאמֶר יְהוָה אֱלֹהִים לָאִשָּׁה מַה־זֹּאת עָשִׂית',
      'וַתֹּאמֶר הָאִשָּׁה הַנָּחָשׁ הִשִּׁיאַנִי וָאֹכֵל',
    ],
    english: 'And the LORD God said to the woman, “What is this you have done?” And the woman said, “The snake tricked me, and I ate.”',
  },
  {
    ref: 'Genesis 3:19',
    halves: [
      'בְּזֵעַת אַפֶּיךָ תֹּאכַל לֶחֶם עַד שׁוּבְךָ אֶל־הָאֲדָמָה כִּי מִמֶּנָּה לֻקָּחְתָּ',
      'כִּי־עָפָר אַתָּה וְאֶל־עָפָר תָּשׁוּב',
    ],
    english: 'By the sweat of your face you will eat bread, until you return to the ground, because from it you were taken. For you are dust, and to dust you will return.',
  },
  {
    ref: 'Genesis 3:20',
    halves: [
      'וַיִּקְרָא הָאָדָם שֵׁם אִשְׁתּוֹ חַוָּה',
      'כִּי הִוא הָיְתָה אֵם כָּל־חָי',
    ],
    english: 'And the human named his wife Eve, because she was the mother of everyone alive.',
  },
  {
    ref: 'Genesis 4:1',
    halves: [
      'וְהָאָדָם יָדַע אֶת־חַוָּה אִשְׁתּוֹ',
      'וַתַּהַר וַתֵּלֶד אֶת־קַיִן וַתֹּאמֶר קָנִיתִי אִישׁ אֶת־יְהוָה',
    ],
    english: 'And the human knew Eve, his wife, and she conceived and gave birth to Cain, and she said, “I have made a man with the LORD.”',
  },
  {
    ref: 'Genesis 4:7',
    halves: [
      'הֲלוֹא אִם־תֵּיטִיב שְׂאֵת וְאִם לֹא תֵיטִיב לַפֶּתַח חַטָּאת רֹבֵץ',
      'וְאֵלֶיךָ תְּשׁוּקָתוֹ וְאַתָּה תִּמְשָׁל־בּוֹ',
    ],
    english: 'If you do well, won’t you be lifted up? And if you don’t do well, sin is crouching at the door. It longs for you, but you can rule over it.',
  },
  {
    ref: 'Genesis 5:1',
    halves: [
      'זֶה סֵפֶר תּוֹלְדֹת אָדָם',
      'בְּיוֹם בְּרֹא אֱלֹהִים אָדָם בִּדְמוּת אֱלֹהִים עָשָׂה אֹתוֹ',
    ],
    english: 'This is the book of the generations of Adam. On the day God created humans, he made them in the likeness of God.',
  },
  {
    ref: 'Genesis 5:24',
    halves: [
      'וַיִּתְהַלֵּךְ חֲנוֹךְ אֶת־הָאֱלֹהִים',
      'וְאֵינֶנּוּ כִּי־לָקַח אֹתוֹ אֱלֹהִים',
    ],
    english: 'And Enoch walked with God, and then he was gone, because God took him.',
  },
  {
    ref: 'Genesis 6:5',
    halves: [
      'וַיַּרְא יְהוָה כִּי רַבָּה רָעַת הָאָדָם בָּאָרֶץ',
      'וְכָל־יֵצֶר מַחְשְׁבֹת לִבּוֹ רַק רַע כָּל־הַיּוֹם',
    ],
    english: 'And the LORD saw how great human evil was on the earth, and that every shape of the thoughts of their heart was only evil, all day long.',
  },
  {
    ref: 'Genesis 6:8',
    halves: [
      'וְנֹחַ מָצָא חֵן בְּעֵינֵי יְהוָה',
    ],
    english: 'But Noah found favor in the eyes of the LORD.',
  },
  {
    ref: 'Genesis 6:11',
    halves: [
      'וַתִּשָּׁחֵת הָאָרֶץ לִפְנֵי הָאֱלֹהִים',
      'וַתִּמָּלֵא הָאָרֶץ חָמָס',
    ],
    english: 'And the earth was ruined before God, and the earth was filled with violence.',
  },
  {
    ref: 'Genesis 6:13',
    halves: [
      'וַיֹּאמֶר אֱלֹהִים לְנֹחַ קֵץ כָּל־בָּשָׂר בָּא לְפָנַי כִּי־מָלְאָה הָאָרֶץ חָמָס מִפְּנֵיהֶם',
      'וְהִנְנִי מַשְׁחִיתָם אֶת־הָאָרֶץ',
    ],
    english: 'And God said to Noah, “The end of all flesh has come before me, because the earth is filled with violence because of them. Now I am about to ruin them, with the earth.”',
  },
  {
    ref: 'Genesis 7:9',
    halves: [
      'שְׁנַיִם שְׁנַיִם בָּאוּ אֶל־נֹחַ אֶל־הַתֵּבָה זָכָר וּנְקֵבָה',
      'כַּאֲשֶׁר צִוָּה אֱלֹהִים אֶת־נֹחַ',
    ],
    english: 'Two by two they came to Noah, to the ark, male and female, as God had commanded Noah.',
  },
  {
    ref: 'Genesis 9:12',
    halves: [
      'וַיֹּאמֶר אֱלֹהִים זֹאת אוֹת־הַבְּרִית אֲשֶׁר־אֲנִי נֹתֵן בֵּינִי וּבֵינֵיכֶם וּבֵין כָּל־נֶפֶשׁ חַיָּה אֲשֶׁר אִתְּכֶם',
      'לְדֹרֹת עוֹלָם',
    ],
    english: 'And God said, “This is the sign of the covenant that I am giving between me and you and every living creature that is with you, for all generations.”',
  },
  {
    ref: 'Genesis 11:4',
    halves: [
      'וַיֹּאמְרוּ הָבָה נִבְנֶה־לָּנוּ עִיר וּמִגְדָּל וְרֹאשׁוֹ בַשָּׁמַיִם וְנַעֲשֶׂה־לָּנוּ שֵׁם',
      'פֶּן־נָפוּץ עַל־פְּנֵי כָל־הָאָרֶץ',
    ],
    english: 'And they said, “Come, let’s build ourselves a city, and a tower with its top in the skies, and let’s make a name for ourselves, so we aren’t scattered over the face of all the earth.”',
  },
  {
    ref: 'Genesis 11:6',
    halves: [
      'וַיֹּאמֶר יְהוָה הֵן עַם אֶחָד וְשָׂפָה אַחַת לְכֻלָּם וְזֶה הַחִלָּם לַעֲשׂוֹת',
      'וְעַתָּה לֹא־יִבָּצֵר מֵהֶם כֹּל אֲשֶׁר יָזְמוּ לַעֲשׂוֹת',
    ],
    english: 'And the LORD said, “Look, one people, and one language for all of them, and this is what they’ve begun to do. Now nothing they plan to do will be out of their reach.”',
  },
  {
    ref: 'Genesis 11:30',
    halves: [
      'וַתְּהִי שָׂרַי עֲקָרָה',
      'אֵין לָהּ וָלָד',
    ],
    english: 'And Sarai couldn’t have children. She had no child.',
  },
  {
    ref: 'Genesis 14:18',
    halves: [
      'וּמַלְכִּי־צֶדֶק מֶלֶךְ שָׁלֵם הוֹצִיא לֶחֶם וָיָיִן',
      'וְהוּא כֹהֵן לְאֵל עֶלְיוֹן',
    ],
    english: 'And Melchizedek, king of Salem, brought out bread and wine. He was priest of God Most High.',
  },
  {
    ref: 'Genesis 15:1',
    halves: [
      'אַחַר הַדְּבָרִים הָאֵלֶּה הָיָה דְבַר־יְהוָה אֶל־אַבְרָם בַּמַּחֲזֶה לֵאמֹר',
      'אַל־תִּירָא אַבְרָם אָנֹכִי מָגֵן לָךְ שְׂכָרְךָ הַרְבֵּה מְאֹד',
    ],
    english: 'After these things, the word of the LORD came to Abram in a vision: “Don’t be afraid, Abram. I am your shield. Your reward is very great.”',
  },
  {
    ref: 'Genesis 15:18',
    halves: [
      'בַּיּוֹם הַהוּא כָּרַת יְהוָה אֶת־אַבְרָם בְּרִית לֵאמֹר',
      'לְזַרְעֲךָ נָתַתִּי אֶת־הָאָרֶץ הַזֹּאת מִנְּהַר מִצְרַיִם עַד־הַנָּהָר הַגָּדֹל נְהַר־פְּרָת',
    ],
    english: 'On that day the LORD made a covenant with Abram: “To your offspring I give this land, from the river of Egypt to the great river, the river Euphrates.”',
  },
  {
    ref: 'Genesis 18:4',
    halves: [
      'יֻקַּח־נָא מְעַט־מַיִם וְרַחֲצוּ רַגְלֵיכֶם',
      'וְהִשָּׁעֲנוּ תַּחַת הָעֵץ',
    ],
    english: 'Let a little water be brought, and wash your feet, and rest under the tree.',
  },
  {
    ref: 'Genesis 18:14',
    halves: [
      'הֲיִפָּלֵא מֵיְהוָה דָּבָר',
      'לַמּוֹעֵד אָשׁוּב אֵלֶיךָ כָּעֵת חַיָּה וּלְשָׂרָה בֵן',
    ],
    english: 'Is anything too hard for the LORD? At the set time I will come back to you, when the season comes around, and Sarah will have a son.',
  },
  {
    ref: 'Genesis 19:23',
    halves: [
      'הַשֶּׁמֶשׁ יָצָא עַל־הָאָרֶץ',
      'וְלוֹט בָּא צֹעֲרָה',
    ],
    english: 'The sun came out over the earth, and Lot came to Zoar.',
  },
  {
    ref: 'Genesis 21:5',
    halves: [
      'וְאַבְרָהָם בֶּן־מְאַת שָׁנָה',
      'בְּהִוָּלֶד לוֹ אֵת יִצְחָק בְּנוֹ',
    ],
    english: 'And Abraham was a hundred years old when Isaac, his son, was born to him.',
  },
  {
    ref: 'Genesis 22:1',
    halves: [
      'וַיְהִי אַחַר הַדְּבָרִים הָאֵלֶּה וְהָאֱלֹהִים נִסָּה אֶת־אַבְרָהָם',
      'וַיֹּאמֶר אֵלָיו אַבְרָהָם וַיֹּאמֶר הִנֵּנִי',
    ],
    english: 'And after these things, God tested Abraham. And he said to him, “Abraham!” And he said, “Here I am.”',
  },
  {
    ref: 'Genesis 24:23',
    halves: [
      'וַיֹּאמֶר בַּת־מִי אַתְּ הַגִּידִי נָא לִי',
      'הֲיֵשׁ בֵּית־אָבִיךְ מָקוֹם לָנוּ לָלִין',
    ],
    english: 'And he said, “Whose daughter are you? Please tell me. Is there room in your father’s house for us to spend the night?”',
  },
  {
    ref: 'Genesis 24:34',
    halves: [
      'וַיֹּאמַר',
      'עֶבֶד אַבְרָהָם אָנֹכִי',
    ],
    english: 'And he said, “I am Abraham’s servant.”',
  },
  {
    ref: 'Genesis 25:11',
    halves: [
      'וַיְהִי אַחֲרֵי מוֹת אַבְרָהָם וַיְבָרֶךְ אֱלֹהִים אֶת־יִצְחָק בְּנוֹ',
      'וַיֵּשֶׁב יִצְחָק עִם־בְּאֵר לַחַי רֹאִי',
    ],
    english: 'And after Abraham’s death, God blessed Isaac, his son. And Isaac settled near Beer-lahai-roi.',
  },
  {
    ref: 'Genesis 32:31',
    halves: [
      'וַיִּקְרָא יַעֲקֹב שֵׁם הַמָּקוֹם פְּנִיאֵל',
      'כִּי־רָאִיתִי אֱלֹהִים פָּנִים אֶל־פָּנִים וַתִּנָּצֵל נַפְשִׁי',
    ],
    english: 'And Jacob named the place Peniel, “because I have seen God face to face, and my life was spared.”',
  },
  {
    ref: 'Genesis 37:3',
    halves: [
      'וְיִשְׂרָאֵל אָהַב אֶת־יוֹסֵף מִכָּל־בָּנָיו כִּי־בֶן־זְקֻנִים הוּא לוֹ',
      'וְעָשָׂה לוֹ כְּתֹנֶת פַּסִּים',
    ],
    english: 'And Israel loved Joseph more than all his sons, because he was the son of his old age, and he made him an ornamented robe.',
  },
  {
    ref: 'Genesis 37:11',
    halves: [
      'וַיְקַנְאוּ־בוֹ אֶחָיו',
      'וְאָבִיו שָׁמַר אֶת־הַדָּבָר',
    ],
    english: 'And his brothers were jealous of him, but his father kept the matter in mind.',
  },
  {
    ref: 'Genesis 37:22',
    halves: [
      'וַיֹּאמֶר אֲלֵהֶם רְאוּבֵן אַל־תִּשְׁפְּכוּ־דָם הַשְׁלִיכוּ אֹתוֹ אֶל־הַבּוֹר הַזֶּה אֲשֶׁר בַּמִּדְבָּר וְיָד אַל־תִּשְׁלְחוּ־בוֹ',
      'לְמַעַן הַצִּיל אֹתוֹ מִיָּדָם לַהֲשִׁיבוֹ אֶל־אָבִיו',
    ],
    english: 'And Reuben said to them, “Don’t shed blood. Throw him into this pit in the wilderness, but don’t lay a hand on him,” so that he could rescue him from their hand and bring him back to his father.',
  },
  {
    ref: 'Genesis 41:29',
    halves: [
      'הִנֵּה שֶׁבַע שָׁנִים בָּאוֹת',
      'שָׂבָע גָּדוֹל בְּכָל־אֶרֶץ מִצְרָיִם',
    ],
    english: 'Look, seven years are coming of great plenty in all the land of Egypt.',
  },
  {
    ref: 'Exodus 4:22',
    halves: [
      'וְאָמַרְתָּ אֶל־פַּרְעֹה',
      'כֹּה אָמַר יְהוָה בְּנִי בְכֹרִי יִשְׂרָאֵל',
    ],
    english: 'And you will say to Pharaoh, “This is what the LORD says: Israel is my son, my firstborn.”',
  },
  {
    ref: 'Exodus 11:6',
    halves: [
      'וְהָיְתָה צְעָקָה גְדֹלָה בְּכָל־אֶרֶץ מִצְרָיִם',
      'אֲשֶׁר כָּמֹהוּ לֹא נִהְיָתָה וְכָמֹהוּ לֹא תֹסִף',
    ],
    english: 'And there will be a great outcry in all the land of Egypt, one like which there has never been, and like which there will never be again.',
  },
  {
    ref: 'Exodus 12:11',
    halves: [
      'וְכָכָה תֹּאכְלוּ אֹתוֹ מָתְנֵיכֶם חֲגֻרִים נַעֲלֵיכֶם בְּרַגְלֵיכֶם וּמַקֶּלְכֶם בְּיֶדְכֶם',
      'וַאֲכַלְתֶּם אֹתוֹ בְּחִפָּזוֹן פֶּסַח הוּא לַיהוָה',
    ],
    english: 'And this is how you will eat it: your belts fastened, your sandals on your feet and your staff in your hand. And you will eat it in a hurry. It is the LORD’s Passover.',
  },
  {
    ref: 'Exodus 20:8',
    halves: [
      'זָכוֹר אֶת־יוֹם הַשַּׁבָּת לְקַדְּשׁוֹ',
    ],
    english: 'Remember the Sabbath day, to keep it holy.',
  },
  {
    ref: 'Exodus 23:14',
    halves: [
      'שָׁלֹשׁ רְגָלִים תָּחֹג לִי בַּשָּׁנָה',
    ],
    english: 'Three times you will celebrate a feast for me in the year.',
  },
  {
    ref: 'Exodus 32:31',
    halves: [
      'וַיָּשָׁב מֹשֶׁה אֶל־יְהוָה וַיֹּאמַר',
      'אָנָּא חָטָא הָעָם הַזֶּה חֲטָאָה גְדֹלָה וַיַּעֲשׂוּ לָהֶם אֱלֹהֵי זָהָב',
    ],
    english: 'And Moses went back to the LORD and said, “Oh, this people has sinned a great sin, and they made themselves gods of gold.”',
  },
  {
    ref: 'Exodus 34:6',
    halves: [
      'וַיַּעֲבֹר יְהוָה עַל־פָּנָיו וַיִּקְרָא יְהוָה יְהוָה אֵל רַחוּם וְחַנּוּן',
      'אֶרֶךְ אַפַּיִם וְרַב־חֶסֶד וֶאֱמֶת',
    ],
    english: 'And the LORD passed before him and called out, “The LORD, the LORD, a God compassionate and gracious, slow to anger, and full of loyal love and faithfulness.”',
  },
  {
    ref: 'Exodus 34:7',
    halves: [
      'נֹצֵר חֶסֶד לָאֲלָפִים נֹשֵׂא עָוֺן וָפֶשַׁע וְחַטָּאָה',
      'וְנַקֵּה לֹא יְנַקֶּה פֹּקֵד עֲוֺן אָבוֹת עַל־בָּנִים וְעַל־בְּנֵי בָנִים עַל־שִׁלֵּשִׁים וְעַל־רִבֵּעִים',
    ],
    english: 'Keeping loyal love for thousands, forgiving iniquity and transgression and sin. But he won’t leave the guilty unpunished, bringing the iniquity of parents on children and on children’s children, to the third and to the fourth generation.',
  },
  {
    ref: 'Exodus 34:28',
    halves: [
      'וַיְהִי־שָׁם עִם־יְהוָה אַרְבָּעִים יוֹם וְאַרְבָּעִים לַיְלָה לֶחֶם לֹא אָכַל וּמַיִם לֹא שָׁתָה',
      'וַיִּכְתֹּב עַל־הַלֻּחֹת אֵת דִּבְרֵי הַבְּרִית עֲשֶׂרֶת הַדְּבָרִים',
    ],
    english: 'And he was there with the LORD forty days and forty nights. He ate no bread and drank no water. And he wrote on the tablets the words of the covenant, the ten words.',
  },
  {
    ref: 'Exodus 40:34',
    halves: [
      'וַיְכַס הֶעָנָן אֶת־אֹהֶל מוֹעֵד',
      'וּכְבוֹד יְהוָה מָלֵא אֶת־הַמִּשְׁכָּן',
    ],
    english: 'And the cloud covered the tent of meeting, and the glory of the LORD filled the dwelling place.',
  },
  {
    ref: 'Numbers 6:26',
    halves: [
      'יִשָּׂא יְהוָה פָּנָיו אֵלֶיךָ וְיָשֵׂם לְךָ שָׁלוֹם',
    ],
    english: 'May the LORD lift his face to you and give you peace.',
  },
  {
    ref: 'Deuteronomy 18:13',
    halves: [
      'תָּמִים תִּהְיֶה עִם יְהוָה אֱלֹהֶיךָ',
    ],
    english: 'Be whole with the LORD your God.',
  },
  {
    ref: 'Deuteronomy 33:4',
    halves: [
      'תּוֹרָה צִוָּה־לָנוּ מֹשֶׁה',
      'מוֹרָשָׁה קְהִלַּת יַעֲקֹב',
    ],
    english: 'Moses commanded us teaching, an inheritance for the community of Jacob.',
  },
  {
    ref: '2 Kings 10:18',
    halves: [
      'וַיִּקְבֹּץ יֵהוּא אֶת־כָּל־הָעָם וַיֹּאמֶר אֲלֵהֶם אַחְאָב עָבַד אֶת־הַבַּעַל מְעָט',
      'יֵהוּא יַעַבְדֶנּוּ הַרְבֵּה',
    ],
    english: 'And Jehu gathered all the people and said to them, “Ahab served Baal a little. Jehu will serve him a lot.”',
  },
  {
    ref: 'Isaiah 6:3',
    halves: [
      'וְקָרָא זֶה אֶל־זֶה וְאָמַר קָדוֹשׁ קָדוֹשׁ קָדוֹשׁ יְהוָה צְבָאוֹת',
      'מְלֹא כָל־הָאָרֶץ כְּבוֹדוֹ',
    ],
    english: 'And one called to another and said, “Holy, holy, holy is the LORD of armies. His glory fills all the earth.”',
  },
  {
    ref: 'Isaiah 40:3',
    halves: [
      'קוֹל קוֹרֵא בַּמִּדְבָּר פַּנּוּ דֶּרֶךְ יְהוָה',
      'יַשְּׁרוּ בָּעֲרָבָה מְסִלָּה לֵאלֹהֵינוּ',
    ],
    english: 'A voice calls out: “In the wilderness, clear the way of the LORD. Make straight in the desert a road for our God.”',
  },
  {
    ref: 'Isaiah 48:20',
    halves: [
      'צְאוּ מִבָּבֶל בִּרְחוּ מִכַּשְׂדִּים בְּקוֹל רִנָּה הַגִּידוּ הַשְׁמִיעוּ זֹאת הוֹצִיאוּהָ עַד־קְצֵה הָאָרֶץ',
      'אִמְרוּ גָּאַל יְהוָה עַבְדּוֹ יַעֲקֹב',
    ],
    english: 'Go out from Babylon! Flee from the Chaldeans! With a voice of joy, tell it, make it heard, send it out to the end of the earth. Say, “The LORD has rescued his servant Jacob.”',
  },
  {
    ref: 'Psalm 6:10',
    halves: [
      'שָׁמַע יְהוָה תְּחִנָּתִי',
      'יְהוָה תְּפִלָּתִי יִקָּח',
    ],
    english: 'The LORD has heard my cry for mercy. The LORD will take my prayer.',
  },
  {
    ref: 'Psalm 18:47',
    halves: [
      'חַי־יְהוָה וּבָרוּךְ צוּרִי',
      'וְיָרוּם אֱלוֹהֵי יִשְׁעִי',
    ],
    english: 'The LORD is alive, and blessed is my rock. And may the God who saves me be lifted high.',
  },
  {
    ref: 'Psalm 24:10',
    halves: [
      'מִי הוּא זֶה מֶלֶךְ הַכָּבוֹד',
      'יְהוָה צְבָאוֹת הוּא מֶלֶךְ הַכָּבוֹד סֶלָה',
    ],
    english: 'Who is he, this king of glory? The LORD of armies, he is the king of glory. Selah.',
  },
  {
    ref: 'Psalm 51:12',
    halves: [
      'לֵב טָהוֹר בְּרָא־לִי אֱלֹהִים',
      'וְרוּחַ נָכוֹן חַדֵּשׁ בְּקִרְבִּי',
    ],
    english: 'Create a clean heart for me, God, and make a steady spirit new inside me.',
  },
  {
    ref: 'Psalm 90:2',
    halves: [
      'בְּטֶרֶם הָרִים יֻלָּדוּ וַתְּחוֹלֵל אֶרֶץ וְתֵבֵל',
      'וּמֵעוֹלָם עַד־עוֹלָם אַתָּה אֵל',
    ],
    english: 'Before the mountains were born, and you brought forth the earth and the world, from forever to forever, you are God.',
  },
  {
    ref: 'Psalm 100:3',
    halves: [
      'דְּעוּ כִּי־יְהוָה הוּא אֱלֹהִים',
      'הוּא־עָשָׂנוּ וְלוֹ אֲנַחְנוּ עַמּוֹ וְצֹאן מַרְעִיתוֹ',
    ],
    english: 'Know that the LORD, he is God. He made us, and we are his, his people and the sheep of his pasture.',
  },
  {
    ref: 'Psalm 103:4',
    halves: [
      'הַגּוֹאֵל מִשַּׁחַת חַיָּיְכִי',
      'הַמְעַטְּרֵכִי חֶסֶד וְרַחֲמִים',
    ],
    english: 'Who rescues your life from the pit, who crowns you with loyal love and compassion.',
  },
  {
    ref: 'Psalm 103:8',
    halves: [
      'רַחוּם וְחַנּוּן יְהוָה',
      'אֶרֶךְ אַפַּיִם וְרַב־חָסֶד',
    ],
    english: 'Compassionate and gracious is the LORD, slow to anger and full of loyal love.',
  },
  {
    ref: 'Psalm 105:8',
    halves: [
      'זָכַר לְעוֹלָם בְּרִיתוֹ',
      'דָּבָר צִוָּה לְאֶלֶף דּוֹר',
    ],
    english: 'He remembers his covenant forever, the word he commanded for a thousand generations.',
  },
  {
    ref: 'Psalm 105:26',
    halves: [
      'שָׁלַח מֹשֶׁה עַבְדּוֹ',
      'אַהֲרֹן אֲשֶׁר בָּחַר־בּוֹ',
    ],
    english: 'He sent Moses, his servant, and Aaron, whom he had chosen.',
  },
  {
    ref: 'Psalm 114:3',
    halves: [
      'הַיָּם רָאָה וַיָּנֹס',
      'הַיַּרְדֵּן יִסֹּב לְאָחוֹר',
    ],
    english: 'The sea saw and ran away. The Jordan turned back.',
  },
  {
    ref: 'Psalm 115:5',
    halves: [
      'פֶּה־לָהֶם וְלֹא יְדַבֵּרוּ',
      'עֵינַיִם לָהֶם וְלֹא יִרְאוּ',
    ],
    english: 'They have a mouth, but they don’t speak. They have eyes, but they don’t see.',
  },
  {
    ref: 'Psalm 115:16',
    halves: [
      'הַשָּׁמַיִם שָׁמַיִם לַיהוָה',
      'וְהָאָרֶץ נָתַן לִבְנֵי־אָדָם',
    ],
    english: 'The heavens are the LORD’s heavens, but the earth he gave to humankind.',
  },
  {
    ref: 'Psalm 130:7',
    halves: [
      'יַחֵל יִשְׂרָאֵל אֶל־יְהוָה',
      'כִּי־עִם־יְהוָה הַחֶסֶד וְהַרְבֵּה עִמּוֹ פְדוּת',
    ],
    english: 'Israel, hope in the LORD, because with the LORD there is loyal love, and with him there is great rescue.',
  },
  {
    ref: 'Proverbs 3:18',
    halves: [
      'עֵץ־חַיִּים הִיא לַמַּחֲזִיקִים בָּהּ',
      'וְתֹמְכֶיהָ מְאֻשָּׁר',
    ],
    english: 'She is a tree of life to those who hold on to her, and those who grasp her are happy.',
  },
  {
    ref: 'Proverbs 13:8',
    halves: [
      'כֹּפֶר נֶפֶשׁ־אִישׁ עָשְׁרוֹ',
      'וְרָשׁ לֹא־שָׁמַע גְּעָרָה',
    ],
    english: 'The ransom of a person’s life is their wealth, but a poor person hears no threat.',
  },
  {
    ref: 'Proverbs 17:17',
    halves: [
      'בְּכָל־עֵת אֹהֵב הָרֵעַ',
      'וְאָח לְצָרָה יִוָּלֵד',
    ],
    english: 'A friend loves at all times, and a brother is born for trouble.',
  },
  {
    ref: 'Song of Songs 2:4',
    halves: [
      'הֱבִיאַנִי אֶל־בֵּית הַיָּיִן וְדִגְלוֹ עָלַי אַהֲבָה',
    ],
    english: 'He brought me to the house of wine, and his banner over me is love.',
  },
  {
    ref: 'Job 7:12',
    halves: [
      'הֲיָם־אָנִי אִם־תַּנִּין',
      'כִּי־תָשִׂים עָלַי מִשְׁמָר',
    ],
    english: 'Am I the sea, or a dragon, that you set a guard over me?',
  },
];

/** A vocab verse laid out as a reading practice's verses are, without its English: for verseText, and to record it. */
export const vocabVerseText = ({ ref, halves }: VocabVerse): VerseText => ({ ref, halves: halves.map((he) => [{ he, en: [] }]) });
