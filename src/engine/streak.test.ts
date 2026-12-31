import { describe, expect, it } from 'vitest';
import { dayCounts, legacySessions } from './sessions';
import { carriedLevel, dayKey, daysBetween, deriveStreak, EMBERS, HOT, levelAfter, longestStreak, OUT, parseStreak, shiftDay, STEADY, streakDays, streakEvent, streakStart, WEAK, weeksSince, weeksUpTo, type StreakState } from './streak';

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

/** Rounds finished each day. */
const rounds = (counts: Record<string, number>) => Object.fromEntries(Object.entries(counts).map(([d, n]) => [d, { lessons: 0, rounds: n }]));

describe('deriveStreak', () => {
  const run = rounds({ '2026-12-01': 3, '2026-12-02': 3, '2026-12-03': 3 });

  it('counts a run of steady days ending today', () => {
    expect(deriveStreak(run, '2026-12-03')).toEqual({ length: 3, level: STEADY, practicedToday: true, sessionsToday: 3, toNext: { done: 3, needed: 7 }, startedToday: false });
  });

  it('holds through the next days, weak and then embers, before going out', () => {
    expect(deriveStreak(run, '2026-12-04')).toEqual({ length: 3, level: WEAK, practicedToday: false, sessionsToday: 0, toNext: { done: 0, needed: 3 }, startedToday: false });
    expect(deriveStreak(run, '2026-12-05')).toMatchObject({ length: 3, level: EMBERS, toNext: { done: 0, needed: 1 } });
    expect(deriveStreak(run, '2026-12-06')).toMatchObject({ length: 0, level: OUT });
  });

  it('holds the streak on a weak day without adding to it', () => {
    expect(deriveStreak(rounds({ '2026-12-01': 3, '2026-12-02': 3, '2026-12-03': 1 }), '2026-12-03')).toMatchObject({ length: 2, level: WEAK, toNext: { done: 1, needed: 3 }, startedToday: false });
  });

  it('starts a streak on the very first day practiced, even with a weak fire', () => {
    expect(deriveStreak(practiced('2026-12-01'), '2026-12-01')).toMatchObject({ length: 1, level: WEAK, startedToday: true });
    expect(deriveStreak(practiced('2026-12-01', '2026-12-02'), '2026-12-02')).toMatchObject({ length: 1, level: WEAK, startedToday: false });
  });

  it('starts again at day 1 with any fire after the streak went out', () => {
    expect(deriveStreak(rounds({ '2026-11-01': 3, '2026-12-01': 1 }), '2026-12-01')).toMatchObject({ length: 1, level: WEAK, startedToday: true });
    expect(deriveStreak(rounds({ '2026-11-01': 3, '2026-12-01': 1, '2026-12-02': 1 }), '2026-12-02')).toMatchObject({ length: 1, level: WEAK });
    expect(deriveStreak(rounds({ '2026-11-01': 3, '2026-12-01': 3 }), '2026-12-01')).toMatchObject({ length: 1, level: STEADY });
  });

  it('starts over at day 1 when the first thing finished comes the day after embers', () => {
    // Steady for three days, then two rest days (weak, embers): the fire goes out overnight, so finishing one on the third day starts a new streak.
    const back = { ...run, ...rounds({ '2026-12-06': 1 }) };
    expect(deriveStreak(back, '2026-12-06')).toMatchObject({ length: 1, level: WEAK, startedToday: true });
    expect(deriveStreak({ ...run, ...rounds({ '2026-12-06': 3 }) }, '2026-12-06')).toMatchObject({ length: 1, level: STEADY, startedToday: true });
    expect(deriveStreak(back, '2026-12-07')).toMatchObject({ length: 1, level: EMBERS });
    expect(streakStart(streakDays(back, '2026-12-06'))).toBe('2026-12-06');
    expect(longestStreak(streakDays(back, '2026-12-06'))).toBe(3);
  });

  it('keeps the streak when something is finished on the embers day itself', () => {
    expect(deriveStreak({ ...run, ...rounds({ '2026-12-05': 1 }) }, '2026-12-05')).toMatchObject({ length: 3, level: WEAK, startedToday: false });
  });

  it('keeps the streak on an embers day when a clock that ran ahead logged a session for tomorrow', () => {
    const days = { ...run, ...rounds({ '2026-12-06': 1 }) };
    expect(deriveStreak(days, '2026-12-05')).toMatchObject({ length: 3, level: WEAK, practicedToday: true, startedToday: false });
    expect(streakStart(streakDays(days, '2026-12-05'))).toBe('2026-12-01');
  });

  it('is 0 with nothing practiced', () => {
    expect(deriveStreak({}, '2026-12-05')).toMatchObject({ length: 0, level: OUT, practicedToday: false, sessionsToday: 0 });
    expect(deriveStreak({ '2026-12-04': { lessons: 0, rounds: 0 } }, '2026-12-04').length).toBe(0);
  });

  it('counts only the latest run', () => {
    expect(deriveStreak(rounds({ '2026-11-01': 3, '2026-11-02': 3, '2026-12-03': 3, '2026-12-04': 3 }), '2026-12-04').length).toBe(2);
  });

  it('counts today as done when the clock went back past the last day', () => {
    expect(deriveStreak(run, '2026-12-02')).toMatchObject({ length: 3, practicedToday: true });
  });

  it('takes the way to the next level from the same day as the level', () => {
    const days = rounds({ '2026-12-02': 10, '2026-12-03': 1 });
    expect(deriveStreak(days, '2026-12-02').toNext).toEqual({ done: 1, needed: 7 });
  });

  it('leaves out days far in the future or before the app existed', () => {
    const days = { ...run, '2099-01-01': { lessons: 0, rounds: 1 }, '0001-01-01': { lessons: 0, rounds: 1 } };
    expect(deriveStreak(days, '2026-12-03')).toEqual(deriveStreak(run, '2026-12-03'));
    expect(streakDays(days, '2026-12-03')).toHaveLength(3);
  });

  it('turns an old stored run into a streak that starts on its first day', () => {
    // One session a day: the first day counts, the weak days after it hold.
    expect(deriveStreak(dayCounts(legacySessions({ start: '2026-12-01', last: '2026-12-03' })), '2026-12-03')).toMatchObject({ length: 1, level: WEAK });
  });
});

