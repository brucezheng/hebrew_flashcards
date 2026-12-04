// The course: sections of lessons, built from the outline and its text. Letter
// lessons end with practice: multiple choice that lasts until every question has
// been answered correctly; a missed question comes back a few questions later.

import { isMark, nfc } from './hebrew';
import { shuffle } from './srs';
import type { Copy, Direction, LessonKind, LessonQuiz, LetterEntry, SectionDef, VowelEntry, WordAnswer } from './types';
import { BARE_SHIN, dottedVariants, letterTable, wordItem, type WordItem, type WordLetter } from './words';

export type { Direction } from './types';

/** How long a vowel is. Transliteration doesn't show it, but syllables and shewa depend on it. */
export type Length = 'long' | 'short' | 'reduced';

export interface LessonItem {
  /** The letter as written, NFC (a vowel: on its carrier letter, מָ). Also the item's ID. */
  id: string;
  /** A letter, or a vowel (shown on a carrier letter, read as a syllable). */
  kind: 'letter' | 'vowel';
  name: string;
  /** Pointed Hebrew name, for audio. */
  hebrewName: string;
  /** Transliteration of the Hebrew name. */
  nameTranslit: string;
  translit: string;
  sound: string;
  /** How to recognize it. */
  tip: Copy;
  /** Vowels: the vowel's own transliteration ('a'); `translit` is the syllable's ('ma'). */
  vowelTranslit?: string;
  /** Vowels: long, short or reduced. */
  length?: Length;
}

/** The letter vowels are shown on in lessons: מ, so the syllables read ma, me, mi… */
export const LESSON_VOWEL_CARRIER = 'מ';
/** Hateph vowels are shown on ח, the way they're mostly found: under a guttural. */
export const HATEPH_CARRIER = 'ח';

/** A vowel as a lesson teaches it, on its carrier letter. */
export function vowelItem(v: VowelEntry, letters: LetterEntry[], tip: Copy): LessonItem {
  const carrier = v.kind === 'reduced' && v.name !== 'Shewa' ? HATEPH_CARRIER : LESSON_VOWEL_CARRIER;
  const carrierTranslit = letters.find((l) => nfc(l.letter) === carrier)?.translit;
  if (carrierTranslit === undefined) throw new Error(`No letter ${carrier} in the alphabet data`);
  return {
    id: nfc(carrier + v.sign),
    kind: 'vowel',
    name: v.name,
    hebrewName: nfc(v.hebrewName),
    nameTranslit: v.nameTranslit,
    translit: carrierTranslit + v.translit,
    sound: v.sound,
    tip,
    vowelTranslit: v.translit,
    length: v.kind === 'vowel letter' ? 'long' : v.kind,
  };
}

