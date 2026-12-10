// Where the letters came from: the Egyptian pictures the first alphabet
// borrowed, the Phoenician letters, and what those became in Greek, Latin and English,
// in Paleo-Hebrew, and in Aramaic and the square Hebrew that came from it (as a
// scribe penned it about 2,000 years ago, and as it's printed today). The
// alphabet family tree on a lesson page
// (`![…](demo:alphabet-family)`, AlphabetFamily.tsx) draws it.
//
// Each letter names the one it came from (`from`), so a letter's family is
// everything that shares an ancestor with it. Hebrew's names and sounds, and the
// names of the Paleo-Hebrew and Aramaic letters, come from the alphabet data, as
// the lessons teach them (engine/letterHistory.ts).
//
// Sources: Wikipedia's Proto-Sinaitic script table (the Egyptian sign behind
// each letter, by Gardiner number) and Phoenician alphabet table (names,
// meanings, descendants). Where scholars disagree, the letter is `debated` and
// `alt` names the main alternative; where no one knows the picture, there is no
// glyph. The stories about each letter are copy, in src/content/letter-history.md.

export type ScriptId = 'egyptian' | 'phoenician' | 'greek' | 'latin' | 'english' | 'paleo-hebrew' | 'aramaic' | 'scroll-hebrew' | 'hebrew';

export interface ScriptDef {
  id: ScriptId;
  /** Not always its own: the two square Hebrews share one, and are told apart by date (scriptLabel). */
  name: string;
  /** Roughly when it starts, or (Aramaic) when its letters looked like the ones shown. */
  date: string;
  /** The alphabet it came from, in the tree. */
  parent?: ScriptId;
  /** The alphabets in between, which the tree leaves out. */
  via?: string;
}

/** In tree order: each one after its parent. */
export const SCRIPTS: ScriptDef[] = [
  { id: 'egyptian', name: 'Egyptian', date: 'from c. 3200 BCE' },
  { id: 'phoenician', name: 'Phoenician', date: 'c. 1050 BCE', parent: 'egyptian' },
  { id: 'greek', name: 'Greek', date: 'c. 800 BCE', parent: 'phoenician' },
  { id: 'latin', name: 'Latin', date: 'c. 600 BCE', parent: 'greek', via: 'Etruscan' },
  { id: 'english', name: 'English', date: 'today', parent: 'latin' },
  { id: 'paleo-hebrew', name: 'Paleo-Hebrew', date: 'c. 1000 BCE', parent: 'phoenician' },
  { id: 'aramaic', name: 'Aramaic', date: 'c. 500 BCE', parent: 'phoenician' },
  { id: 'scroll-hebrew', name: 'Hebrew', date: 'c. 1 CE', parent: 'aramaic' },
  { id: 'hebrew', name: 'Hebrew', date: 'today', parent: 'scroll-hebrew' },
];

/** Whether the alphabet that came from this one has the same name (the Hebrew of c. 1 CE), so it needs its date to tell them apart. */
export const olderNamesake = (s: ScriptDef) => SCRIPTS.some((o) => o.parent === s.id && o.name === s.name);

/** An alphabet's name, with its date for the older of two with the same name: "Hebrew, c. 1 CE", and plain "Hebrew" for today's. */
export const scriptLabel = (s: ScriptDef) => (olderNamesake(s) ? `${s.name}, ${s.date}` : s.name);

export interface HistoryLetter {
  /** `<script>:<key>`, unique across alphabets. */
  id: string;
  script: ScriptId;
  /**
   * The character. Phoenician, Paleo-Hebrew and the Hebrew of the scrolls have the
   * Hebrew letter here, and are drawn from PHOENICIAN_GLYPHS, PALEO_HEBREW_GLYPHS and
   * SCROLL_HEBREW_GLYPHS. Egyptian is null where no
   * one knows the picture.
   */
  glyph: string | null;
  name: string;
  /** What it says, roughly. */
  sound?: string;
  /** Phoenician: the letter scholars write its sound with (ʾ, b, g…), as on the Phoenician chart. */
  romanized?: string;
  /** Egyptian: what the picture shows. Phoenician: what the letter's name means. */
  meaning?: string;
  /** Egyptian: the sign's Gardiner number. */
  code?: string;
  /** The letter it came from. */
  from?: string;
  /** Scholars disagree about where it came from (Egyptian: which picture it was). */
  debated?: boolean;
  /** For a debated letter, the main other idea. */
  alt?: string;
  /** Greek letters that fell out of use. */
  dropped?: boolean;
}