describe('streak levels', () => {
  it('earns each level from the sessions in a day', () => {
    const level = (n: number) => deriveStreak(rounds({ '2026-12-01': n }), '2026-12-01').level;
    expect([1, 2, 3, 6, 7, 13, 14, 48, 49, 200].map(level)).toEqual([WEAK, WEAK, STEADY, STEADY, HOT, HOT, 4, 4, 5, 5]);
  });

  it('works through a week with rest days', () => {
    const days = {
      '2026-12-07': { lessons: 1, rounds: 2 },
      '2026-12-08': { lessons: 1, rounds: 6 },
      '2026-12-10': { lessons: 0, rounds: 1 },
      '2026-12-13': { lessons: 3, rounds: 0 },
    };
    const walk = streakDays(days, '2026-12-13').map(({ level, length }) => [level, length]);
    expect(walk).toEqual([
      [STEADY, 1], // Mon: 3 sessions
      [HOT, 2], // Tue: 7 sessions
      [STEADY, 3], // Wed: nothing, still steady from Tuesday
      [WEAK, 3], // Thu: 1 round, weak holds it
      [EMBERS, 3], // Fri: nothing, embers hold it
      [OUT, 0], // Sat: nothing, out
      [STEADY, 1], // Sun: 3 lessons, a new run
    ]);
  });

  it('carries at most a steady fire into the next day, from hot and from the blue fires', () => {
    for (const n of [7, 14, 49]) {
      expect(deriveStreak(rounds({ '2026-12-01': 3, '2026-12-02': n }), '2026-12-03')).toMatchObject({ length: 3, level: STEADY, practicedToday: false });
      expect(deriveStreak(rounds({ '2026-12-01': 3, '2026-12-02': n }), '2026-12-04')).toMatchObject({ length: 3, level: WEAK });
    }
  });

  it('gives no head start from a carried level: getting hot again takes the full 7', () => {
    expect(deriveStreak(rounds({ '2026-12-01': 7, '2026-12-02': 6 }), '2026-12-02')).toMatchObject({ length: 2, level: STEADY, toNext: { done: 6, needed: 7 } });
    expect(deriveStreak(rounds({ '2026-12-01': 7, '2026-12-02': 7 }), '2026-12-02')).toMatchObject({ level: HOT });
  });

  it('shows the way to the next level only up to hot, so the blue fires stay a surprise', () => {
    expect(deriveStreak(rounds({ '2026-12-01': 7 }), '2026-12-01')).toMatchObject({ level: HOT, toNext: null, sessionsToday: 7 });
    expect(deriveStreak(rounds({ '2026-12-01': 20 }), '2026-12-01')).toMatchObject({ level: 4, toNext: null });
  });

  it('adds up the sessions of a day from every device', () => {
    expect(deriveStreak({ '2026-12-01': { lessons: 3, rounds: 4 } }, '2026-12-01').level).toBe(HOT);
  });

  it('follows other rules when given them', () => {
    const rules = { thresholds: [1, 3], grows: WEAK, carries: WEAK, announced: STEADY, weight: { lesson: 2, round: 1 } } as const;
    expect(deriveStreak({ '2026-12-01': { lessons: 1, rounds: 1 } }, '2026-12-01', { ...rules, thresholds: [1, 3] })).toMatchObject({ level: STEADY, toNext: null });
    expect(deriveStreak({ '2026-12-01': { lessons: 1, rounds: 0 } }, '2026-12-01', { ...rules, thresholds: [1, 3] })).toMatchObject({ level: WEAK, toNext: { done: 2, needed: 3 } });
    expect(deriveStreak(practiced('2026-12-01', '2026-12-02'), '2026-12-02', { ...rules, thresholds: [1, 3] }).length).toBe(2);
  });

  it('finds the longest streak across runs', () => {
    const days = rounds({ '2026-11-01': 3, '2026-11-02': 3, '2026-11-03': 3, '2026-11-10': 7, '2026-12-01': 3 });
    expect(longestStreak(streakDays(days, '2026-12-01'))).toBe(3);
    expect(longestStreak(streakDays(rounds({ '2026-11-10': 7 }), '2026-12-01'))).toBe(2);
    expect(longestStreak([])).toBe(0);
  });

  it('survives a long gap', () => {
    expect(deriveStreak(rounds({ '2020-01-01': 3, '2026-12-01': 3 }), '2026-12-01')).toMatchObject({ length: 1, level: STEADY });
  });
});

