import { copy, copyDoc, copySections } from '../copy/content';
import { parseTrueFalse } from '../engine/quiz';
import { nfc, stripPoints } from '../engine/hebrew';
import { asInText, phraseBankWords } from '../engine/phraseReading';
import type { Copy, Direction, LessonDef, LessonKind, PageExercise, PhrasePassage, SectionDef, VerseText, WordBankEntry, WordOrder } from '../engine/types';
import { mergeWordBanks, ROUNDS_TO_COMPLETE } from '../engine/words';
import { GENESIS_1 } from './genesis1';
import { CREATION_WORDS } from './creationWords';
import { EXCEPTION_WORDS, KAMATS_KATAN_AFTER_SYLLABLES } from './exceptionWords';
import { GLOSSES, POINTED_GLOSSES } from './glosses';
import { PHRASE_PASSAGE, PHRASE_VERSES } from './phrases';
import { PSALM_WORDS, PSALMS_PASSAGE, PSALMS_VERSES } from './psalmPhrases';
import { PSALM_2 } from './psalm2';
import { VARIANT_WORDS } from './variantWords';
import READING_WORDS from './syllableReadingWords.json';
import { ENDING_YOD_WORDS, VOWEL_WORDS } from './vowelWords';

// The course outline: which sections and lessons there are, and their order.
// Section numbers (0, 1, 1.1…) come from this order. The text is in Markdown:
//
//   src/content/sections/<id>.md   "# Title", then an optional description
//   src/content/lessons/<id>.md    "# Title", the first page, then "##" sections:
//                                    'reading' lessons: one more page per section
//                                      (no text before the first "##": that
//                                      section is page 1, with its heading),
//                                      except these, which ask about the page
//                                      just before, before the next page:
//                                      "## Quiz": true/false questions (format
//                                      in src/engine/quiz.ts);
//                                      "## Practice": a list of letters
//                                      ("- שׁ"), each asked three ways;
//                                      "## Sight Reading": a list of words
//                                      ("- שׁמים") to transliterate;
//                                      "## Sounds": a list of letters with
//                                      two sounds ("- ב"), each asking for both;
//                                      "## Syllable Split": a list of words
//                                      with their vowel marks ("- הָאָרֶץ"),
//                                      each to split into its syllables;
//                                      "## Open or Closed": the same kind of
//                                      list, each word shown split, to mark
//                                      each syllable open or closed;
//                                      "## Doubled or Not": the same kind of
//                                      list, each word asking whether its
//                                      dagesh doubles its letter ("- word:
//                                      letter" for one with several);
//                                      "## Vocal or Silent": the same, asking
//                                      whether its Sheva is said.
//                                      Headings must differ, so use
//                                      "## Quiz: <page>" for several.
//                                    'letters' lessons: one section per letter
//                                      taught, headed by the letter, holding its tip
//                                    'vowels' lessons: the same, one section per
//                                      vowel mark, headed by its name ("## Patah")
//                                    'letters' and 'vowels' lessons can start with
//                                      a "## Quiz" (or "## Quiz: <anything>")
//                                      right after the intro, asked about the
//                                      intro before the first letter's page
//                                    'review' lessons: no sections; they quiz the
//                                      section's earlier letters (from letters
//                                      lessons and pages' "## Practice"), or
//                                      those from the outline's `reviewFrom` on,
//                                      or with `vowels: true`, its vowel marks,
//                                      first a round naming each, then a round
//                                      reading each on a letter. A vowels
//                                      review can have a "## Vowel Chart"
//                                      (instructions), asked first: put each
//                                      mark in its place by quality and length
//                                    'words' lessons: no sections; the words
//                                      come from the outline's `words` (single
//                                      letters, for a letters practice), to
//                                      read, or with `split`, to split, or
//                                      with `bySyllable`, to read a syllable
//                                      at a time, or with `full`, to read
//                                      whole as written, every mark shown,
//                                      or with `phrases`, verses to read a
//                                      few words in a row
//                                  Any lesson: "## Complete", shown on the
//                                    "Lesson complete" screen (optional)
//
// A section with no lessons yet shows as "Coming soon".

