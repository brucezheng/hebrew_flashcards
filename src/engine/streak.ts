// The daily streak: how many days in a row someone has finished a lesson or a
// round of practice. Pure functions, computed from what was finished each day
// (see dayCounts in src/engine/sessions.ts), so the rule lives here and never
// in what's saved. Days are the learner's local calendar days, written YYYY-MM-DD.

import type { DayCounts } from './sessions';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const isDay = (v: unknown): v is string => typeof v === 'string' && DAY.test(v);

/** The local calendar day of an epoch-ms time. */
export function dayKey(time: number): string {
  const d = new Date(time);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const dayNumber = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

/** Whole days from `a` to `b` (negative when `b` is earlier). */
export const daysBetween = (a: string, b: string) => dayNumber(b) - dayNumber(a);

/** The streak as it shows today. */
export interface StreakState {
  /** Days in the streak, 0 when there's none. */
  length: number;
  /** Whether today already counts. */
  practicedToday: boolean;
}

const practiced = (d: DayCounts | undefined) => !!d && d.lessons + d.rounds > 0;

/**
 * The streak shown today: the run of practiced days that ends with the last
 * one, as long as that was today or yesterday. A practiced day after today
 * (the clock went back) counts as today.
 */
export function deriveStreak(days: Record<string, DayCounts>, today: string): StreakState {
  const done = Object.keys(days).filter((d) => practiced(days[d]));
  if (done.length === 0) return { length: 0, practicedToday: false };
  const last = done.reduce((a, b) => (b > a ? b : a));
  const since = daysBetween(last, today);
  const practicedToday = since <= 0;
  if (since > 1) return { length: 0, practicedToday };
  const set = new Set(done);
  let length = 1;
  let day = last;
  for (;;) {
    const before = shiftDay(day, -1);
    if (!set.has(before)) break;
    length++;
    day = before;
  }
  return { length, practicedToday };
}

/** The day `n` days after `day` (before, when negative). */
export function shiftDay(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * What finishing something just now did to the streak: started the first one
 * ever, started one again after a break, added a day, or nothing (today
 * already counted).
 */
export type StreakEvent = 'first' | 'back' | 'extended';

export function streakEvent(before: StreakState, after: StreakState, firstEver: boolean): StreakEvent | null {
  if (after.length <= before.length) return null;
  if (firstEver) return 'first';
  return before.length === 0 ? 'back' : 'extended';
}

/** The streak as it was stored before the session log: one run of days. Only read, to convert it (see legacySessions). */
export interface StreakRecord {
  /** The first day of the run. */
  start: string;
  /** The last day practiced. */
  last: string;
}

/** A stored record (local or from the cloud), or null if it is missing or malformed. */
export function parseStreak(v: unknown): StreakRecord | null {
  const s = v as Partial<StreakRecord> | null | undefined;
  if (!isDay(s?.start) || !isDay(s.last) || s.start > s.last) return null;
  if (Number.isNaN(daysBetween(s.start, s.last))) return null;
  return { start: s.start, last: s.last };
}
