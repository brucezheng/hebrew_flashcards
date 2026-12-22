import { describe, expect, it } from 'vitest';
import { ITALIAN_WORDS, LESSON_SOUNDS } from './lessonSounds';

describe('the Doubling Dagesh recordings', () => {
  it('are all in public/audio', () => {
    const inPublic = Object.keys(import.meta.glob('../../public/audio/{notes,letters,italian}/*', { query: '?url', eager: true }));
    expect(Object.values(LESSON_SOUNDS).map((file) => `../../public/audio/${file}`).sort()).toEqual(inPublic.sort());
  });

  it('time every sound of the Italian words, and nonno holds its n for longer', () => {
    for (const { word, sounds } of ITALIAN_WORDS) {
      expect(`n${sounds.map((s) => s.text).join('')}`).toBe(word);
      for (const s of sounds) expect(s.ms, `${word}: ${s.text}`).toBeGreaterThan(0);
    }
    const [nono, nonno] = ITALIAN_WORDS;
    expect(nonno.sounds[1].ms).toBeGreaterThan(nono.sounds[1].ms);
  });
});