export interface Lesson {
  id: string;
  kind: LessonKind;
  /** 1-based position in its section. */
  number: number;
  /** Title of the section it's in. */
  sectionTitle: string;
  title: string;
  /** The first page. */
  intro: Copy;
  /** Heading of the first page, if it has its own (otherwise the lesson title is shown). */
  introHeading?: string;
  /** Reading lessons: the pages after the first. */
  pages: Copy[];
  /** Reading lessons: true/false questions after the last page. */
  quiz?: LessonQuiz;
  /** Shown on the "Lesson complete" screen; may be empty. */
  complete: Copy;
  /** Letters taught on their own pages; empty except in letters lessons. */
  items: LessonItem[];
  review: boolean;
  /** What the practice asks about: the lesson's letters, or for a review, every letter taught earlier in its section. */
  practiceItems: LessonItem[];
  /** Every letter taught so far in the course, this lesson included. Wrong answers come from here. */
  known: LessonItem[];
  /** Letters and review lessons: what the practice asks, one round each (a review asks each item one of these ways). */
  directions: Direction[];
  /** Every vowel there is, taught or not: wrong answers when too few vowels have been taught yet. */
  vowelPool: LessonItem[];
  /** Words lessons: the word bank practice draws from. */
  words: WordItem[];
  /** Words lessons: how the answer is typed. */
  answer: WordAnswer;
  /** Words lessons: letters whose dotted form is written differently (see dottedVariants). */
  dotted: Map<string, WordLetter[]>;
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

export function buildCourse(defs: SectionDef[], letters: LetterEntry[], vowels: VowelEntry[] = []): Section[] {
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  const byVowel = new Map(vowels.map((v) => [v.name, v]));
  const table = letterTable(letters);
  const dotted = dottedVariants(letters);
  const noTip = (v: VowelEntry): Copy => ({ text: '', file: 'notes/vowels.md', section: v.name });
  const vowelPool = vowels.map((v) => vowelItem(v, letters, noTip(v)));
  const known: LessonItem[] = []; // in course order: a section's lessons, then its subsections
  const taughtIn = new Map<string, LessonItem[]>(); // lesson ID → its items

  const build = (def: SectionDef, number: string): Section => {
    const taughtHere: LessonItem[] = [];
    const lessons = def.lessons.map((lesson, i): Lesson => {
      const items = lesson.letters.map(({ letter, tip }): LessonItem => {
        const vowel = byVowel.get(letter);
        if (vowel) return vowelItem(vowel, letters, tip);
        // A bare ש is taught as one letter, from Shin's card (its `taught` adds Sin's sound).
        const entry = byLetter.get(nfc(letter)) ?? (nfc(letter) === 'ש' ? byLetter.get(nfc(BARE_SHIN)) : undefined);
        if (!entry) throw new Error(`Lesson ${lesson.id}: no letter or vowel ${letter} in the alphabet data`);
        const taught = { ...entry, ...entry.taught };
        return {
          id: nfc(letter),
          kind: 'letter',
          name: entry.name,
          hebrewName: nfc(taught.hebrewName),
          nameTranslit: taught.nameTranslit,
          translit: entry.translit,
          sound: taught.sound,
          tip,
        };
      });
      const before = lesson.reviews
        ? lesson.reviews.flatMap((id) => {
            const taught = taughtIn.get(id);
            if (!taught) throw new Error(`Lesson ${lesson.id} reviews ${id}, which isn't an earlier lesson`);
            return taught;
          })
        : [...taughtHere];
      taughtHere.push(...items);
      known.push(...items);
      taughtIn.set(lesson.id, items);
      const review = lesson.kind === 'review';
      // Pointed words keep their dots, so there's no reading a letter "as if it had one".
      const pointed = lesson.words.some((w) => w.syllables || Array.from(w.word).some(isMark));
      return {
        id: lesson.id,
        kind: lesson.kind,
        number: i + 1,
        sectionTitle: def.title,
        title: lesson.title,
        intro: lesson.intro,
        introHeading: lesson.introHeading,
        pages: lesson.pages,
        quiz: lesson.quiz,
        complete: lesson.complete,
        items,
        review,
        practiceItems: review ? before : items,
        known: [...known],
        directions: lesson.directions ?? DIRECTIONS,
        vowelPool,
        words: lesson.words.map((w) => {
          try {
            return wordItem(w, table, lesson.answer);
          } catch (e) {
            throw new Error(`Lesson ${lesson.id}: ${(e as Error).message}`);
          }
        }),
        answer: lesson.answer,
        dotted: pointed ? new Map() : dotted,
      };
    });
    const sections = def.sections.map((sub, i) => build(sub, `${number}.${i + 1}`));
    return { id: def.id, number, title: def.title, intro: def.intro, lessons, sections };
  };

  return defs.map((def, i) => build(def, String(i)));
}

/** Every lesson in a list of sections, in course order. */
export function lessonsIn(sections: Section[]): Lesson[] {
  return sections.flatMap((s) => [...s.lessons, ...lessonsIn(s.sections)]);
}

// ---------- Practice ----------

/** Practice rounds in a letters lesson, in order, unless the outline says otherwise. */
export const DIRECTIONS: Direction[] = ['name', 'letter', 'translit'];

export interface Question {
  item: LessonItem;
  direction: Direction;
  /** The answer plus wrong answers, in display order. Empty for a 'length' question. */
  options: LessonItem[];
  /** 'length' questions: the choices, in display order. */
  lengths?: Length[];
}

/** The ID of a question's right answer: the item's, or for a 'length' question, its length. */
export function answerOf(question: Question): string {
  return question.direction === 'length' ? question.item.length! : question.item.id;
}

/** The lengths a 'length' question offers: long and short, and reduced once a reduced vowel has been taught. */
export function lengthsFor(known: LessonItem[]): Length[] {
  return known.some((k) => k.length === 'reduced') ? ['long', 'short', 'reduced'] : ['long', 'short'];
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

export const OPTION_COUNT = 4;
/** At most this many look-alikes among the wrong answers, so it isn't always the same set. */
const MAX_LOOK_ALIKES = 2;
/** A missed question comes back this many questions later. */
export const RETRY_GAP = 3;

type Random = () => number;

/**
 * The answer plus up to three wrong answers of the same kind (letters for a
 * letter, vowels for a vowel), preferring ones that look like it. Every option
 * has a different name, or on a transliteration question a different
 * transliteration (ב and ו are both v; בּ and ב are both Bet), so only the
 * answer is right. Wrong answers come from what's been taught (`known`); when
 * that's too few, from `pool`.
 */
export function chooseOptions(
  item: LessonItem,
  known: LessonItem[],
  lookAlikes: string[][],
  random: Random = Math.random,
  direction: Direction = 'name',
  pool: LessonItem[] = [],
): LessonItem[] {
  if (direction === 'length') return [];
  const same = (k: LessonItem) => k.kind === item.kind && k.id !== item.id;
  const taught = known.filter(same);
  const extra = pool.filter((p) => same(p) && !taught.some((t) => t.id === p.id));
  const key = (o: LessonItem) => (direction === 'translit' ? o.translit : o.name);
  const seen = new Set([key(item)]);
  const distinct = (list: LessonItem[]) => list.filter((o) => !seen.has(key(o)) && seen.add(key(o)));
  if (direction === 'translit') {
    const wrong = [...distinct(shuffle(taught, random)), ...distinct(shuffle(extra, random))];
    return shuffle([item, ...wrong.slice(0, OPTION_COUNT - 1)], random);
  }
  const similar = new Set(lookAlikes.filter((group) => group.some((g) => nfc(g) === item.id)).flat().map(nfc));
  const alike = distinct(shuffle(taught.filter((o) => similar.has(o.id)), random)).slice(0, MAX_LOOK_ALIKES);
  alike.forEach((o) => seen.add(key(o)));
  const rest = distinct(shuffle(taught.filter((o) => !alike.includes(o)), random));
  const padding = distinct(shuffle(extra, random));
  const wrong = [...alike, ...rest, ...padding].slice(0, OPTION_COUNT - 1);
  return shuffle([item, ...wrong], random);
}

/** A question about an item, with its options. */
export function ask(lesson: Lesson, item: LessonItem, direction: Direction, lookAlikes: string[][], random: Random = Math.random): Question {
  return {
    item,
    direction,
    options: chooseOptions(item, lesson.known, lookAlikes, random, direction, lesson.vowelPool),
    ...(direction === 'length' ? { lengths: lengthsFor(lesson.known) } : {}),
  };
}

/**
 * A lesson asks about every item in each of its directions, one round each:
 * by default name it, pick it by its name, then match it to its
 * transliteration. A review asks about each item once, in a random one of them.
 */
export function startPractice(lesson: Lesson, lookAlikes: string[][], random: Random = Math.random): Practice {
  const directions = lesson.directions;
  const question = (item: LessonItem, direction: Direction) => ask(lesson, item, direction, lookAlikes, random);
  let queue: Question[];
  if (lesson.review) {
    queue = shuffle(lesson.practiceItems, random).map((item) =>
      question(item, directions[Math.floor(random() * directions.length)]),
    );
  } else {
    queue = [];
    for (const direction of directions) {
      const round = shuffle(lesson.practiceItems, random).map((item) => question(item, direction));
      // Don't ask about the same letter twice in a row where two rounds meet.
      if (round.length > 1 && round[0].item === queue.at(-1)?.item) [round[0], round[1]] = [round[1], round[0]];
      queue.push(...round);
    }
  }
  return { queue, total: queue.length, correct: 0, missed: 0 };
}

/** Move past the current question. A wrong answer sends it back RETRY_GAP questions later, reshuffled. */
export function advance(practice: Practice, wasCorrect: boolean, lesson: Lesson, lookAlikes: string[][], random: Random = Math.random): Practice {
  const [current, ...rest] = practice.queue;
  if (!current) return practice;
  if (wasCorrect) return { ...practice, queue: rest, correct: practice.correct + 1 };
  const retry = ask(lesson, current.item, current.direction, lookAlikes, random);
  const at = Math.min(RETRY_GAP, rest.length);
  return { ...practice, queue: [...rest.slice(0, at), retry, ...rest.slice(at)], missed: practice.missed + 1 };
}
