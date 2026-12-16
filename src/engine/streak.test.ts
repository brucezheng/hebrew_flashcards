import { describe, expect, it } from 'vitest';
import { dayCounts, legacySessions } from './sessions';
import { dayKey, daysBetween, deriveStreak, longestStreak, OUT, parseStreak, shiftDay, streakDays, streakEvent, weeksUpTo, type StreakRecord, type StreakState } from './streak';

/** Days practiced, one round each. */
const practiced = (...days: string[]) => Object.fromEntries(days.map((d) => [d, { lessons: 0, rounds: 1 }]));

describe('dayKey', () => {
  it('is the local calendar day', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 0, 6, 0, 1).getTime())).toBe('2026-01-06');
  });
});

describe('daysBetween and shiftDay', () => {
  it('count across months and years', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-03-01', '2026-02-28')).toBe(-1);
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDay('2028-03-01', -1)).toBe('2028-02-29');
  });
});

describe('deriveStreak', () => {
  const run = practiced('2026-12-01', '2026-12-02', '2026-12-03');

  it('counts the run of days ending today', () => {
    expect(deriveStreak(run, '2026-12-03')).toEqual({ length: 3, level: 1, practicedToday: true, toNext: { done: 1, needed: 7 } });
  });

  it('holds through the next day, before practice', () => {
    expect(deriveStreak(run, '2026-12-04')).toEqual({ length: 3, level: 0, practicedToday: false, toNext: { done: 0, needed: 1 } });
  });

  it('is 0 after a day off, or with nothing practiced', () => {
    expect(deriveStreak(run, '2026-12-05').length).toBe(0);
    expect(deriveStreak({}, '2026-12-05')).toMatchObject({ length: 0, level: OUT, practicedToday: false });
    expect(deriveStreak({ '2026-12-04': { lessons: 0, rounds: 0 } }, '2026-12-04').length).toBe(0);
  });

  it('counts only the latest run', () => {
    expect(deriveStreak(practiced('2026-11-01', '2026-11-02', '2026-12-03', '2026-12-04'), '2026-12-04').length).toBe(2);
  });

  it('counts today as done when the clock went back past the last day', () => {
    expect(deriveStreak(run, '2026-12-02')).toMatchObject({ length: 3, practicedToday: true });
  });

  it("takes the way to a high fire from the same day as the level", () => {
    const days = { '2026-12-02': { lessons: 0, rounds: 10 }, '2026-12-03': { lessons: 0, rounds: 1 } };
    expect(deriveStreak(days, '2026-12-02').toNext).toEqual({ done: 1, needed: 7 });
  });

  it('leaves out days far in the future or before the app existed', () => {
    const days = { ...run, '2099-01-01': { lessons: 0, rounds: 1 }, '0001-01-01': { lessons: 0, rounds: 1 } };
    expect(deriveStreak(days, '2026-12-03')).toEqual(deriveStreak(run, '2026-12-03'));
    expect(streakDays(days, '2026-12-03')).toHaveLength(3);
  });

  it('gives what the old stored run gave for one session a day, once that run is converted to sessions', () => {
    /** The rule as it was before the session log, kept here to check against. */
    const oldLength = (s: StreakRecord, today: string) => (daysBetween(s.last, today) > 1 ? 0 : daysBetween(s.start, s.last) + 1);
    const records = [
      { start: '2026-12-01', last: '2026-12-03' },
      { start: '2026-12-31', last: '2027-01-02' },
      { start: '2026-02-20', last: '2026-03-02' },
      { start: '2026-12-04', last: '2026-12-04' },
    ];
    for (const s of records) {
      for (const today of [s.last, shiftDay(s.last, 1), shiftDay(s.last, 2)]) {
        expect(deriveStreak(dayCounts(legacySessions(s)), today).length).toBe(oldLength(s, today));
      }
    }
  });
});