/** The 22 letters, in order, as Hebrew writes them. Every Phoenician letter's family is keyed by one. */
const KEYS = Array.from('אבגדהוזחטיכלמנסעפצקרשת');

type Picture = [glyph: string, meaning: string, code: string, debated?: true | string];

// The Egyptian signs, by the letter they became. Anything in the last place means
// the match is debated; a string names the main other idea. Null: no one knows.
const PICTURES: Record<string, Picture | null> = {
  א: ['𓃾', 'Ox head', 'F1'],
  ב: ['𓉐', 'House', 'O1'],
  ג: ['𓌙', 'Throwing stick', 'T14', 'or a camel'],
  ד: ['𓉿', 'Door', 'O31', 'or a fish'],
  ה: ['𓀠', 'Man with raised arms', 'A28', 'or a man calling out'],
  ו: ['𓌉', 'Mace', 'T3', 'or a hook'],
  ז: null,
  ח: ['𓉗', 'Courtyard', 'O6', 'or a twisted wick'],
  ט: ['𓄤', 'Heart and windpipe', 'F35', 'or a spinning wheel'],
  י: ['𓂝', 'Arm', 'D36'],
  כ: ['𓂧', 'Hand', 'D46'],
  ל: ['𓋿', "Shepherd's crook", 'S39', 'or a coil of rope'],
  מ: ['𓈖', 'Water', 'N35'],
  נ: ['𓆓', 'Snake', 'I10'],
  ס: ['𓊽', 'Pillar', 'R11', true],
  ע: ['𓁹', 'Eye', 'D4'],
  פ: ['𓂋', 'Mouth', 'D21'],
  צ: ['𓇑', 'Papyrus plant', 'M22', 'or a fish hook'],
  ק: null,
  ר: ['𓁶', 'Head', 'D1'],
  ש: null,
  ת: ['𓏴', 'Crossed sticks', 'Z9', 'or a simple mark'],
};

type Phoenician = [name: string, meaning: string, sound: string, romanized: string];

const PHOENICIAN: Record<string, Phoenician> = {
  א: ['Alep', 'ox', 'a catch in the throat', 'ʾ'],
  ב: ['Bet', 'house', 'b', 'b'],
  ג: ['Gimel', 'throwing stick (or camel)', 'g', 'g'],
  ד: ['Dalet', 'door', 'd', 'd'],
  ה: ['He', 'window?', 'h', 'h'],
  ו: ['Waw', 'hook', 'w', 'w'],
  ז: ['Zayin', 'weapon', 'z', 'z'],
  ח: ['Het', 'courtyard or wall', 'a rough h', 'ḥ'],
  ט: ['Tet', 'wheel?', 'a heavy t', 'ṭ'],
  י: ['Yod', 'arm, hand', 'y', 'y'],
  כ: ['Kap', 'palm of the hand', 'k', 'k'],
  ל: ['Lamed', 'goad, for driving cattle', 'l', 'l'],
  מ: ['Mem', 'water', 'm', 'm'],
  נ: ['Nun', 'snake (or fish)', 'n', 'n'],
  ס: ['Samek', 'pillar?', 's', 's'],
  ע: ['Ayin', 'eye', 'a sound deep in the throat', 'ʿ'],
  פ: ['Pe', 'mouth', 'p', 'p'],
  צ: ['Sade', 'papyrus plant?', 'a heavy s', 'ṣ'],
  ק: ['Qop', 'no one is sure', 'a k far back in the throat', 'q'],
  ר: ['Resh', 'head', 'r', 'r'],
  ש: ['Shin', 'tooth', 'sh', 'š'],
  ת: ['Taw', 'mark', 't', 't'],
};