describe('carriedLevel', () => {
  it('is one level lower, and never above steady', () => {
    expect([5, 4, HOT, STEADY, WEAK, EMBERS, OUT].map((level) => carriedLevel(level as StreakState['level']))).toEqual([STEADY, STEADY, STEADY, WEAK, EMBERS, OUT, OUT]);
  });
});

describe('levelAfter', () => {
  it('cools a hot fire a level a day until it is out, and stays out', () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => levelAfter(HOT, n))).toEqual([HOT, STEADY, WEAK, EMBERS, OUT, OUT]);
  });

  it('matches what the days themselves do when nothing is finished', () => {
    const [start, ...rest] = streakDays({ '2026-12-14': { lessons: 0, rounds: 14 } }, '2026-12-20');
    expect(rest.map((d) => d.level)).toEqual(rest.map((_, i) => levelAfter(start.level, i + 1)));
  });
});

describe('streakStart', () => {
  it('is the day the streak running now began, not the first day ever practiced', () => {
    // A first streak in November that went out, then a new one from December 14.
    const days = rounds({ '2026-11-01': 3, '2026-11-02': 3, '2026-12-14': 1, '2026-12-15': 3, '2026-12-16': 3 });
    expect(streakStart(streakDays(days, '2026-12-16'))).toBe('2026-12-14');
  });

  it('holds through days that keep the streak without adding to it', () => {
    // Steady, then nothing for two days: weak, then embers. The streak is still the one from December 1.
    expect(streakStart(streakDays(rounds({ '2026-12-01': 3 }), '2026-12-03'))).toBe('2026-12-01');
  });

  it('is nothing once the fire is out, or before anything is practiced', () => {
    expect(streakStart(streakDays(rounds({ '2026-11-01': 3, '2026-11-02': 3 }), '2026-12-16'))).toBeUndefined();
    expect(streakStart([])).toBeUndefined();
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

describe('weeksSince', () => {
  it('leaves out the weeks before the first day practiced', () => {
    // 2026-12-16 is a Wednesday; the first fire was the Monday of the week before.
    const weeks = weeksSince('2026-12-07', '2026-12-16', 12);
    expect(weeks.map((w) => w[0])).toEqual(['2026-12-06', '2026-12-13']);
  });

  it('shows no more weeks than asked for', () => {
    expect(weeksSince('2026-01-01', '2026-12-16', 12)).toHaveLength(12);
  });

  it('is just this week before anything is practiced, or when a clock ran ahead', () => {
    expect(weeksSince(undefined, '2026-12-16', 12).map((w) => w[0])).toEqual(['2026-12-13']);
    expect(weeksSince('2026-12-25', '2026-12-16', 12).map((w) => w[0])).toEqual(['2026-12-13']);
  });
});

describe('streakEvent', () => {
  const none: StreakState = { length: 0, level: OUT, practicedToday: false, sessionsToday: 0, toNext: { done: 0, needed: 1 }, startedToday: false };
  const at = (length: number, level: StreakState['level']): StreakState => ({ length, level, practicedToday: true, sessionsToday: 1, toNext: null, startedToday: false });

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
