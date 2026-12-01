import type { LetterEntry, VowelEntry } from '../engine/types';

// The alphabet: one card per letter shape and one per vowel sign.
// New cards are introduced in list order, so each list is in teaching order.

const BEGADKEFAT = 'Begadkefat letter (בגדכפת)';

export const letters: LetterEntry[] = [
  { letter: 'א', name: 'Alef', hebrewName: 'אָלֶף', nameTranslit: 'alef', translit: "'", sound: 'silent', note: 'Guttural. Silent: it carries a vowel, as in אָב av "father". At most a catch in the throat.' },
  { letter: 'בּ', name: 'Bet', hebrewName: 'בֵּית', nameTranslit: 'bet', translit: 'b', sound: 'b as in "boy"', note: `${BEGADKEFAT}: the dot (dagesh lene) marks the hard sound. Without it, ב is v. Compare כ: ב has a square corner and a short tail at the bottom right.` },
  { letter: 'ב', name: 'Bet', hebrewName: 'בֵית', nameTranslit: 'vet', translit: 'v', sound: 'v as in "vine"', note: `${BEGADKEFAT} without dagesh lene: the soft sound. With the dot, בּ is b. Compare כ: ב has a square corner and a short tail at the bottom right.` },
  { letter: 'גּ', name: 'Gimel', hebrewName: 'גִּימֶל', nameTranslit: 'gimel', translit: 'g', sound: 'g as in "go"', note: `${BEGADKEFAT} with dagesh lene. גּ and ג sound the same today, and both are transliterated g.` },
  { letter: 'ג', name: 'Gimel', hebrewName: 'גִימֶל', nameTranslit: 'gimel', translit: 'g', sound: 'g as in "go"', note: `${BEGADKEFAT} without dagesh lene. Said and transliterated like גּ: g.` },
  { letter: 'דּ', name: 'Dalet', hebrewName: 'דָּלֶת', nameTranslit: 'dalet', translit: 'd', sound: 'd as in "do"', note: `${BEGADKEFAT} with dagesh lene. דּ and ד sound the same today, and both are transliterated d. Compare ר, which is rounded at the top right.` },
  { letter: 'ד', name: 'Dalet', hebrewName: 'דָלֶת', nameTranslit: 'dalet', translit: 'd', sound: 'd as in "do"', note: `${BEGADKEFAT} without dagesh lene. Said and transliterated like דּ: d. Compare ר, which is rounded at the top right.` },
  { letter: 'ה', name: 'He', hebrewName: 'הֵא', nameTranslit: 'he', translit: 'h', sound: 'h as in "hat"', note: 'Guttural. At the end of a word it is usually silent, a vowel letter: שָׁנָה shana. Compare ח, whose left leg joins the top.' },
  { letter: 'ו', name: 'Vav', hebrewName: 'וָו', nameTranslit: 'vav', translit: 'v', sound: 'v as in "vine" (originally w)', note: 'Also a vowel letter: וֹ is o and וּ is u. Compare ז (crossbar on top) and ן (reaches below the line).' },
  { letter: 'ז', name: 'Zayin', hebrewName: 'זַיִן', nameTranslit: 'zayin', translit: 'z', sound: 'z as in "zoo"', note: 'Compare ו: ז has a crossbar on top.' },
  { letter: 'ח', name: 'Het', hebrewName: 'חֵית', nameTranslit: 'ẖet', translit: 'ẖ', sound: 'ch as in Scottish "loch"', note: 'Guttural. Compare ה, which has a gap at the top left.' },
  { letter: 'ט', name: 'Tet', hebrewName: 'טֵית', nameTranslit: 'tet', translit: 't', sound: 't as in "top"', note: 'Originally an emphatic t; said like ת today.' },
  { letter: 'י', name: 'Yod', hebrewName: 'יוֹד', nameTranslit: 'yod', translit: 'y', sound: 'y as in "yes"', note: 'The smallest letter; it hangs from the top of the line. Also a vowel letter: ִי is i and ֵי is e.' },
  { letter: 'כּ', name: 'Kaf', hebrewName: 'כַּף', nameTranslit: 'kaf', translit: 'k', sound: 'k as in "king"', note: `${BEGADKEFAT}: the dagesh lene marks the hard sound. Without it, כ is ch. Compare ב, which has a square corner.` },
  { letter: 'כ', name: 'Kaf', hebrewName: 'כַף', nameTranslit: 'khaf', translit: 'kh', sound: 'ch as in Scottish "loch"', note: `${BEGADKEFAT} without dagesh lene: the soft sound. At the end of a word it is written ך. Compare ב, which has a square corner.` },
  { letter: 'ך', name: 'Final Kaf', hebrewName: 'כַף סוֹפִית', nameTranslit: 'khaf sofit', translit: 'kh', sound: 'ch as in Scottish "loch"', note: 'The form of כ at the end of a word, as in מֶלֶךְ melekh "king". It reaches below the line and usually carries a shewa (ךְ) or qamets (ךָ).' },
  { letter: 'ל', name: 'Lamed', hebrewName: 'לָמֶד', nameTranslit: 'lamed', translit: 'l', sound: 'l as in "let"', note: 'The only letter that rises above the line.' },
  { letter: 'מ', name: 'Mem', hebrewName: 'מֵם', nameTranslit: 'mem', translit: 'm', sound: 'm as in "me"', note: 'At the end of a word it is written ם.' },
  { letter: 'ם', name: 'Final Mem', hebrewName: 'מֵם סוֹפִית', nameTranslit: 'mem sofit', translit: 'm', sound: 'm as in "me"', note: 'The form of מ at the end of a word, as in אָדָם adam. Compare ס, which is rounded at the bottom.' },
  { letter: 'נ', name: 'Nun', hebrewName: 'נוּן', nameTranslit: 'nun', translit: 'n', sound: 'n as in "no"', note: 'At the end of a word it is written ן.' },
  { letter: 'ן', name: 'Final Nun', hebrewName: 'נוּן סוֹפִית', nameTranslit: 'nun sofit', translit: 'n', sound: 'n as in "no"', note: 'The form of נ at the end of a word, as in בֵּן ben "son". Compare ו: ן reaches below the line.' },
  { letter: 'ס', name: 'Samekh', hebrewName: 'סָמֶךְ', nameTranslit: 'samekh', translit: 's', sound: 's as in "sit"', note: 'Same sound as שׂ. Compare ם, which is square at the bottom.' },
  { letter: 'ע', name: 'Ayin', hebrewName: 'עַיִן', nameTranslit: 'ayin', translit: "'", sound: 'silent', note: 'Guttural. Originally a sound from deep in the throat; usually silent today. Like א, it carries a vowel: עִיר ir "city".' },
  { letter: 'פּ', name: 'Pe', hebrewName: 'פֵּא', nameTranslit: 'pe', translit: 'p', sound: 'p as in "pen"', note: `${BEGADKEFAT}: the dagesh lene marks the hard sound. Without it, פ is f.` },
  { letter: 'פ', name: 'Pe', hebrewName: 'פֵא', nameTranslit: 'fe', translit: 'f', sound: 'f as in "fun"', note: `${BEGADKEFAT} without dagesh lene: the soft sound. At the end of a word it is written ף.` },
  { letter: 'ף', name: 'Final Pe', hebrewName: 'פֵא סוֹפִית', nameTranslit: 'fe sofit', translit: 'f', sound: 'f as in "fun"', note: 'The form of פ at the end of a word. It reaches below the line.' },
  { letter: 'צ', name: 'Tsade', hebrewName: 'צָדֵי', nameTranslit: 'tsade', translit: 'ts', sound: 'ts as in "nets"', note: 'At the end of a word it is written ץ.' },
  { letter: 'ץ', name: 'Final Tsade', hebrewName: 'צָדֵי סוֹפִית', nameTranslit: 'tsade sofit', translit: 'ts', sound: 'ts as in "nets"', note: 'The form of צ at the end of a word, as in אֶרֶץ erets "land". It reaches below the line.' },
  { letter: 'ק', name: 'Kof', hebrewName: 'קוֹף', nameTranslit: 'kof', translit: 'k', sound: 'k as in "king"', note: 'Originally an emphatic k; said like כּ today. Its leg reaches below the line.' },
  { letter: 'ר', name: 'Resh', hebrewName: 'רֵישׁ', nameTranslit: 'resh', translit: 'r', sound: 'r as in "run"', note: 'Never takes dagesh forte, so it behaves like the gutturals. Compare ד, which has a sharp corner at the top right.' },
  { letter: 'שׂ', name: 'Sin', hebrewName: 'שִׂין', nameTranslit: 'sin', translit: 's', sound: 's as in "sit"', note: 'Dot on the left: sin. Same sound as ס.' },
  { letter: 'שׁ', name: 'Shin', hebrewName: 'שִׁין', nameTranslit: 'shin', translit: 'sh', sound: 'sh as in "shut"', note: 'Dot on the right: shin.' },
  { letter: 'תּ', name: 'Tav', hebrewName: 'תָּו', nameTranslit: 'tav', translit: 't', sound: 't as in "top"', note: `${BEGADKEFAT} with dagesh lene. תּ and ת sound the same today, and both are transliterated t.` },
  { letter: 'ת', name: 'Tav', hebrewName: 'תָו', nameTranslit: 'tav', translit: 't', sound: 't as in "top"', note: `${BEGADKEFAT} without dagesh lene. Said and transliterated like תּ: t.` },
];

