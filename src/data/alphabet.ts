import { findCopy } from '../copy/content';
import type { LetterEntry, VowelEntry } from '../engine/types';

// The alphabet: one card per letter shape and one per vowel sign. Their notes
// are in src/content/notes/letters.md and vowels.md.
// New cards are introduced in list order, so each list is in teaching order.

const LETTERS: LetterEntry[] = [
  { letter: 'א', name: 'Alef', hebrewName: 'אָלֶף', nameTranslit: 'alef', translit: "'", sound: 'silent' },
  { letter: 'בּ', name: 'Bet', hebrewName: 'בֵּית', nameTranslit: 'bet', translit: 'b', sound: 'b as in "boy"' },
  {
    letter: 'ב', name: 'Vet', hebrewName: 'בֵית', nameTranslit: 'vet', translit: 'v', sound: 'v as in "vine"',
    taught: { name: 'Bet', translit: 'b', also: ['v'], sound: 'b as in "boy" or v as in "vine"', hebrewName: 'בֵּית', nameTranslit: 'bet' },
  },
  { letter: 'גּ', name: 'Gimel', hebrewName: 'גִּימֶל', nameTranslit: 'gimel', translit: 'g', sound: 'g as in "go"' },
  { letter: 'ג', name: 'Gimel', hebrewName: 'גִימֶל', nameTranslit: 'gimel', translit: 'g', sound: 'g as in "go"' },
  { letter: 'דּ', name: 'Dalet', hebrewName: 'דָּלֶת', nameTranslit: 'dalet', translit: 'd', sound: 'd as in "do"' },
  { letter: 'ד', name: 'Dalet', hebrewName: 'דָלֶת', nameTranslit: 'dalet', translit: 'd', sound: 'd as in "do"' },
  { letter: 'ה', name: 'He', hebrewName: 'הֵא', nameTranslit: 'he', translit: 'h', sound: 'h as in "hat"' },
  { letter: 'ו', name: 'Vav', hebrewName: 'וָו', nameTranslit: 'vav', translit: 'v', sound: 'v as in "vine"' },
  { letter: 'ז', name: 'Zayin', hebrewName: 'זַיִן', nameTranslit: 'zayin', translit: 'z', sound: 'z as in "zoo"' },
  { letter: 'ח', name: 'Het', hebrewName: 'חֵית', nameTranslit: 'ẖet', translit: 'ẖ', sound: 'ch as in Scottish "loch"' },
  { letter: 'ט', name: 'Tet', hebrewName: 'טֵית', nameTranslit: 'tet', translit: 't', sound: 't as in "top"' },
  { letter: 'י', name: 'Yod', hebrewName: 'יוֹד', nameTranslit: 'yod', translit: 'y', sound: 'y as in "yes"' },
  { letter: 'כּ', name: 'Kaf', hebrewName: 'כַּף', nameTranslit: 'kaf', translit: 'k', sound: 'k as in "king"' },
  {
    letter: 'כ', name: 'Khaf', hebrewName: 'כַף', nameTranslit: 'khaf', translit: 'kh', sound: 'ch as in Scottish "loch"',
    taught: { name: 'Kaf', translit: 'k', also: ['kh'], sound: 'k as in "king" or ch as in Scottish "loch"', hebrewName: 'כַּף', nameTranslit: 'kaf' },
  },
  {
    letter: 'ך', name: 'Final Kaf', hebrewName: 'כַף סוֹפִית', nameTranslit: 'khaf sofit', translit: 'kh', sound: 'ch as in Scottish "loch"',
    taught: { hebrewName: 'כַּף סוֹפִית', nameTranslit: 'kaf sofit' },
  },
  { letter: 'ל', name: 'Lamed', hebrewName: 'לָמֶד', nameTranslit: 'lamed', translit: 'l', sound: 'l as in "let"' },
  { letter: 'מ', name: 'Mem', hebrewName: 'מֵם', nameTranslit: 'mem', translit: 'm', sound: 'm as in "me"' },
  { letter: 'ם', name: 'Final Mem', hebrewName: 'מֵם סוֹפִית', nameTranslit: 'mem sofit', translit: 'm', sound: 'm as in "me"' },
  { letter: 'נ', name: 'Nun', hebrewName: 'נוּן', nameTranslit: 'nun', translit: 'n', sound: 'n as in "no"' },
  { letter: 'ן', name: 'Final Nun', hebrewName: 'נוּן סוֹפִית', nameTranslit: 'nun sofit', translit: 'n', sound: 'n as in "no"' },
  { letter: 'ס', name: 'Samekh', hebrewName: 'סָמֶךְ', nameTranslit: 'samekh', translit: 's', sound: 's as in "sit"' },
  { letter: 'ע', name: 'Ayin', hebrewName: 'עַיִן', nameTranslit: 'ayin', translit: "'", sound: 'silent' },
  { letter: 'פּ', name: 'Pe', hebrewName: 'פֵּא', nameTranslit: 'pe', translit: 'p', sound: 'p as in "pen"' },
  {
    letter: 'פ', name: 'Fe', hebrewName: 'פֵא', nameTranslit: 'fe', translit: 'f', sound: 'f as in "fun"',
    taught: { name: 'Pe', translit: 'p', also: ['f'], sound: 'p as in "pen" or f as in "fun"', hebrewName: 'פֵּא', nameTranslit: 'pe' },
  },
  {
    letter: 'ף', name: 'Final Pe', hebrewName: 'פֵא סוֹפִית', nameTranslit: 'fe sofit', translit: 'f', sound: 'f as in "fun"',
    taught: { hebrewName: 'פֵּא סוֹפִית', nameTranslit: 'pe sofit' },
  },
  { letter: 'צ', name: 'Tsade', hebrewName: 'צָדֵי', nameTranslit: 'tsade', translit: 'ts', sound: 'ts as in "nets"' },
  { letter: 'ץ', name: 'Final Tsade', hebrewName: 'צָדֵי סוֹפִית', nameTranslit: 'tsade sofit', translit: 'ts', sound: 'ts as in "nets"' },
  { letter: 'ק', name: 'Kof', hebrewName: 'קוֹף', nameTranslit: 'kof', translit: 'k', sound: 'k as in "king"' },
  { letter: 'ר', name: 'Resh', hebrewName: 'רֵישׁ', nameTranslit: 'resh', translit: 'r', sound: 'r as in "run"' },
  { letter: 'שׂ', name: 'Sin', hebrewName: 'שִׂין', nameTranslit: 'sin', translit: 's', sound: 's as in "sit"' },
  {
    letter: 'שׁ', name: 'Shin', hebrewName: 'שִׁין', nameTranslit: 'shin', translit: 'sh', sound: 'sh as in "shut"',
    taught: { also: ['s'], sound: 'sh as in "shut" or s as in "sit"' },
  },
  { letter: 'תּ', name: 'Tav', hebrewName: 'תָּו', nameTranslit: 'tav', translit: 't', sound: 't as in "top"' },
  { letter: 'ת', name: 'Tav', hebrewName: 'תָו', nameTranslit: 'tav', translit: 't', sound: 't as in "top"' },
];

