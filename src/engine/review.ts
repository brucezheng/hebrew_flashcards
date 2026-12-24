// The lesson review (dev tools only, src/review/): every screen of a lesson
// laid out at once, for checking a lesson while writing it.
//
// The stops are read off the lesson itself, the same data LessonScreen runs on:
// every page, what each page asks, every letter's page, each kind of quick
// check step, each kind of practice question, and the end. So a new page, a new
// exercise on a page or a new kind of question shows up here without changing
// this file. A stop is where LessonScreen starts (its `review` prop); it gets
// there through the same steps a learner's click would take.

import { checkSteps, exerciseLesson, startPractice, type CheckStep, type Lesson } from './lessons';
import type { Direction } from './types';

/** Where a lesson starts in the review. Pages count as LessonScreen's phases do: reading `page` 0 is `pages[0]`, the page after the intro. */
export type ReviewAt =
  | { name: 'intro' }
  | { name: 'page'; index: number }
  /** What reading page `page` asks (0 is the intro), its `index`th; a letters practice can start at its first question of `direction`. */
  | { name: 'exercise'; page: number; index: number; direction?: Direction }
  | { name: 'teach'; index: number }
  | { name: 'check'; index: number; step: CheckStep }
  | { name: 'ready' }
  /** The lesson's practice, at its first question of `direction`. */
  | { name: 'practice'; direction: Direction }
  /** A words lesson's round. */
  | { name: 'words' }
  | { name: 'done' };

export interface ReviewStop {
  /** Unique within the lesson; the frame's address (/review/:lessonId/:id). */
  id: string;
  /** The row it's shown in: a page, a letter, the practice. */
  group: string;
  label: string;
  at: ReviewAt;
}

const EXERCISE_NAMES: Record<Lesson['exercises'][number][number]['kind'], string> = {
  quiz: 'quiz',
  letters: 'practice',
  words: 'sight reading',
  sounds: 'sounds practice',
  chart: 'vowel chart',
  split: 'syllable split',
  'open-closed': 'open or closed',
  doubled: 'doubled or not',
  sheva: 'vocal or silent',
};

const DIRECTION_NAMES: Record<Direction, string> = {
  name: 'name it',
  letter: 'pick it by name',
  translit: 'type it',
  quality: 'quality',
  length: 'length',
};

const STEP_NAMES: Record<CheckStep, string> = {
  letter: 'pick it by name',
  one: 'type one sound',
  other: 'type the other sound',
  quality: 'quality',
  length: 'length',
};

/** A fixed random, so the same stops come out every time. */
function seeded(seed = 1): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** The kinds of question a practice on `lesson` asks, in the order it first asks them. */
function directionsOf(lesson: Lesson): Direction[] {
  // A review that picks a way for each letter at random can ask any of its ways (quality only of a mark that has one).
  if (lesson.review && !lesson.everyWay) return lesson.asks.filter((d) => d !== 'quality' || lesson.practiceItems.some((i) => i.quality));
  const { queue } = startPractice(lesson, [], seeded());
  return [...new Set(queue.map((q) => q.direction))];
}

/** Every screen worth looking at in `lesson`, in the order a learner meets them. */
export function reviewStops(lesson: Lesson): ReviewStop[] {
  const stops: ReviewStop[] = [];
  const pageTitle = (page: number) => (page === 0 ? (lesson.introHeading ?? lesson.title) : (lesson.pages[page - 1].section ?? `Page ${page + 1}`));
  const group = (page: number) => `Page ${page + 1} · ${pageTitle(page)}`;

  /** What page `page` asks straight after it (0 is the intro). */
  const exercises = (page: number) => {
    lesson.exercises[page]?.forEach((exercise, index) => {
      const id = `page-${page + 1}-${index + 1}-${exercise.kind}`;
      const label = EXERCISE_NAMES[exercise.kind];
      if (exercise.kind === 'letters') {
        for (const direction of directionsOf(exerciseLesson(lesson, exercise.items))) {
          stops.push({ id: `${id}-${direction}`, group: group(page), label: `${label}: ${DIRECTION_NAMES[direction]}`, at: { name: 'exercise', page, index, direction } });
        }
      } else {
        stops.push({ id, group: group(page), label, at: { name: 'exercise', page, index } });
      }
    });
  };

  stops.push({ id: 'intro', group: group(0), label: 'Intro', at: { name: 'intro' } });
  exercises(0);

  if (lesson.kind === 'reading') {
    lesson.pages.forEach((_, index) => {
      stops.push({ id: `page-${index + 2}`, group: group(index + 1), label: `Page ${index + 2}`, at: { name: 'page', index } });
      exercises(index + 1);
    });
  }

  if (lesson.kind !== 'reading' && lesson.kind !== 'words') {
    // Letters and vowels lessons (a review has no letter pages): every letter's page, but each kind of quick check step only once, on the first letter that has it.
    const seen = new Set<CheckStep>();
    lesson.items.forEach((item, index) => {
      const row = `${index + 1}. ${item.name}`;
      stops.push({ id: `teach-${index + 1}`, group: row, label: item.name, at: { name: 'teach', index } });
      for (const step of checkSteps(item)) {
        if (seen.has(step)) continue;
        seen.add(step);
        stops.push({ id: `check-${step}`, group: row, label: `Quick check: ${STEP_NAMES[step]}`, at: { name: 'check', index, step } });
      }
    });
    if (lesson.items.length > 0) stops.push({ id: 'summary', group: 'Practice', label: 'Summary', at: { name: 'ready' } });
    for (const direction of directionsOf(lesson)) {
      stops.push({ id: `practice-${direction}`, group: 'Practice', label: `Practice: ${DIRECTION_NAMES[direction]}`, at: { name: 'practice', direction } });
    }
  }

  if (lesson.kind === 'words') stops.push({ id: 'round', group: 'Practice', label: 'Round', at: { name: 'words' } });

  stops.push({ id: 'done', group: 'End', label: lesson.kind === 'words' ? 'Round done' : 'Lesson complete', at: { name: 'done' } });
  return stops;
}
