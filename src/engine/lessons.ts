// The course: sections of lessons, built from the outline and its text. Letter
// lessons end with practice that lasts until every question has been answered
// correctly; a missed question comes back a few questions later. Names and
// letters are multiple choice; transliterations are typed.

import { isMark, nfc, SHEWA, stripPoints } from './hebrew';
import type { TrueFalse } from './quiz';
import { shuffle } from './srs';
import type { Copy, Direction, LessonKind, LetterEntry, PhrasePassage, SectionDef, VowelEntry, VowelLength, VowelQuality, WordBankEntry } from './types';
import { pointedWordItem } from './pointedWords';
import { asInText, buildPhrases, phraseRounds, type PhraseVerse } from './phraseReading';
import { doubledQuestion, isSettled, shevaQuestion, splitWord, type DoubledQuestion, type ShevaQuestion, type SplitWord } from './syllables';
import { GUTTURALS, lettersFor, syllable, vowelMarks, type Syllable } from './vowelMarks';
import { BARE_SHIN, findMixUp, FREQUENCY_ROOT, letterTable, normalizeAnswer, readingsOf, ROUNDS_TO_COMPLETE, wordItem, wordsInRound, type MixUp, type WordItem, type WordLetter, type WordOrder, type FreshWords } from './words';

export type { Direction } from './types';

export interface LessonItem {
  /** The letter as written, NFC. Also the item's ID. */
  id: string;
  name: string;
  /** Pointed Hebrew name, for audio. */
  hebrewName: string;
  /** Transliteration of the Hebrew name. */
  nameTranslit: string;
  /** Its transliteration; `also` holds any others that are just as right (ב: b, also v). */
  translit: string;
  also: string[];
  sound: string;
  /** How to recognize it. */
  tip: Copy;
  /**
   * A vowel mark, not a letter: its `id` is the mark alone, and it's shown on
   * this letter, Alef, which is silent (see `shownAs`).
   */
  carrier?: string;
  /** A vowel mark's length, as grammar books label it (its card's `kind`). */
  length?: VowelLength;
  /**
   * A vowel mark's quality (its card's `vowelClass`), only in a vowels lesson
   * that teaches more than one, where it's asked: the a vowels are all `a`.
   */
  quality?: VowelQuality;
}

/** The vowel lengths, in the order a length question offers them. */
export const VOWEL_LENGTHS: VowelLength[] = ['long', 'short', 'reduced'];

/** The letter a vowel mark is shown on, on its own: Alef is silent, so אָ sounds like the vowel alone. */
export const VOWEL_CARRIER = 'א';

/** How an item is written: a letter as itself, a vowel mark on its carrier (אָ). */
export const shownAs = (item: Pick<LessonItem, 'id' | 'carrier'>): string => (item.carrier ? nfc(item.carrier + item.id) : item.id);

export interface Lesson {
  id: string;
  kind: LessonKind;
  /** 1-based position in its section. */
  number: number;
  /** ID of the section it's in. */
  section: string;
  /** Title of the section it's in. */
  sectionTitle: string;
  title: string;
  /** The first page. */
  intro: Copy;
  /** Heading of the first page, if it has its own (otherwise the lesson title is shown). */
  introHeading?: string;
  /** Reading lessons: the pages after the first. */
  pages: Copy[];
  /** Reading lessons: what each page asks straight after it, in order. Index 0 is the first page (`intro`), 1 is `pages[0]`… Letters and vowels lessons: at most a quiz on the intro. A vowels review: at most a vowel chart on the intro. */
  exercises: Exercise[][];
  /** Shown on the "Lesson complete" screen; may be empty. */
  complete: Copy;
  /** Letters (or vowel marks) taught on their own pages; empty except in letters and vowels lessons. */
  items: LessonItem[];
  /**
   * The letters shown on the lesson's card in the course: its letters, or for a
   * lesson whose pages practise letters with a diacritic (שׁ, בּ), those.
   */
  preview: LessonItem[];
  review: boolean;
  /**
   * What the practice asks about: the lesson's letters, or for a review, the
   * vowel marks its section taught (a vowels review), or the
   * letters taught earlier in its section (from its `reviewFrom` lesson on, if
   * it has one), by letters lessons or by a reading page's practice (שׁ, בּ, וֹ).
   */
  practiceItems: LessonItem[];
  /** Every letter taught so far in the course, this lesson included. Wrong answers come from here. */
  known: LessonItem[];
  /**
   * Review lessons: the ways a question can ask about a letter; each question
   * picks one at random. A vowels review (`everyWay`) asks every mark each way
   * instead, a round per way, in order.
   */
  asks: Direction[];
  /** A vowels review: ask every item each of the `asks` ways, a round per way, rather than once in a random one. */
  everyWay: boolean;
  /** Words lessons: the word bank practice draws from. */
  words: WordItem[];
  /**
   * Vowels lessons: every syllable each vowel mark makes (by the mark's id), on
   * every letter it goes on, for the practice's typed questions. Empty otherwise.
   */
  syllables: Record<string, Syllable[]>;
  /**
   * Vowels lessons: the qualities its vowel marks have, in the order they're
   * taught (`i`, `e`), when there's more than one to tell apart. Empty otherwise.
   */
  qualities: VowelQuality[];
  /** Words lessons: how its rounds go. */
  rounds?: Rounds;
  /** ID of an earlier lesson that has to be complete before this one opens. */
  requires?: string;
}

export interface Section {
  id: string;
  /** '0', '1', '1.2'…, from its place in the outline. */
  number: string;
  title: string;
  intro: Copy;
  lessons: Lesson[];
  sections: Section[];
}

/**
 * What a reading lesson asks straight after a page (see PageExercise), ready
 * to ask. 'letters': the letters, as the lessons teach them, their notes from
 * the Letters cards as their tips. 'words': the words, and every letter the
 * answers can be read as: those taught so far, and the ones with marks in the
 * words (שׁ, שׂ), for spotting look-alikes. 'sounds': letters with two sounds,
 * as the Letters lessons first taught them (ב b and v), to pick both of.
 * 'chart': the names of the vowel marks taught so far in the section, to
 * place in the chart. 'split': words read with their vowels, each to split
 * into its syllables. 'open-closed': the same, shown split, each syllable to
 * mark open or closed. 'doubled': words with one letter picked out, to say
 * whether its dagesh doubles it. 'sheva': the same, to say whether its Sheva is said.
 */
export type Exercise =
  | { kind: 'quiz'; source: Copy; questions: TrueFalse[] }
  | { kind: 'letters'; source: Copy; items: LessonItem[] }
  | { kind: 'words'; source: Copy; words: WordItem[]; known: LessonItem[] }
  | { kind: 'sounds'; source: Copy; items: TaughtLetter[] }
  | { kind: 'chart'; source: Copy; marks: string[] }
  | { kind: 'split'; source: Copy; words: SplitWord[] }
  | { kind: 'open-closed'; source: Copy; words: SplitWord[] }
  | { kind: 'doubled'; source: Copy; words: DoubledQuestion[] }
  | { kind: 'sheva'; source: Copy; words: ShevaQuestion[] };

