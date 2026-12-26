import type { WordBankEntry } from '../engine/types';

// Every distinct word in Genesis 1 and Psalms 1 and 2, with its vowel marks,
// for Sight Reading Vowels. Most frequent first, then shortest first.
//
// Source: the Westminster Leningrad Codex as published by the Open Scriptures
// Hebrew Bible (the `morphhb` npm package, wlc/Gen.xml and wlc/Ps.xml), Gen
// 1:1–31, Ps 1:1–6 and Ps 2:1–12, taken the same way as genesis1.ts: each word
// as written, prefixes and suffixes included, and words joined by a maqaf (־)
// counted separately. Cantillation marks and meteg are taken off; every vowel
// mark, dagesh and shin or sin dot is kept. What the practice shows is worked
// out from this (see src/engine/pointedWords.ts): it hides a silent Sheva, a
// dagesh that only doubles a letter or doesn't change its sound (ג ד ת), and a
// mappiq. A word that would then look the same as another (דֶּרֶךְ, דֶרֶךְ) is
// listed once, with both counts (a test checks).
//
// The third item says, for each Sheva in the word in reading order, whether it
// is said (v, vocal), not said (s, silent), or not said, but said by some
// readers (e: hidden like an s, and typed `e` or left out, both right). It was
// worked out by the usual rules and then checked by hand: a Sheva under a word's
// first letter, the second of two, or under a doubled letter is vocal; one at
// the end of a word, the first of two, or after a short vowel is silent; one
// after a long vowel (Kamats, Tsere, Holam, a vowel letter) is vocal, unless
// that vowel's syllable has the stress: לָיְלָה is said láy-la, so its Sheva is
// silent. Modern Hebrew leaves out most of the ones after a long vowel (שֹׁפְטֵי
// shofete is said shofte), but the course teaches the Biblical rules, so only
// `shofete` is right. The e's come after a short vowel, but the ב ג ד כ פ ת
// right after them has no dagesh, since a vowel used to come before it (מַלְכֵי
// malkhe, וַיְבָרֶךְ vayvarekh). They're silent, as Silent Sheva teaches, but some
// readers say them (malekhe, vayevarekh), so that's right too. A test checks
// that every Sheva has one.
//
// Left out, as the practice can't read them right yet: words with a furtive
// Patah, said before its letter (רוּחַ ruaẖ, רָקִיעַ rakia); words with a
// Kamats said o, kamats katan (כָּל kol, לְאָכְלָה, קָדְשִׁי); and the divine
// name יְהוָה, read aloud as another word. That's 18 words, 39 of the 593 in
// the text.

