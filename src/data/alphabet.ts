import type { LetterEntry, VowelEntry } from '../engine/types';

// The alphabet: one card per letter shape and one per vowel sign.
// New cards are introduced in list order, so each list is in teaching order.

const BEGADKEFAT = 'Begadkefat letter (בגדכפת)';

export const letters: LetterEntry[] = [
  { letter: 'א', name: 'Alef', hebrewName: 'אָלֶף', nameTranslit: 'ʾālep̄', translit: 'ʾ', sound: 'silent', note: 'Guttural. Silent: it carries a vowel, as in אָב ʾāḇ "father". At most a catch in the throat.' },
  { letter: 'בּ', name: 'Bet', hebrewName: 'בֵּית', nameTranslit: 'bêṯ', translit: 'b', sound: 'b as in "boy"', note: `${BEGADKEFAT}: the dot (dagesh lene) marks the hard sound. Without it, ב is v. Compare כ: ב has a square corner and a short tail at the bottom right.` },
  { letter: 'ב', name: 'Bet', hebrewName: 'בֵית', nameTranslit: 'ḇêṯ', translit: 'ḇ', sound: 'v as in "vine"', note: `${BEGADKEFAT} without dagesh lene: the soft sound. With the dot, בּ is b. Compare כ: ב has a square corner and a short tail at the bottom right.` },
  { letter: 'גּ', name: 'Gimel', hebrewName: 'גִּימֶל', nameTranslit: 'gîmel', translit: 'g', sound: 'g as in "go"', note: `${BEGADKEFAT} with dagesh lene. גּ and ג sound the same today; transliteration still tells them apart (g, ḡ).` },
  { letter: 'ג', name: 'Gimel', hebrewName: 'גִימֶל', nameTranslit: 'ḡîmel', translit: 'ḡ', sound: 'g as in "go"', note: `${BEGADKEFAT} without dagesh lene. Said like גּ today; transliterated ḡ.` },
  { letter: 'דּ', name: 'Dalet', hebrewName: 'דָּלֶת', nameTranslit: 'dāleṯ', translit: 'd', sound: 'd as in "do"', note: `${BEGADKEFAT} with dagesh lene. דּ and ד sound the same today (d, ḏ). Compare ר, which is rounded at the top right.` },
  { letter: 'ד', name: 'Dalet', hebrewName: 'דָלֶת', nameTranslit: 'ḏāleṯ', translit: 'ḏ', sound: 'd as in "do"', note: `${BEGADKEFAT} without dagesh lene. Said like דּ today; transliterated ḏ. Compare ר, which is rounded at the top right.` },
  { letter: 'ה', name: 'He', hebrewName: 'הֵא', nameTranslit: 'hēʾ', translit: 'h', sound: 'h as in "hat"', note: 'Guttural. At the end of a word it is usually silent, a vowel letter: שָׁנָה šānâ. Compare ח, whose left leg joins the top.' },
  { letter: 'ו', name: 'Waw', hebrewName: 'וָו', nameTranslit: 'wāw', translit: 'w', sound: 'v as in "vine" (originally w)', note: 'Also a vowel letter: וֹ is ô and וּ is û. Compare ז (crossbar on top) and ן (reaches below the line).' },
  { letter: 'ז', name: 'Zayin', hebrewName: 'זַיִן', nameTranslit: 'zayin', translit: 'z', sound: 'z as in "zoo"', note: 'Compare ו: ז has a crossbar on top.' },
  { letter: 'ח', name: 'Het', hebrewName: 'חֵית', nameTranslit: 'ḥêṯ', translit: 'ḥ', sound: 'ch as in Scottish "loch"', note: 'Guttural. Compare ה, which has a gap at the top left.' },
  { letter: 'ט', name: 'Tet', hebrewName: 'טֵית', nameTranslit: 'ṭêṯ', translit: 'ṭ', sound: 't as in "top"', note: 'Originally an emphatic t; said like ת today.' },
  { letter: 'י', name: 'Yod', hebrewName: 'יוֹד', nameTranslit: 'yôḏ', translit: 'y', sound: 'y as in "yes"', note: 'The smallest letter; it hangs from the top of the line. Also a vowel letter: ִי is î and ֵי is ê.' },
  { letter: 'כּ', name: 'Kaf', hebrewName: 'כַּף', nameTranslit: 'kap̄', translit: 'k', sound: 'k as in "king"', note: `${BEGADKEFAT}: the dagesh lene marks the hard sound. Without it, כ is ch. Compare ב, which has a square corner.` },
  { letter: 'כ', name: 'Kaf', hebrewName: 'כַף', nameTranslit: 'ḵap̄', translit: 'ḵ', sound: 'ch as in Scottish "loch"', note: `${BEGADKEFAT} without dagesh lene: the soft sound. At the end of a word it is written ך. Compare ב, which has a square corner.` },
  { letter: 'ך', name: 'Final Kaf', hebrewName: 'כַף סוֹפִית', nameTranslit: 'ḵap̄ sôp̄îṯ', translit: 'ḵ', sound: 'ch as in Scottish "loch"', note: 'The form of כ at the end of a word, as in מֶלֶךְ meleḵ "king". It reaches below the line and usually carries a shewa (ךְ) or qamets (ךָ).' },
  { letter: 'ל', name: 'Lamed', hebrewName: 'לָמֶד', nameTranslit: 'lāmeḏ', translit: 'l', sound: 'l as in "let"', note: 'The only letter that rises above the line.' },
  { letter: 'מ', name: 'Mem', hebrewName: 'מֵם', nameTranslit: 'mēm', translit: 'm', sound: 'm as in "me"', note: 'At the end of a word it is written ם.' },
  { letter: 'ם', name: 'Final Mem', hebrewName: 'מֵם סוֹפִית', nameTranslit: 'mēm sôp̄îṯ', translit: 'm', sound: 'm as in "me"', note: 'The form of מ at the end of a word, as in אָדָם ʾāḏām. Compare ס, which is rounded at the bottom.' },
  { letter: 'נ', name: 'Nun', hebrewName: 'נוּן', nameTranslit: 'nûn', translit: 'n', sound: 'n as in "no"', note: 'At the end of a word it is written ן.' },
  { letter: 'ן', name: 'Final Nun', hebrewName: 'נוּן סוֹפִית', nameTranslit: 'nûn sôp̄îṯ', translit: 'n', sound: 'n as in "no"', note: 'The form of נ at the end of a word, as in בֵּן bēn "son". Compare ו: ן reaches below the line.' },
  { letter: 'ס', name: 'Samek', hebrewName: 'סָמֶךְ', nameTranslit: 'sāmeḵ', translit: 's', sound: 's as in "sit"', note: 'Same sound as שׂ. Compare ם, which is square at the bottom.' },
  { letter: 'ע', name: 'Ayin', hebrewName: 'עַיִן', nameTranslit: 'ʿayin', translit: 'ʿ', sound: 'silent', note: 'Guttural. Originally a sound from deep in the throat; usually silent today. Like א, it carries a vowel: עִיר ʿîr "city".' },
  { letter: 'פּ', name: 'Pe', hebrewName: 'פֵּא', nameTranslit: 'pēʾ', translit: 'p', sound: 'p as in "pen"', note: `${BEGADKEFAT}: the dagesh lene marks the hard sound. Without it, פ is f.` },
  { letter: 'פ', name: 'Pe', hebrewName: 'פֵא', nameTranslit: 'p̄ēʾ', translit: 'p̄', sound: 'f as in "fun"', note: `${BEGADKEFAT} without dagesh lene: the soft sound. At the end of a word it is written ף.` },
  { letter: 'ף', name: 'Final Pe', hebrewName: 'פֵא סוֹפִית', nameTranslit: 'p̄ēʾ sôp̄îṯ', translit: 'p̄', sound: 'f as in "fun"', note: 'The form of פ at the end of a word. It reaches below the line.' },
  { letter: 'צ', name: 'Tsade', hebrewName: 'צָדֵי', nameTranslit: 'ṣāḏê', translit: 'ṣ', sound: 'ts as in "nets"', note: 'At the end of a word it is written ץ.' },
  { letter: 'ץ', name: 'Final Tsade', hebrewName: 'צָדֵי סוֹפִית', nameTranslit: 'ṣāḏê sôp̄îṯ', translit: 'ṣ', sound: 'ts as in "nets"', note: 'The form of צ at the end of a word, as in אֶרֶץ ʾereṣ "land". It reaches below the line.' },
  { letter: 'ק', name: 'Qof', hebrewName: 'קוֹף', nameTranslit: 'qôp̄', translit: 'q', sound: 'k as in "king"', note: 'Originally an emphatic k; said like כּ today. Its leg reaches below the line.' },
  { letter: 'ר', name: 'Resh', hebrewName: 'רֵישׁ', nameTranslit: 'rêš', translit: 'r', sound: 'r as in "run"', note: 'Never takes dagesh forte, so it behaves like the gutturals. Compare ד, which has a sharp corner at the top right.' },
  { letter: 'שׂ', name: 'Sin', hebrewName: 'שִׂין', nameTranslit: 'śîn', translit: 'ś', sound: 's as in "sit"', note: 'Dot on the left: sin. Same sound as ס.' },
  { letter: 'שׁ', name: 'Shin', hebrewName: 'שִׁין', nameTranslit: 'šîn', translit: 'š', sound: 'sh as in "shut"', note: 'Dot on the right: shin.' },
  { letter: 'תּ', name: 'Tav', hebrewName: 'תָּו', nameTranslit: 'tāw', translit: 't', sound: 't as in "top"', note: `${BEGADKEFAT} with dagesh lene. תּ and ת sound the same today (t, ṯ).` },
  { letter: 'ת', name: 'Tav', hebrewName: 'תָו', nameTranslit: 'ṯāw', translit: 'ṯ', sound: 't as in "top"', note: `${BEGADKEFAT} without dagesh lene. Said like תּ today; transliterated ṯ.` },
];

