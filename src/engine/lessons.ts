// Lessons: content → lessons, and the practice that runs at the end of each one.
// Practice is multiple choice and lasts until every question has been answered
// correctly; a missed question comes back a few questions later.

import { nfc } from './hebrew';
import { shuffle } from './srs';
import type { LessonUnitDef, LetterEntry } from './types';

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
  tip: string;
}

export interface Lesson {
  id: string;
  unitId: string;
  /** 1-based position in the unit. */
  number: number;
  title: string;
  intro: string[];
  /** Letters taught on their own pages; empty for a review. */
  items: LessonItem[];
  review: boolean;
  /** What the practice asks about: the lesson's letters, or for a review, everything before it. */
  practiceItems: LessonItem[];
  /** Every letter taught so far in the unit, this lesson included. Wrong answers come from here. */
  known: LessonItem[];
}

export interface LessonUnit {
  id: string;
  title: string;
  lessons: Lesson[];
}

export function buildUnits(defs: LessonUnitDef[], letters: LetterEntry[]): LessonUnit[] {
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  return defs.map((unit) => {
    const known: LessonItem[] = [];
    const lessons = unit.lessons.map((def, i): Lesson => {
      const items = def.letters.map(({ letter, tip }): LessonItem => {
        const entry = byLetter.get(nfc(letter));
        if (!entry) throw new Error(`Lesson ${def.id}: no letter ${letter} in the alphabet data`);
        return {
          id: nfc(entry.letter),
          name: entry.name,
          hebrewName: nfc(entry.hebrewName),
          nameTranslit: entry.nameTranslit,
          translit: entry.translit,
          sound: entry.sound,
          tip,
        };
      });
      const before = [...known];
      known.push(...items);
      return {
        id: def.id,
        unitId: unit.id,
        number: i + 1,
        title: def.title,
        intro: def.intro,
        items,
        review: def.review ?? false,
        practiceItems: def.review ? before : items,
        known: [...known],
      };
    });
    return { id: unit.id, title: unit.title, lessons };
  });
}

// ---------- Practice ----------

/** 'name': the letter is shown, choose its name. 'letter': the name is given, choose the letter. */
export type Direction = 'name' | 'letter';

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

/**
 * A lesson asks every letter both ways: first name each letter, then pick each
 * letter by name. A review asks each letter once, either way.
 */
export function startPractice(lesson: Lesson, lookAlikes: string[][], random: Random = Math.random): Practice {
  const ask = (item: LessonItem, direction: Direction): Question => ({
    item,
    direction,
    options: chooseOptions(item, lesson.known, lookAlikes, random),
  });
  let queue: Question[];
  if (lesson.review) {
    queue = shuffle(lesson.practiceItems, random).map((item) => ask(item, random() < 0.5 ? 'name' : 'letter'));
  } else {
    const names = shuffle(lesson.practiceItems, random).map((item) => ask(item, 'name'));
    const letters = shuffle(lesson.practiceItems, random).map((item) => ask(item, 'letter'));
    // Don't ask about the same letter twice in a row where the two rounds meet.
    if (letters.length > 1 && letters[0].item === names.at(-1)?.item) [letters[0], letters[1]] = [letters[1], letters[0]];
    queue = [...names, ...letters];
  }
  return { queue, total: queue.length, correct: 0, missed: 0 };
}

/** Move past the current question. A wrong answer sends it back RETRY_GAP questions later, reshuffled. */
export function advance(practice: Practice, wasCorrect: boolean, lesson: Lesson, lookAlikes: string[][], random: Random = Math.random): Practice {
  const [current, ...rest] = practice.queue;
  if (!current) return practice;
  if (wasCorrect) return { ...practice, queue: rest, correct: practice.correct + 1 };
  const retry: Question = { ...current, options: chooseOptions(current.item, lesson.known, lookAlikes, random) };
  const at = Math.min(RETRY_GAP, rest.length);
  return { ...practice, queue: [...rest.slice(0, at), retry, ...rest.slice(at)], missed: practice.missed + 1 };
}