/** A words lesson's rounds. */
export interface Rounds {
  /** Rounds it takes to complete the lesson; any after that are extra practice. */
  toComplete: number;
  /** A letters practice: its bank is single letters, and every round asks each of them on its own (no words). */
  lettersOnly: boolean;
  /** Words in every round, when that doesn't grow as the rounds go on (wordsInRound). */
  size?: number;
  /** How each round orders its words (WordOrder): shortest first unless the lesson says otherwise. */
  order: WordOrder;
  /** The root of a word's count that it's picked in proportion to (FREQUENCY_ROOT unless the lesson says otherwise; see pickWords). */
  frequencyRoot: number;
  /** Words new to the learner that the planned rounds make room for (see plannedRounds). */
  fresh?: FreshWords;
  /** Words the first rounds always ask, a list per round (NFC, as in `words`); no rounds are planned (see roundPlan). */
  early?: string[][];
  /** A syllable splitting practice: its words, to split into syllables rather than read (see splitRound). */
  split?: SplitWord[];
  /** Each word is typed a syllable at a time, and heard after each answer (src/engine/syllableReading.ts). */
  bySyllable?: boolean;
  /** Full Sight Reading: each word is shown as written, typed whole, and heard after each answer (readWhole in src/engine/syllableReading.ts). */
  full?: boolean;
  /** A phrase practice: its verses, read a phrase at a time (see phraseRound). */
  phrases?: PhraseVerse[];
  /** A phrase practice: the passage its verses are from (see versesRead). */
  passage?: PhrasePassage;
}

/** A letter as the lessons teach it: everything on its lesson page but the tip. */
export type TaughtLetter = Omit<LessonItem, 'tip'>;

/**
 * A letter as the lessons teach it, from its card in the alphabet data (keyed by
 * NFC letter), with the card's `taught` laid over it. A bare ש is taught as one
 * letter, from Shin's card (its `taught` adds Sin's s). A letter with a mark
 * (שׁ, שׂ, בּ) is just its card: the mark says which sound it has. With
 * `asCard`, so is a bare letter that has a card of its own: ב is Vet, v, as
 * the Dagesh lesson teaches it.
 */
export function taughtLetter(letter: string, byLetter: Map<string, LetterEntry>, asCard = false): TaughtLetter | undefined {
  const own = byLetter.get(nfc(letter));
  const entry = own ?? (nfc(letter) === 'ש' ? byLetter.get(nfc(BARE_SHIN)) : undefined);
  if (!entry) return undefined;
  const taught = (asCard && own) || Array.from(nfc(letter)).some(isMark) ? entry : { ...entry, ...entry.taught };
  return {
    id: nfc(letter),
    name: taught.name,
    hebrewName: nfc(taught.hebrewName),
    nameTranslit: taught.nameTranslit,
    translit: taught.translit,
    also: taught.also ?? [],
    sound: taught.sound,
  };
}

/** Holam, whose dot above the letter would hide in Sin's. */
const HOLAM = '\u05B9';

/** The letters with a dagesh form that sounds different (בּ b, ב v): a syllable on one is read both ways. */
const HARDENED = ['ב', 'כ', 'פ'];

/**
 * Every syllable a vowel mark makes, on every letter it goes on (lettersFor):
 * ב כ פ with and without their dagesh, ש as Shin and as Sin (Holam only on Shin).
 * Sheva, read as vocal, is left off א ה ח ע: a Sheva under one of them is
 * silent, since a vocal one there is written as a hataf vowel instead.
 */
export function syllablesOf(vowel: VowelEntry, byLetter: Map<string, LetterEntry>): Syllable[] {
  const letters = lettersFor(vowel).filter((letter) => vowel.sign !== SHEWA || !GUTTURALS.includes(letter));
  return letters.flatMap((letter) => {
    if (HARDENED.includes(letter)) return [false, true].map((dagesh) => syllable(letter, { dagesh }, vowel, byLetter));
    // Holam's dot sits where Sin's does, so שׂ with Holam looks like a bare שׂ: it's only asked on Shin.
    if (letter === 'ש') return (vowel.sign === HOLAM ? (['shin'] as const) : (['shin', 'sin'] as const)).map((dot) => syllable(letter, { dot }, vowel, byLetter));
    return [syllable(letter, {}, vowel, byLetter)];
  });
}

/** A vowel mark's quality: its vowel class, `a` to `u`. A lesson that asks quality needs one for every vowel mark it teaches. */
/**
 * A words lesson's `earlyRounds` words as its practice has them (`items`, made
 * from `bank` in order, which can show a word differently, like without a
 * silent Sheva), dealt in turn to its first `rounds` rounds, so words listed
 * together are spread out. Throws if one isn't in the bank, or if a round gets
 * more than it holds.
 */
function earlyRoundWords(id: string, bank: WordBankEntry[], items: WordItem[], { words, rounds }: { words: WordBankEntry[]; rounds: number }, size: (round: number) => number): string[][] {
  const dealt: string[][] = Array.from({ length: rounds }, () => []);
  words.forEach((entry, i) => {
    const at = bank.findIndex((w) => nfc(w.word) === nfc(entry.word));
    if (at < 0) throw new Error(`Lesson ${id}: ${entry.word} is in \`earlyRounds\` but not in its words`);
    dealt[i % rounds].push(items[at].word);
  });
  dealt.forEach((round, i) => {
    if (round.length > size(i)) throw new Error(`Lesson ${id}: round ${i + 1} holds ${size(i)} words, too few for its ${round.length} from \`earlyRounds\``);
  });
  return dealt;
}

/**
 * The words a syllable splitting practice asks, from its bank: each shown as
 * written, every dagesh and Sheva in it (`everyMark`), and split. Only those of
 * more than one syllable, whose split the rules settle (isSettled). Not the
 * divine name, which isn't read by its letters, nor a Sheva after a long vowel,
 * which turns on stress. Throws if that leaves none.
 */
export function splitPracticeWords(id: string, bank: WordBankEntry[], table: Map<string, WordLetter>, vowels: VowelEntry[]): { item: WordItem; split: SplitWord }[] {
  const asked = bank.flatMap((w) => {
    let item: WordItem;
    try {
      item = pointedWordItem({ ...w, shevas: w.shevas ?? '' }, table, vowels, { everyMark: true });
    } catch (e) {
      throw new Error(`Lesson ${id}: ${(e as Error).message}`);
    }
    if (item.pointed?.divine) return [];
    const split = splitWord(item);
    return split.breaks.length > 0 && isSettled(split) ? [{ item, split }] : [];
  });
  if (asked.length === 0) throw new Error(`Lesson ${id}: none of its words splits into syllables the rules settle`);
  return asked;
}

function qualityOf(vowel: VowelEntry): VowelQuality {
  if (!vowel.vowelClass) throw new Error(`${vowel.name} has no quality (\`vowelClass\`), so it can't share a lesson that asks about quality`);
  return vowel.vowelClass.toLowerCase() as VowelQuality;
}

/**
 * The course, ready to teach: `letters` are the letter cards it reads, and
 * `vowels` the vowel cards, for the vowels lessons (only their vowel marks are
 * taught; see vowelMarks).
 */
