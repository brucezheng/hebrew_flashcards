// The course: sections of lessons, built from the outline and its text. Letter
// lessons end with practice: multiple choice that lasts until every question has
// been answered correctly; a missed question comes back a few questions later.

import { nfc } from './hebrew';
import { shuffle } from './srs';
import type { Copy, LessonKind, LessonQuiz, LetterEntry, SectionDef, WordAnswer } from './types';
import { BARE_SHIN, dottedVariants, letterTable, wordItem, type WordItem, type WordLetter } from './words';

export interface LessonItem {
  /** The letter as written, NFC. Also the item's ID. */
  id: string;
  name: string;
  /** Pointed Hebrew name, for audio. */
  hebrewName: string;
  /** Transliteration of the Hebrew name. */
  nameTranslit: string;
  translit: string;
  sound: string;
  /** How to recognize it. */
  tip: Copy;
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

/**
 * A lesson's word bank, checked: practice tells words apart by how they're
 * written (missed words come back by `word`), so no two may be written the same.
 */
function wordBank(lessonId: string, items: WordItem[]): WordItem[] {
  const seen = new Set<string>();
  for (const { word } of items) {
    if (seen.has(word)) throw new Error(`Lesson ${lessonId}: ${word} is in its word bank twice`);
    seen.add(word);
  }
  return items;
}

export function buildCourse(defs: SectionDef[], letters: LetterEntry[]): Section[] {
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  const table = letterTable(letters);
  const dotted = dottedVariants(letters);
  const known: LessonItem[] = []; // in course order: a section's lessons, then its subsections

  const build = (def: SectionDef, number: string): Section => {
    const taughtHere: LessonItem[] = [];
    const lessons = def.lessons.map((lesson, i): Lesson => {
      const items = lesson.letters.map(({ letter, tip }): LessonItem => {
        // A bare ש is taught as one letter, from Shin's card (its `taught` adds Sin's sound).
        const entry = byLetter.get(nfc(letter)) ?? (nfc(letter) === 'ש' ? byLetter.get(nfc(BARE_SHIN)) : undefined);
        if (!entry) throw new Error(`Lesson ${lesson.id}: no letter ${letter} in the alphabet data`);
        const taught = { ...entry, ...entry.taught };
        return {
          id: nfc(letter),
          name: entry.name,
          hebrewName: nfc(taught.hebrewName),
          nameTranslit: taught.nameTranslit,
          translit: entry.translit,
          sound: taught.sound,
          tip,
        };
      });
      const before = [...taughtHere];
      taughtHere.push(...items);
      known.push(...items);
      const review = lesson.kind === 'review';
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
        words: wordBank(lesson.id, lesson.words.map((w) => {
          try {
            return wordItem(w, table, lesson.answer);
          } catch (e) {
            throw new Error(`Lesson ${lesson.id}: ${(e as Error).message}`);
          }
        })),
        answer: lesson.answer,
        // Only letter-by-letter practice can read a letter as its dotted form.
        dotted: lesson.answer === 'letters' ? dotted : new Map(),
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

/**
 * 'name': the letter is shown, choose its name. 'letter': the name is given,
 * choose the letter. 'translit': the letter is shown, choose its transliteration.
 */
export type Direction = 'name' | 'letter' | 'translit';

/** Practice rounds in a letters lesson, in order. */
export const DIRECTIONS: Direction[] = ['name', 'letter', 'translit'];

export interface Question {
  item: LessonItem;
  direction: Direction;
  /** The answer plus wrong answers, in display order. */
  options: LessonItem[];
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
 * The answer plus up to three wrong answers, preferring letters that look like
 * it. For a transliteration question the four options all have different
 * transliterations (several letters share one: ב and ו are both v), so only
 * the answer is right.
 */
export function chooseOptions(
  item: LessonItem,
  known: LessonItem[],
  lookAlikes: string[][],
  random: Random = Math.random,
  direction: Direction = 'name',
): LessonItem[] {
  if (direction === 'translit') {
    const seen = new Set([item.translit]);
    const wrong = shuffle(known, random).filter((k) => !seen.has(k.translit) && seen.add(k.translit));
    return shuffle([item, ...wrong.slice(0, OPTION_COUNT - 1)], random);
  }
  const similar = new Set(lookAlikes.filter((group) => group.some((g) => nfc(g) === item.id)).flat().map(nfc));
  const others = known.filter((k) => k.id !== item.id);
  const alike = shuffle(others.filter((o) => similar.has(o.id)), random).slice(0, MAX_LOOK_ALIKES);
  const rest = shuffle(others.filter((o) => !alike.includes(o)), random);
  const wrong = [...alike, ...rest].slice(0, OPTION_COUNT - 1);
  return shuffle([item, ...wrong], random);
}

/**
 * A lesson asks about every letter three ways, one round each: name it, pick it
 * by its name, then match it to its transliteration. A review asks about each
 * letter once, in a random one of those ways.
 */
export function startPractice(lesson: Lesson, lookAlikes: string[][], random: Random = Math.random): Practice {
  const ask = (item: LessonItem, direction: Direction): Question => ({
    item,
    direction,
    options: chooseOptions(item, lesson.known, lookAlikes, random, direction),
  });
  let queue: Question[];
  if (lesson.review) {
    queue = shuffle(lesson.practiceItems, random).map((item) =>
      ask(item, DIRECTIONS[Math.floor(random() * DIRECTIONS.length)]),
    );
  } else {
    queue = [];
    for (const direction of DIRECTIONS) {
      const round = shuffle(lesson.practiceItems, random).map((item) => ask(item, direction));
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
  const retry: Question = {
    ...current,
    options: chooseOptions(current.item, lesson.known, lookAlikes, random, current.direction),
  };
  const at = Math.min(RETRY_GAP, rest.length);
  return { ...practice, queue: [...rest.slice(0, at), retry, ...rest.slice(at)], missed: practice.missed + 1 };
}
