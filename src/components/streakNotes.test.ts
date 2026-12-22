import { describe, expect, it } from 'vitest';
import { EMBERS, HOT, OUT, STEADY, streakDays, type StreakLevel } from '../engine/streak';
import { comingNote, dayNote } from './streakNotes';

const TODAY = '2026-12-21';
/** The note on a day, given how many rounds were finished on each day up to TODAY. */
const note = (rounds: Record<string, number>, day: string) => {
  const days = Object.fromEntries(Object.entries(rounds).map(([d, n]) => [d, { lessons: 0, rounds: n }]));
  return dayNote(streakDays(days, TODAY), TODAY, day, 'Friday');
};

describe('dayNote', () => {
  it('says what was finished and what it did for the streak', () => {
    expect(note({ '2026-12-18': 1 }, '2026-12-18')).toBe('Friday, you finished 1. You started your streak.');
    expect(note({ '2026-12-17': 1, '2026-12-18': 3 }, '2026-12-18')).toBe('Friday, you finished 3. Your fire was steady, and your streak grew to 2 days.');
    expect(note({ '2026-12-17': 1, '2026-12-18': 1 }, '2026-12-18')).toBe('Friday, you finished 1. Your fire was weak, which kept your streak going.');
  });

  it('says when a day was a rest day', () => {
    expect(note({ '2026-12-17': 7 }, '2026-12-18')).toBe('Friday was a rest day. Your fire still burned steady, and your streak grew to 2 days.');
    expect(note({ '2026-12-17': 3 }, '2026-12-18')).toBe('Friday was a rest day. Your fire was weak, which kept your streak going.');
    expect(note({ '2026-12-17': 1 }, '2026-12-18')).toBe('Friday was a rest day. Your fire was down to embers, which kept your streak going.');
  });

  it('is there on the day the fire went out, and not on the days without one around it', () => {
    const rounds = { '2026-12-16': 1 };
    expect(note(rounds, '2026-12-18')).toBe('Friday, your fire went out.');
    expect(note(rounds, '2026-12-19')).toBeNull();
    expect(note(rounds, '2026-12-15')).toBeNull();
  });

  it("says how today's fire is doing", () => {
    expect(note({ [TODAY]: 7 }, TODAY)).toBe("Today, you've finished 7. Your fire is hot.");
    expect(note({ [TODAY]: 1 }, TODAY)).toBe("Today, you've finished 1. Your fire is weak.");
    expect(note({ '2026-12-20': 7 }, TODAY)).toBe('Today, your fire is steady, carried over from yesterday.');
    expect(note({ '2026-12-20': 1 }, TODAY)).toBe('Today, your fire is down to embers. Any lesson or round keeps it going.');
    expect(note({ '2026-12-10': 1 }, TODAY)).toBeNull();
    expect(note({}, TODAY)).toBeNull();
  });
});

describe('comingNote', () => {
  const coming = (level: StreakLevel, day: string) => comingNote(level, TODAY, day, 'Friday');

  it('follows a hot fire down to the day it goes out, and stops there', () => {
    expect(['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'].map((d) => coming(HOT, d))).toEqual([
      'Tomorrow, your fire drops to steady.',
      'With no practice before then, your fire will still be weak on Friday.',
      'With no practice before then, your fire will be down to embers on Friday.',
      'With no practice before then, your fire goes out on Friday.',
      null,
    ]);
  });

  it('starts from where the fire is today', () => {
    expect(coming(STEADY, '2026-12-22')).toBe('Tomorrow, your fire drops to weak.');
    expect(coming(EMBERS, '2026-12-22')).toBe('Tomorrow, your fire goes out.');
    expect(coming(OUT, '2026-12-22')).toBeNull();
  });
});