export function buildCourse(defs: SectionDef[], letters: LetterEntry[], vowels: VowelEntry[] = []): Section[] {
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  const marks = vowelMarks(vowels);
  /** A vowel mark as a lesson item, shown on Alef, with `tip` (by default its card's note). */
  const vowelItem = (vowel: VowelEntry, tip: Copy = vowel.note ?? { text: '', file: 'notes/vowels.md', section: vowel.name }): LessonItem => ({
    id: nfc(vowel.sign),
    name: vowel.name,
    hebrewName: nfc(vowel.hebrewName ?? ''),
    nameTranslit: vowel.nameTranslit ?? '',
    translit: vowel.translit,
    also: [],
    sound: vowel.sound,
    tip,
    carrier: VOWEL_CARRIER,
    length: vowel.kind === 'vowel letter' ? undefined : vowel.kind,
  });
  /**
   * Every vowel mark, for a vowels lesson's wrong answers: Vowel Marks
   * introduced them all, and the look-alikes (Kamats and Hataf kamats) are
   * what's worth telling apart.
   */
  const allVowels = marks.map((v) => vowelItem(v));
  /** Vowel marks in play, then the rest of them, for wrong answers. */
  const withAllVowels = (vowels: LessonItem[]) => [...vowels, ...allVowels.filter((v) => !vowels.some((i) => i.id === v.id))];
  const table = letterTable(letters);
  const known: LessonItem[] = []; // in course order: a section's lessons, then its subsections
  /** Letters a page's practice has taught as their own card (בּ, ב Vet), in course order. */
  const practised: LessonItem[] = [];
  /**
   * Bare letters sight reading reads as their own card, one sound: those whose
   * dagesh form a practice has taught (ב is then v, as there's no dot).
   */
  const asWritten = new Set<string>();

  const build = (def: SectionDef, number: string): Section => {
    const taughtHere: LessonItem[] = [];
    /** The vowel marks the section's vowels lessons have taught so far, in order, for a vowels review. */
    const vowelsHere: { vowel: VowelEntry; item: LessonItem }[] = [];
    /** Lesson ID → how many letters the section had taught before it: where a review from that lesson starts. */
    const startsAt = new Map<string, number>();
    const lessons = def.lessons.map((lesson, i): Lesson => {
      startsAt.set(lesson.id, taughtHere.length);
      const vowelLesson = lesson.kind === 'vowels';
      const lessonVowels = vowelLesson
        ? lesson.letters.map(({ letter: name, tip }) => {
            const vowel = marks.find((v) => v.name === name);
            if (!vowel) throw new Error(`Lesson ${lesson.id}: no vowel mark named "${name}" in the alphabet data`);
            if (!vowel.hebrewName) throw new Error(`Lesson ${lesson.id}: ${name} needs its \`hebrewName\` in the alphabet data, for its audio`);
            return { vowel, item: vowelItem(vowel, tip) };
          })
        : [];
      // The qualities taught here, in order: asked about only when there's more than one.
      // (Sheva has none, so a lesson on Sheva alone asks no quality.)
      const taughtQualities = [...new Set(lessonVowels.flatMap(({ vowel }) => (vowel.vowelClass ? [qualityOf(vowel)] : [])))];
      const qualities = taughtQualities.length > 1 ? taughtQualities : [];
      if (qualities.length > 0) for (const v of lessonVowels) v.item.quality = qualityOf(v.vowel);
      const items = vowelLesson
        ? lessonVowels.map((v) => v.item)
        : lesson.letters.map(({ letter, tip }): LessonItem => {
            const taught = taughtLetter(letter, byLetter);
            if (!taught) throw new Error(`Lesson ${lesson.id}: no letter ${letter} in the alphabet data`);
            return { ...taught, tip };
          });
      const before = [...taughtHere];
      // Vowel marks aren't letters: they stay out of the letters' wrong answers and reviews.
      if (!vowelLesson) {
        taughtHere.push(...items);
        known.push(...items);
      }
      vowelsHere.push(...lessonVowels);
      const review = lesson.kind === 'review';
      // A vowels review: every vowel mark the section taught, each with its quality, as there's more than one.
      const vowelReview = review && !!lesson.vowels;
      const reviewedVowels = vowelReview ? vowelsHere.map(({ vowel, item }) => ({ vowel, item: { ...item, quality: vowel.vowelClass ? qualityOf(vowel) : undefined } })) : [];
      if (vowelReview && reviewedVowels.length === 0) throw new Error(`Lesson ${lesson.id}: a vowels review needs a vowels lesson before it in its section`);
      let reviewed = vowelReview ? reviewedVowels.map((v) => v.item) : before;
      if (review && lesson.reviewFrom) {
        const start = lesson.reviewFrom === lesson.id ? undefined : startsAt.get(lesson.reviewFrom);
        if (start === undefined) throw new Error(`Lesson ${lesson.id}: reviewFrom ${lesson.reviewFrom} isn't an earlier lesson in its section`);
        reviewed = before.slice(start);
      }
      // Read as written once a practice has taught a letter's dagesh form: a bare ב is then Vet, v.
      const lessonTable = asWritten.size ? letterTable(letters, asWritten) : table;
      const toWord = (w: WordBankEntry) => {
        try {
          // Read with its vowels: the shevas say which Shevas are said (src/engine/pointedWords.ts).
          // Read a syllable at a time, or in Full Sight Reading, it's shown with every mark: a doubled letter and a silent Sheva are part of how it splits and how it reads.
          // Read in a phrase, it's shown as the text has it.
          if (w.shevas !== undefined) return pointedWordItem({ ...w, shevas: w.shevas }, lessonTable, vowels, { everyMark: lesson.bySyllable || lesson.full || !!lesson.phrases });
          return wordItem(w, lessonTable);
        } catch (e) {
          throw new Error(`Lesson ${lesson.id}: ${(e as Error).message}`);
        }
      };
      /** A letter as its own card (one sound), with the card's note as its tip, for a page's practice. */
      const noted = (letter: string): LessonItem => {
        const taught = taughtLetter(letter, byLetter, true);
        if (!taught) throw new Error(`Lesson ${lesson.id}: no letter ${letter} in the alphabet data`);
        // A bare ש is taught from Shin's card, so its note is Shin's too.
        const card = byLetter.get(taught.id) ?? (taught.id === 'ש' ? byLetter.get(nfc(BARE_SHIN)) : undefined);
        const tip = card?.note ?? { text: '', file: 'notes/letters.md', section: taught.id };
        return { ...taught, tip };
      };
      // A syllable splitting practice: the words it can ask, each as read and as split (see splitPracticeWords).
      const splitting = lesson.kind === 'words' && lesson.split ? splitPracticeWords(lesson.id, lesson.words, lessonTable, vowels) : undefined;
      const words = splitting ? splitting.map((s) => s.item) : lesson.words.map(toWord);
      // A phrase practice: its verses, each word as the lesson's bank reads it.
      const inText = lesson.phrases && new Map(lesson.words.map((w, i) => [asInText(w.word), words[i]]));
      const phrases = lesson.phrases && inText && buildPhrases(lesson.phrases, (word) => inText.get(asInText(word)));
      // In order, so a practice's letters count for the sight reading after it.
      const exercises = lesson.exercises.map((page) => page.map((exercise): Exercise => {
        if (exercise.kind === 'letters') {
          const items = exercise.letters.map(noted);
          practised.push(...items);
          // A review later in the section asks these too, as the practice taught them.
          for (const item of items) {
            const at = taughtHere.findIndex((t) => t.id === item.id);
            if (at >= 0) taughtHere[at] = item;
            else taughtHere.push(item);
          }
          for (const item of items) {
            const bare = stripPoints(item.id);
            if (bare !== item.id && byLetter.get(bare)?.taught) asWritten.add(bare);
          }
          return { kind: 'letters', source: exercise.source, items };
        }
        if (exercise.kind === 'sounds') {
          const items = exercise.letters.map((letter) => {
            const taught = taughtLetter(letter, byLetter);
            if (!taught) throw new Error(`Lesson ${lesson.id}: no letter ${letter} in the alphabet data`);
            const sounds = soundsOf(taught);
            if (sounds.length !== 2) {
              throw new Error(`Lesson ${lesson.id}: ${letter} (${taught.name}) has ${sounds.length === 1 ? 'one sound' : `${sounds.length} sounds`}; a sounds practice asks for a letter's two`);
            }
            return taught;
          });
          return { kind: 'sounds', source: exercise.source, items };
        }
        if (exercise.kind === 'chart') {
          if (vowelsHere.length === 0) throw new Error(`Lesson ${lesson.id}: a vowel chart needs a vowels lesson before it in its section`);
          return { kind: 'chart', source: exercise.source, marks: vowelsHere.map(({ vowel }) => vowel.name) };
        }
        const read = asWritten.size ? letterTable(letters, asWritten) : table;
        if (exercise.kind === 'split' || exercise.kind === 'open-closed' || exercise.kind === 'doubled' || exercise.kind === 'sheva') {
          const each = <W extends WordBankEntry, T>(words: W[], ask: (word: SplitWord, w: W) => T) =>
            words.map((w) => {
              try {
                return ask(splitWord(pointedWordItem({ ...w, shevas: w.shevas ?? '' }, read, vowels, { everyMark: true })), w);
              } catch (e) {
                throw new Error(`Lesson ${lesson.id}: ${(e as Error).message}`);
              }
            });
          if (exercise.kind === 'doubled') return { kind: 'doubled', source: exercise.source, words: each(exercise.words, (word, w) => doubledQuestion(word, w.letter)) };
          if (exercise.kind === 'sheva') return { kind: 'sheva', source: exercise.source, words: each(exercise.words, (word, w) => shevaQuestion(word, w.letter)) };
          const words = each(exercise.words, (word) => word);
          return exercise.kind === 'split' ? { kind: 'split', source: exercise.source, words } : { kind: 'open-closed', source: exercise.source, words };
        }
        if (exercise.kind !== 'words') return exercise;
        const items = exercise.words.map((w) => {
          try {
            // Read with its vowels (Vowel Mark Exceptions): see src/engine/pointedWords.ts.
            return w.shevas !== undefined ? pointedWordItem({ ...w, shevas: w.shevas }, read, vowels) : wordItem(w, read);
          } catch (e) {
            throw new Error(`Lesson ${lesson.id}: ${(e as Error).message}`);
          }
        });
        // A word read with its vowels counts its letters without them; the divine name isn't read by its letters.
        const lettersOf = (w: WordItem) => (w.pointed ? (w.pointed.divine ? [] : w.pointed.parts.map((p) => p.letter)) : w.letters);
        const marked = items.flatMap((w) => lettersOf(w).map((l) => l.letter)).filter((l) => Array.from(l).some(isMark) || asWritten.has(l));
        // Every letter an answer can read one as, each once: the card a practice taught replaces the letter as first taught.
        const byId = new Map([...known, ...practised, ...marked.map(noted)].map((k) => [k.id, k]));
        return { kind: 'words', source: exercise.source, words: items, known: [...byId.values()] };
      }));
      /**
       * A review's or practice's letters as the section taught them, for wrong
       * answers and notes: ב is Vet once Dagesh has taught בּ, and a marked
       * letter in the words (שׁ, וֹ) is its own card.
       */
      const knownAsTaught = (bank: WordItem[]): LessonItem[] => {
        const marked = bank.flatMap((w) => w.letters.map((l) => l.letter)).filter((l) => Array.from(l).some(isMark) || asWritten.has(l));
        const byId = new Map([...known, ...practised, ...marked.map(noted)].map((k) => [k.id, k]));
        // A bare letter whose marked forms a practice taught, and not the bare one (ש, once שׁ and שׂ are),
        // would be a second "Shin" among the options: the marked forms stand in for it.
        for (const item of practised) {
          const bare = stripPoints(item.id);
          if (bare !== item.id && !practised.some((p) => p.id === bare)) byId.delete(bare);
        }
        return [...byId.values()];
      };
      return {
        id: lesson.id,
        kind: lesson.kind,
        number: i + 1,
        section: def.id,
        sectionTitle: def.title,
        title: lesson.title,
        intro: lesson.intro,
        introHeading: lesson.introHeading,
        pages: lesson.pages,
        exercises,
        complete: lesson.complete,
        items,
        preview: items.length > 0 ? items : previewOf(exercises),
        review,
        practiceItems: review ? reviewed : items,
        known: vowelLesson || vowelReview
          ? withAllVowels(vowelLesson ? items : reviewed)
          : review || lesson.kind === 'words'
            ? knownAsTaught(words.map((w) => (w.pointed ? { ...w, letters: w.pointed.divine ? [] : w.pointed.parts.map((p) => p.letter) } : w))) // the divine name brings no letters: it isn't read by them
            : [...known],
        asks: review ? (lesson.asks ?? (vowelReview ? VOWEL_REVIEW_DIRECTIONS : DIRECTIONS)) : [],
        everyWay: vowelReview,
        words,
        syllables: Object.fromEntries([...lessonVowels, ...reviewedVowels].map(({ vowel, item }) => [item.id, syllablesOf(vowel, byLetter)])),
        // A vowels review offers every quality, in the order the vowel chart rows go: a, e, i, o, u.
        qualities: vowelReview
          ? [...new Set(reviewedVowels.flatMap(({ item }) => (item.quality ? [item.quality] : [])))].sort((x, y) => 'aeiou'.indexOf(x) - 'aeiou'.indexOf(y))
          : qualities,
        rounds:
          lesson.kind === 'words'
            ? {
                // A phrase practice is complete once it has read whole verses: a round for each of its stages.
                toComplete: phrases ? phraseRounds(phrases, lesson.passage?.ramp) : (lesson.roundsToComplete ?? ROUNDS_TO_COMPLETE),
                lettersOnly: words.every((w) => w.letters.length === 1),
                size: lesson.roundSize,
                order: lesson.wordOrder ?? 'easiest-first',
                frequencyRoot: lesson.frequencyRoot ?? FREQUENCY_ROOT,
                fresh: lesson.freshInPlan && {
                  words: words.filter((w) => !lesson.freshInPlan!.seen.some((s) => stripPoints(nfc(s.word)) === stripPoints(w.word))).map((w) => w.word),
                  count: lesson.freshInPlan.count,
                },
                early: lesson.earlyRounds && earlyRoundWords(lesson.id, lesson.words, words, lesson.earlyRounds, (round) => lesson.roundSize ?? wordsInRound(round)),
                split: splitting?.map((s) => s.split),
                bySyllable: lesson.bySyllable,
                full: lesson.full,
                phrases,
                passage: phrases && lesson.passage,
              }
            : undefined,
        requires: lesson.requires,
      };
    });
    const sections = def.sections.map((sub, i) => build(sub, `${number}.${i + 1}`));
    return { id: def.id, number, title: def.title, intro: def.intro, lessons, sections };
  };

  const course = defs.map((def, i) => build(def, String(i)));
  // A lesson can only wait for one that comes before it, or it could never open.
  const all = lessonsIn(course);
  all.forEach((lesson, i) => {
    if (lesson.requires === undefined) return;
    const at = all.findIndex((l) => l.id === lesson.requires);
    if (at < 0) throw new Error(`Lesson ${lesson.id} requires ${lesson.requires}, which isn't in the course`);
    if (at >= i) throw new Error(`Lesson ${lesson.id} requires ${lesson.requires}, which comes after it`);
  });
  return course;
}