interface LessonOrder {
  /** Completion is saved under this ID, so renaming it loses that lesson's progress (fine in alpha; see CLAUDE.md). Also the file name. */
  id: string;
  kind: LessonKind;
  /** 'words' lessons: the word bank, or single letters for a letters practice. */
  words?: WordBankEntry[];
  /** 'words' lessons: rounds to complete it (default ROUNDS_TO_COMPLETE). */
  roundsToComplete?: number;
  /** 'words' lessons: every round has this many words, rather than more as the rounds go on (ROUND_SIZES). */
  roundSize?: number;
  /** 'words' lessons: 'shuffled' asks each round's words in a random order, rather than shortest first (the default, 'easiest-first'). */
  wordOrder?: WordOrder;
  /** 'words' lessons: words are picked in proportion to this root of how often they occur: 3 for the cube root, which brings up rare words more than the default square root (FREQUENCY_ROOT). */
  frequencyRoot?: number;
  /** 'words' lessons: the planned rounds ask `count` words that aren't in `seen` (an earlier practice's bank), so the new words come up before the lesson is complete. */
  freshInPlan?: { seen: WordBankEntry[]; count: number };
  /** 'words' lessons: words dealt in turn to the first `rounds` rounds, which always ask them; those rounds' other words, and every later round, are drawn as usual, with no planned rounds. */
  earlyRounds?: { words: WordBankEntry[]; rounds: number };
  /** An earlier lesson that has to be complete before this one opens (locked until then). */
  requires?: string;
  /** 'review' lessons: the earlier lesson in its section the review starts from (default: the section's first). */
  reviewFrom?: string;
  /** 'review' lessons: the ways it asks about a letter (default: all three, see Direction; for a vowels review, name then translit, every mark each way). */
  asks?: Direction[];
  /**
   * 'review' lessons: review the vowel marks the section's vowels lessons taught, instead of its letters.
   * 'words' lessons: the words are written with their vowel marks and read with them (src/engine/pointedWords.ts); each needs its `shevas`.
   */
  vowels?: boolean;
  /** 'words' lessons read with their vowels: split each word into its syllables instead of typing how it reads (a syllable splitting practice). */
  split?: boolean;
  /** 'words' lessons read with their vowels: type each word a syllable at a time, with a hyphen between syllables (`be-re-shit`), and hear it after each answer. */
  bySyllable?: boolean;
  /** 'words' lessons read with their vowels: show each word as written, every dagesh and Sheva in it, to type whole (no hyphens), and hear it after each answer. */
  full?: boolean;
  /**
   * 'words' lessons read with their vowels: these verses, read a phrase, then a half verse, then a whole verse at a time,
   * a word after another (src/engine/phraseReading.ts). Its `words` are the verses' words (phraseBank).
   */
  phrases?: VerseText[];
  /** With `phrases`: the passage they're from (its name and how many verses it has), for how much of it has been read. */
  passage?: PhrasePassage;
}

interface SectionOrder {
  /** Also the file name. */
  id: string;
  lessons?: LessonOrder[];
  sections?: SectionOrder[];
}

/** The words Sight Reading reads: Genesis 1 and Psalm 2 (Genesis 1 alone has no ס). */
const SIGHT_READING = mergeWordBanks(GENESIS_1, PSALM_2);

/**
 * The words Sight Reading Syllables reads: those of Syllable Splitting's that are in syllableReadingWords.json, the ones
 * recorded for it. That file writes a word as the text does, so a kamats katan (\u05C7 in the bank) is a Kamats.
 */
const RECORDED = new Set(Object.keys(READING_WORDS).map(nfc));
const SYLLABLE_READING_WORDS = [...VOWEL_WORDS, ...EXCEPTION_WORDS, ...ENDING_YOD_WORDS].filter((w) => RECORDED.has(nfc(w.word.replace('\u05C7', '\u05B8'))));

/** The words of verses read a phrase at a time, from the pointed word bank, which says how each one's Shevas are said. */
function phraseBank(verses: VerseText[]): WordBankEntry[] {
  const pointed = new Map([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...KAMATS_KATAN_AFTER_SYLLABLES, ...CREATION_WORDS, ...PSALM_WORDS].map((w) => [asInText(w.word), w]));
  return phraseBankWords(verses).map((word) => {
    const entry = pointed.get(asInText(word));
    if (!entry) throw new Error(`src/data/phrases.ts: ${word} isn't in the pointed word bank (src/data/vowelWords.ts, src/data/exceptionWords.ts, src/data/creationWords.ts, PSALM_WORDS in src/data/psalmPhrases.ts)`);
    return entry;
  });
}