export const letters: LetterEntry[] = LETTERS.map((l) => ({ ...l, note: findCopy('notes/letters.md', l.letter) }));

/** Letter each vowel is shown on: בּ (with dagesh), so the syllables read ba, be, bi… */
export const VOWEL_CARRIER = 'בּ';
/** Hataf vowels are shown under א, because they occur almost only under gutturals. */
const GUTTURAL = 'א';

const VOWELS: VowelEntry[] = [
  // The basic signs, by class
  { sign: 'ָ', name: 'Kamats', hebrewName: 'קָמָץ', nameTranslit: 'kamats', translit: 'a', sound: 'a as in "father"', vowelClass: 'A', kind: 'long', example: { word: 'יָד', translit: 'yad', gloss: 'hand' } },
  { sign: 'ַ', name: 'Patah', hebrewName: 'פַּתַח', nameTranslit: 'pataẖ', translit: 'a', sound: 'a as in "father"', vowelClass: 'A', kind: 'short', example: { word: 'בַּת', translit: 'bat', gloss: 'daughter' } },
  { sign: 'ֵ', name: 'Tsere', hebrewName: 'צֵירֵי', nameTranslit: 'tsere', translit: 'e', sound: 'e as in "bed"', vowelClass: 'E', kind: 'long', example: { word: 'בֵּן', translit: 'ben', gloss: 'son' } },
  { sign: 'ֶ', name: 'Seggol', hebrewName: 'סֶגּוֹל', nameTranslit: 'seggol', translit: 'e', sound: 'e as in "bed"', vowelClass: 'E', kind: 'short', example: { word: 'מֶלֶךְ', translit: 'melekh', gloss: 'king' } },
  { sign: 'ִ', name: 'Hirik', hebrewName: 'חִירִיק', nameTranslit: 'ẖirik', translit: 'i', sound: 'i as in "machine"', vowelClass: 'I', kind: 'short', example: { word: 'מִשְׁפָּט', translit: 'mishpat', gloss: 'judgment' } },
  { sign: 'ֹ', name: 'Holam', hebrewName: 'חוֹלָם', nameTranslit: 'ẖolam', translit: 'o', sound: 'o as in "role"', vowelClass: 'O', kind: 'long', example: { word: 'כֹּהֵן', translit: 'kohen', gloss: 'priest' } },
  { sign: 'ֻ', name: 'Kubbuts', hebrewName: 'קֻבּוּץ', nameTranslit: 'kubbuts', translit: 'u', sound: 'u as in "rule"', vowelClass: 'U', kind: 'short', example: { word: 'שֻׁלְחָן', translit: 'shulẖan', gloss: 'table' } },
  { sign: 'ְ', name: 'Sheva', hebrewName: 'שְׁוָא', nameTranslit: 'sheva', translit: 'e', sound: 'e as in "bed", said quickly, or silent', kind: 'reduced', example: { word: 'בְּרִית', translit: 'berit', gloss: 'covenant' } },

  // Long vowels written with a vowel letter (mater lectionis)
  { sign: 'ִי', name: 'Hirik yod', translit: 'i', sound: 'i as in "machine"', vowelClass: 'I', kind: 'vowel letter', example: { word: 'אִישׁ', translit: 'ish', gloss: 'man' } },
  { sign: 'ֵי', name: 'Tsere yod', translit: 'e', sound: 'e as in "they"', vowelClass: 'E', kind: 'vowel letter', example: { word: 'בֵּית', translit: 'bet', gloss: 'house of' } },
  { sign: 'וֹ', name: 'Holam vav', translit: 'o', sound: 'o as in "role"', vowelClass: 'O', kind: 'vowel letter', example: { word: 'יוֹם', translit: 'yom', gloss: 'day' } },
  { sign: 'וּ', name: 'Shuruk', translit: 'u', sound: 'u as in "rule"', vowelClass: 'U', kind: 'vowel letter', example: { word: 'רוּחַ', translit: 'ruaẖ', gloss: 'wind, spirit' } },
  { sign: 'ָה', name: 'Kamats he', translit: 'a', sound: 'a as in "father"', vowelClass: 'A', kind: 'vowel letter', example: { word: 'שָׁנָה', translit: 'shana', gloss: 'year' } },
  { sign: 'ֶי', name: 'Seggol yod', translit: 'e', sound: 'e as in "they"', vowelClass: 'E', kind: 'vowel letter', example: { word: 'סוּסֶיךָ', translit: 'susekha', gloss: 'your horses' } },

  // Hataf (reduced) vowels: sheva + a short vowel, under gutturals
  { sign: 'ֲ', carrier: GUTTURAL, name: 'Hataf patah', hebrewName: 'חֲטַף פַּתַח', nameTranslit: 'ẖataf pataẖ', translit: 'a', sound: 'a as in "father", said quickly', vowelClass: 'A', kind: 'reduced', example: { word: 'אֲנִי', translit: 'ani', gloss: 'I' } },
  { sign: 'ֱ', carrier: GUTTURAL, name: 'Hataf seggol', hebrewName: 'חֲטַף סֶגּוֹל', nameTranslit: 'ẖataf seggol', translit: 'e', sound: 'e as in "bed", said quickly', vowelClass: 'E', kind: 'reduced', example: { word: 'אֱלֹהִים', translit: 'elohim', gloss: 'God' } },
  { sign: 'ֳ', carrier: GUTTURAL, name: 'Hataf kamats', hebrewName: 'חֲטַף קָמָץ', nameTranslit: 'ẖataf kamats', translit: 'o', sound: 'o as in "role", said quickly', vowelClass: 'O', kind: 'reduced', example: { word: 'חֳדָשִׁים', translit: 'ẖodashim', gloss: 'months' } },
];

