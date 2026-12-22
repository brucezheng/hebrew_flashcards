import { describe, expect, it } from 'vitest';
import { LESSON_SOUNDS } from './lessonSounds';

describe('the Doubling Dagesh recordings', () => {
  it('are all in public/audio', () => {
    const inPublic = Object.keys(import.meta.glob('../../public/audio/{notes,letters,italian}/*', { query: '?url', eager: true }));
    expect(Object.values(LESSON_SOUNDS).map((file) => `../../public/audio/${file}`).sort()).toEqual(inPublic.sort());
  });
});