/** Early Greek, before it dropped Digamma, San and Qoppa, so the letters Latin took are all here. */
const GREEK: { glyph: string; name: string; sound: string; from?: string; dropped?: true }[] = [
  { glyph: 'Α', name: 'Alpha', sound: 'a', from: 'א' },
  { glyph: 'Β', name: 'Beta', sound: 'b', from: 'ב' },
  { glyph: 'Γ', name: 'Gamma', sound: 'g', from: 'ג' },
  { glyph: 'Δ', name: 'Delta', sound: 'd', from: 'ד' },
  { glyph: 'Ε', name: 'Epsilon', sound: 'e', from: 'ה' },
  { glyph: 'Ϝ', name: 'Digamma', sound: 'w', from: 'ו', dropped: true },
  { glyph: 'Ζ', name: 'Zeta', sound: 'z', from: 'ז' },
  { glyph: 'Η', name: 'Eta', sound: 'h, later a long e', from: 'ח' },
  { glyph: 'Θ', name: 'Theta', sound: 'th', from: 'ט' },
  { glyph: 'Ι', name: 'Iota', sound: 'i', from: 'י' },
  { glyph: 'Κ', name: 'Kappa', sound: 'k', from: 'כ' },
  { glyph: 'Λ', name: 'Lambda', sound: 'l', from: 'ל' },
  { glyph: 'Μ', name: 'Mu', sound: 'm', from: 'מ' },
  { glyph: 'Ν', name: 'Nu', sound: 'n', from: 'נ' },
  { glyph: 'Ξ', name: 'Xi', sound: 'ks', from: 'ס' },
  { glyph: 'Ο', name: 'Omicron', sound: 'o', from: 'ע' },
  { glyph: 'Π', name: 'Pi', sound: 'p', from: 'פ' },
  { glyph: 'Ϻ', name: 'San', sound: 's', from: 'צ', dropped: true },
  { glyph: 'Ϙ', name: 'Qoppa', sound: 'k', from: 'ק', dropped: true },
  { glyph: 'Ρ', name: 'Rho', sound: 'r', from: 'ר' },
  { glyph: 'Σ', name: 'Sigma', sound: 's', from: 'ש' },
  { glyph: 'Τ', name: 'Tau', sound: 't', from: 'ת' },
  // Added by the Greeks. Upsilon was made from Waw, Omega from Omicron; the rest are new shapes.
  { glyph: 'Υ', name: 'Upsilon', sound: 'u', from: 'ו' },
  { glyph: 'Φ', name: 'Phi', sound: 'ph' },
  { glyph: 'Χ', name: 'Chi', sound: 'kh' },
  { glyph: 'Ψ', name: 'Psi', sound: 'ps' },
  { glyph: 'Ω', name: 'Omega', sound: 'a long o', from: 'greek:Ο' },
];

/**
 * Each Latin letter, as the Romans had them by about Jesus' time, and the letter it
 * came from: a Greek letter, or (G, made from C) another Latin one. No J, U or W yet.
 */
const LATIN: Record<string, string> = {
  A: 'Α', B: 'Β', C: 'Γ', D: 'Δ', E: 'Ε', F: 'Ϝ', G: 'latin:C', H: 'Η', I: 'Ι',
  K: 'Κ', L: 'Λ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Π', Q: 'Ϙ', R: 'Ρ', S: 'Σ', T: 'Τ',
  V: 'Υ', X: 'Χ', Y: 'Υ', Z: 'Ζ',
};

/** The Latin letters that stood for two sounds each, which English later gave letters of their own (J, and U and W). */
const LATIN_SOUNDS: Record<string, string> = { I: 'i or y', V: 'u or w' };

/** The English letters made later, and the English letter each was made from. Every other one is the Latin letter. */
const ENGLISH_ADDED: Record<string, string> = { J: 'I', U: 'V', W: 'V' };
const ENGLISH = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');

const id = (script: ScriptId, key: string) => `${script}:${key}`;