const WORDS: [word: string, count: number, shevas: string][] = [
  ['אֱלֹהִים', 32, ''], ['וַיְהִי', 19, 's'], ['הָאָרֶץ', 16, ''], ['עַל', 15, ''], ['אֶת', 14, ''],
  ['אֲשֶׁר', 13, ''], ['כִּי', 10, ''], ['וַיֹּאמֶר', 10, ''], ['כֵן', 7, ''], ['טוֹב', 7, ''],
  ['יוֹם', 7, ''], ['וַיַּרְא', 7, 's'], ['הַמַּיִם', 7, ''], ['הַשָּׁמַיִם', 7, ''], ['לֹא', 6, ''],
  ['עֶרֶב', 6, ''], ['בֹקֶר', 6, ''], ['וְאֵת', 5, 'v'], ['בֵּין', 5, ''], ['פְּנֵי', 4, 'v'],
  ['עֵשֶׂב', 4, ''], ['אֹתָם', 4, ''], ['נֶפֶשׁ', 4, ''], ['חַיָּה', 4, ''], ['וּבֵין', 4, ''],
  ['לְמִינָהּ', 4, 'v'], ['לְמִינֵהוּ', 4, 'v'], ['בוֹ', 3, ''], ['בָּרָא', 3, ''], ['יְהִי', 3, 'v'],
  ['אֶרֶץ', 3, ''], ['זֶרַע', 3, ''], ['פְּרִי', 3, 'v'], ['וְאֶת', 3, 'v'], ['הָאוֹר', 3, ''],
  ['וַיַּעַשׂ', 3, ''], ['הַיּוֹם', 3, ''], ['וַיִּקְרָא', 3, 's'], ['רְשָׁעִים', 3, 'v'], ['אֶל', 2, ''],
  ['עֵץ', 2, ''], ['בּוֹ', 2, ''], ['אִם', 2, ''], ['אוֹר', 2, ''], ['קָרָא', 2, ''], ['אֶחָד', 2, ''],
  ['דֶּשֶׁא', 2, ''], ['עֹשֶׂה', 2, ''], ['עוֹף', 2, ''], ['פְּרוּ', 2, 'v'], ['חַיַּת', 2, ''],
  ['הַיָּם', 2, ''], ['לָכֶם', 2, ''], ['אָרֶץ', 2, ''], ['הַמָּיִם', 2, ''], ['הַחֹשֶׁךְ', 2, 's'],
  ['מִתַּחַת', 2, ''], ['זַרְעוֹ', 2, 's'], ['וְהָיוּ', 2, 'v'], ['וּרְבוּ', 2, 'v'], ['אַשְׁרֵי', 2, 's'],
  ['גוֹיִם', 2, ''], ['וַיַּבְדֵּל', 2, 's'], ['לְהָאִיר', 2, 'v'], ['הַמָּאוֹר', 2, ''],
  ['הַשָּׁמָיִם', 2, ''], ['וַיִּבְרָא', 2, 's'], ['הָרֹמֶשֶׂת', 2, ''], ['וַיְבָרֶךְ', 2, 'es'],
  ['וּמִלְאוּ', 2, 's'], ['וּבְעוֹף', 2, 'v'], ['הַגְּדֹלִים', 2, 'v'], ['לְמֶמְשֶׁלֶת', 2, 'vs'],
  ['צַדִּיקִים', 2, ''], ['דֶּרֶךְ', 2, 's'], ['אֵת', 1, ''], ['כֵּן', 1, ''], ['אָז', 1, ''], ['הַר', 1, ''], ['חֹק', 1, ''],
  ['בַר', 1, ''], ['פֶּן', 1, ''], ['תֹהוּ', 1, ''], ['מַיִם', 1, ''], ['מֵעַל', 1, ''], ['שֵׁנִי', 1, ''],
  ['וְעֵץ', 1, 'v'], ['שְׁנֵי', 1, 'v'], ['שֶׁרֶץ', 1, ''], ['כָּנָף', 1, ''], ['יִרֶב', 1, ''],
  ['רֶמֶשׂ', 1, ''], ['אָדָם', 1, ''], ['אֹתוֹ', 1, ''], ['זָכָר', 1, ''], ['לָהֶם', 1, ''],
  ['הִנֵּה', 1, ''], ['הָעֵץ', 1, ''], ['פְרִי', 1, 'v'], ['זָרַע', 1, ''], ['יֶרֶק', 1, ''],
  ['עָשָׂה', 1, ''], ['מְאֹד', 1, 'v'], ['הָלַךְ', 1, 's'], ['עָמָד', 1, ''], ['יָשָׁב', 1, ''],
  ['כְּעֵץ', 1, 'v'], ['מָיִם', 1, ''], ['יִתֵּן', 1, ''], ['וְכֹל', 1, 'v'], ['כַּמֹּץ', 1, ''],
  ['לָמָּה', 1, ''], ['רִיק', 1, ''], ['יָחַד', 1, ''], ['וְעַל', 1, 'v'],
  ['לָמוֹ', 1, ''], ['אָמַר', 1, ''], ['אֵלַי', 1, ''], ['בְּנִי', 1, 'v'], ['אַתָּה', 1, ''],
  ['אֲנִי', 1, ''], ['שְׁאַל', 1, 'v'], ['אַפּוֹ', 1, ''], ['הָיְתָה', 1, 'v'],
  ['וָבֹהוּ', 1, ''], ['וְחֹשֶׁךְ', 1, 'vs'], ['תְהוֹם', 1, 'v'], ['לָאוֹר', 1, ''], ['לָיְלָה', 1, 's'],
  ['בְּתוֹךְ', 1, 'vs'], ['וִיהִי', 1, ''], ['לָמָיִם', 1, ''], ['שָׁמָיִם', 1, ''], ['יִקָּווּ', 1, ''],
  ['מָקוֹם', 1, ''], ['יַמִּים', 1, ''], ['תַּדְשֵׁא', 1, 's'], ['מְאֹרֹת', 1, 'v'], ['לְאֹתֹת', 1, 'v'],
  ['הַגָּדֹל', 1, ''], ['הַקָּטֹן', 1, ''], ['וַיִּתֵּן', 1, ''], ['בַּיּוֹם', 1, ''], ['וְעוֹף', 1, 'v'],
  ['הַחַיָּה', 1, ''], ['שָׁרְצוּ', 1, 'v'], ['לֵאמֹר', 1, ''], ['בָּאָרֶץ', 1, ''], ['תּוֹצֵא', 1, ''],
  ['בְּהֵמָה', 1, 'v'], ['וָרֶמֶשׂ', 1, ''], ['נַעֲשֶׂה', 1, ''], ['בִדְגַת', 1, 'e'], ['הָרֶמֶשׂ', 1, ''],
  ['הָרֹמֵשׂ', 1, ''], ['הָאָדָם', 1, ''], ['בְּצֶלֶם', 1, 'v'], ['וּרְדוּ', 1, 'v'], ['בִּדְגַת', 1, 'e'],
  ['נָתַתִּי', 1, ''], ['יִהְיֶה', 1, 's'], ['וּלְכֹל', 1, 'v'], ['רוֹמֵשׂ', 1, ''], ['וְהִנֵּה', 1, 'v'],
  ['הַשִּׁשִּׁי', 1, ''], ['הָאִישׁ', 1, ''], ['בַּעֲצַת', 1, ''], ['לֵצִים', 1, ''], ['חֶפְצוֹ', 1, 's'],
  ['יֶהְגֶּה', 1, 's'], ['יוֹמָם', 1, ''], ['וְהָיָה', 1, 'v'], ['שָׁתוּל', 1, ''], ['פַּלְגֵי', 1, 'e'],
  ['פִּרְיוֹ', 1, 's'], ['בְּעִתּוֹ', 1, 'v'], ['יִבּוֹל', 1, ''], ['יַעֲשֶׂה', 1, ''], ['יָקֻמוּ', 1, ''],
  ['בַּעֲדַת', 1, ''], ['וְדֶרֶךְ', 1, 'vs'], ['תֹּאבֵד', 1, ''], ['רָגְשׁוּ', 1, 'v'], ['יֶהְגּוּ', 1, 's'],
  ['מַלְכֵי', 1, 'e'], ['מִמֶּנּוּ', 1, ''], ['יוֹשֵׁב', 1, ''], ['יִשְׂחָק', 1, 's'], ['אֲדֹנָי', 1, ''],
  ['יִלְעַג', 1, 's'], ['יְדַבֵּר', 1, 'v'], ['בְאַפּוֹ', 1, 'v'], ['וַאֲנִי', 1, ''], ['מַלְכִּי', 1, 's'],
  ['צִיּוֹן', 1, ''], ['מִמֶּנִּי', 1, ''], ['אַפְסֵי', 1, 's'], ['תְּרֹעֵם', 1, 'v'], ['בְּשֵׁבֶט', 1, 'v'],
  ['בַּרְזֶל', 1, 's'], ['כִּכְלִי', 1, 's'], ['יוֹצֵר', 1, ''], ['וְעַתָּה', 1, 'v'], ['שֹׁפְטֵי', 1, 'v'],
  ['עִבְדוּ', 1, 'e'], ['נַשְּׁקוּ', 1, 'v'], ['יֶאֱנַף', 1, ''], ['יִבְעַר', 1, 's'], ['כִּמְעַט', 1, 's'],
  ['חוֹסֵי', 1, ''], ['וְהָאָרֶץ', 1, 'v'], ['מְרַחֶפֶת', 1, 'v'], ['וְלַחֹשֶׁךְ', 1, 'vs'],
  ['מַבְדִּיל', 1, 's'], ['וְתֵרָאֶה', 1, 'v'], ['הַיַּבָּשָׁה', 1, ''], ['לַיַּבָּשָׁה', 1, ''],
  ['לְמִינוֹ', 1, 'v'], ['וַתּוֹצֵא', 1, ''], ['שְׁלִישִׁי', 1, 'v'], ['הַלָּיְלָה', 1, 's'],
  ['וְשָׁנִים', 1, 'v'], ['הַמְּאֹרֹת', 1, 'v'], ['הַלַּיְלָה', 1, 's'], ['וְלִמְשֹׁל', 1, 'vs'],
  ['רְבִיעִי', 1, 'v'], ['יִשְׁרְצוּ', 1, 'sv'], ['יְעוֹפֵף', 1, 'v'], ['בַּיַּמִּים', 1, ''],
  ['וְהָעוֹף', 1, 'v'], ['חֲמִישִׁי', 1, ''], ['וְחַיְתוֹ', 1, 've'], ['הַבְּהֵמָה', 1, 'v'],
  ['הָאֲדָמָה', 1, ''], ['וְיִרְדּוּ', 1, 'vs'], ['בְּצַלְמוֹ', 1, 'vs'], ['וּנְקֵבָה', 1, 'v'],
  ['וְכִבְשֻׁהָ', 1, 'vs'], ['וּבְדֶרֶךְ', 1, 'vs'], ['חַטָּאִים', 1, ''], ['בְּתוֹרַת', 1, 'v'],
  ['וָלָיְלָה', 1, 's'], ['וְעָלֵהוּ', 1, 'v'], ['תִּדְּפֶנּוּ', 1, 'v'], ['בַּמִּשְׁפָּט', 1, 's'],
  ['נוֹסְדוּ', 1, 'v'], ['מְשִׁיחוֹ', 1, 'v'], ['נְנַתְּקָה', 1, 'vv'], ['בַּשָּׁמַיִם', 1, ''],
  ['אֵלֵימוֹ', 1, ''], ['נָסַכְתִּי', 1, 's'], ['אֲסַפְּרָה', 1, 'v'], ['וְאֶתְּנָה', 1, 'vv'],
  ['נַחֲלָתֶךָ', 1, ''], ['תְּנַפְּצֵם', 1, 'vv'], ['מְלָכִים', 1, 'v'], ['הִוָּסְרוּ', 1, 'v'],
  ['בְּיִרְאָה', 1, 'vs'], ['וְגִילוּ', 1, 'v'], ['בִּרְעָדָה', 1, 's'], ['בְּרֵאשִׁית', 1, 'v'],
  ['וּלְמִקְוֵה', 1, 'vs'], ['לְהַבְדִּיל', 1, 'vs'], ['וּלְיָמִים', 1, 'v'], ['לִמְאוֹרֹת', 1, 's'],
  ['וּבַלַּיְלָה', 1, 's'], ['הַתַּנִּינִם', 1, ''], ['לְמִינֵהֶם', 1, 'v'], ['בְּצַלְמֵנוּ', 1, 'vs'],
  ['וּבַבְּהֵמָה', 1, 'v'], ['וּבְמוֹשַׁב', 1, 'v'], ['הָרְשָׁעִים', 1, 'v'], ['וְחַטָּאִים', 1, 'v'],
  ['וּלְאֻמִּים', 1, 'v'], ['יִתְיַצְּבוּ', 1, 'sv'], ['עֲבֹתֵימוֹ', 1, ''], ['יְבַהֲלֵמוֹ', 1, 'v'],
  ['יְלִדְתִּיךָ', 1, 'vs'], ['וַאֲחֻזָּתְךָ', 1, 'v'], ['הַשְׂכִּילוּ', 1, 's'], ['וְתֹאבְדוּ', 1, 'vv'],
  ['הַכּוֹכָבִים', 1, ''], ['וּלֲהַבְדִּיל', 1, 's'], ['כִּדְמוּתֵנוּ', 1, 's'], ['וּבְתוֹרָתוֹ', 1, 'v'],
  ['וְרוֹזְנִים', 1, 'vv'], ['וְנַשְׁלִיכָה', 1, 'vs'], ['וּבַחֲרוֹנוֹ', 1, ''], ['וּלְמוֹעֲדִים', 1, 'v'],
  ['מוֹסְרוֹתֵימוֹ', 1, 'v'],
];

