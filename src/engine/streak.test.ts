import { describe, expect, it } from 'vitest';
import { dayCounts, legacySessions } from './sessions';
import { dayKey, daysBetween, deriveStreak, parseStreak, shiftDay, streakEvent, type StreakRecord } from './streak';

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
    expect(deriveStreak(run, '2026-12-03')).toEqual({ length: 3, practicedToday: true });
  });

  it('holds through the next day, before practice', () => {
    expect(deriveStreak(run, '2026-12-04')).toEqual({ length: 3, practicedToday: false });
  });

  it('is 0 after a day off, or with nothing practiced', () => {
    expect(deriveStreak(run, '2026-12-05').length).toBe(0);
    expect(deriveStreak({}, '2026-12-05')).toEqual({ length: 0, practicedToday: false });
    expect(deriveStreak({ '2026-12-04': { lessons: 0, rounds: 0 } }, '2026-12-04').length).toBe(0);
  });

  it('counts only the latest run', () => {
    expect(deriveStreak(practiced('2026-11-01', '2026-11-02', '2026-12-03', '2026-12-04'), '2026-12-04').length).toBe(2);
  });

  it('counts today as done when the clock went back past the last day', () => {
    expect(deriveStreak(run, '2026-12-02')).toEqual({ length: 3, practicedToday: true });
  });

  it('gives what the old stored run gave, once that run is converted to sessions', () => {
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

describe('streakEvent', () => {
  const none = { length: 0, practicedToday: false };

  it('tells a first streak, a day added, and a restart after a break apart', () => {
    expect(streakEvent(none, { length: 1, practicedToday: true }, true)).toBe('first');
    expect(streakEvent({ length: 3, practicedToday: false }, { length: 4, practicedToday: true }, false)).toBe('extended');
    expect(streakEvent(none, { length: 1, practicedToday: true }, false)).toBe('back');
  });

  it('is null when today already counted', () => {
    expect(streakEvent({ length: 4, practicedToday: true }, { length: 4, practicedToday: true }, false)).toBeNull();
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