/**
 * The lesson that has to be completed before this one opens, while it isn't
 * complete yet; undefined when the lesson is open.
 */
export function lockedBy(lesson: Lesson, completed: Record<string, unknown>, all: Lesson[]): Lesson | undefined {
  if (lesson.requires === undefined || completed[lesson.requires]) return undefined;
  return all.find((l) => l.id === lesson.requires);
}

/**
 * What to do next, as Home and "Up next" show it: the first unfinished lesson
 * after the furthest one finished, so skipping ahead carries on from there
 * rather than going back to what was skipped. Once the last lesson is
 * finished, the first one still unfinished. Undefined once every lesson is.
 *
 * If that one is locked: the closest open, unfinished lesson before it, not
 * counting practices (words lessons). With none, the lesson that opens it
 * (requirements come earlier in the course, so this ends), which so far is
 * always a practice. So what's next can be a practice; Home then shows it as
 * the practice, with no lesson beside it.
 */
export function nextLesson(
  all: Lesson[],
  completed: Record<string, unknown>,
  lockOf: (lesson: Lesson) => Lesson | undefined,
): Lesson | undefined {
  let furthest = -1;
  all.forEach((l, i) => {
    if (completed[l.id]) furthest = i;
  });
  let next = all.slice(furthest + 1).find((l) => !completed[l.id]) ?? all.find((l) => !completed[l.id]);
  if (!next || !lockOf(next)) return next;
  const earlier = all
    .slice(0, all.indexOf(next))
    .reverse()
    .find((l) => !completed[l.id] && l.kind !== 'words' && !lockOf(l));
  if (earlier) return earlier;
  for (let lock = lockOf(next); lock; lock = lockOf(lock)) next = lock;
  return next;
}