/** The bank, each word with how its Shevas are said. */
export const VOWEL_WORDS: (WordBankEntry & { shevas: string })[] = WORDS.map(([word, count, shevas]) => ({ word, count, shevas }));

/** Words a lesson's demo shows (`demo:syllables?word=הָיָה`) that aren't in the text the banks are taken from. No practice asks them. */
export const DEMO_WORDS: (WordBankEntry & { shevas: string })[] = [{ word: 'הָיָה', count: 0, shevas: '', gloss: 'he was' }];

/**
 * Words that end in a Yod that closes the last syllable (עָלַי `a-lay`), as the
 * Syllables lesson teaches. The text above has only two, אֵלַי and אֲדֹנָי, so these
 * common ones from the rest of the Bible join them in the syllable practices.
 */
export const ENDING_YOD_WORDS: (WordBankEntry & { shevas: string })[] = [
  { word: 'עָלַי', count: 1, shevas: '', gloss: 'on me' },
  { word: 'אוּלַי', count: 1, shevas: '', gloss: 'perhaps' },
  { word: 'אֱלֹהַי', count: 1, shevas: '', gloss: 'my God' },
  { word: 'עֵינַי', count: 1, shevas: '', gloss: 'my eyes' },
  { word: 'דְּבָרַי', count: 1, shevas: 'v', gloss: 'my words' },
  { word: 'סִינַי', count: 1, shevas: '', gloss: 'Sinai' },
];