describe('streak levels', () => {
  /** Rounds finished each day. */
  const rounds = (counts: Record<string, number>) => Object.fromEntries(Object.entries(counts).map(([d, n]) => [d, { lessons: 0, rounds: n }]));

  it('works through the week in the plan', () => {
    const days = {
      '2026-12-07': { lessons: 1, rounds: 0 },
      '2026-12-08': { lessons: 1, rounds: 6 },
      '2026-12-10': { lessons: 0, rounds: 2 },
      '2026-12-13': { lessons: 1, rounds: 0 },
    };
    const walk = streakDays(days, '2026-12-13').map(({ level, length }) => [level, length]);
    expect(walk).toEqual([
      [1, 1], // Mon: 1 lesson
      [2, 2], // Tue: 1 lesson, 6 rounds
      [1, 3], // Wed: nothing, still lit
      [1, 4], // Thu: 2 rounds
      [0, 4], // Fri: nothing, embers hold it
      [OUT, 0], // Sat: nothing, out
      [1, 1], // Sun: 1 lesson, a new run
    ]);
  });

  it('caps at level 2, however much is done', () => {
    expect(deriveStreak(rounds({ '2026-12-01': 30 }), '2026-12-01')).toMatchObject({ level: 2, toNext: null });
  });

  it('gives no head start from a carried level: reaching 2 again takes the full 7', () => {
    const days = rounds({ '2026-12-01': 7, '2026-12-02': 6 });
    expect(deriveStreak(days, '2026-12-02')).toMatchObject({ length: 2, level: 1, toNext: { done: 6, needed: 7 } });
    expect(deriveStreak(rounds({ '2026-12-01': 7, '2026-12-02': 7 }), '2026-12-02')).toMatchObject({ level: 2 });
  });

  it('carries a level-2 day through a rest day, counting it', () => {
    expect(deriveStreak(rounds({ '2026-12-01': 7 }), '2026-12-02')).toMatchObject({ length: 2, level: 1, practicedToday: false });
    expect(deriveStreak(rounds({ '2026-12-01': 7 }), '2026-12-03')).toMatchObject({ length: 2, level: 0 });
    expect(deriveStreak(rounds({ '2026-12-01': 7 }), '2026-12-04')).toMatchObject({ length: 0, level: OUT });
  });

  it('adds up the sessions of a day from every device', () => {
    expect(deriveStreak({ '2026-12-01': { lessons: 3, rounds: 4 } }, '2026-12-01').level).toBe(2);
  });

  it('follows other rules when given them', () => {
    const rules = { thresholds: [1, 3] as [number, number], weight: { lesson: 2, round: 1 } };
    expect(deriveStreak({ '2026-12-01': { lessons: 1, rounds: 1 } }, '2026-12-01', rules)).toMatchObject({ level: 2 });
    expect(deriveStreak({ '2026-12-01': { lessons: 1, rounds: 0 } }, '2026-12-01', rules)).toMatchObject({ level: 1, toNext: { done: 2, needed: 3 } });
  });

  it('finds the longest streak across runs', () => {
    const days = rounds({ '2026-11-01': 1, '2026-11-02': 1, '2026-11-03': 1, '2026-11-10': 7, '2026-12-01': 1 });
    expect(longestStreak(streakDays(days, '2026-12-01'))).toBe(3);
    expect(longestStreak(streakDays(rounds({ '2026-11-10': 7 }), '2026-12-01'))).toBe(2);
    expect(longestStreak([])).toBe(0);
  });

  it('survives a long gap', () => {
    expect(deriveStreak(rounds({ '2020-01-01': 3, '2026-12-01': 1 }), '2026-12-01')).toMatchObject({ length: 1, level: 1 });
  });
});

describe('weeksUpTo', () => {
  it('gives whole weeks from Sunday, ending with the week of today', () => {
    // 2026-12-16 is a Wednesday.
    const weeks = weeksUpTo('2026-12-16', 2);
    expect(weeks).toEqual([
      ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12'],
      ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    ]);
    expect(weeksUpTo('2026-12-13', 1)[0][0]).toBe('2026-12-13');
  });
});

describe('streakEvent', () => {
  const none: StreakState = { length: 0, level: OUT, practicedToday: false, toNext: { done: 0, needed: 1 } };
  const at = (length: number, level: StreakState['level']): StreakState => ({ length, level, practicedToday: true, toNext: null });

  it('tells a first streak, a day added, and a restart after a break apart', () => {
    expect(streakEvent(none, at(1, 1), true)).toBe('first');
    expect(streakEvent(at(3, 0), at(4, 1), false)).toBe('extended');
    expect(streakEvent(none, at(1, 1), false)).toBe('back');
  });

  it('tells a level raised without a day added', () => {
    expect(streakEvent(at(4, 1), at(4, 2), false)).toBe('raised');
  });

  it('is null when today already counted', () => {
    expect(streakEvent(at(4, 1), at(4, 1), false)).toBeNull();
    expect(streakEvent(at(4, 2), at(4, 2), false)).toBeNull();
  });
});

describe('parseStreak', () => {
  it('keeps a well-formed record and drops anything else', () => {
    expect(parseStreak({ start: '2026-12-01', last: '2026-12-03', extra: 1 })).toEqual({ start: '2026-12-01', last: '2026-12-03' });
    expect(parseStreak({ start: '2026-12-01' })).toBeNull();
    expect(parseStreak({ start: '2026-12-05', last: '2026-12-03' })).toBeNull();
    expect(parseStreak('2026-12-01')).toBeNull();
    expect(parseStreak(undefined)).toBeNull();
  });
});
