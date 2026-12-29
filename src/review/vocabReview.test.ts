import { describe, expect, it } from 'vitest';
import { LESSONS } from '../prototypes/vocab/words';
import { vocabStops } from './VocabReview';

describe('the word lessons review', () => {
  it('shows each lesson from its first screen to its end, with every question', () => {
    for (const lesson of LESSONS) {
      const stops = vocabStops(lesson);
      expect(stops[0].id).toBe(lesson.video ? 'watch' : lesson.page ? 'learn' : 'card');
      expect(stops.at(-1)!.id).toBe('done');
      expect(stops.filter((s) => s.step === 'practice').map((s) => s.question)).toEqual(lesson.questions.map((_, i) => i));
      expect(new Set(stops.map((s) => s.id)).size).toBe(stops.length);
    }
  });
});
