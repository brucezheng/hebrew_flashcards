import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { buildCourse, checkSteps, lessonsIn, startPractice } from './lessons';
import { reviewStops } from './review';

const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));

describe('reviewStops', () => {
  it.each(lessons.map((l) => [l.id, l] as const))('%s: every page, what each page asks and the end, once each', (_, lesson) => {
    const stops = reviewStops(lesson);
    expect(new Set(stops.map((s) => s.id)).size).toBe(stops.length);
    expect(stops[0].at).toEqual({ name: 'intro' });
    expect(stops.at(-1)?.at).toEqual({ name: 'done' });
    const pages = stops.filter((s) => s.at.name === 'page').map((s) => (s.at as { index: number }).index);
    expect(pages).toEqual(lesson.kind === 'reading' ? lesson.pages.map((_, i) => i) : []);
    lesson.exercises.forEach((asks, page) =>
      asks.forEach((_, index) => expect(stops.some((s) => s.at.name === 'exercise' && s.at.page === page && s.at.index === index)).toBe(true)),
    );
    const teach = stops.filter((s) => s.at.name === 'teach');
    expect(teach).toHaveLength(lesson.kind === 'reading' || lesson.kind === 'words' ? 0 : lesson.items.length);
    // Each kind of quick check step the lesson has, once.
    const steps = new Set(lesson.items.flatMap(checkSteps));
    expect(stops.filter((s) => s.at.name === 'check')).toHaveLength(lesson.kind === 'reading' || lesson.kind === 'words' ? 0 : steps.size);
    if (lesson.kind === 'words') expect(stops.some((s) => s.at.name === 'words')).toBe(true);
  });

  it('shows each kind of question in a practice once', () => {
    const lesson = lessons.find((l) => l.id === 'i-e-vowels')!;
    expect(reviewStops(lesson).filter((s) => s.at.name === 'practice').map((s) => s.id)).toEqual([
      'practice-name',
      'practice-letter',
      'practice-quality',
      'practice-length',
      'practice-translit',
    ]);
  });

  it("starts each practice frame at its kind of question, even in a review that picks kinds at random", () => {
    for (const lesson of lessons.filter((l) => l.kind !== 'reading' && l.kind !== 'words')) {
      for (const stop of reviewStops(lesson)) {
        if (stop.at.name !== 'practice') continue;
        for (let run = 0; run < 20; run++) expect(startPractice(lesson, [], Math.random, stop.at.direction).queue[0].direction).toBe(stop.at.direction);
      }
    }
  });
});
