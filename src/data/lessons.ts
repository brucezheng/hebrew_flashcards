import { copy, copyDoc, copySections } from '../copy/content';
import type { LessonDef, LessonUnitDef } from '../engine/types';

// Lessons. The order of units and lessons is set here. Each lesson's text is in
// src/content/lessons/<id>.md: a "# Title" line, the intro, then one "## letter"
// section per letter taught (in teaching order) holding that letter's tip. The
// letter's name, sound and audio come from alphabet.ts.

interface LessonOrder {
  id: string;
  /** Practices every letter from the lessons before it; its file has no letter sections. */
  review?: boolean;
}

const UNITS: { id: string; title: string; lessons: LessonOrder[] }[] = [
  {
    id: 'alphabet',
    title: 'The alphabet',
    lessons: [
      { id: 'alphabet-1' },
      { id: 'alphabet-2' },
      { id: 'alphabet-3' },
      { id: 'alphabet-4' },
      { id: 'alphabet-5' },
      { id: 'alphabet-6' },
      { id: 'alphabet-review', review: true },
    ],
  },
];

function lessonFromFile({ id, review }: LessonOrder): LessonDef {
  const file = `lessons/${id}.md`;
  const doc = copyDoc(file);
  if (!doc.title) throw new Error(`src/content/${file} must start with a "# Title" line`);
  const letters = copySections(file).map((tip) => ({ letter: tip.section!, tip }));
  if (review && letters.length > 0) throw new Error(`src/content/${file} is a review: it can't have letter sections`);
  return { id, title: doc.title, intro: copy(file, null), letters, review };
}

export const lessonUnits: LessonUnitDef[] = UNITS.map((unit) => ({ ...unit, lessons: unit.lessons.map(lessonFromFile) }));

/**
 * Letters that are easy to confuse. Practice prefers these as wrong answers,
 * so you learn to tell them apart.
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
  ['ך', 'ן'],
  // A final form and its ordinary form
  ['כ', 'ך'],
  ['נ', 'ן'],
  ['פ', 'ף'],
  ['צ', 'ץ'],
];
