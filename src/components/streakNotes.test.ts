import { describe, expect, it } from 'vitest';
import { deriveStreak, EMBERS, HOT, OUT, STEADY, streakDays, type StreakLevel } from '../engine/streak';
import { comingNote, dayNote, todayNote } from './streakNotes';

const TODAY = '2026-12-21';
/** How many rounds were finished on each day. */
const counts = (rounds: Record<string, number>) => Object.fromEntries(Object.entries(rounds).map(([d, n]) => [d, { lessons: 0, rounds: n }]));
const note = (rounds: Record<string, number>, day: string) => dayNote(streakDays(counts(rounds), TODAY), day, 'Friday');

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

  it('says a streak started on a day finished right after the fire went out overnight', () => {
    expect(note({ '2026-12-15': 3, '2026-12-18': 1 }, '2026-12-18')).toBe('Friday, you finished 1. You started your streak.');
  });

});

describe('todayNote', () => {
  const today = (rounds: Record<string, number>) => todayNote(deriveStreak(counts(rounds), TODAY));

  it("says how today's fire is doing", () => {
    expect(today({ [TODAY]: 7 })).toBe("Today, you've finished 7. Your fire is hot.");
    expect(today({ [TODAY]: 1 })).toBe("Today, you've finished 1. Your fire is weak.");
    expect(today({ '2026-12-20': 7 })).toBe('Today, your fire is steady, carried over from yesterday.');
    expect(today({ '2026-12-20': 1 })).toBe('Today, your fire is down to embers. Any lesson or round keeps it going.');
    expect(today({ '2026-12-10': 1 })).toBeNull();
    expect(today({})).toBeNull();
  });

  it('counts a day practiced after today (a clock that ran ahead) as today, like the rest of the page', () => {
    expect(today({ [TODAY]: 1, '2026-12-22': 7 })).toBe("Today, you've finished 7. Your fire is hot.");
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
