import { describe, expect, it } from 'vitest';
import { dayKey, daysBetween, extendStreak, mergeStreak, parseStreak, practicedToday, streakEvent, streakLength } from './streak';

describe('dayKey', () => {
  it('is the local calendar day', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 0, 6, 0, 1).getTime())).toBe('2026-01-06');
  });
});

describe('daysBetween', () => {
  it('counts across months and years', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-03-01', '2026-02-28')).toBe(-1);
  });
});

describe('extendStreak', () => {
  it('starts at one day', () => {
    expect(extendStreak(null, '2026-12-04')).toEqual({ start: '2026-12-04', last: '2026-12-04' });
  });

  it('counts each day once', () => {
    const s = { start: '2026-12-02', last: '2026-12-04' };
    expect(extendStreak(s, '2026-12-04')).toBe(s);
  });

  it('goes up the day after', () => {
    expect(extendStreak({ start: '2026-12-02', last: '2026-12-03' }, '2026-12-04')).toEqual({ start: '2026-12-02', last: '2026-12-04' });
  });

  it('starts over after a day off', () => {
    expect(extendStreak({ start: '2026-11-20', last: '2026-12-02' }, '2026-12-04')).toEqual({ start: '2026-12-04', last: '2026-12-04' });
  });
});

describe('streakLength', () => {
  const s = { start: '2026-12-01', last: '2026-12-03' };

  it('holds through the next day, before practice', () => {
    expect(streakLength(s, '2026-12-03')).toBe(3);
    expect(streakLength(s, '2026-12-04')).toBe(3);
    expect(practicedToday(s, '2026-12-04')).toBe(false);
  });

  it('counts today as done when the clock went back past the last day, as extendStreak does', () => {
    expect(practicedToday(s, '2026-12-02')).toBe(true);
    expect(extendStreak(s, '2026-12-02')).toBe(s);
  });

  it('is 0 after a day off, or with no streak', () => {
    expect(streakLength(s, '2026-12-05')).toBe(0);
    expect(streakLength(null, '2026-12-05')).toBe(0);
  });
});

describe('streakEvent', () => {
  it('tells a first streak, a day added, and a restart after a break apart', () => {
    expect(streakEvent(null, '2026-12-04')).toBe('first');
    expect(streakEvent({ start: '2026-12-01', last: '2026-12-03' }, '2026-12-04')).toBe('extended');
    expect(streakEvent({ start: '2026-11-01', last: '2026-11-20' }, '2026-12-04')).toBe('back');
  });

  it('is null when today already counted', () => {
    expect(streakEvent({ start: '2026-12-01', last: '2026-12-04' }, '2026-12-04')).toBeNull();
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

describe('mergeStreak', () => {
  it('joins overlapping runs', () => {
    expect(mergeStreak({ start: '2026-12-01', last: '2026-12-03' }, { start: '2026-12-02', last: '2026-12-05' })).toEqual({
      start: '2026-12-01',
      last: '2026-12-05',
    });
  });

  it('keeps the more recent of two separate runs', () => {
    const recent = { start: '2026-12-04', last: '2026-12-04' };
    expect(mergeStreak({ start: '2026-11-01', last: '2026-11-10' }, recent)).toBe(recent);
  });

  it('returns the same record when one contains the other', () => {
    const a = { start: '2026-12-01', last: '2026-12-05' };
    expect(mergeStreak(a, { start: '2026-12-02', last: '2026-12-03' })).toBe(a);
  });
});