const OUTLINE: SectionOrder[] = [
  {
    id: 'introduction',
    lessons: [{ id: 'welcome', kind: 'reading' }],
  },
  {
    id: 'writing-system',
    sections: [
      {
        id: 'how-hebrew-works',
        lessons: [
          // Invention of the Alphabets. Its ID is from when it was all three, as Hebrew Writing.
          { id: 'alphabets', kind: 'reading' },
          { id: 'alphabet-generations', kind: 'reading' },
          { id: 'abjads', kind: 'reading' },
        ],
      },
      {
        id: 'letters',
        lessons: [
          { id: 'letters-intro', kind: 'reading' },
          { id: 'alphabet-1', kind: 'letters' },
          { id: 'alphabet-2', kind: 'letters' },
          { id: 'alphabet-review-alef-het', kind: 'review' },
          { id: 'alphabet-3', kind: 'letters' },
          { id: 'alphabet-4', kind: 'letters' },
          { id: 'alphabet-review-tet-pe', kind: 'review', reviewFrom: 'alphabet-3' },
          { id: 'alphabet-5', kind: 'letters' },
          { id: 'alphabet-6', kind: 'letters' },
          // Typing transliterations is left to Sight Reading Letters, straight after.
          { id: 'alphabet-review', kind: 'review', asks: ['name', 'letter'] },
          // Every letter and final form on its own, all of them each round.
          { id: 'sight-reading-letters', kind: 'words', words: letterBank('אבגדהוזחטיכךלמםנןסעפףצץקרשת'), roundsToComplete: 2 },
          // Sight Reading Words. Its ID is from when it was the only Sight Reading.
          { id: 'transliteration', kind: 'words', words: glossed(SIGHT_READING), requires: 'sight-reading-letters' },
        ],
      },
      {
        id: 'letter-variants',
        // Opens once Sight Reading is complete: the letters come first.
        lessons: [
          { id: 'sound-changes', kind: 'reading', requires: 'transliteration' },
          { id: 'fixing-spelling', kind: 'reading', requires: 'transliteration' },
          { id: 'shin-sin', kind: 'reading', requires: 'transliteration' },
          { id: 'dagesh', kind: 'reading', requires: 'transliteration' },
          { id: 'vav-vowels', kind: 'reading', requires: 'transliteration' },
          // Every letter variant the section's pages practised: שׁ שׂ, בּ ב, כּ כ, פּ פ, ו וֹ וּ.
          { id: 'letter-variants-review', kind: 'review', requires: 'transliteration' },
          // Sight Reading Words' words plus Psalm 1's, with their letter variants (שׁ, בּ, וֹ…) written in. Every round is 25 words, as many as Sight Reading Words gets to.
          // Shuffled: by now short words like על are old friends, and shortest first put them at the start of every round.
          // Cube root: common words still come up more, but less than in Sight Reading Words, so more of the rare ones get a turn.
          // freshInPlan: the two rounds that complete it ask 20 of Psalm 1's words, which Sight Reading Words doesn't have; most occur once, so otherwise they'd wait for later rounds.
          { id: 'sight-reading-variants', kind: 'words', words: glossed(VARIANT_WORDS), roundSize: 25, roundsToComplete: 2, wordOrder: 'shuffled', frequencyRoot: 3, freshInPlan: { seen: SIGHT_READING, count: 20 }, requires: 'transliteration' },
        ],
      },
      {
        id: 'vowel-marks',
        // Also opens once Sight Reading is complete. The vowel marks (niqqud) come after the letter variants.
        lessons: [
          { id: 'vowel-marks', kind: 'reading', requires: 'transliteration' },
          // Then the vowel marks a group at a time, by quality (VOWEL_GROUPS): the a vowels first,
          // then two qualities a lesson, then Sheva on its own. The vowel letters (ִי, וֹ, וּ) come later.
          { id: 'a-vowels', kind: 'vowels', requires: 'transliteration' },
          { id: 'i-e-vowels', kind: 'vowels', requires: 'transliteration' },
          { id: 'o-u-vowels', kind: 'vowels', requires: 'transliteration' },
          { id: 'sheva', kind: 'vowels', requires: 'transliteration' },
          { id: 'vowel-review', kind: 'review', vowels: true, requires: 'transliteration' },
          // The same words as Sight Reading Letter Variants, now with their vowel marks, typed with their vowels.
          // A silent Sheva and a dagesh that only doubles are hidden until the syllable lessons (VOWEL_WORDS).
          { id: 'sight-reading-vowels', kind: 'words', vowels: true, words: glossed(VOWEL_WORDS), wordOrder: 'shuffled', frequencyRoot: 3, requires: 'transliteration' },
          // Furtive Patah, kamats katan and the divine name: the words Sight Reading Vowels leaves out (EXCEPTION_WORDS).
          { id: 'exceptions', kind: 'reading', requires: 'transliteration' },
          // Sight Reading Vowels' words and the exceptions together. The first four rounds ask four exceptions each, dealt
          // in turn from EXCEPTION_WORDS so each round gets a mix, and all of them come up before the lesson is complete;
          // the rest are drawn by how often they occur, as usual.
          { id: 'sight-reading-vowels-2', kind: 'words', vowels: true, words: glossed([...VOWEL_WORDS, ...EXCEPTION_WORDS]), wordOrder: 'shuffled', frequencyRoot: 3, earlyRounds: { words: EXCEPTION_WORDS, rounds: 4 }, requires: 'transliteration' },
        ],
      },
      {
        id: 'syllables',
        // How a word splits into syllables, which is what tells a vocal Sheva from a silent one and a doubling dagesh from the
        // dagesh already taught. The first lesson splits words with neither, so every syllable closes at the end of its word.
        lessons: [
          { id: 'syllables', kind: 'reading', requires: 'transliteration' },
          // Then a dagesh that doubles its letter, which closes one syllable and starts the next. Its words have no Sheva yet.
          { id: 'doubling-dagesh', kind: 'reading', requires: 'transliteration' },
          // Then Sheva's two jobs: vocal where its letter starts a syllable, silent where it closes one. Its words show every Sheva.
          { id: 'silent-sheva', kind: 'reading', requires: 'transliteration' },
          // Splitting words into syllables, on repeat: Sight Reading Vowels 2's words and more that end in a Yod (ENDING_YOD_WORDS), but only those of more than one syllable
          // whose split the rules settle (splitPracticeWords: no Sheva after a long vowel, which turns on stress,
          // and not the divine name, which isn't read by its letters). 25 words a round (SPLIT_ROUND_SIZE), with a mix of Shevas, doubled letters and neither, and always some with a furtive Patah or an ending Yod (splitRound).
          // It has less to give round after round than sight reading, so it takes three rounds to complete.
          { id: 'syllable-splitting', kind: 'words', vowels: true, split: true, words: glossed([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...ENDING_YOD_WORDS]), roundsToComplete: 3, requires: 'transliteration' },
          // Reading whole words again, now a syllable at a time, and hearing each after it's answered. It asks the same words as Syllable Splitting,
          // 25 a round, common ones more often, like Sight Reading Vowels, and always some with a furtive Patah or an ending Yod (pickSlides). Each word needs a recording and its syllables' times before it joins (SYLLABLE_READING_WORDS).
          { id: 'sight-reading-syllables', kind: 'words', vowels: true, bySyllable: true, words: glossed(SYLLABLE_READING_WORDS), roundSize: 25, wordOrder: 'shuffled', frequencyRoot: 3, requires: 'transliteration' },
        ],
      },
      {
        id: 'wrapping-up',
        lessons: [
          // Everything the sections before taught at once: every word of Genesis 1 and Psalms 1 and 2 as written, every dagesh and
          // Sheva shown, typed whole, and heard after each answer. The exceptions too, and the two kamats katan words the exceptions
          // lesson leaves for after the syllable lessons. 25 words a round, common ones more often, like Sight Reading Syllables.
          { id: 'full-sight-reading', kind: 'words', vowels: true, full: true, words: glossed([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...KAMATS_KATAN_AFTER_SYLLABLES]), roundSize: 25, wordOrder: 'shuffled', frequencyRoot: 3, requires: 'transliteration' },
          // Then words in a row, as a verse has them: the creation narrative, Genesis 1:1–2:3, every mark shown and no hyphens. A word after another in one box, checked
          // once the last is typed, with the English filling in beside it. A verse is read a phrase at a time, then shown whole to hear
          // (phraseRound says which verses a round reads: 2 at first, growing to 5), and the phrase a missed word is in comes back before its verse is done.
          { id: 'reading-genesis-1', kind: 'words', vowels: true, phrases: PHRASE_VERSES, passage: PHRASE_PASSAGE, words: glossed(phraseBank(PHRASE_VERSES)), requires: 'transliteration' },
          // Then the same with Psalms 1 and 2, five verses a round from the start (PSALMS_PASSAGE's ramp), as the creation narrative has built up to that.
          { id: 'reading-psalms-1-2', kind: 'words', vowels: true, phrases: PSALMS_VERSES, passage: PSALMS_PASSAGE, words: glossed(phraseBank(PSALMS_VERSES)), requires: 'transliteration' },
        ],
      },
    ],
  },
];

