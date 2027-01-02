import { describe, expect, it } from 'vitest';
import { nextReminder, parseReminder, parseUnsubscribeLink, STREAK_EMAILS_DEFAULT, streakAtRisk, unsubscribeUrl, wantsStreakEmails } from './reminder';
import { deriveStreak } from './streak';

/** Rounds finished each day. */
const rounds = (counts: Record<string, number>) => Object.fromEntries(Object.entries(counts).map(([d, n]) => [d, { lessons: 0, rounds: n }]));
/** Local time on a day in December 2026. */
const dec = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();

describe('nextReminder', () => {
  it('is 6 PM local on the day the fire would be down to embers', () => {
    expect(nextReminder(rounds({ '2026-12-10': 1 }), dec(10, 9))).toEqual({ day: '2026-12-11', at: dec(11, 18) });
    expect(nextReminder(rounds({ '2026-12-10': 3 }), dec(10, 9))).toEqual({ day: '2026-12-12', at: dec(12, 18) });
    expect(nextReminder(rounds({ '2026-12-10': 7 }), dec(10, 9))).toEqual({ day: '2026-12-13', at: dec(13, 18) });
  });

  it('is the same on the days in between, and today once the fire is at embers', () => {
    const days = rounds({ '2026-12-10': 3 });
    expect(nextReminder(days, dec(11, 9))).toEqual({ day: '2026-12-12', at: dec(12, 18) });
    expect(nextReminder(days, dec(12, 20))).toEqual({ day: '2026-12-12', at: dec(12, 18) });
  });

  it('counts from a day practiced ahead of today, after flying west', () => {
    expect(nextReminder(rounds({ '2026-12-10': 1, '2026-12-11': 3 }), dec(10, 9))).toEqual({ day: '2026-12-13', at: dec(13, 18) });
  });

  it("isn't set with no streak to lose", () => {
    expect(nextReminder({}, dec(10, 9))).toBeNull();
    expect(nextReminder(rounds({ '2026-12-10': 1 }), dec(12, 9))).toBeNull();
  });
});

describe('streakAtRisk', () => {
  const days = rounds({ '2026-12-09': 3, '2026-12-10': 3 });

  it('is how many days a fire down to embers that day has burned', () => {
    expect(streakAtRisk(days, '2026-12-12')).toBe(3);
    expect(streakAtRisk(rounds({ '2026-12-10': 1 }), '2026-12-11')).toBe(1);
  });

  it('counts days that kept the fire going without adding to the streak', () => {
    const oneADay = rounds(Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, 1])));
    expect(deriveStreak(oneADay, '2026-12-11').length).toBe(1);
    expect(streakAtRisk(oneADay, '2026-12-11')).toBe(10);
  });

  it('counts only from when the fire was last lit', () => {
    expect(streakAtRisk({ ...rounds({ '2026-12-01': 3 }), ...days }, '2026-12-12')).toBe(3);
  });

  it('is null once they practice, that day or on a clock already past it', () => {
    expect(streakAtRisk({ ...days, ...rounds({ '2026-12-12': 1 }) }, '2026-12-12')).toBeNull();
    expect(streakAtRisk({ ...days, ...rounds({ '2026-12-13': 1 }) }, '2026-12-12')).toBeNull();
  });

  it('is null when practice since moved the reminder to a later day, or the streak is out', () => {
    expect(streakAtRisk({ ...days, ...rounds({ '2026-12-11': 3 }) }, '2026-12-12')).toBeNull();
    expect(streakAtRisk(days, '2026-12-13')).toBeNull();
  });
});

describe('wantsStreakEmails', () => {
  it('is what they chose, and the default until they do', () => {
    expect(wantsStreakEmails(true)).toBe(true);
    expect(wantsStreakEmails(false)).toBe(false);
    expect(wantsStreakEmails(undefined)).toBe(STREAK_EMAILS_DEFAULT);
  });

  it('is off for anything else saved, rather than email someone who may have said no', () => {
    for (const odd of [null, 'true', 1, {}, 'k'.repeat(32)]) expect(wantsStreakEmails(odd)).toBe(false);
  });
});

describe('the unsubscribe link', () => {
  const link = { uid: 'aB3dE6', key: 'Az09_-'.padEnd(32, 'x') };

  it('carries whose it is and the key, there and back', () => {
    const url = new URL(unsubscribeUrl('https://app.example', link));
    expect(url.pathname).toBe('/unsubscribe');
    expect(parseUnsubscribeLink(url.search)).toEqual(link);
  });

  it('is nothing when part of it is missing or cut short', () => {
    for (const search of ['', '?id=aB3dE6', `?key=${link.key}`, `?id=aB3dE6&key=${link.key.slice(1)}`, `?id=a/b&key=${link.key}`]) expect(parseUnsubscribeLink(search)).toBeNull();
  });
});

describe('parseReminder', () => {
  it('takes a stored reminder and nothing malformed', () => {
    expect(parseReminder({ day: '2026-12-12', at: 5, more: 1 })).toEqual({ day: '2026-12-12', at: 5 });
    for (const bad of [undefined, null, {}, { day: 'soon', at: 5 }, { day: '2026-12-12', at: '5' }, { day: '2026-12-12', at: NaN }]) expect(parseReminder(bad)).toBeNull();
  });
});