const EGYPTIAN_LETTERS: HistoryLetter[] = KEYS.map((key) => {
  const picture = PICTURES[key];
  if (!picture) return { id: id('egyptian', key), script: 'egyptian', glyph: null, name: 'Unknown' };
  const [glyph, meaning, code, alt] = picture;
  return { id: id('egyptian', key), script: 'egyptian', glyph, name: meaning, meaning, code, debated: !!alt, alt: typeof alt === 'string' ? alt : undefined };
});

const PHOENICIAN_LETTERS: HistoryLetter[] = KEYS.map((key) => {
  const [name, meaning, sound, romanized] = PHOENICIAN[key];
  return { id: id('phoenician', key), script: 'phoenician', glyph: key, name, meaning, sound, romanized, from: id('egyptian', key) };
});

const GREEK_LETTERS: HistoryLetter[] = GREEK.map((g) => ({
  id: id('greek', g.glyph),
  script: 'greek',
  glyph: g.glyph,
  name: g.name,
  sound: g.sound,
  from: g.from && (g.from.includes(':') ? g.from : id('phoenician', g.from)),
  dropped: g.dropped,
}));

const LATIN_LETTERS: HistoryLetter[] = Object.entries(LATIN).map(([letter, from]) => ({
  id: id('latin', letter),
  script: 'latin',
  glyph: letter,
  name: letter,
  sound: LATIN_SOUNDS[letter],
  from: from.includes(':') ? from : id('greek', from),
}));

const ENGLISH_LETTERS: HistoryLetter[] = ENGLISH.map((letter) => ({
  id: id('english', letter),
  script: 'english',
  glyph: letter,
  name: letter,
  from: ENGLISH_ADDED[letter] ? id('english', ENGLISH_ADDED[letter]) : id('latin', letter),
}));

/** Paleo-Hebrew: the same 22 letters, as Israel and Judah wrote them. Names are filled in from the alphabet data. */
const PALEO_HEBREW_LETTERS: HistoryLetter[] = KEYS.map((key) => ({
  id: id('paleo-hebrew', key),
  script: 'paleo-hebrew',
  glyph: key,
  name: key,
  from: id('phoenician', key),
}));

/**
 * Aramaic, as the Persian Empire wrote it (Unicode's Imperial Aramaic letters,
 * which run in the same order from U+10840). Names are filled in from the alphabet data.
 */
const ARAMAIC_LETTERS: HistoryLetter[] = KEYS.map((key, i) => ({
  id: id('aramaic', key),
  script: 'aramaic',
  glyph: String.fromCodePoint(0x10840 + i),
  name: key,
  from: id('phoenician', key),
}));

/**
 * Square Hebrew, from Aramaic, as a scribe penned it around the turn of the era
 * (the hand of a Dead Sea Scroll). Names and sounds are filled in from the alphabet data.
 */
const SCROLL_HEBREW_LETTERS: HistoryLetter[] = KEYS.map((key) => ({
  id: id('scroll-hebrew', key),
  script: 'scroll-hebrew',
  glyph: key,
  name: key,
  from: id('aramaic', key),
}));

/** The same square Hebrew as it's printed today. Names and sounds are filled in from the alphabet data. */
const HEBREW_LETTERS: HistoryLetter[] = KEYS.map((key) => ({
  id: id('hebrew', key),
  script: 'hebrew',
  glyph: key,
  name: key,
  from: id('scroll-hebrew', key),
}));

export const HISTORY_LETTERS: Record<ScriptId, HistoryLetter[]> = {
  egyptian: EGYPTIAN_LETTERS,
  phoenician: PHOENICIAN_LETTERS,
  greek: GREEK_LETTERS,
  latin: LATIN_LETTERS,
  english: ENGLISH_LETTERS,
  'paleo-hebrew': PALEO_HEBREW_LETTERS,
  aramaic: ARAMAIC_LETTERS,
  'scroll-hebrew': SCROLL_HEBREW_LETTERS,
  hebrew: HEBREW_LETTERS,
};
