import type { WordBankEntry } from '../engine/types';

// Every distinct word in Psalm 2, without diacritics, with how many times it
// occurs there. Most frequent first, then shortest first. Psalm 2 has every
// letter and final form, Samekh (ס) included, which Genesis 1 lacks.
//
// Source: the Westminster Leningrad Codex as published by the Open Scriptures
// Hebrew Bible (OSHB, wlc/Ps.xml), verses Ps 2:1–12, taken the same way as
// genesis1.ts: each word as written, prefixes and suffixes included; words
// joined by a maqaf (־) count separately; all points and accents removed.

const WORDS: [word: string, count: number][] = [
  ['ארץ', 3], ['יהוה', 3], ['על', 2], ['את', 2], ['גוים', 2], ['מלכי', 2], ['אז', 1], ['הר', 1],
  ['אל', 1], ['חק', 1], ['בר', 1], ['פן', 1], ['כי', 1], ['כל', 1], ['בו', 1], ['למה', 1],
  ['ריק', 1], ['יחד', 1], ['ועל', 1], ['למו', 1], ['אמר', 1], ['אלי', 1], ['בני', 1], ['אתה', 1],
  ['אני', 1], ['שאל', 1], ['דרך', 1], ['אפו', 1], ['רגשו', 1], ['יהגו', 1], ['ממנו', 1], ['יושב', 1],
  ['ישחק', 1], ['אדני', 1], ['ילעג', 1], ['ידבר', 1], ['באפו', 1], ['ואני', 1], ['ציון', 1],
  ['קדשי', 1], ['היום', 1], ['ממני', 1], ['אפסי', 1], ['תרעם', 1], ['בשבט', 1], ['ברזל', 1],
  ['ככלי', 1], ['יוצר', 1], ['ועתה', 1], ['שפטי', 1], ['עבדו', 1], ['נשקו', 1], ['יאנף', 1],
  ['יבער', 1], ['כמעט', 1], ['אשרי', 1], ['חוסי', 1], ['נוסדו', 1], ['משיחו', 1], ['ננתקה', 1],
  ['בשמים', 1], ['אלימו', 1], ['נסכתי', 1], ['אספרה', 1], ['ואתנה', 1], ['נחלתך', 1], ['תנפצם', 1],
  ['מלכים', 1], ['הוסרו', 1], ['ביראה', 1], ['וגילו', 1], ['ברעדה', 1], ['ולאמים', 1], ['יתיצבו', 1],
  ['עבתימו', 1], ['יבהלמו', 1], ['ילדתיך', 1], ['ואחזתך', 1], ['השכילו', 1], ['ותאבדו', 1],
  ['ורוזנים', 1], ['ונשליכה', 1], ['ובחרונו', 1], ['מוסרותימו', 1],
];

export const PSALM_2: WordBankEntry[] = WORDS.map(([word, count]) => ({ word, count }));
