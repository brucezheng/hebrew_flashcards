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
  /** English name: 'Bet', 'Final Kaf'. A soft begadkefat letter goes by its own: 'Vet', 'Khaf', 'Fe'. */
  name: string;
  /** Pointed Hebrew name. The audio button speaks this. */
  hebrewName: string;
  /** Transliteration of the Hebrew name: 'vet'. */
  nameTranslit: string;
  /** Transliteration: 'b', 'v', 'kh'. */
  translit: string;
  /**
   * Other transliterations that are just as right, for a letter with more than
   * one sound: ['v'] for a bare ב taught as b or v. Only set through `taught`.
   */
  also?: string[];
  /** How to say it: 'b as in "boy"'. */
  sound: string;
  /** From src/content/notes/letters.md. */
  note?: Copy;
  /**
   * How the lessons and Sight Reading take the bare letter when it has more
   * than one sound (ב b or v, כ k or kh, פ p or f, ש sh or s, from Shin's card):
   * both transliterations (`translit` first, then `also`), both sounds, and the
   * name people usually say (Bet for ב, which is Vet with no dagesh). Either
   * transliteration is right for the bare letter. The flashcards, and lessons
   * once the dagesh has been taught, keep each form's own transliteration,
   * sound and name.
   */
  taught?: Partial<Pick<LetterEntry, 'name' | 'translit' | 'also' | 'sound' | 'hebrewName' | 'nameTranslit'>>;
}

export type VowelClass = 'A' | 'E' | 'I' | 'O' | 'U';

export interface VowelEntry {
  /** The vowel point(s), plus the vowel letter if it has one: 'ַ', 'ִי', 'וֹ'. */
  sign: string;
  /** Letter the card shows the sign on, if not the default carrier. */
  carrier?: string;
  name: string;
  /** Transliteration of the vowel alone: 'a', 'e'. */
  translit: string;
  sound: string;
  /** Its Hebrew name, pointed: the audio button speaks it. Needed for a vowel a lesson teaches. */
  hebrewName?: string;
  /** Transliteration of the Hebrew name: 'kamats'. */
  nameTranslit?: string;
  /** Vowel class; sheva has none. */
  vowelClass?: VowelClass;
  /** 'vowel letter' = long vowel written with a mater lectionis (ִי, וֹ, ָה…). */
  kind: 'long' | 'short' | 'reduced' | 'vowel letter';
  example: { word: string; translit: string; gloss: string };
  /** From src/content/notes/vowels.md. */
  note?: Copy;
}

// ---------- Course ----------

/**
 * What a reading lesson asks straight after one of its pages, from a section
 * after that page in its file (several in a row are asked in turn):
 *
 * - 'quiz', "## Quiz": true/false questions.
 * - 'letters', "## Practice": a practice on a few letters, each asked the three
 *   ways (see Direction), the others in the list as the wrong answers.
 * - 'words', "## Sight Reading": words to type the transliteration of, in order.
 * - 'sounds', "## Sounds": letters with two sounds; each asks for both, picked
 *   from a few (the others are the other letters' sounds).
 * - 'chart', "## Vowel Chart": put each vowel mark taught so far in its place
 *   in the chart of qualities and lengths. Its text is the instructions.
 * - 'split', "## Syllable Split": words written with their vowel marks, each
 *   to split into its syllables (src/engine/syllables.ts).
 * - 'open-closed', "## Open or Closed": the same, shown split into their
 *   syllables, each syllable to mark open or closed.
 * - 'doubled', "## Doubled or Not": the same kind of words, each with one letter
 *   that has a dagesh picked out, to say whether the dagesh doubles it.
 * - 'sheva', "## Vocal or Silent": the same kind of words, each with one letter
 *   that has a Sheva picked out, to say whether the Sheva is said.
 *
 * `source` is the whole section, for the copy editor.
 */
export type PageExercise =
  | { kind: 'quiz'; source: Copy; questions: import('./quiz').TrueFalse[] }
  | { kind: 'letters'; source: Copy; letters: string[] }
  | { kind: 'words'; source: Copy; words: WordBankEntry[] }
  | { kind: 'sounds'; source: Copy; letters: string[] }
  | { kind: 'chart'; source: Copy }
  | { kind: 'split'; source: Copy; words: WordBankEntry[] }
  | { kind: 'open-closed'; source: Copy; words: WordBankEntry[] }
  | { kind: 'doubled'; source: Copy; words: (WordBankEntry & { letter?: string })[] }
  | { kind: 'sheva'; source: Copy; words: (WordBankEntry & { letter?: string })[] };

/**
 * 'reading': pages of text, each optionally followed by true/false questions.
 * 'letters': teaches letters, then quizzes them. 'vowels': the same for vowel
 * marks, whose practice reads each one on a letter. 'review': quizzes every letter
 * from the earlier lessons of its section, or from `reviewFrom` on.
 * 'words': type the transliteration of words drawn from a word bank; meant to
 * be repeated, in rounds, with different words each time. A bank of single
 * letters makes it a letters practice: every round asks each letter on its own.
 */
export type LessonKind = 'reading' | 'letters' | 'vowels' | 'review' | 'words';

/**
 * How a practice question asks about a letter. 'name': the letter is shown,
 * choose its name. 'letter': the name is given, choose the letter. 'translit':
 * the letter is shown, type its transliteration. 'length', for a vowel mark
 * only: it's shown, choose its length (long, short or extra-short). 'quality',
 * for a vowel mark in a lesson that teaches more than one: choose its quality
 * (`i` or `e`).
 */
export type Direction = 'name' | 'letter' | 'translit' | 'length' | 'quality';

/** A vowel mark's quality, the kind of vowel it is: its `vowelClass`, in lower case. */
export type VowelQuality = Lowercase<VowelClass>;

