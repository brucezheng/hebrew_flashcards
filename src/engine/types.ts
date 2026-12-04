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
  /**
   * How a lesson introduces the bare letter when it has more than one sound
   * (ב v or b, פ f or p, ש sh or s, from Shin's card): both sounds, and the name
   * people usually say. The flashcards keep each form's own sound and name.
   */
  taught?: Partial<Pick<LetterEntry, 'sound' | 'hebrewName' | 'nameTranslit'>>;
}

export type VowelClass = 'A' | 'E' | 'I' | 'O' | 'U';

export interface VowelEntry {
  /** The vowel point(s), plus the vowel letter if it has one: 'ַ', 'ִי', 'וֹ'. */
  sign: string;
  /** Letter the card shows the sign on, if not the default carrier. */
  carrier?: string;
  name: string;
  /** Pointed Hebrew name. The audio button speaks this. */
  hebrewName: string;
  /** Transliteration of the Hebrew name. */
  nameTranslit: string;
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

// ---------- Course ----------

/** A reading lesson's true/false quiz: its "## Quiz" section, and the questions in it. */
export interface LessonQuiz {
  source: Copy;
  questions: import('./quiz').QuizQuestion[];
}

/**
 * 'reading': pages of text, no quiz. 'letters': teaches letters, then quizzes
 * them. 'review': quizzes every letter from the earlier lessons of its section.
 * 'words': type the transliteration of words drawn from a word bank; meant to
 * be repeated, with different words each time.
 */
export type LessonKind = 'reading' | 'letters' | 'review' | 'words';

/**
 * A word in a word bank, and how often it occurs in the text it comes from.
 * Unpointed (or with only the dots in ב כ פ and ש) it's read letter by letter;
 * with `syllables`, it's read syllable by syllable.
 */
export interface WordBankEntry {
  word: string;
  count: number;
  /** Pointed words: its syllables, each in Hebrew and transliterated. */
  syllables?: { he: string; translit: string }[];
  /** Phrases and sentences: its words (maqaf-joined words as one), each in Hebrew, transliterated and glossed. */
  words?: { he: string; translit: string; gloss?: string }[];
  /** Real words: what it means, shown after a right answer. */
  gloss?: string;
  /** Sentences: a translation, shown after a right answer. */
  translation?: string;
  /** Sentences: where it's from ("Genesis 1:2a"). */
  ref?: string;
}

/**
 * How a words lesson's answer is typed. 'letters': letter by letter, no vowels
 * (אלהים → 'lhym). 'syllables': syllable by syllable, with hyphens (e-lo-him).
 * 'word': a whole pointed word (elohim). 'phrase': a phrase or sentence, word
 * by word (vayyomer elohim); spaces and hyphens don't matter.
 */
export type WordAnswer = 'letters' | 'syllables' | 'word' | 'phrase';

/**
 * What a letters lesson's practice asks. 'name': the sign is shown, choose its
 * name. 'letter': the name is given, choose the sign. 'translit': the sign is
 * shown, choose its transliteration. 'length': a vowel is shown, long or short?
 */
export type Direction = 'name' | 'letter' | 'translit' | 'length';

export interface LessonDef {
  /** Stable ID; completion is saved under it. */
  id: string;
  kind: LessonKind;
  title: string;
  /** The first page. */
  intro: Copy;
  /** Heading of the first page, when the file starts with a "##" section instead of intro text. */
  introHeading?: string;
  /**
   * 'letters' lessons: the signs taught, in order. `letter` matches a letter in
   * `letters`, or the name of a vowel in `vowels` (a lesson can teach either).
   */
  letters: { letter: string; tip: Copy }[];
  /** 'reading' lessons: the pages after the first, one per `##` section of the file. */
  pages: Copy[];
  /** 'reading' lessons: true/false questions after the last page, from a "## Quiz" section. */
  quiz?: LessonQuiz;
  /** 'words' lessons: the words practice draws from. */
  words: WordBankEntry[];
  /** 'words' lessons: how the answer is typed. */
  answer: WordAnswer;
  /** 'letters' and 'review' lessons: what the practice asks, one round each (a review asks each sign once, one of these ways). */
  directions?: Direction[];
  /** 'review' lessons: the lessons whose signs it reviews (by default, every earlier lesson in its section). */
  reviews?: string[];
  /** Shown on the "Lesson complete" screen, from a "## Complete" section; may be empty. */
  complete: Copy;
}

/** A section of the course: its own lessons, then its subsections. */
export interface SectionDef {
  id: string;
  title: string;
  /** Shown under the section's title on the home screen; may be empty. */
  intro: Copy;
  lessons: LessonDef[];
  sections: SectionDef[];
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
  /** Root, written with letters; ש must be pointed שׁ or שׂ. */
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
