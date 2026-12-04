// An English translation of each Reading Sentences passage in
// src/data/passages.ts (SENTENCES), keyed by its ref, with the Hebrew it
// translates. Shown after a right answer, but only while `he` still matches the
// passage under that ref, so a re-run of the generator that splits a verse
// differently can't put a translation under the wrong words; a test fails
// instead. Written by hand, close to the Hebrew word order where English allows.

export interface Translation {
  /** The passage it translates, as written in SENTENCES (words joined by a space or a maqaf). */
  he: string;
  en: string;
}

export const TRANSLATIONS: Record<string, Translation> = {
  'Genesis 1:1': {
    he: 'בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ',
    en: 'In the beginning God created the heavens and the earth.',
  },
  'Genesis 1:2a': {
    he: 'וְהָאָרֶץ הָיְתָה תֹהוּ וָבֹהוּ וְחֹשֶׁךְ עַל־פְּנֵי תְהוֹם',
    en: 'And the earth was formless and empty, and darkness was over the face of the deep,',
  },
  'Genesis 1:2b': {
    he: 'וְרוּחַ אֱלֹהִים מְרַחֶפֶת עַל־פְּנֵי הַמָּיִם',
    en: 'and the spirit of God was hovering over the face of the waters.',
  },
  'Genesis 1:3': {
    he: 'וַיֹּאמֶר אֱלֹהִים יְהִי אוֹר וַיְהִי־אוֹר',
    en: 'And God said, "Let there be light," and there was light.',
  },
  'Genesis 1:4': {
    he: 'וַיַּרְא אֱלֹהִים אֶת־הָאוֹר כִּי־טוֹב וַיַּבְדֵּל אֱלֹהִים בֵּין הָאוֹר וּבֵין הַחֹשֶׁךְ',
    en: 'And God saw the light, that it was good, and God separated the light from the darkness.',
  },
  'Genesis 1:5a': {
    he: 'וַיִּקְרָא אֱלֹהִים לָאוֹר יוֹם וְלַחֹשֶׁךְ קָרָא לָיְלָה',
    en: 'And God called the light "day", and the darkness he called "night".',
  },
  'Genesis 1:5b': {
    he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר יוֹם אֶחָד',
    en: 'And there was evening and there was morning, one day.',
  },
  'Genesis 1:6': {
    he: 'וַיֹּאמֶר אֱלֹהִים יְהִי רָקִיעַ בְּתוֹךְ הַמָּיִם וִיהִי מַבְדִּיל בֵּין מַיִם לָמָיִם',
    en: 'And God said, "Let there be an expanse in the middle of the waters, and let it separate waters from waters."',
  },
  'Genesis 1:7a': {
    he: 'וַיַּעַשׂ אֱלֹהִים אֶת־הָרָקִיעַ וַיַּבְדֵּל בֵּין הַמַּיִם אֲשֶׁר מִתַּחַת לָרָקִיעַ',
    en: 'And God made the expanse, and separated the waters that were below the expanse',
  },
  'Genesis 1:7b': {
    he: 'וּבֵין הַמַּיִם אֲשֶׁר מֵעַל לָרָקִיעַ וַיְהִי־כֵן',
    en: 'from the waters that were above the expanse. And it was so.',
  },
  'Genesis 1:8': {
    he: 'וַיִּקְרָא אֱלֹהִים לָרָקִיעַ שָׁמָיִם וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר יוֹם שֵׁנִי',
    en: 'And God called the expanse "heavens". And there was evening and there was morning, a second day.',
  },
  'Genesis 1:9': {
    he: 'וַיֹּאמֶר אֱלֹהִים יִקָּווּ הַמַּיִם מִתַּחַת הַשָּׁמַיִם אֶל־מָקוֹם אֶחָד וְתֵרָאֶה הַיַּבָּשָׁה וַיְהִי־כֵן',
    en: 'And God said, "Let the waters below the heavens be gathered to one place, and let the dry land appear." And it was so.',
  },
  'Genesis 1:10a': {
    he: 'וַיִּקְרָא אֱלֹהִים לַיַּבָּשָׁה אֶרֶץ וּלְמִקְוֵה הַמַּיִם קָרָא יַמִּים',
    en: 'And God called the dry land "earth", and the gathering of the waters he called "seas".',
  },
  'Genesis 1:10b': {
    he: 'וַיַּרְא אֱלֹהִים כִּי־טוֹב',
    en: 'And God saw that it was good.',
  },
  'Genesis 1:11a': {
    he: 'וַיֹּאמֶר אֱלֹהִים תַּדְשֵׁא הָאָרֶץ דֶּשֶׁא עֵשֶׂב מַזְרִיעַ זֶרַע',
    en: 'And God said, "Let the earth sprout vegetation: plants yielding seed,',
  },
  'Genesis 1:11b': {
    he: 'עֵץ פְּרִי עֹשֶׂה פְּרִי לְמִינוֹ אֲשֶׁר זַרְעוֹ־בוֹ עַל־הָאָרֶץ וַיְהִי־כֵן',
    en: 'fruit trees making fruit after their kind, with their seed in it, upon the earth." And it was so.',
  },
  'Genesis 1:12a': {
    he: 'וַתּוֹצֵא הָאָרֶץ דֶּשֶׁא עֵשֶׂב מַזְרִיעַ זֶרַע לְמִינֵהוּ',
    en: 'And the earth brought out vegetation: plants yielding seed after their kind,',
  },
  'Genesis 1:12b': {
    he: 'וְעֵץ עֹשֶׂה־פְּרִי אֲשֶׁר זַרְעוֹ־בוֹ לְמִינֵהוּ וַיַּרְא אֱלֹהִים כִּי־טוֹב',
    en: 'and trees making fruit, with their seed in it, after their kind. And God saw that it was good.',
  },
  'Genesis 1:13': {
    he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר יוֹם שְׁלִישִׁי',
    en: 'And there was evening and there was morning, a third day.',
  },
  'Genesis 1:14a': {
    he: 'וַיֹּאמֶר אֱלֹהִים יְהִי מְאֹרֹת בִּרְקִיעַ הַשָּׁמַיִם לְהַבְדִּיל בֵּין הַיּוֹם',
    en: 'And God said, "Let there be lights in the expanse of the heavens to separate the day',
  },
  'Genesis 1:14b': {
    he: 'וּבֵין הַלָּיְלָה וְהָיוּ לְאֹתֹת וּלְמוֹעֲדִים וּלְיָמִים וְשָׁנִים',
    en: 'from the night, and let them be for signs and for seasons, and for days and years,',
  },
  'Genesis 1:15': {
    he: 'וְהָיוּ לִמְאוֹרֹת בִּרְקִיעַ הַשָּׁמַיִם לְהָאִיר עַל־הָאָרֶץ וַיְהִי־כֵן',
    en: 'and let them be for lights in the expanse of the heavens, to give light upon the earth." And it was so.',
  },
  'Genesis 1:16a': {
    he: 'וַיַּעַשׂ אֱלֹהִים אֶת־שְׁנֵי הַמְּאֹרֹת הַגְּדֹלִים',
    en: 'And God made the two great lights,',
  },
  'Genesis 1:16b': {
    he: 'אֶת־הַמָּאוֹר הַגָּדֹל לְמֶמְשֶׁלֶת הַיּוֹם וְאֶת־הַמָּאוֹר הַקָּטֹן לְמֶמְשֶׁלֶת הַלַּיְלָה וְאֵת הַכּוֹכָבִים',
    en: 'the greater light to rule the day and the lesser light to rule the night, and the stars.',
  },
  'Genesis 1:17': {
    he: 'וַיִּתֵּן אֹתָם אֱלֹהִים בִּרְקִיעַ הַשָּׁמָיִם לְהָאִיר עַל־הָאָרֶץ',
    en: 'And God set them in the expanse of the heavens to give light upon the earth,',
  },
  'Genesis 1:18a': {
    he: 'וְלִמְשֹׁל בַּיּוֹם וּבַלַּיְלָה וּלֲהַבְדִּיל בֵּין הָאוֹר וּבֵין הַחֹשֶׁךְ',
    en: 'and to rule over the day and over the night, and to separate the light from the darkness.',
  },
  'Genesis 1:19': {
    he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר יוֹם רְבִיעִי',
    en: 'And there was evening and there was morning, a fourth day.',
  },
  'Genesis 1:20a': {
    he: 'וַיֹּאמֶר אֱלֹהִים יִשְׁרְצוּ הַמַּיִם שֶׁרֶץ נֶפֶשׁ חַיָּה',
    en: 'And God said, "Let the waters swarm with swarms of living creatures,',
  },
  'Genesis 1:20b': {
    he: 'וְעוֹף יְעוֹפֵף עַל־הָאָרֶץ עַל־פְּנֵי רְקִיעַ הַשָּׁמָיִם',
    en: 'and let birds fly above the earth, across the face of the expanse of the heavens."',
  },
  'Genesis 1:21a': {
    he: 'וַיִּבְרָא אֱלֹהִים אֶת־הַתַּנִּינִם הַגְּדֹלִים',
    en: 'And God created the great sea creatures',
  },
  'Genesis 1:21b': {
    he: 'וְאֵת כָּל־נֶפֶשׁ הַחַיָּה הָרֹמֶשֶׂת אֲשֶׁר שָׁרְצוּ הַמַּיִם לְמִינֵהֶם וְאֵת כָּל־עוֹף כָּנָף',
    en: 'and every living creature that moves, which the waters swarmed with, after their kind, and every winged bird',
  },
  'Genesis 1:21c': {
    he: 'לְמִינֵהוּ וַיַּרְא אֱלֹהִים כִּי־טוֹב',
    en: 'after its kind. And God saw that it was good.',
  },
  'Genesis 1:22a': {
    he: 'וַיְבָרֶךְ אֹתָם אֱלֹהִים לֵאמֹר',
    en: 'And God blessed them, saying,',
  },
  'Genesis 1:22b': {
    he: 'פְּרוּ וּרְבוּ וּמִלְאוּ אֶת־הַמַּיִם בַּיַּמִּים וְהָעוֹף יִרֶב בָּאָרֶץ',
    en: '"Be fruitful and multiply and fill the waters in the seas, and let the birds multiply on the earth."',
  },
  'Genesis 1:23': {
    he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר יוֹם חֲמִישִׁי',
    en: 'And there was evening and there was morning, a fifth day.',
  },
  'Genesis 1:24': {
    he: 'וַיֹּאמֶר אֱלֹהִים תּוֹצֵא הָאָרֶץ נֶפֶשׁ חַיָּה לְמִינָהּ בְּהֵמָה וָרֶמֶשׂ וְחַיְתוֹ־אֶרֶץ לְמִינָהּ וַיְהִי־כֵן',
    en: 'And God said, "Let the earth bring out living creatures after their kind: livestock and creeping things and beasts of the earth after their kind." And it was so.',
  },
  'Genesis 1:25a': {
    he: 'וַיַּעַשׂ אֱלֹהִים אֶת־חַיַּת הָאָרֶץ לְמִינָהּ וְאֶת־הַבְּהֵמָה לְמִינָהּ',
    en: 'And God made the beasts of the earth after their kind, and the livestock after their kind,',
  },
  'Genesis 1:25b': {
    he: 'וְאֵת כָּל־רֶמֶשׂ הָאֲדָמָה לְמִינֵהוּ וַיַּרְא אֱלֹהִים כִּי־טוֹב',
    en: 'and every creeping thing of the ground after its kind. And God saw that it was good.',
  },
  'Genesis 1:26a': {
    he: 'וַיֹּאמֶר אֱלֹהִים נַעֲשֶׂה אָדָם בְּצַלְמֵנוּ כִּדְמוּתֵנוּ',
    en: 'And God said, "Let us make humankind in our image, after our likeness,',
  },
  'Genesis 1:26b': {
    he: 'וְיִרְדּוּ בִדְגַת הַיָּם וּבְעוֹף הַשָּׁמַיִם וּבַבְּהֵמָה וּבְכָל־הָאָרֶץ וּבְכָל־הָרֶמֶשׂ הָרֹמֵשׂ עַל־הָאָרֶץ',
    en: 'and let them rule over the fish of the sea and over the birds of the heavens, and over the livestock and over all the earth, and over every creeping thing that creeps upon the earth."',
  },
  'Genesis 1:27a': {
    he: 'וַיִּבְרָא אֱלֹהִים אֶת־הָאָדָם בְּצַלְמוֹ בְּצֶלֶם אֱלֹהִים בָּרָא אֹתוֹ',
    en: 'And God created humankind in his image, in the image of God he created him;',
  },
  'Genesis 1:27b': {
    he: 'זָכָר וּנְקֵבָה בָּרָא אֹתָם',
    en: 'male and female he created them.',
  },
  'Genesis 1:28a': {
    he: 'וַיְבָרֶךְ אֹתָם אֱלֹהִים וַיֹּאמֶר לָהֶם אֱלֹהִים פְּרוּ וּרְבוּ וּמִלְאוּ אֶת־הָאָרֶץ',
    en: 'And God blessed them, and God said to them, "Be fruitful and multiply, and fill the earth',
  },
  'Genesis 1:28b': {
    he: 'וְכִבְשֻׁהָ וּרְדוּ בִּדְגַת הַיָּם וּבְעוֹף הַשָּׁמַיִם וּבְכָל־חַיָּה הָרֹמֶשֶׂת עַל־הָאָרֶץ',
    en: 'and subdue it, and rule over the fish of the sea and over the birds of the heavens, and over every living thing that moves upon the earth."',
  },
  'Genesis 1:29a': {
    he: 'וַיֹּאמֶר אֱלֹהִים הִנֵּה נָתַתִּי לָכֶם אֶת־כָּל־עֵשֶׂב זֹרֵעַ זֶרַע אֲשֶׁר',
    en: 'And God said, "Look, I have given you every plant yielding seed that is',
  },
  'Genesis 1:29b': {
    he: 'עַל־פְּנֵי כָל־הָאָרֶץ וְאֶת־כָּל־הָעֵץ אֲשֶׁר־בּוֹ פְרִי־עֵץ זֹרֵעַ זָרַע',
    en: 'upon the face of all the earth, and every tree that has in it the fruit of a tree yielding seed:',
  },
  'Genesis 1:29c': {
    he: 'לָכֶם יִהְיֶה לְאָכְלָה',
    en: 'it shall be food for you.',
  },
  'Genesis 1:30a': {
    he: 'וּלְכָל־חַיַּת הָאָרֶץ וּלְכָל־עוֹף הַשָּׁמַיִם וּלְכֹל רוֹמֵשׂ עַל־הָאָרֶץ אֲשֶׁר־בּוֹ',
    en: 'And to every beast of the earth and to every bird of the heavens, and to everything that creeps upon the earth, that has in it',
  },
  'Genesis 1:30b': {
    he: 'נֶפֶשׁ חַיָּה אֶת־כָּל־יֶרֶק עֵשֶׂב לְאָכְלָה וַיְהִי־כֵן',
    en: 'the breath of life, every green plant is for food." And it was so.',
  },
  'Genesis 1:31a': {
    he: 'וַיַּרְא אֱלֹהִים אֶת־כָּל־אֲשֶׁר עָשָׂה וְהִנֵּה־טוֹב מְאֹד',
    en: 'And God saw everything that he had made, and look, it was very good.',
  },
  'Genesis 1:31b': {
    he: 'וַיְהִי־עֶרֶב וַיְהִי־בֹקֶר יוֹם הַשִּׁשִּׁי',
    en: 'And there was evening and there was morning, the sixth day.',
  },

  'Psalm 2:1': {
    he: 'לָמָּה רָגְשׁוּ גוֹיִם וּלְאֻמִּים יֶהְגּוּ־רִיק',
    en: 'Why do the nations rage, and the peoples plot in vain?',
  },
  'Psalm 2:2a': {
    he: 'יִתְיַצְּבוּ מַלְכֵי־אֶרֶץ וְרוֹזְנִים נוֹסְדוּ־יָחַד',
    en: 'The kings of the earth take their stand, and the rulers conspire together',
  },
  'Psalm 2:3': {
    he: 'נְנַתְּקָה אֶת־מוֹסְרוֹתֵימוֹ וְנַשְׁלִיכָה מִמֶּנּוּ עֲבֹתֵימוֹ',
    en: '"Let\'s tear off their chains, and throw off their ropes from us."',
  },
  'Psalm 2:4': {
    he: 'יוֹשֵׁב בַּשָּׁמַיִם יִשְׂחָק אֲדֹנָי יִלְעַג־לָמוֹ',
    en: 'The one enthroned in the heavens laughs; the Lord mocks them.',
  },
  'Psalm 2:5': {
    he: 'אָז יְדַבֵּר אֵלֵימוֹ בְאַפּוֹ וּבַחֲרוֹנוֹ יְבַהֲלֵמוֹ',
    en: 'Then he speaks to them in his anger, and in his fury he terrifies them:',
  },
  'Psalm 2:6': {
    he: 'וַאֲנִי נָסַכְתִּי מַלְכִּי עַל־צִיּוֹן הַר־קָדְשִׁי',
    en: '"I have installed my king on Zion, my holy mountain."',
  },
  'Psalm 2:7c': {
    he: 'אָמַר אֵלַי בְּנִי אַתָּה אֲנִי הַיּוֹם יְלִדְתִּיךָ',
    en: 'He said to me, "You are my son; today I have fathered you.',
  },
  'Psalm 2:8': {
    he: 'שְׁאַל מִמֶּנִּי וְאֶתְּנָה גוֹיִם נַחֲלָתֶךָ וַאֲחֻזָּתְךָ אַפְסֵי־אָרֶץ',
    en: 'Ask of me, and I will give the nations as your inheritance, and the ends of the earth as your possession.',
  },
  'Psalm 2:9': {
    he: 'תְּרֹעֵם בְּשֵׁבֶט בַּרְזֶל כִּכְלִי יוֹצֵר תְּנַפְּצֵם',
    en: 'You will break them with a rod of iron; like a potter\'s vessel you will shatter them."',
  },
  'Psalm 2:10': {
    he: 'וְעַתָּה מְלָכִים הַשְׂכִּילוּ הִוָּסְרוּ שֹׁפְטֵי אָרֶץ',
    en: 'And now, kings, be wise; be warned, judges of the earth.',
  },
  'Psalm 2:12a': {
    he: 'נַשְּׁקוּ־בַר פֶּן־יֶאֱנַף וְתֹאבְדוּ דֶרֶךְ כִּי־יִבְעַר כִּמְעַט אַפּוֹ',
    en: 'Kiss the son, or he will be angry and you will perish on the way, for his anger flares up quickly.',
  },
  'Psalm 2:12b': {
    he: 'אַשְׁרֵי כָּל־חוֹסֵי בוֹ',
    en: 'Blessed are all who take refuge in him.',
  },
};