export const vowels: VowelEntry[] = VOWELS.map((v) => ({ ...v, note: findCopy('notes/vowels.md', v.name) }));

/**
 * Vav as a vowel letter, as a card of its own for the lessons: וֹ Holam vav o
 * and וּ Shuruk u. The name, transliteration and sound are the vowel's (from
 * VOWELS); the note is the letter's, from src/content/notes/letters.md. The
 * Hebrew name, which the play button says, matches the English one: ẖolam vav.
 * They stay out of the Letters deck and the reference table, which have the
 * letters א–ת: the Vowels deck already has them.
 */
const VOWEL_LETTERS: { letter: string; hebrewName: string; nameTranslit: string }[] = [
  { letter: 'וֹ', hebrewName: 'חוֹלָם וָו', nameTranslit: 'ẖolam vav' },
  { letter: 'וּ', hebrewName: 'שׁוּרוּק', nameTranslit: 'shuruk' },
];

export const vowelLetters: LetterEntry[] = VOWEL_LETTERS.map(({ letter, hebrewName, nameTranslit }) => {
  const vowel = VOWELS.find((v) => v.sign.normalize('NFC') === letter.normalize('NFC'));
  if (!vowel) throw new Error(`No vowel ${letter}`);
  const { name, translit, sound } = vowel;
  return { letter, name, hebrewName, nameTranslit, translit, sound, note: findCopy('notes/letters.md', letter) };
});

/** Every letter card the course reads: the letters, and vav as a vowel letter. */
export const courseLetters: LetterEntry[] = [...letters, ...vowelLetters];