/** Letters as a bank of one-letter words, for a letters practice. */
function letterBank(letters: string): WordBankEntry[] {
  return [...letters].map((word) => ({ word, count: 0 }));
}

/** Words a reading page's sight reading asks with their vowels, by the word as the lesson file writes it. */
const POINTED_EXERCISE_WORDS = new Map(glossed(EXCEPTION_WORDS).map((w) => [nfc(w.word), w]));

/** Words a syllable split can ask, with how their Shevas are said and their meaning, by the word as the lesson file writes it. */
const SPLIT_WORDS = new Map(glossed([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...ENDING_YOD_WORDS]).map((w) => [nfc(w.word), w]));

/** A word bank with each word's meaning from src/data/glosses.ts: a pointed word's own first, if it has one. */
function glossed(bank: WordBankEntry[]): WordBankEntry[] {
  return bank.map((entry) => ({ ...entry, gloss: POINTED_GLOSSES[nfc(entry.word)] ?? GLOSSES[stripPoints(entry.word)] ?? entry.gloss }));
}

/**
 * In a reading lesson, the sections that ask about the page before them
 * instead of being a page: "## Quiz" (true/false questions), "## Practice"
 * (letters), "## Sight Reading" (words) and "## Sounds" (letters' two sounds).
 * Anything after a colon tells several apart: "## Quiz: <anything>".
 */
