// Where the letters came from: the Egyptian pictures the first alphabet
// borrowed, the Phoenician letters, and what those became in Greek and English,
// in Paleo-Hebrew, and in Aramaic and the square Hebrew that came from it. The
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

export type ScriptId = 'egyptian' | 'phoenician' | 'greek' | 'english' | 'paleo-hebrew' | 'aramaic' | 'hebrew';

export interface ScriptDef {
  id: ScriptId;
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
  { id: 'english', name: 'English', date: 'today', parent: 'greek', via: 'Etruscan and Latin' },
  { id: 'paleo-hebrew', name: 'Paleo-Hebrew', date: 'c. 1000 BCE', parent: 'phoenician' },
  { id: 'aramaic', name: 'Aramaic', date: 'c. 500 BCE', parent: 'phoenician' },
  { id: 'hebrew', name: 'Hebrew', date: 'c. 300 BCE', parent: 'aramaic' },
];

export interface HistoryLetter {
  /** `<script>:<key>`, unique across alphabets. */
  id: string;
  script: ScriptId;
  /**
   * The character. Phoenician and Paleo-Hebrew have the Hebrew letter here, and are
   * drawn from PHOENICIAN_GLYPHS and PALEO_HEBREW_GLYPHS. Egyptian is null where no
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

/** Each English letter and the letter it came from: a Greek letter, or (made later) another English one. */
const ENGLISH: Record<string, string> = {
  A: 'Α', B: 'Β', C: 'Γ', D: 'Δ', E: 'Ε', F: 'Ϝ', G: 'english:C', H: 'Η', I: 'Ι', J: 'english:I',
  K: 'Κ', L: 'Λ', M: 'Μ', N: 'Ν', O: 'Ο', P: 'Π', Q: 'Ϙ', R: 'Ρ', S: 'Σ', T: 'Τ',
  U: 'english:V', V: 'Υ', W: 'english:V', X: 'Χ', Y: 'Υ', Z: 'Ζ',
};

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

const ENGLISH_LETTERS: HistoryLetter[] = Object.entries(ENGLISH).map(([letter, from]) => ({
  id: id('english', letter),
  script: 'english',
  glyph: letter,
  name: letter,
  from: from.includes(':') ? from : id('greek', from),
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

/** Square Hebrew, from Aramaic. Names and sounds are filled in from the alphabet data. */
const HEBREW_LETTERS: HistoryLetter[] = KEYS.map((key) => ({
  id: id('hebrew', key),
  script: 'hebrew',
  glyph: key,
  name: key,
  from: id('aramaic', key),
}));

export const HISTORY_LETTERS: Record<ScriptId, HistoryLetter[]> = {
  egyptian: EGYPTIAN_LETTERS,
  phoenician: PHOENICIAN_LETTERS,
  greek: GREEK_LETTERS,
  english: ENGLISH_LETTERS,
  'paleo-hebrew': PALEO_HEBREW_LETTERS,
  aramaic: ARAMAIC_LETTERS,
  hebrew: HEBREW_LETTERS,
};
