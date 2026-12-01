// Shapes of the content in src/data/. The engine turns these into cards.

/** Person-gender-number. Perfect uses 3cp; imperfect splits 3mp/3fp. */
export type PGN = '3ms' | '3fs' | '2ms' | '2fs' | '1cs' | '3cp' | '3mp' | '3fp' | '2mp' | '2fp' | '1cp';

/** PGN of a pronominal suffix (no 3cp). */
export type SuffixPGN = '1cs' | '2ms' | '2fs' | '3ms' | '3fs' | '1cp' | '2mp' | '2fp' | '3mp' | '3fp';

/** One form, or several: the first is the main form, the rest are shown as "also". */
export type FormValue = string | string[];

// ---------- Copy ----------

/** A piece of Markdown copy, and where it lives (so the dev copy editor can save it). */
export interface Copy {
  text: string;
  /** File under src/content/, e.g. 'lessons/alphabet-1.md'. */
  file: string;
  /** The `##` section it is in, or null for the text before the first section. */
  section: string | null;
}

// ---------- Alphabet ----------

export interface LetterEntry {
  /** The letter as written, with dagesh or shin/sin dot if it has one: 'בּ', 'ב', 'שׁ'. */
  letter: string;
  /** English name: 'Bet', 'Final Kaf'. */
  name: string;
  /** Pointed Hebrew name. The audio button speaks this. */
  hebrewName: string;
  /** Transliteration of the Hebrew name: 'vet'. */
  nameTranslit: string;
  /** Transliteration: 'b', 'v', 'kh'. */
  translit: string;
  /** How to say it: 'b as in "boy"'. */
  sound: string;
  /** From src/content/notes/letters.md. */
  note?: Copy;
}

export type VowelClass = 'A' | 'E' | 'I' | 'O' | 'U';

export interface VowelEntry {
  /** The vowel point(s), plus the vowel letter if it has one: 'ַ', 'ִי', 'וֹ'. */
  sign: string;
  /** Consonant the card shows the sign on, if not the default carrier. */
  carrier?: string;
  name: string;
  /** Transliteration of the vowel alone: 'a', 'e'. */
  translit: string;
  sound: string;
  /** Vowel class; shewa has none. */
  vowelClass?: VowelClass;
  /** 'vowel letter' = long vowel written with a mater lectionis (ִי, וֹ, ָה…). */
  kind: 'long' | 'short' | 'reduced' | 'vowel letter';
  example: { word: string; translit: string; gloss: string };
  /** From src/content/notes/vowels.md. */
  note?: Copy;
}

// ---------- Lessons ----------

export interface LessonDef {
  /** Stable ID; completion is saved under it. */
  id: string;
  title: string;
  /** Shown before the letters. */
  intro: Copy;
  /** Letters taught, in order. `letter` matches an entry in `letters`. */
  letters: { letter: string; tip: Copy }[];
  /** A review: no teaching pages; practices every letter from the earlier lessons of the unit. */
  review?: boolean;
}

export interface LessonUnitDef {
  id: string;
  title: string;
  lessons: LessonDef[];
}

// ---------- Nouns ----------

export interface NounEntry {
  lemma: string;
  gloss: string;
  translit: string;
  gender: 'm' | 'f' | 'm/f';
  /** Plural (or dual) form, if there is one. */
  plural?: string;
  /** Label for `plural` when it is not an ordinary plural, e.g. 'dual'. */
  pluralLabel?: string;
  /** From src/content/notes/nouns.md. */
  note?: Copy;
}

// ---------- Verbs ----------

export interface EnglishVerb {
  /** Plain form: 'kill', 'write'. */
  base: string;
  /** Simple past; defaults to base + 'ed'. */
  past?: string;
  /** Past participle, for passive stems; defaults to past. */
  participle?: string;
}

export interface VerbEntry {
  /** Consonantal root; ש must be pointed שׁ or שׂ. */
  root: string;
  /** Key into verbClasses. */
  class: string;
  gloss: EnglishVerb;
  /** Wider meaning, shown on the card back. */
  meaning?: string;
  /**
   * One-off irregular forms, keyed by conjugation ID (or object-suffix host ID)
   * then PGN. Values are fully pointed forms, not templates.
   */
  overrides?: Record<string, Partial<Record<PGN | SuffixPGN, FormValue>>>;
}

export type TemplateSet = Partial<Record<PGN | SuffixPGN, FormValue>>;

export interface VerbClassDef {
  label: string;
  /** Inherit every template not given here from another class. */
  extends?: string;
  /** conjugation ID → PGN → template */
  conjugations: Record<string, TemplateSet>;
  /** object-suffix host ID → suffix PGN → template */
  objectSuffixes?: Record<string, TemplateSet>;
}

export interface ConjugationDef {
  /** e.g. 'qal.perf' */
  id: string;
  stem: string;
  tense: string;
  /** PGNs in display order. */
  persons: PGN[];
  /** English for one form, e.g. ('3fs', kill) → 'she will kill'. */
  gloss: (pgn: PGN, verb: Required<EnglishVerb>) => string;
}

export interface ObjectSuffixHost {
  /** e.g. 'qal.perf.3ms' */
  id: string;
  conjugation: string;
  pgn: PGN;
}

// ---------- Suffixed nouns ----------

export interface SuffixedNounEntry {
  lemma: string;
  /** Singular English, e.g. 'horse'. */
  gloss: string;
  /** Plural English, e.g. 'horses'; needed when plural forms exist. */
  pluralGloss?: string;
  /** Unchanging stem for singular suffixes (stem + standard suffix set). */
  stem?: string;
  /** Unchanging stem for plural suffixes, e.g. 'סוּס' → סוּסַי; 'עָר' → עָרַי. */
  pluralStem?: string;
  /** Explicit forms for irregular nouns (or to override single stem forms). */
  forms?: {
    singular?: Partial<Record<SuffixPGN, FormValue>>;
    plural?: Partial<Record<SuffixPGN, FormValue>>;
  };
  /** From src/content/notes/possessive.md. */
  note?: Copy;
}