const EXERCISE_SECTIONS: { heading: RegExp; kind: PageExercise['kind'] }[] = [
  { heading: /^Quiz(?::|$)/, kind: 'quiz' },
  { heading: /^Practice(?::|$)/, kind: 'letters' },
  { heading: /^Sight Reading(?::|$)/, kind: 'words' },
  { heading: /^Sounds(?::|$)/, kind: 'sounds' },
  { heading: /^Vowel Chart(?::|$)/, kind: 'chart' },
  { heading: /^Syllable Split(?::|$)/, kind: 'split' },
  { heading: /^Open or Closed(?::|$)/, kind: 'open-closed' },
  { heading: /^Doubled or Not(?::|$)/, kind: 'doubled' },
  { heading: /^Vocal or Silent(?::|$)/, kind: 'sheva' },
];
/** In any lesson, the text on its "Lesson complete" screen. */
const COMPLETE_SECTION = 'Complete';

/**
 * Why a reading page can't be renamed `name`, or null if it can: a heading that
 * starts like a quiz, practice or sight reading, or "Complete", would stop it
 * being a page.
 */
export function pageHeadingProblem(name: string): string | null {
  const heading = name.trim();
  if (heading === COMPLETE_SECTION) return `"${COMPLETE_SECTION}" is the heading for the "Lesson complete" screen's text.`;
  const exercise = EXERCISE_SECTIONS.find((e) => e.heading.test(heading));
  return exercise ? `A heading starting "${heading.split(':')[0]}" makes a ${exercise.kind === 'quiz' ? 'quiz' : 'practice'}, not a page.` : null;
}

function title(file: string): string {
  const { title } = copyDoc(file);
  if (!title) throw new Error(`src/content/${file} must start with a "# Title" line`);
  return title;
}

/**
 * The items of a "- item" list, one per line. Any other line that isn't blank
 * is a mistake in the file.
 */
function parseList(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const item = /^- (.+)$/.exec(line)?.[1].trim();
      if (!item) throw new Error(`"${line}" isn't a list item ("- …")`);
      return item;
    });
}

/** A word for the syllable practices, as Sight Reading Vowels reads it: one from its bank brings how its Shevas are said. */
const pointedEntry = (word: string): WordBankEntry => SPLIT_WORDS.get(nfc(word)) ?? { word: nfc(word), count: 0, shevas: '', gloss: GLOSSES[stripPoints(word)] };

/** What an exercise section asks, read from its text. Throws on a line that doesn't fit. */
function parseExercise(kind: PageExercise['kind'], source: Copy): PageExercise {
  switch (kind) {
    case 'quiz':
      return { kind, source, questions: parseTrueFalse(source.text) };
    case 'letters':
    case 'sounds':
      return { kind, source, letters: parseList(source.text).map(nfc) };
    case 'chart':
      return { kind, source };
    case 'split':
    case 'open-closed': {
      const words = parseList(source.text).map(pointedEntry);
      return kind === 'split' ? { kind, source, words } : { kind, source, words };
    }
    case 'doubled':
    case 'sheva': {
      // "- word", or "- word: letter" for a word with more than one dagesh (or Sheva).
      const words = parseList(source.text).map((line) => {
        const [word, letter] = line.split(':').map((s) => s.trim());
        return { ...pointedEntry(word), ...(letter ? { letter: nfc(letter) } : {}) };
      });
      return { kind, source, words };
    }
    case 'words':
      // A word's meaning is its unpointed spelling's, from src/data/glosses.ts. A word from
      // src/data/exceptionWords.ts is read with its vowels, as Sight Reading Vowels reads them.
      return {
        kind,
        source,
        words: parseList(source.text).map((word) => POINTED_EXERCISE_WORDS.get(nfc(word)) ?? { word: nfc(word), count: 0, gloss: GLOSSES[stripPoints(word)] }),
      };
  }
}

const exerciseSize = (exercise: PageExercise) =>
  exercise.kind === 'quiz'
    ? exercise.questions.length
    : 'words' in exercise
      ? exercise.words.length
      : exercise.kind === 'chart'
        ? 1 // the vowel marks come from the lessons before it
        : exercise.letters.length;

/**
 * A reading lesson's pages and what each asks after it. `intro` is the text
 * before the first "##"; when it's empty, the first section is page 1. A quiz,
 * practice or sight reading section belongs to the page before it; several in
 * a row are asked in that order.
 */
