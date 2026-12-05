// The daily streak: how many days in a row someone has finished a lesson or a
// round of practice. Pure functions; App keeps the record in SavedState.
//
// The record is a run of days, first to last, rather than a count, so two
// devices' runs merge exactly: runs that overlap or touch join into one.
// Days are the learner's local calendar days, written YYYY-MM-DD.

export interface StreakRecord {
  /** The first day of the run. */
  start: string;
  /** The last day practiced. */
  last: string;
}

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

/** The streak shown today: 0 unless the run's last day is today or yesterday. */
export function streakLength(streak: StreakRecord | null, today: string): number {
  if (!streak) return 0;
  const since = daysBetween(streak.last, today);
  if (since > 1) return 0;
  return daysBetween(streak.start, streak.last) + 1;
}

/** Whether today already counts. Same rule as extendStreak: a last day after today (the clock went back) counts too. */
export const practicedToday = (streak: StreakRecord | null, today: string) => !!streak && daysBetween(streak.last, today) <= 0;

/** A stored record (local or from the cloud), or null if it is missing or malformed. */
export function parseStreak(v: unknown): StreakRecord | null {
  const s = v as Partial<StreakRecord> | null | undefined;
  if (!isDay(s?.start) || !isDay(s.last) || s.start > s.last) return null;
  if (Number.isNaN(daysBetween(s.start, s.last))) return null;
  return { start: s.start, last: s.last };
}

/**
 * Practice finished today. Returns `streak` itself when today already counted,
 * so callers can tell whether the streak went up.
 */
export function extendStreak(streak: StreakRecord | null, today: string): StreakRecord {
  if (!streak) return { start: today, last: today };
  const since = daysBetween(streak.last, today);
  if (since <= 0) return streak; // already counted (or the clock went back)
  if (since === 1) return { start: streak.start, last: today };
  return { start: today, last: today };
}

/**
 * What practicing today does to the streak: starts the first one ever, starts
 * one again after a break, adds a day, or nothing (today already counted).
 */
export type StreakEvent = 'first' | 'back' | 'extended';

export function streakEvent(before: StreakRecord | null, today: string): StreakEvent | null {
  const after = extendStreak(before, today);
  if (after === before) return null;
  if (!before) return 'first';
  return after.start === before.start ? 'extended' : 'back';
}

/** Two devices' records: runs that overlap or touch join; otherwise the more recent run wins. */
export function mergeStreak(a: StreakRecord | null, b: StreakRecord | null): StreakRecord | null {
  if (!a || !b) return a ?? b;
  const touch = daysBetween(a.last, b.start) <= 1 && daysBetween(b.last, a.start) <= 1;
  if (touch) {
    const start = daysBetween(a.start, b.start) < 0 ? b.start : a.start;
    const last = daysBetween(a.last, b.last) > 0 ? b.last : a.last;
    return start === a.start && last === a.last ? a : start === b.start && last === b.last ? b : { start, last };
  }
  return daysBetween(a.last, b.last) > 0 ? b : a;
}

export const sameStreak = (a: StreakRecord | null | undefined, b: StreakRecord | null | undefined) =>
  (a ?? null) === (b ?? null) || (!!a && !!b && a.start === b.start && a.last === b.last);