/** A vowel mark's length, as grammar books label it: Sheva and the hataf vowels are extra-short ('reduced'). */
export type VowelLength = 'long' | 'short' | 'reduced';

/** A word in a word bank: unpointed letters, and how often it occurs in the text it comes from. */
export interface WordBankEntry {
  word: string;
  count: number;
  /** What it means, shown after a right answer (see src/data/glosses.ts). */
  gloss?: string;
  /** A word written with its vowel marks: how each of its Shevas is said (see src/data/vowelWords.ts). */
  shevas?: string;
}

/**
 * A piece of a phrase's English: its text, and which of the phrase's Hebrew
 * words it translates, counted from 1. Without a number, it's a word English
 * needs and Hebrew doesn't write.
 */
export type EnglishPiece = [text: string, word?: number];

/** A few words of a verse that go together, and their English (see src/data/phrases.ts). */
export interface PhraseText {
  /** The words as the text writes them, a space apart or joined by a maqaf. */
  he: string;
  en: EnglishPiece[];
}

/** A verse for Reading Practice: Genesis 1: its two halves, each cut into phrases. */
export interface VerseText {
  /** Where it's from, as the practice shows it: "Genesis 1:1". */
  ref: string;
  halves: PhraseText[][];
}

/** The passage a phrase practice reads from: its name as shown ("Genesis 1"), and how many verses it has. */
export interface PhrasePassage {
  name: string;
  verses: number;
  /**
   * How many verses each of the first rounds reads, the first time through, before rounds read PHRASE_ROUND_VERSES
   * (src/engine/phraseReading.ts). Left out, PHRASE_RAMP: a few at first, more as reading gets quicker. Empty, every
   * round reads PHRASE_ROUND_VERSES from the start.
   */
  ramp?: number[];
}

export interface LessonDef {
  /** Stable ID; completion is saved under it. */
  id: string;
  kind: LessonKind;
  title: string;
  /** The first page. */
  intro: Copy;
  /** Heading of the first page, when the file starts with a "##" section instead of intro text. */
  introHeading?: string;
  /** 'letters' lessons: the letters taught, in order. `letter` matches an entry in `letters`. 'vowels' lessons: the vowel marks, by name ('Kamats'). */
  letters: { letter: string; tip: Copy }[];
  /** 'reading' lessons: the pages after the first, one per `##` section of the file. */
  pages: Copy[];
  /**
   * 'reading' lessons: what each page asks straight after it, in order (a quiz,
   * a letters practice, sight reading), or nothing. Indexed by page: 0 is the
   * first page (`intro`), 1 is `pages[0]` and so on. 'letters' and 'vowels'
   * lessons: a "## Quiz" right after the intro, as `[[quiz]]`, or empty. Empty
   * for other kinds.
   */
  exercises: PageExercise[][];
  /** 'words' lessons: the words practice draws from. */
  words: WordBankEntry[];
  /** Shown on the "Lesson complete" screen, from a "## Complete" section; may be empty. */
  complete: Copy;
  /** ID of an earlier lesson that has to be complete before this one opens. */
  requires?: string;
  /**
   * 'review' lessons: ID of the earlier lesson in its section that the review
   * starts from; it quizzes the letters taught from there up to the review.
   * Without it, every letter taught earlier in the section.
   */
  reviewFrom?: string;
  /** 'review' lessons: the ways it asks about a letter, one picked at random for each (default: all three). */
  asks?: Direction[];
  /** 'review' lessons: it reviews the vowel marks its section's vowels lessons taught, instead of the letters. */
  vowels?: boolean;
  /** 'words' lessons read with their vowels: split each word into its syllables instead of typing how it reads. */
  split?: boolean;
  /** 'words' lessons read with their vowels: each word is typed a syllable at a time, with hyphens (`be-re-shit`), and shown with every mark. */
  bySyllable?: boolean;
  /** 'words' lessons read with their vowels: each word is shown as written (every mark), typed whole, and heard after each answer: Full Sight Reading. */
  full?: boolean;
  /** 'words' lessons read with their vowels: these verses are read a phrase, a half verse, then a verse at a time, a word after another (src/engine/phraseReading.ts). Its `words` are theirs. */
  phrases?: VerseText[];
  /** With `phrases`: the passage they're from, for how much of it has been read. */
  passage?: PhrasePassage;
  /** 'words' lessons: rounds it takes to complete the lesson (default ROUNDS_TO_COMPLETE). */
  roundsToComplete?: number;
  /** 'words' lessons: words in every round, when they don't grow as the rounds go on (ROUND_SIZES). */
  roundSize?: number;
  /** 'words' lessons: how each round orders its words (default 'easiest-first'). */
  wordOrder?: WordOrder;
  /** 'words' lessons: words are picked in proportion to this root of how often they occur (default FREQUENCY_ROOT, the square root; see pickWords). */
  frequencyRoot?: number;
  /**
   * 'words' lessons: make room in the planned rounds for `count` words that
   * aren't in `seen` (an earlier practice's bank; compared without points),
   * so a learner meets the new words before the lesson is complete.
   */
  freshInPlan?: { seen: WordBankEntry[]; count: number };
  /**
   * 'words' lessons: words dealt in turn to the first `rounds` rounds, which
   * always ask them, so they all come up early (each must be in the bank). The
   * rest of those rounds, and every round after, are drawn as usual, with no
   * planned rounds.
   */
  earlyRounds?: { words: WordBankEntry[]; rounds: number };
}

/**
 * How a words practice orders each round. 'easiest-first' (easiestFirst in
 * words.ts) eases someone in with short words; 'shuffled' is a random order,
 * for a practice whose learners are past that and would otherwise meet the
 * same short words first every round.
 */
export type WordOrder = 'easiest-first' | 'shuffled';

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