export function readingPages(
  file: string,
  intro: Copy,
  sections: Copy[],
): { pages: Copy[]; introHeading?: string; exercises: PageExercise[][] } {
  const pages: Copy[] = intro.text.trim() ? [intro] : [];
  const exercises: PageExercise[][] = pages.map(() => []);
  for (const section of sections) {
    const kind = EXERCISE_SECTIONS.find((e) => e.heading.test(section.section ?? ''))?.kind;
    if (!kind) {
      pages.push(section);
      exercises.push([]);
      continue;
    }
    const where = `src/content/${file}, ## ${section.section}`;
    if (kind === 'chart') throw new Error(`${where}: only a vowels review has a vowel chart`);
    if (pages.length === 0) throw new Error(`${where}: this goes after the page it asks about, and there's no page before it`);
    const before = exercises.at(-1)!;
    if (before.at(-1)?.kind === kind) throw new Error(`${where}: it follows another section of the same kind; put them in one section`);
    let exercise: PageExercise;
    try {
      exercise = parseExercise(kind, section);
    } catch (e) {
      throw new Error(`${where}: ${(e as Error).message}`);
    }
    if (exerciseSize(exercise) === 0) throw new Error(`${where}: nothing to ask`);
    if (exercise.kind === 'letters' && exercise.letters.length < 2) throw new Error(`${where}: a practice needs at least two letters, to pick between`);
    // A letter's own two sounds plus two of the others' make the four to pick from.
    if (exercise.kind === 'sounds' && exercise.letters.length < 2) throw new Error(`${where}: a sounds practice needs at least two letters, for the sounds that aren't right`);
    const listed = exercise.kind === 'quiz' || exercise.kind === 'chart' ? [] : 'words' in exercise ? exercise.words.map((w) => w.word) : exercise.letters;
    const twice = listed.find((item, i) => listed.indexOf(item) !== i);
    if (twice) throw new Error(`${where}: ${twice} is listed twice`);
    before.push(exercise);
  }
  if (pages.length === 0) return { pages: [intro], exercises: [[]] };
  return { pages, introHeading: pages[0] === intro ? undefined : pages[0].section!, exercises };
}

/**
 * A letters or vowels lesson's "## Quiz" on its intro, if it has one: the
 * first section, asked before the first letter's page. Its other sections are
 * the letters it teaches. Any other quiz, practice or sight reading section is a
 * mistake, since it would be read as a letter.
 */
export function introQuiz(file: string, sections: Copy[]): { quiz?: PageExercise; letters: Copy[] } {
  sections.forEach((section, i) => {
    const kind = EXERCISE_SECTIONS.find((e) => e.heading.test(section.section ?? ''))?.kind;
    if (kind && (kind !== 'quiz' || i > 0)) {
      throw new Error(`src/content/${file}, ## ${section.section}: this kind of lesson only asks a "## Quiz", right after the intro`);
    }
  });
  const first = sections[0];
  if (!first || !EXERCISE_SECTIONS[0].heading.test(first.section ?? '')) return { letters: sections };
  const where = `src/content/${file}, ## ${first.section}`;
  let quiz: PageExercise;
  try {
    quiz = parseExercise('quiz', first);
  } catch (e) {
    throw new Error(`${where}: ${(e as Error).message}`);
  }
  if (exerciseSize(quiz) === 0) throw new Error(`${where}: nothing to ask`);
  return { quiz, letters: sections.slice(1) };
}

/**
 * A vowels review's "## Vowel Chart", if it has one: its only section, asked
 * right after the intro, before the questions. A review has no other sections.
 */
export function reviewChart(file: string, sections: Copy[], vowels: boolean): PageExercise | undefined {
  const [first, ...rest] = sections;
  if (!first) return undefined;
  const where = `src/content/${file}, ## ${first.section}`;
  const isChart = EXERCISE_SECTIONS.find((e) => e.heading.test(first.section ?? ''))?.kind === 'chart';
  if (!isChart || rest.length > 0) throw new Error(`src/content/${file}: a review lesson has no sections, except a "## Vowel Chart" in a vowels review`);
  if (!vowels) throw new Error(`${where}: only a vowels review (\`vowels: true\`) has a vowel chart`);
  return parseExercise('chart', first);
}