/**
 * The practice Home shows: what's next, when that's a practice. Otherwise the
 * furthest open practice the learner has done a round of, so none until they've
 * done one.
 */
export function nextPractice(
  all: Lesson[],
  next: Lesson | undefined,
  rounds: (lesson: Lesson) => number,
  lockOf: (lesson: Lesson) => Lesson | undefined,
): Lesson | undefined {
  if (next?.kind === 'words') return next;
  return [...all].reverse().find((l) => l.kind === 'words' && rounds(l) > 0 && !lockOf(l));
}

/**
 * The practices (words lessons) the learner has unlocked, in course order, for
 * the Practice tab. A practice is unlocked once it's open (the lesson it
 * requires, if any, is complete) and the learner has got to it: the lesson
 * just before it in the course is complete, or they've already done a round of
 * it (or completed it). Unlocked stays unlocked as long as that's true.
 */
export function unlockedPractices(
  all: Lesson[],
  completed: Record<string, unknown>,
  rounds: (lesson: Lesson) => number,
  lockOf: (lesson: Lesson) => Lesson | undefined,
): Lesson[] {
  return all.filter((l, i) => {
    if (l.kind !== 'words' || lockOf(l)) return false;
    const before = all[i - 1];
    return !before || !!completed[before.id] || !!completed[l.id] || rounds(l) > 0;
  });
}

/**
 * How many pages a lesson has, as its address counts them (/lessons/<id>/<page>):
 * the intro is page 1. A reading lesson then has a page per section of its
 * file; a letters lesson a page per letter, then the summary. A review or words
 * lesson is the intro alone. Quizzes, quick checks and practice aren't pages:
 * they belong to the page they follow.
 */
export function lessonPageCount(lesson: Lesson): number {
  if (lesson.kind === 'reading') return lesson.pages.length + 1;
  return lesson.items.length > 0 ? lesson.items.length + 2 : 1;
}

/**
 * The parts a lesson's progress has a segment for: its introduction, each thing
 * it teaches (a letter, a vowel mark, or a reading lesson's page), then its
 * practice, if it ends with one. Quick checks, and what a page asks, are part of
 * what they follow. pageOf says which part a place is in.
 */
export const lessonParts = (lesson: Pick<Lesson, 'kind' | 'pages' | 'items'>): number => (lesson.kind === 'reading' ? lesson.pages.length + 1 : lesson.items.length + 2);

/**
 * Where someone is in a lesson, as far as its address goes: the parts of
 * LessonScreen's phases that say which page they're on.
 */
export type LessonPlace =
  | { name: 'intro' | 'words' | 'ready' }
  /** A reading page, a letter's page, or a letter's quick check (0 is the first). */
  | { name: 'page' | 'teach' | 'check'; index: number }
  /** A reading lesson's quiz, practice or sight reading: after the intro (0), or after reading page `page - 1`. `index`: which of the page's. */
  | { name: 'exercise'; page: number; index?: number }
  /** Practice and the end screen: on the page they were started from. */
  | { name: 'practice' | 'done'; at: number };

/**
 * The page a place is on, as the lesson's address counts it (lessonPageCount):
 * the intro is 1, then each reading page, or each letter's page and the
 * summary. A quiz, a quick check, practice and the end screen aren't pages of
 * their own: each is on the page it follows, so a reload shows that page.
 */
export function pageOf(lesson: Lesson, place: LessonPlace): number {
  switch (place.name) {
    case 'intro':
    case 'words':
      return 1;
    case 'page':
    case 'teach':
    case 'check':
      return place.index + 2;
    case 'ready':
      return lesson.items.length + 2;
    case 'exercise':
      return place.page + 1;
    case 'practice':
    case 'done':
      return place.at;
  }
}

/** What page `page` of a lesson shows. */
export function placeAt(
  lesson: Lesson,
  page: number,
): { name: 'intro' } | { name: 'page'; index: number } | { name: 'teach'; index: number } | { name: 'ready' } {
  if (page <= 1) return { name: 'intro' };
  if (lesson.kind === 'reading') return { name: 'page', index: Math.min(page, lessonPageCount(lesson)) - 2 };
  return page - 2 < lesson.items.length ? { name: 'teach', index: page - 2 } : { name: 'ready' };
}

/** A way on from a reading page: start what it asks (its quiz, practice or sight reading), or go straight to the next page. */
export type PageWay = 'ask' | 'next';

/**
 * The ways on from reading page `page` (0 is the first), or from a letters or
 * vowels lesson's intro (page 0, the only one that can ask): `main`, the button Enter
 * presses, and `other`, a second button beside it, if there is one. A page that
 * asks nothing just goes on. One that asks something asks it, with no way past,
 * until the lesson is complete; then going on comes first and asking second.
 * With `canSkip` (on the dev server, or with Unlock all lessons on), going on to
 * the next page is always offered, to get around while writing and testing. A
 * reading lesson's last page has no next page, so it offers no way past what it
 * asks.
 */
export function pageWays(
  lesson: Pick<Lesson, 'kind' | 'exercises'>,
  page: number,
  completed: boolean,
  canSkip: boolean,
): { main: PageWay; other: PageWay | null } {
  if (!lesson.exercises[page]?.[0]) return { main: 'next', other: null };
  if (completed) return { main: 'next', other: 'ask' };
  // A letters or vowels lesson's intro quiz always has the letters' pages after it.
  const last = lesson.kind === 'reading' && page === lesson.exercises.length - 1;
  return { main: 'ask', other: canSkip && !last ? 'next' : null };
}

