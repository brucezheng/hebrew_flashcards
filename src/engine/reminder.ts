// The streak reminder: one email in the evening of the day a streak's fire is
// down to embers, the last day practice can keep it going. The app works out
// when it's due as it saves a finished session (src/cloud/cloud.ts), on the
// learner's own clock, so nothing else needs their time zone. The job that
// sends the emails (scripts/streak-emails/) only looks up the ones that are due.
// See docs/STREAK_EMAILS.md. Pure functions.

import type { DayCounts } from './sessions';
import { dayKey, daysBetween, deriveStreak, EMBERS, isDay, levelAfter, OUT, shiftDay, streakDays, streakStart } from './streak';

/** The learner's local hour the email is due: 6 PM. */
export const REMINDER_HOUR = 18;

/**
 * Whether someone who hasn't chosen gets the email. Set to false to send it
 * only to people who turn it on in Settings.
 */
export const STREAK_EMAILS_DEFAULT = true;

/** Whether an account gets the email, from what's saved as `on` in users/{uid}/emails/streak: true or false, or nothing until they choose. */
export const wantsStreakEmails = (saved: unknown): boolean => (saved === undefined ? STREAK_EMAILS_DEFAULT : saved === true);

/** Saved as `streakReminder` in users/{uid}. */
export interface StreakReminder {
  /** The learner's local day the fire is down to embers, YYYY-MM-DD. */
  day: string;
  /** Epoch ms of REMINDER_HOUR that day, where the learner is. */
  at: number;
}

/** When to remind them, if they finish nothing more before then. Null with no streak to lose. */
export function nextReminder(days: Record<string, DayCounts>, now: number): StreakReminder | null {
  // Today, or tomorrow when that's already been practiced: they've flown west, or a clock ran ahead.
  const last = streakDays(days, dayKey(now)).at(-1);
  if (!last || last.level === OUT) return null;
  let n = 0;
  while (levelAfter(last.level, n) !== EMBERS) n++;
  const day = shiftDay(last.day, n);
  const [y, m, d] = day.split('-').map(Number);
  return { day, at: new Date(y, m - 1, d, REMINDER_HOUR).getTime() };
}

/** A stored reminder, or null if it's missing or malformed. */
export function parseReminder(v: unknown): StreakReminder | null {
  const r = v as Partial<StreakReminder> | null | undefined;
  return isDay(r?.day) && typeof r.at === 'number' && Number.isFinite(r.at) ? { day: r.day, at: r.at } : null;
}

/**
 * How many days the fire that goes out after `day` has burned, or null if there's
 * nothing to remind them of: they've practiced since, or it's already out. That's
 * every day since it was lit, so it can be more than the streak's length, which
 * leaves out the days that only kept the fire going.
 */
export function streakAtRisk(days: Record<string, DayCounts>, day: string): number | null {
  if (deriveStreak(days, day).level !== EMBERS) return null;
  const start = streakStart(streakDays(days, day));
  return start === undefined ? null : daysBetween(start, day);
}