function lessonFromFile({ id, kind, words = [], requires, reviewFrom, asks, vowels, split, bySyllable, full, phrases, passage, roundsToComplete, roundSize, wordOrder, frequencyRoot, freshInPlan, earlyRounds }: LessonOrder): LessonDef {
  const file = `lessons/${id}.md`;
  const all = copySections(file);
  // The copy editor saves a section by its heading, so two with the same heading can't both be edited.
  const headings = all.map((s) => s.section);
  const repeated = headings.find((h, i) => headings.indexOf(h) !== i);
  if (repeated) throw new Error(`src/content/${file}: two sections are headed "## ${repeated}"; give each its own heading`);
  const complete = all.find((s) => s.section === COMPLETE_SECTION) ?? { text: '', file, section: COMPLETE_SECTION };
  const parts = all.filter((s) => s.section !== COMPLETE_SECTION);
  // Letters and vowels lessons: a quiz on the intro, then a section per letter.
  const { quiz, letters: sections } = kind === 'letters' || kind === 'vowels' ? introQuiz(file, parts) : { quiz: undefined, letters: parts };
  if (kind === 'letters' && sections.length === 0) throw new Error(`src/content/${file}: a letters lesson needs a "## letter" section per letter`);
  if (kind === 'vowels' && sections.length === 0) throw new Error(`src/content/${file}: a vowels lesson needs a "## <vowel name>" section per vowel mark`);
  if (kind === 'words' && sections.length > 0) throw new Error(`src/content/${file}: a words lesson has no sections`);
  const chart = kind === 'review' ? reviewChart(file, sections, !!vowels) : undefined;
  if (kind === 'words' && words.length === 0) throw new Error(`Lesson ${id}: a words lesson needs \`words\` in the outline`);
  if ((reviewFrom || asks) && kind !== 'review') throw new Error(`Lesson ${id}: only a review lesson has \`reviewFrom\` or \`asks\``);
  if (asks?.length === 0) throw new Error(`Lesson ${id}: \`asks\` needs at least one way to ask`);
  if (vowels && kind !== 'review' && kind !== 'words') throw new Error(`Lesson ${id}: only a review or words lesson has \`vowels\``);
  if (kind === 'words' && vowels && words.some((w) => w.shevas === undefined)) throw new Error(`Lesson ${id}: a words lesson read with its vowels needs every word's \`shevas\``);
  if (split && !(kind === 'words' && vowels)) throw new Error(`Lesson ${id}: only a words lesson read with its vowels (\`vowels: true\`) has \`split\``);
  if (bySyllable && !(kind === 'words' && vowels && !split)) throw new Error(`Lesson ${id}: only a words lesson read with its vowels (\`vowels: true\`), and not split, has \`bySyllable\``);
  if (full && !(kind === 'words' && vowels && !split && !bySyllable)) throw new Error(`Lesson ${id}: only a words lesson read with its vowels (\`vowels: true\`), and not split or read by syllable, has \`full\``);
  if (phrases && !(kind === 'words' && vowels && !split && !bySyllable && !full)) throw new Error(`Lesson ${id}: only a words lesson read with its vowels (\`vowels: true\`), and not split, by syllable or full, has \`phrases\``);
  if (phrases && (roundsToComplete !== undefined || roundSize !== undefined || wordOrder !== undefined || frequencyRoot !== undefined || freshInPlan !== undefined || earlyRounds !== undefined))
    throw new Error(`Lesson ${id}: a phrase practice reads its verses in order, a few a round (phraseRound), so \`roundsToComplete\`, \`roundSize\`, \`wordOrder\`, \`frequencyRoot\`, \`freshInPlan\` and \`earlyRounds\` do nothing there`);
  if (split && (wordOrder !== undefined || frequencyRoot !== undefined || freshInPlan !== undefined || earlyRounds !== undefined))
    throw new Error(`Lesson ${id}: a syllable splitting practice deals its rounds by topic (splitRound), so \`wordOrder\`, \`frequencyRoot\`, \`freshInPlan\` and \`earlyRounds\` do nothing there`);
  if (vowels && reviewFrom) throw new Error(`Lesson ${id}: a vowels review asks every vowel mark the section taught, so \`reviewFrom\` does nothing there`);
  // 'length' and 'quality' are only for a vowel mark; a letters review asks about letters, which have neither.
  for (const way of ['length', 'quality'] as const)
    if (!vowels && asks?.includes(way)) throw new Error(`Lesson ${id}: a review asks about letters, which have no \`${way}\` to ask`);
  if (roundsToComplete !== undefined && kind !== 'words') throw new Error(`Lesson ${id}: only a words lesson has \`roundsToComplete\``);
  if (roundsToComplete !== undefined && !(Number.isInteger(roundsToComplete) && roundsToComplete > 0)) throw new Error(`Lesson ${id}: \`roundsToComplete\` needs a whole number above 0, not ${roundsToComplete}`);
  if (roundSize !== undefined && kind !== 'words') throw new Error(`Lesson ${id}: only a words lesson has \`roundSize\``);
  if (frequencyRoot !== undefined && kind !== 'words') throw new Error(`Lesson ${id}: only a words lesson has \`frequencyRoot\``);
  if (frequencyRoot !== undefined && !(Number.isFinite(frequencyRoot) && frequencyRoot >= 1)) throw new Error(`Lesson ${id}: \`frequencyRoot\` needs a number of 1 or more, not ${frequencyRoot}`);
  if (wordOrder !== undefined && kind !== 'words') throw new Error(`Lesson ${id}: only a words lesson has \`wordOrder\``);
  // A letters practice asks every letter each round, in a random order, unweighted: it has no use for either.
  const lettersOnly = words.length > 0 && words.every((w) => Array.from(w.word).length === 1);
  if (freshInPlan !== undefined && (kind !== 'words' || lettersOnly)) throw new Error(`Lesson ${id}: only a words practice has \`freshInPlan\``);
  if (freshInPlan !== undefined && !(Number.isInteger(freshInPlan.count) && freshInPlan.count > 0)) throw new Error(`Lesson ${id}: \`freshInPlan.count\` needs a whole number above 0, not ${freshInPlan.count}`);
  if (earlyRounds !== undefined && (kind !== 'words' || lettersOnly)) throw new Error(`Lesson ${id}: only a words practice has \`earlyRounds\``);
  if (earlyRounds !== undefined && freshInPlan !== undefined) throw new Error(`Lesson ${id}: a lesson with \`earlyRounds\` plans no rounds, so \`freshInPlan\` does nothing there`);
  // Every early word has to come up before the lesson is complete.
  if (earlyRounds !== undefined && !(Number.isInteger(earlyRounds.rounds) && earlyRounds.rounds > 0 && earlyRounds.rounds <= (roundsToComplete ?? ROUNDS_TO_COMPLETE)))
    throw new Error(`Lesson ${id}: \`earlyRounds.rounds\` needs a whole number from 1 to the rounds it takes to complete, not ${earlyRounds.rounds}`);
  if (lettersOnly && (wordOrder !== undefined || frequencyRoot !== undefined)) throw new Error(`Lesson ${id}: a letters practice asks every letter in a random order, so \`wordOrder\` and \`frequencyRoot\` do nothing there`);
  if (roundSize !== undefined && !(Number.isInteger(roundSize) && roundSize > 0)) throw new Error(`Lesson ${id}: \`roundSize\` needs a whole number above 0, not ${roundSize}`);
  const intro = copy(file, null);
  const reading = kind === 'reading' ? readingPages(file, intro, sections) : undefined;
  return {
    id,
    kind,
    title: title(file),
    intro: reading ? reading.pages[0] : intro,
    introHeading: reading?.introHeading,
    letters: kind === 'letters' || kind === 'vowels' ? sections.map((tip) => ({ letter: tip.section!, tip })) : [],
    pages: reading ? reading.pages.slice(1) : [],
    exercises: reading ? reading.exercises : quiz ? [[quiz]] : chart ? [[chart]] : [],
    words: kind === 'words' ? words : [],
    complete,
    requires,
    reviewFrom,
    asks,
    vowels,
    split,
    bySyllable,
    full,
    phrases,
    passage,
    roundsToComplete,
    roundSize,
    wordOrder,
    frequencyRoot,
    freshInPlan,
    earlyRounds,
  };
}

