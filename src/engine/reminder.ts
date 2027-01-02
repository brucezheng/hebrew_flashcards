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

/**
 * Whether an account gets the email, from what's saved as `on` in
 * users/{uid}/emails/streak: true or false, the key from an unsubscribe link
 * once one was used (off), or nothing until they choose.
 */
export const wantsStreakEmails = (saved: unknown): boolean => (saved === undefined ? STREAK_EMAILS_DEFAULT : saved === true);

/** What the email's unsubscribe link carries: whose it is, and the key that proves it came from their email (`unsubscribeKey` in users/{uid}/emails/streak). */
export interface UnsubscribeLink {
  uid: string;
  key: string;
}

/** An unsubscribe key: 24 random bytes in base64url. firestore.rules checks its length too. */
export const isUnsubscribeKey = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{32}$/.test(v);

/** The address of the unsubscribe page for a link, on the app at `url`. */
export function unsubscribeUrl(url: string, { uid, key }: UnsubscribeLink): string {
  const link = new URL('/unsubscribe', url);
  link.search = new URLSearchParams({ id: uid, key }).toString();
  return link.href;
}

/** What an unsubscribe address's query carries, or null if it's not whole. */
export function parseUnsubscribeLink(search: string): UnsubscribeLink | null {
  const params = new URLSearchParams(search);
  const uid = params.get('id');
  const key = params.get('key');
  return uid && /^[A-Za-z0-9_-]{1,128}$/.test(uid) && isUnsubscribeKey(key) ? { uid, key } : null;
}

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