/**
 * Whether the course outline shows a section's lessons: as the learner last
 * left it, if they showed or hid it by hand, otherwise until every lesson in
 * it (and its subsections) is done. A section with no lessons yet stays shown.
 */
export function sectionShown(section: Section, done: Record<string, unknown>, choices: Record<string, boolean> | undefined): boolean {
  const chosen = choices?.[section.id];
  if (typeof chosen === 'boolean') return chosen;
  return !sectionFinished(section, done);
}

/**
 * The learner's choices after showing or hiding a section by hand. A choice
 * that matches what the outline would do anyway isn't kept, so a section
 * opened and closed again partway through still hides once it's finished.
 */
export function chooseSection(
  choices: Record<string, boolean>,
  section: Section,
  done: Record<string, unknown>,
  shown: boolean,
): Record<string, boolean> {
  const rest = Object.fromEntries(Object.entries(choices).filter(([id]) => id !== section.id));
  return shown === !sectionFinished(section, done) ? rest : { ...rest, [section.id]: shown };
}

/** Every lesson in the section and its subsections is done (false if it has none yet). */
export function sectionFinished(section: Section, done: Record<string, unknown>): boolean {
  const all = lessonsIn([section]);
  return all.length > 0 && all.every((l) => done[l.id]);
}

/** Every lesson in a list of sections, in course order. */
export function lessonsIn(sections: Section[]): Lesson[] {
  return sections.flatMap((s) => [...s.lessons, ...lessonsIn(s.sections)]);
}

// ---------- Practice ----------

/** Practice rounds in a letters lesson, in order. */
export const DIRECTIONS: Direction[] = ['name', 'letter', 'translit'];
/**
 * Practice rounds in a vowels lesson, in order: a round on each vowel mark's
 * quality (in a lesson with more than one) and its length before reading them
 * on letters.
 */
export const VOWEL_DIRECTIONS: Direction[] = ['name', 'letter', 'quality', 'length', 'translit'];
/**
 * Rounds in a vowels review, in order: name every vowel mark, then read every
 * one on a letter. Its vowel chart, before them, covers quality and length.
 */
export const VOWEL_REVIEW_DIRECTIONS: Direction[] = ['name', 'translit'];

export interface Question {
  item: LessonItem;
  direction: Direction;
  /**
   * The answer plus wrong answers, in display order. Empty for 'translit',
   * which is typed, 'length', which offers VOWEL_LENGTHS, and 'quality', which
   * offers `qualities`.
   */
  options: LessonItem[];
  /** A 'quality' question's choices: the qualities its lesson teaches (`i`, `e`). */
  qualities?: VowelQuality[];
  /**
   * A vowel mark's 'translit' question: the mark on a letter, to read as a
   * syllable (בָּ, `ba`). The mark alone would just be its vowel, `a`.
   */
  syllable?: Syllable;
}

export interface Practice {
  /** Questions still to answer; queue[0] is the current one. */
  queue: Question[];
  /** Questions in the practice (not counting repeats). */
  total: number;
  /** Questions answered correctly so far. */
  correct: number;
  /** Wrong answers so far. */
  missed: number;
}

/**
 * How far through a practice or quiz that repeats missed questions: the current
 * question's number, out of every question asked so far plus those left. A
 * question that comes back adds one to the total, so the count and the bar move
 * forward with every answer, right or not, and never show a score.
 */
export function progressThrough(answered: number, left: number): { current: number; total: number; fraction: number } {
  const total = answered + left;
  return { current: Math.min(answered + 1, total), total, fraction: total ? answered / total : 1 };
}

/** The practice target's rings (see PracticeTarget). */
export const TARGET_RINGS = 3;
/** The target's last image: every ring filled and an arrow in the middle. */
export const TARGET_COMPLETE = TARGET_RINGS + 1;

/**
 * Which of the practice target's images shows how far along a practice is: 0
 * is the outline, 1 to 3 have that many rings filled, and TARGET_COMPLETE has
 * the arrow. The rings follow the rounds done in thirds of the way to complete,
 * however many rounds that takes, so of five rounds the first fills a ring, the
 * second another and the fourth the last. Rounds only, never answers.
 */
export function targetStage(rounds: number, toComplete: number, completed: boolean): number {
  if (completed) return TARGET_COMPLETE;
  if (rounds <= 0) return 0;
  return Math.min(TARGET_RINGS, Math.ceil((TARGET_RINGS * rounds) / Math.max(toComplete, 1)));
}

export const OPTION_COUNT = 4;
/** At most this many look-alikes among the wrong answers, so it isn't always the same set. */
const MAX_LOOK_ALIKES = 2;
/** A missed question comes back this many questions later. */
export const RETRY_GAP = 3;

type Random = () => number;

/** The answer plus up to three wrong answers, preferring letters that look like it. */
export function chooseOptions(item: LessonItem, known: LessonItem[], lookAlikes: string[][], random: Random = Math.random): LessonItem[] {
  const similar = new Set(lookAlikes.filter((group) => group.some((g) => nfc(g) === item.id)).flat().map(nfc));
  const others = known.filter((k) => k.id !== item.id);
  const alike = shuffle(others.filter((o) => similar.has(o.id)), random).slice(0, MAX_LOOK_ALIKES);
  const rest = shuffle(others.filter((o) => !alike.includes(o)), random);
  const wrong = [...alike, ...rest].slice(0, OPTION_COUNT - 1);
  return shuffle([item, ...wrong], random);
}

/** A question's options: none for a transliteration, which is typed, or a length or quality, which aren't letters. */
const optionsFor = (item: LessonItem, direction: Direction, known: LessonItem[], lookAlikes: string[][], random: Random) =>
  direction === 'translit' || direction === 'length' || direction === 'quality' ? [] : chooseOptions(item, known, lookAlikes, random);

/** What a multiple-choice question offers, by id: letters (or vowel marks) for most, the lengths or qualities for those questions. */
export const choicesOf = (question: Question): string[] =>
  question.direction === 'length' ? VOWEL_LENGTHS : question.direction === 'quality' ? (question.qualities ?? []) : question.options.map((o) => o.id);

/** The id of a multiple-choice question's right answer: the item's, or for a length or quality question, its length or quality. */
export const answerOf = (question: Question): string =>
  question.direction === 'length' ? (question.item.length ?? '') : question.direction === 'quality' ? (question.item.quality ?? '') : question.item.id;

/**
 * A letter as a one-letter word, so a typed transliteration can be checked
 * like a word's: right if it's one of the letter's transliterations (ב is b or
 * v, and ו is v, so v is right for either), and near misses spotted the same way.
 */
export function letterWord(item: LessonItem): WordItem {
  const letter = { letter: item.id, name: item.name, translit: item.translit, also: item.also };
  return { word: item.id, count: 0, letters: [letter], translit: item.translit };
}

// ---------- Quick check ----------

/**
 * The quick check straight after a letter's page. 'letter': pick it by its
 * name. Then, for a letter with two transliterations (ב b or v), 'one': type
 * either of them, and 'other': type the one not typed yet. For a vowel mark,
 * 'quality': pick its quality (in a lesson that teaches more than one), and
 * 'length': pick its length.
 */
export type CheckStep = 'letter' | 'one' | 'other' | 'quality' | 'length';