function sectionFromFile({ id, lessons = [], sections = [] }: SectionOrder): SectionDef {
  const file = `sections/${id}.md`;
  return {
    id,
    title: title(file),
    intro: copy(file, null),
    lessons: lessons.map(lessonFromFile),
    sections: sections.map(sectionFromFile),
  };
}

export const course: SectionDef[] = OUTLINE.map(sectionFromFile);

/**
 * Letters, and vowel marks, that are easy to confuse. Practice prefers these
 * as wrong answers, so you learn to tell them apart.
 */
export const LOOK_ALIKES: string[][] = [
  ['ב', 'כ', 'פ'],
  ['ג', 'נ'],
  ['ד', 'ר', 'ך'],
  ['ה', 'ח', 'ת', 'ק'],
  ['ו', 'ז', 'י', 'ן'],
  ['ם', 'ס', 'מ'],
  ['ע', 'צ'],
  ['שׂ', 'שׁ'],
  // A letter with and without the dagesh that hardens it
  ['בּ', 'ב'],
  ['כּ', 'כ'],
  ['פּ', 'פ'],
  // The same three with the dagesh
  ['בּ', 'כּ', 'פּ'],
  // Vav, and Vav as a vowel letter: a dot on top (o) or in it (u)
  ['ו', 'וֹ', 'וּ'],
  ['ך', 'ן'],
  // Vowel marks: the a vowels and Hataf kamats, which is Kamats with a Sheva beside it
  ['ָ', 'ַ', 'ֲ', 'ֳ'],
  // Sheva, and the hataf vowels that have one in them
  ['ְ', 'ֲ', 'ֱ', 'ֳ'],
  // Dots under the letter: Hirik, Tsere and Seggol, and Hataf seggol, which has a Seggol in it
  ['ִ', 'ֵ', 'ֶ', 'ֱ'],
  // Three dots under the letter: Seggol's in a triangle, Kubbuts' slanting
  ['ֶ', 'ֻ'],
  // One dot: Hirik under the letter, Holam above it
  ['ִ', 'ֹ'],
  // A final form and its ordinary form
  ['כ', 'ך'],
  ['נ', 'ן'],
  ['פ', 'ף'],
  ['צ', 'ץ'],
];