/** Consonant each vowel is shown on: בּ (with dagesh), so the syllables read ba, bā, be… */
export const VOWEL_CARRIER = 'בּ';
/** Hateph vowels are shown under א, because they occur almost only under gutturals. */
const GUTTURAL = 'א';

export const vowels: VowelEntry[] = [
  // The basic signs, by class
  { sign: 'ָ', name: 'Qamets', translit: 'ā', sound: 'a as in "father"', vowelClass: 'A', kind: 'long', example: { word: 'יָד', translit: 'yāḏ', gloss: 'hand' }, note: 'The same sign is qamets hatuf, a short o, in a closed unaccented syllable: כָּל־ kol "all".' },
  { sign: 'ַ', name: 'Patah', translit: 'a', sound: 'a as in "father"', vowelClass: 'A', kind: 'short', example: { word: 'בַּת', translit: 'baṯ', gloss: 'daughter' }, note: 'Under a final ח, ע or הּ it can be a furtive patah, said before the letter: רוּחַ rûaḥ.' },
  { sign: 'ֵ', name: 'Tsere', translit: 'ē', sound: 'e as in "they"', vowelClass: 'E', kind: 'long', example: { word: 'בֵּן', translit: 'bēn', gloss: 'son' } },
  { sign: 'ֶ', name: 'Segol', translit: 'e', sound: 'e as in "bed"', vowelClass: 'E', kind: 'short', example: { word: 'מֶלֶךְ', translit: 'meleḵ', gloss: 'king' }, note: 'Three dots in a triangle, point down.' },
  { sign: 'ִ', name: 'Hireq', translit: 'i', sound: 'i as in "sit"', vowelClass: 'I', kind: 'short', example: { word: 'מִשְׁפָּט', translit: 'mišpāṭ', gloss: 'judgment' }, note: 'Followed by a silent י it is long: ִי î.' },
  { sign: 'ֹ', name: 'Holem', translit: 'ō', sound: 'o as in "role"', vowelClass: 'O', kind: 'long', example: { word: 'כֹּהֵן', translit: 'kōhēn', gloss: 'priest' }, note: 'A dot above the top left of its consonant.' },
  { sign: 'ֻ', name: 'Qibbuts', translit: 'u', sound: 'u as in "rule"', vowelClass: 'U', kind: 'short', example: { word: 'שֻׁלְחָן', translit: 'šulḥān', gloss: 'table' }, note: 'Three slanting dots. The same sound written with a waw is shureq, וּ û.' },
  { sign: 'ְ', name: 'Shewa', translit: 'ᵊ', sound: 'a quick "uh", or silent', kind: 'reduced', example: { word: 'בְּרִית', translit: 'bᵉrîṯ', gloss: 'covenant' }, note: 'Vocal shewa (ᵊ) starts a syllable, as in בְּרִית. Silent shewa closes a syllable and is not transliterated: מִשְׁפָּט mišpāṭ.' },

  // Long vowels written with a vowel letter (mater lectionis)
  { sign: 'ִי', name: 'Hireq yod', translit: 'î', sound: 'i as in "machine"', vowelClass: 'I', kind: 'vowel letter', example: { word: 'אִישׁ', translit: 'ʾîš', gloss: 'man' }, note: 'Hireq followed by a silent י.' },
  { sign: 'ֵי', name: 'Tsere yod', translit: 'ê', sound: 'e as in "they"', vowelClass: 'E', kind: 'vowel letter', example: { word: 'בֵּית', translit: 'bêṯ', gloss: 'house of' }, note: 'Tsere followed by a silent י.' },
  { sign: 'וֹ', name: 'Holem waw', translit: 'ô', sound: 'o as in "role"', vowelClass: 'O', kind: 'vowel letter', example: { word: 'יוֹם', translit: 'yôm', gloss: 'day' }, note: 'A waw with a dot on top is the vowel ô, not the consonant w.' },
  { sign: 'וּ', name: 'Shureq', translit: 'û', sound: 'u as in "rule"', vowelClass: 'U', kind: 'vowel letter', example: { word: 'רוּחַ', translit: 'rûaḥ', gloss: 'wind, spirit' }, note: 'A waw with a dot in it. When the consonant before it has no vowel of its own, it is the vowel û, not waw with dagesh.' },
  { sign: 'ָה', name: 'Qamets he', translit: 'â', sound: 'a as in "father"', vowelClass: 'A', kind: 'vowel letter', example: { word: 'שָׁנָה', translit: 'šānâ', gloss: 'year' }, note: 'Qamets followed by a silent ה, at the end of a word.' },
  { sign: 'ֶי', name: 'Segol yod', translit: 'ê', sound: 'e as in "they"', vowelClass: 'E', kind: 'vowel letter', example: { word: 'סוּסֶיךָ', translit: 'sûsêḵā', gloss: 'your horses' }, note: 'Segol followed by a silent י. Common in suffixes on plural nouns.' },

  // Hateph (reduced) vowels: shewa + a short vowel, under gutturals
  { sign: 'ֲ', carrier: GUTTURAL, name: 'Hateph patah', translit: 'ă', sound: 'a as in "father", said quickly', vowelClass: 'A', kind: 'reduced', example: { word: 'אֲנִי', translit: 'ʾănî', gloss: 'I' }, note: 'Shewa + patah. Gutturals (א ה ח ע) take a hateph vowel where other letters take vocal shewa.' },
  { sign: 'ֱ', carrier: GUTTURAL, name: 'Hateph segol', translit: 'ĕ', sound: 'e as in "bed", said quickly', vowelClass: 'E', kind: 'reduced', example: { word: 'אֱלֹהִים', translit: 'ʾĕlōhîm', gloss: 'God' }, note: 'Shewa + segol. Found under gutturals, most often א.' },
  { sign: 'ֳ', carrier: GUTTURAL, name: 'Hateph qamets', translit: 'ŏ', sound: 'o as in "role", said quickly', vowelClass: 'O', kind: 'reduced', example: { word: 'חֳדָשִׁים', translit: 'ḥŏḏāšîm', gloss: 'months' }, note: 'Shewa + qamets (here a short o). The rarest of the three hateph vowels.' },
];