/** The steps of a letter's (or vowel mark's) quick check, in order. */
export function checkSteps(item: LessonItem): CheckStep[] {
  if (item.length) return item.quality ? ['letter', 'quality', 'length'] : ['letter', 'length'];
  return item.also.length > 0 ? ['letter', 'one', 'other'] : ['letter'];
}

/** The step after `step` in a letter's quick check, or null when it's done. */
export function nextCheckStep(item: LessonItem, step: CheckStep): CheckStep | null {
  const steps = checkSteps(item);
  return steps[steps.indexOf(step) + 1] ?? null;
}

/**
 * The transliterations still right at a typed step: any of the letter's for
 * 'one', and for 'other' those besides `first`, the one typed at 'one'.
 */
export function readingsLeft(item: LessonItem, step: 'one' | 'other', first?: string): string[] {
  const all = readingsOf(item);
  return step === 'one' || first === undefined ? all : all.filter((r) => r !== normalizeAnswer(first));
}

/**
 * Whether an answer at 'other' is the one already typed at 'one' (`first`).
 * That's misreading the question, not the letter: they're asked for the
 * other one again, and it doesn't count.
 */
export function isSameAsFirst(answer: string, first: string | undefined): boolean {
  return first !== undefined && normalizeAnswer(answer) === normalizeAnswer(first);
}

/**
 * The letter whose name an answer is (`bet` for ב), if it is one. A typed
 * transliteration question wants the letter's transliteration, not its name.
 */
export function typedName(answer: string, known: LessonItem[]): LessonItem | null {
  const typed = normalizeAnswer(answer);
  return known.find((k) => normalizeAnswer(k.name) === typed || normalizeAnswer(k.nameTranslit) === typed) ?? null;
}

/**
 * Whether an answer is all of a letter's transliterations at once: "b or v",
 * "b/v", "v, b" or "bv" for ב. They know the letter; the question wants just
 * one of them. Never so for a letter with one transliteration.
 */
export function typedBoth(answer: string, letter: Pick<WordLetter, 'translit' | 'also'>): boolean {
  const readings = readingsOf(letter);
  if (readings.length < 2) return false;
  const parts = answer
    .toLowerCase()
    .split(/[\s,;/\\|&+-]+|\b(?:or|and)\b/)
    .map(normalizeAnswer)
    .filter(Boolean);
  // Each part one of them, and all of them there; or all of them run together.
  if (parts.length > 1) return parts.every((p) => readings.includes(p)) && readings.every((r) => parts.includes(r));
  const typed = normalizeAnswer(answer);
  return typed.length === readings.join('').length && readings.every((r) => typed.includes(r)) && !readings.includes(typed);
}

/**
 * Whether an answer is longer than any transliteration of a letter in play
 * (`known`) could be: a word, a name spelled another way ("aleph"), "silent".
 * A letter's own is a character or two, so this isn't a reading of the letter
 * at all, but of the question. A letter's name (`bet`) is long too, but it gets
 * its own note on Check (typedName), so it isn't held back here.
 */
export function tooLongForLetter(answer: string, known: LessonItem[]): boolean {
  const longest = Math.max(2, ...known.flatMap(readingsOf).map((r) => r.length));
  return normalizeAnswer(answer).length > longest && !typedName(answer, known);
}

/**
 * A lesson asks about every letter three ways, one round each: name it, pick it
 * by its name, then type its transliteration. A review asks about each
 * letter once, in a random one of the ways it asks (`asks`), except a vowels
 * review, which asks every mark each way, a round per way.
 */
/**
 * `first` (the lesson review): start at the first question asked that way,
 * with those before it counted as answered so the bar shows where it is. A
 * review that picks a way for each letter at random may have drawn none that
 * way, so then its first question is asked that way instead.
 */
export function startPractice(lesson: Lesson, lookAlikes: string[][], random: Random = Math.random, first?: Direction): Practice {
  const ask = (item: LessonItem, direction: Direction): Question => {
    const question: Question = { item, direction, options: optionsFor(item, direction, lesson.known, lookAlikes, random) };
    if (direction === 'quality') question.qualities = lesson.qualities;
    const syllables = lesson.syllables[item.id];
    if (direction === 'translit' && syllables?.length) question.syllable = syllables[Math.floor(random() * syllables.length)];
    return question;
  };
  let queue: Question[];
  if (lesson.review && !lesson.everyWay) {
    queue = shuffle(lesson.practiceItems, random).map((item) => {
      // A vowel mark with no quality of its own (Sheva) isn't asked one.
      const ways = lesson.asks.filter((d) => d !== 'quality' || item.quality);
      return ask(item, ways[Math.floor(random() * ways.length)]);
    });
  } else {
    queue = [];
    const directions = lesson.review
      ? lesson.asks
      : lesson.kind === 'vowels'
        ? VOWEL_DIRECTIONS.filter((d) => d !== 'quality' || lesson.qualities.length > 0)
        : DIRECTIONS;
    for (const direction of directions) {
      // A vowel mark with no quality of its own (Sheva) isn't asked one.
      const items = lesson.practiceItems.filter((item) => direction !== 'quality' || item.quality);
      const round = shuffle(items, random).map((item) => ask(item, direction));
      // Don't ask about the same letter twice in a row where two rounds meet.
      if (round.length > 1 && round[0].item === queue.at(-1)?.item) [round[0], round[1]] = [round[1], round[0]];
      queue.push(...round);
    }
  }
  const practice = { queue, total: queue.length, correct: 0, missed: 0 };
  if (!first) return practice;
  const at = queue.findIndex((q) => q.direction === first);
  if (at >= 0) return { ...practice, queue: queue.slice(at), correct: at };
  const item = queue.find((q) => first !== 'quality' || q.item.quality)?.item;
  return item ? { ...practice, queue: [ask(item, first), ...queue.slice(1)] } : practice;
}

/** The letters with a diacritic that a lesson's page practices ask about, each once, in order. */
function previewOf(exercises: Exercise[][]): LessonItem[] {
  const byId = new Map<string, LessonItem>();
  for (const exercise of exercises.flat()) {
    if (exercise.kind !== 'letters') continue;
    for (const item of exercise.items) if (Array.from(item.id).some(isMark)) byId.set(item.id, item);
  }
  return [...byId.values()];
}

/**
 * A reading page's letters practice as a lesson of its own: it asks about
 * `items`, the three ways a letters lesson does, with each other as the wrong
 * answers (שׁ or שׂ, nothing else).
 */
export function exerciseLesson(lesson: Lesson, items: LessonItem[]): Lesson {
  return { ...lesson, review: false, practiceItems: items, known: items, asks: [] };
}

// ---------- Sounds practice ----------

/**
 * A reading page's sounds practice ("## Sounds"): "What two sounds does this
 * letter make?" for each of its letters, picking both from SOUND_OPTIONS. The
 * sounds that aren't the letter's are the other letters' in the practice, so it
 * tells their pairs apart. A miss comes back RETRY_GAP questions later.
 */
export const SOUND_OPTIONS = 4;

export interface SoundsQuestion {
  item: TaughtLetter;
  /** Its sounds and some of the other letters', in display order. */
  options: string[];
}

export interface SoundsPractice {
  /** Questions still to answer; queue[0] is the current one. */
  queue: SoundsQuestion[];
  /** Questions answered with both sounds so far. */
  correct: number;
  /** Answers that missed one or both so far. */
  missed: number;
}

