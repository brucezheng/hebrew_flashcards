import { findCopy } from '../copy/content';
import type { NounEntry } from '../engine/types';

// High-frequency Biblical Hebrew nouns. One entry per card. Their notes are in
// src/content/notes/nouns.md.
const NOUNS: NounEntry[] = [
  {
    lemma: 'אֱלֹהִים',
    gloss: 'God, gods',
    translit: 'elohim',
    gender: 'm',
  },
  { lemma: 'אָב', gloss: 'father', translit: 'av', gender: 'm', plural: 'אָבוֹת' },
  { lemma: 'אֶבֶן', gloss: 'stone', translit: 'even', gender: 'f', plural: 'אֲבָנִים' },
  { lemma: 'אָדוֹן', gloss: 'lord, master', translit: 'adon', gender: 'm', plural: 'אֲדֹנִים' },
  { lemma: 'אָדָם', gloss: 'man, humankind; Adam', translit: 'adam', gender: 'm' },
  { lemma: 'אָח', gloss: 'brother', translit: 'aẖ', gender: 'm', plural: 'אַחִים' },
  { lemma: 'אִישׁ', gloss: 'man, husband', translit: 'ish', gender: 'm', plural: 'אֲנָשִׁים' },
  { lemma: 'אִשָּׁה', gloss: 'woman, wife', translit: 'ishah', gender: 'f', plural: 'נָשִׁים' },
  { lemma: 'אֶרֶץ', gloss: 'land, earth', translit: 'erets', gender: 'f', plural: 'אֲרָצוֹת' },
  { lemma: 'בַּיִת', gloss: 'house, household', translit: 'bayit', gender: 'm', plural: 'בָּתִּים' },
  { lemma: 'בֵּן', gloss: 'son', translit: 'ben', gender: 'm', plural: 'בָּנִים' },
  { lemma: 'בְּרִית', gloss: 'covenant', translit: 'berit', gender: 'f' },
  { lemma: 'בַּת', gloss: 'daughter', translit: 'bat', gender: 'f', plural: 'בָּנוֹת' },
  { lemma: 'גּוֹי', gloss: 'nation, people', translit: 'goy', gender: 'm', plural: 'גּוֹיִם' },
  { lemma: 'דָּבָר', gloss: 'word, thing, matter', translit: 'davar', gender: 'm', plural: 'דְּבָרִים' },
  { lemma: 'דֶּרֶךְ', gloss: 'way, road', translit: 'derekh', gender: 'm/f', plural: 'דְּרָכִים' },
  { lemma: 'הַר', gloss: 'mountain, hill country', translit: 'har', gender: 'm', plural: 'הָרִים' },
  { lemma: 'חֶרֶב', gloss: 'sword', translit: 'ẖerev', gender: 'f', plural: 'חֲרָבוֹת' },
  { lemma: 'יָד', gloss: 'hand; power', translit: 'yad', gender: 'f', plural: 'יָדַיִם', pluralLabel: 'Dual' },
  { lemma: 'יוֹם', gloss: 'day', translit: 'yom', gender: 'm', plural: 'יָמִים' },
  { lemma: 'כֹּהֵן', gloss: 'priest', translit: 'kohen', gender: 'm', plural: 'כֹּהֲנִים' },
  { lemma: 'לֵב', gloss: 'heart, mind', translit: 'lev', gender: 'm', plural: 'לִבּוֹת' },
  { lemma: 'מַיִם', gloss: 'water', translit: 'mayim', gender: 'm' },
  { lemma: 'מֶלֶךְ', gloss: 'king', translit: 'melekh', gender: 'm', plural: 'מְלָכִים' },
  { lemma: 'מָקוֹם', gloss: 'place', translit: 'makom', gender: 'm', plural: 'מְקוֹמוֹת' },
  { lemma: 'מִשְׁפָּט', gloss: 'judgment, justice; custom', translit: 'mishpat', gender: 'm', plural: 'מִשְׁפָּטִים' },
  { lemma: 'נֶפֶשׁ', gloss: 'life, self, person; soul', translit: 'nefesh', gender: 'f', plural: 'נְפָשׁוֹת' },
  { lemma: 'עֶבֶד', gloss: 'servant, slave', translit: 'eved', gender: 'm', plural: 'עֲבָדִים' },
  { lemma: 'עַיִן', gloss: 'eye; spring (of water)', translit: 'ayin', gender: 'f', plural: 'עֵינַיִם', pluralLabel: 'Dual' },
  { lemma: 'עִיר', gloss: 'city, town', translit: 'ir', gender: 'f', plural: 'עָרִים' },
  { lemma: 'עַם', gloss: 'people, nation', translit: 'am', gender: 'm', plural: 'עַמִּים' },
  { lemma: 'עֵץ', gloss: 'tree; wood', translit: 'ets', gender: 'm', plural: 'עֵצִים' },
  { lemma: 'פָּנִים', gloss: 'face', translit: 'panim', gender: 'm' },
  { lemma: 'קוֹל', gloss: 'voice, sound', translit: 'kol', gender: 'm', plural: 'קֹלוֹת' },
  { lemma: 'רֹאשׁ', gloss: 'head; top, chief', translit: 'rosh', gender: 'm', plural: 'רָאשִׁים' },
  { lemma: 'רֶגֶל', gloss: 'foot', translit: 'regel', gender: 'f', plural: 'רַגְלַיִם', pluralLabel: 'Dual' },
  { lemma: 'רוּחַ', gloss: 'wind, breath, spirit', translit: 'ruaẖ', gender: 'm/f', plural: 'רוּחוֹת' },
  { lemma: 'שֵׁם', gloss: 'name', translit: 'shem', gender: 'm', plural: 'שֵׁמוֹת' },
  { lemma: 'שָׁמַיִם', gloss: 'heaven(s), sky', translit: 'shamayim', gender: 'm' },
  { lemma: 'שָׁנָה', gloss: 'year', translit: 'shanah', gender: 'f', plural: 'שָׁנִים' },
];

export const nouns: NounEntry[] = NOUNS.map((n) => ({ ...n, note: findCopy('notes/nouns.md', n.lemma) }));