/** Consonant each vowel is shown on: בּ (with dagesh), so the syllables read ba, be, bi… */
export const VOWEL_CARRIER = 'בּ';
/** Hateph vowels are shown under א, because they occur almost only under gutturals. */
const GUTTURAL = 'א';

export const vowels: VowelEntry[] = [
  // The basic signs, by class
  { sign: 'ָ', name: 'Qamets', translit: 'a', sound: 'a as in "father"', vowelClass: 'A', kind: 'long', example: { word: 'יָד', translit: 'yad', gloss: 'hand' }, note: 'The same sign is qamets hatuf, a short o, in a closed unaccented syllable: כָּל־ kol "all".' },
  { sign: 'ַ', name: 'Patah', translit: 'a', sound: 'a as in "father"', vowelClass: 'A', kind: 'short', example: { word: 'בַּת', translit: 'bat', gloss: 'daughter' }, note: 'Under a final ח, ע or הּ it can be a furtive patah, said before the letter: רוּחַ ruaẖ.' },
  { sign: 'ֵ', name: 'Tsere', translit: 'e', sound: 'e as in "they"', vowelClass: 'E', kind: 'long', example: { word: 'בֵּן', translit: 'ben', gloss: 'son' } },
  { sign: 'ֶ', name: 'Segol', translit: 'e', sound: 'e as in "bed"', vowelClass: 'E', kind: 'short', example: { word: 'מֶלֶךְ', translit: 'melekh', gloss: 'king' }, note: 'Three dots in a triangle, point down.' },
  { sign: 'ִ', name: 'Hireq', translit: 'i', sound: 'i as in "sit"', vowelClass: 'I', kind: 'short', example: { word: 'מִשְׁפָּט', translit: 'mishpat', gloss: 'judgment' }, note: 'Followed by a silent י it is long: hireq yod (ִי).' },
  { sign: 'ֹ', name: 'Holem', translit: 'o', sound: 'o as in "role"', vowelClass: 'O', kind: 'long', example: { word: 'כֹּהֵן', translit: 'kohen', gloss: 'priest' }, note: 'A dot above the top left of its consonant.' },
  { sign: 'ֻ', name: 'Qibbuts', translit: 'u', sound: 'u as in "rule"', vowelClass: 'U', kind: 'short', example: { word: 'שֻׁלְחָן', translit: 'shulẖan', gloss: 'table' }, note: 'Three slanting dots. The same sound written with a vav is shureq (וּ).' },
  { sign: 'ְ', name: 'Shewa', translit: 'e', sound: 'a quick "uh", or silent', kind: 'reduced', example: { word: 'בְּרִית', translit: 'berit', gloss: 'covenant' }, note: 'Vocal shewa starts a syllable and is transliterated e, as in בְּרִית berit. Silent shewa closes a syllable and is not transliterated: מִשְׁפָּט mishpat.' },

  // Long vowels written with a vowel letter (mater lectionis)
  { sign: 'ִי', name: 'Hireq yod', translit: 'i', sound: 'i as in "machine"', vowelClass: 'I', kind: 'vowel letter', example: { word: 'אִישׁ', translit: 'ish', gloss: 'man' }, note: 'Hireq followed by a silent י.' },
  { sign: 'ֵי', name: 'Tsere yod', translit: 'e', sound: 'e as in "they"', vowelClass: 'E', kind: 'vowel letter', example: { word: 'בֵּית', translit: 'bet', gloss: 'house of' }, note: 'Tsere followed by a silent י.' },
  { sign: 'וֹ', name: 'Holem vav', translit: 'o', sound: 'o as in "role"', vowelClass: 'O', kind: 'vowel letter', example: { word: 'יוֹם', translit: 'yom', gloss: 'day' }, note: 'A vav with a dot on top is the vowel o, not the consonant vav.' },
  { sign: 'וּ', name: 'Shureq', translit: 'u', sound: 'u as in "rule"', vowelClass: 'U', kind: 'vowel letter', example: { word: 'רוּחַ', translit: 'ruaẖ', gloss: 'wind, spirit' }, note: 'A vav with a dot in it. When the consonant before it has no vowel of its own, it is the vowel u, not vav with dagesh.' },
  { sign: 'ָה', name: 'Qamets he', translit: 'a', sound: 'a as in "father"', vowelClass: 'A', kind: 'vowel letter', example: { word: 'שָׁנָה', translit: 'shana', gloss: 'year' }, note: 'Qamets followed by a silent ה, at the end of a word.' },
  { sign: 'ֶי', name: 'Segol yod', translit: 'e', sound: 'e as in "they"', vowelClass: 'E', kind: 'vowel letter', example: { word: 'סוּסֶיךָ', translit: 'susekha', gloss: 'your horses' }, note: 'Segol followed by a silent י. Common in suffixes on plural nouns.' },

  // Hateph (reduced) vowels: shewa + a short vowel, under gutturals
  { sign: 'ֲ', carrier: GUTTURAL, name: 'Hateph patah', translit: 'a', sound: 'a as in "father", said quickly', vowelClass: 'A', kind: 'reduced', example: { word: 'אֲנִי', translit: 'ani', gloss: 'I' }, note: 'Shewa + patah. Gutturals (א ה ח ע) take a hateph vowel where other letters take vocal shewa.' },
  { sign: 'ֱ', carrier: GUTTURAL, name: 'Hateph segol', translit: 'e', sound: 'e as in "bed", said quickly', vowelClass: 'E', kind: 'reduced', example: { word: 'אֱלֹהִים', translit: 'elohim', gloss: 'God' }, note: 'Shewa + segol. Found under gutturals, most often א.' },
  { sign: 'ֳ', carrier: GUTTURAL, name: 'Hateph qamets', translit: 'o', sound: 'o as in "role", said quickly', vowelClass: 'O', kind: 'reduced', example: { word: 'חֳדָשִׁים', translit: 'ẖodashim', gloss: 'months' }, note: 'Shewa + qamets (here a short o). The rarest of the three hateph vowels.' },
];