/** A letter's sounds, as its transliterations: ב is b and v. */
export const soundsOf = (item: Pick<TaughtLetter, 'translit' | 'also'>): string[] => [item.translit, ...item.also];

/** A letter's sounds and enough of the other letters' to make SOUND_OPTIONS, shuffled. */
export function soundOptions(item: TaughtLetter, items: TaughtLetter[], random: Random = Math.random): string[] {
  const own = soundsOf(item);
  const others = [...new Set(items.filter((i) => i.id !== item.id).flatMap(soundsOf))].filter((s) => !own.includes(s));
  return shuffle([...own, ...shuffle(others, random).slice(0, SOUND_OPTIONS - own.length)], random);
}

export function startSoundsPractice(items: TaughtLetter[], random: Random = Math.random): SoundsPractice {
  const queue = shuffle(items, random).map((item) => ({ item, options: soundOptions(item, items, random) }));
  return { queue, correct: 0, missed: 0 };
}

/** How the sounds picked fit the letter: both of its sounds, one of them (a near miss), or neither. */
export type SoundsMark = 'right' | 'close' | 'miss';

export function markSounds(item: TaughtLetter, picked: string[]): SoundsMark {
  const own = soundsOf(item);
  const hits = picked.filter((p) => own.includes(p)).length;
  if (hits === own.length && picked.length === own.length) return 'right';
  return hits > 0 ? 'close' : 'miss';
}

/** The practice's letter a sound belongs to (kh is Kaf's), to say whose a wrong pick was. */
export const soundOwner = (sound: string, items: TaughtLetter[]): TaughtLetter | undefined => items.find((i) => soundsOf(i).includes(sound));

/** Past the current question. A miss sends it back RETRY_GAP questions later, with fresh options. */
export function advanceSounds(practice: SoundsPractice, right: boolean, items: TaughtLetter[], random: Random = Math.random): SoundsPractice {
  const [current, ...rest] = practice.queue;
  if (!current) return practice;
  if (right) return { ...practice, queue: rest, correct: practice.correct + 1 };
  const retry: SoundsQuestion = { ...current, options: soundOptions(current.item, items, random) };
  const at = Math.min(RETRY_GAP, rest.length);
  return { ...practice, queue: [...rest.slice(0, at), retry, ...rest.slice(at)], missed: practice.missed + 1 };
}

/** Move past the current question. A wrong answer sends it back RETRY_GAP questions later, reshuffled. */
export function advance(practice: Practice, wasCorrect: boolean, lesson: Lesson, lookAlikes: string[][], random: Random = Math.random): Practice {
  const [current, ...rest] = practice.queue;
  if (!current) return practice;
  if (wasCorrect) return { ...practice, queue: rest, correct: practice.correct + 1 };
  const retry: Question = {
    ...current,
    options: optionsFor(current.item, current.direction, lesson.known, lookAlikes, random),
  };
  const at = Math.min(RETRY_GAP, rest.length);
  return { ...practice, queue: [...rest.slice(0, at), retry, ...rest.slice(at)], missed: practice.missed + 1 };
}

// ---------- Reading a vowel mark on a letter ----------

/** The vowel a syllable reads with: `a` for בַּ. */
const vowelOf = (s: Syllable) => s.translit.slice(s.consonant.length);

/**
 * The letter's transliterations at the start of a syllable: its own, or for a
 * silent letter nothing, or the `'` it has inside a word (`'a` for אַ is right too).
 */
const consonantsOf = (s: Syllable) => (s.consonant ? [s.consonant] : ['', s.card.translit]);

/** The ways a syllable can be typed: the letter, as written, then its vowel (בַּ `ba`, אַ `a` or `'a`). */
export function syllableReadings(s: Syllable): string[] {
  return consonantsOf(s).map((c) => c + vowelOf(s));
}

export function isSyllableRight(s: Syllable, answer: string): boolean {
  return syllableReadings(s).includes(normalizeAnswer(answer));
}

/** The syllable's letter as a one-letter word, to check the letter's part of an answer like a word's. */
export function syllableLetter(s: Syllable): WordLetter {
  return { letter: s.letterForm, name: s.card.name, translit: s.card.translit, also: [] };
}

/**
 * How an answer misread the task rather than the syllable, so it gets a note
 * and another try: 'no-vowel', just the letter (`b` for בַּ: until now, every
 * practice was letters only); 'silent-sheva', just the letter under a Sheva
 * (`b` for בְּ), which is how it reads when the Sheva is silent, but the practice
 * reads every Sheva as vocal; 'no-letter', just the vowel (`a` for בַּ);
 * 'name', a name (the vowel mark's or the letter's). Null for any other answer.
 */
export type SyllableSlip = 'no-vowel' | 'silent-sheva' | 'no-letter' | 'name';

export function syllableSlip(s: Syllable, answer: string, names: Pick<LessonItem, 'name' | 'nameTranslit'>[]): SyllableSlip | null {
  if (isSyllableRight(s, answer)) return null;
  const typed = normalizeAnswer(answer);
  if (!typed) return null;
  // A Sheva's letter on its own is how it reads when the Sheva is silent.
  if (consonantsOf(s).filter(Boolean).includes(typed)) return s.form.includes(SHEWA) ? 'silent-sheva' : 'no-vowel';
  if (s.consonant && typed === vowelOf(s)) return 'no-letter';
  const letterName = { name: s.card.name, nameTranslit: s.card.nameTranslit };
  const named = [...names, letterName].some((n) => [n.name, n.nameTranslit].some((x) => x && normalizeAnswer(x) === typed));
  return named ? 'name' : null;
}

/**
 * What a wrong answer to a syllable got right: the letter (`be` for בַּ), the
 * vowel (`ka` for בַּ), or neither. When it's the vowel and the letter was
 * read as a look-alike (`ka` for בַּ, Bet read as Kaf), `mixUp` says which.
 */
export interface SyllableMiss {
  letterRight: boolean;
  vowelRight: boolean;
  mixUp: MixUp | null;
}

export function syllableMiss(s: Syllable, answer: string, letters: WordLetter[], lookAlikes: string[][]): SyllableMiss {
  const typed = normalizeAnswer(answer);
  const vowel = vowelOf(s);
  const vowelRight = typed.endsWith(vowel) && typed.length > 0;
  // The letter's part: what comes before the vowel, when the vowel's right. Otherwise the letter's right
  // when the answer is one of its readings and then just a vowel (`be` for בַּ; `o` for אַ, whose letter is silent).
  const letterPart = vowelRight ? typed.slice(0, typed.length - vowel.length) : null;
  const letterRight =
    letterPart !== null
      ? consonantsOf(s).includes(letterPart)
      : consonantsOf(s).some((c) => typed.startsWith(c) && /^[aeiou]+$/.test(typed.slice(c.length)));
  const letter = syllableLetter(s);
  const word: WordItem = { word: s.letterForm, count: 0, letters: [letter], translit: s.card.translit };
  const mixUp = vowelRight && !letterRight && letterPart ? findMixUp(word, letterPart, letters, lookAlikes) : null;
  return { letterRight, vowelRight, mixUp };
}

/** Whether a wrong answer to a syllable is a near miss ("Close!"): the letter right and the vowel not, or the vowel right and the letter read as a look-alike. */
export const isNearSyllable = (miss: SyllableMiss) => (miss.letterRight && !miss.vowelRight) || (miss.vowelRight && miss.mixUp !== null);
