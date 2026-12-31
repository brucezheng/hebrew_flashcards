// The daily streak: a fire kept going by finishing lessons and rounds of
// practice, with levels that let a big day carry over a rest day (see
// StreakLevel and LEVEL_RULES). Pure functions, computed from what was finished each day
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

/**
 * How the streak's fire is doing on a day. Each day starts one level below the
 * day before (never above steady), and what's finished that day can raise it:
 * - 5, super-super-hot, and 4, super-hot: blue fires, and surprises. Nothing
 *   in the app says they exist until one is reached.
 * - 3, hot, and 2, steady: the day adds to the streak, practiced or not.
 * - 1, weak, and 0, embers: the day holds the streak, adding nothing. A day
 *   that starts a streak (the first day ever, or the first after it went out)
 *   is the exception: any fire makes it day 1.
 * - OUT: the streak is over.
 */
export type StreakLevel = typeof OUT | 0 | 1 | 2 | 3 | 4 | 5;
export const OUT = -1;
export const EMBERS = 0;
export const WEAK = 1;
export const STEADY = 2;
export const HOT = 3;
export const TOP: StreakLevel = 5;

/** The numbers behind the levels. */
export interface LevelRules {
  /** Sessions in one day that earn each level from 1 (weak) up. A level carried over from the day before never counts toward them. */
  thresholds: number[];
  /** The lowest level at which a day adds to the streak. */
  grows: StreakLevel;
  /** The highest level a fire carries into the next day. */
  carries: StreakLevel;
  /** The highest level the app talks about ahead of time; the ones above are surprises. */
  announced: StreakLevel;
  /** How much each kind of session counts. */
  weight: { lesson: number; round: number };
}

export const LEVEL_RULES: LevelRules = { thresholds: [1, 3, 7, 14, 49], grows: STEADY, carries: STEADY, announced: HOT, weight: { lesson: 1, round: 1 } };

/** The streak as it shows today. */
export interface StreakState {
  /** Days in the streak, 0 when there's none. */
  length: number;
  /** Today's level: what's left from yesterday, or what today's practice earned, whichever is higher. */
  level: StreakLevel;
  /** Whether anything was finished today. */
  practicedToday: boolean;
  /** How many sessions today counts as (by LevelRules.weight). */
  sessionsToday: number;
  /** Today's sessions toward the next level, and how many it takes. Null from the announced top level (hot) up. */
  toNext: { done: number; needed: number } | null;
  /** Whether today started the streak, so it's already day 1 and a hotter fire today won't add another. */
  startedToday: boolean;
}

/** The sessions a day counts as, by LevelRules.weight. */
export const sessionsOn = (d: DayCounts | undefined, rules: LevelRules = LEVEL_RULES) =>
  d ? d.lessons * rules.weight.lesson + d.rounds * rules.weight.round : 0;

/** The level a day's own sessions earn, from nothing. */
function earned(n: number, rules: LevelRules): StreakLevel {
  let level: number = OUT;
  rules.thresholds.forEach((needed, i) => {
    if (n >= needed) level = i + 1;
  });
  return Math.min(level, TOP) as StreakLevel;
}

/** No session is older than the app, so a day before this comes from a bad clock or bad data. */
const EARLIEST_DAY = '2020-01-01';

/**
 * The days a streak walks over: those with sessions, from EARLIEST_DAY to
 * tomorrow. A device whose clock runs a little fast can log a session for
 * tomorrow; one far off is left out until its day comes, so the walk stays short.
 */
/** The level a fire starts the next day at, before anything's finished: one lower, and never above what carries. */
export const carriedLevel = (level: StreakLevel, rules: LevelRules = LEVEL_RULES) => Math.max(Math.min(level - 1, rules.carries), OUT) as StreakLevel;

/** The level a fire starts at `n` days on, if nothing's finished before then. */
export function levelAfter(level: StreakLevel, n: number, rules: LevelRules = LEVEL_RULES): StreakLevel {
  let then = level;
  for (let i = 0; i < n && then !== OUT; i++) then = carriedLevel(then, rules);
  return then;
}

const walkable = (day: string, today: string) => isDay(day) && day >= EARLIEST_DAY && day <= shiftDay(today, 1);

/** One day of the walk streakDays takes. */
export interface StreakDay {
  day: string;
  /** The level the day ended at. */
  level: StreakLevel;
  /** The streak's length at the day's end. */
  length: number;
  /** The sessions the day counts as. */
  sessions: number;
  /** Whether a streak began this day: the day opened with no fire (the first day, or one after the fire went out) and ended with one. */
  started: boolean;
}

/**
 * Each day from the first one practiced to today, in order: the level it
 * ended at and the streak's length at its end.
 */
export function streakDays(days: Record<string, DayCounts>, today: string, rules: LevelRules = LEVEL_RULES): StreakDay[] {
  const done = Object.keys(days).filter((d) => walkable(d, today) && sessionsOn(days[d], rules) > 0);
  if (done.length === 0) return [];
  const first = done.reduce((a, b) => (b < a ? b : a));
  const last = done.reduce((a, b) => (b > a ? b : a), today);
  const out: StreakDay[] = [];
  let level: StreakLevel = OUT;
  let length = 0;
  for (let i = 0, n = daysBetween(first, last); i <= n; i++) {
    const day = shiftDay(first, i);
    const sessions = sessionsOn(days[day], rules);
    const carried = carriedLevel(level, rules);
    // The fire went out overnight, so the streak is over, whatever gets finished this day. Not for a day after today:
    // that's a clock that ran ahead, and its sessions count as today's, while there's still a fire to keep.
    if (carried === OUT && day <= today) length = 0;
    level = Math.max(carried, earned(sessions, rules)) as StreakLevel;
    // Any fire starts a streak at day 1; after that only steady and up add a day.
    const started = length === 0 && level >= WEAK;
    if (level >= rules.grows || started) length++;
    out.push({ day, level, length, sessions, started });
  }
  return out;
}

/**
 * The streak shown today. A day practiced after today (the clock went back)
 * counts as today.
 */
export function deriveStreak(days: Record<string, DayCounts>, today: string, rules: LevelRules = LEVEL_RULES): StreakState {
  const walk = streakDays(days, today, rules);
  const end = walk.at(-1);
  if (!end) return { length: 0, level: OUT, practicedToday: false, sessionsToday: 0, toNext: { done: 0, needed: rules.thresholds[0] }, startedToday: false };
  // The level and the way to the next one both come from the walk's last day: today, or tomorrow's when a clock ran ahead.
  const practicedToday = walk.some((d) => d.day >= today && d.sessions > 0);
  const sessionsToday = end.day >= today ? end.sessions : 0;
  const needed = rules.thresholds[Math.max(end.level, 0)];
  const toNext = end.level >= rules.announced || needed === undefined ? null : { done: Math.min(sessionsToday, needed), needed };
  const startedToday = sessionsToday > 0 && end.started;
  return { length: end.length, level: end.level, practicedToday, sessionsToday, toNext, startedToday };
}

/** The longest streak there has been, in days, from the days streakDays walks through. */
export const longestStreak = (walk: { length: number }[]) => walk.reduce((most, d) => Math.max(most, d.length), 0);

/**
 * The day the streak running now began, from the days streakDays walks through:
 * the last day one started. None while there's no streak.
 */
export function streakStart(walk: { day: string; length: number; started: boolean }[]): string | undefined {
  if (!walk.at(-1)?.length) return undefined;
  for (let i = walk.length - 1; i >= 0; i--) if (walk[i].started) return walk[i].day;
  return undefined;
}

/** The last `weeks` weeks, each Sunday to Saturday, ending with the week of `today`. */
export function weeksUpTo(today: string, weeks: number): string[][] {
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const firstSunday = shiftDay(today, -weekday - 7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => shiftDay(firstSunday, 7 * w + d)));
}

/**
 * The weeks a history shows: those of weeksUpTo from the week of `first` (the
 * first day practiced) on, so it never opens on weeks from before there was a
 * fire. With nothing practiced yet, just this week.
 */
export const weeksSince = (first: string | undefined, today: string, most: number): string[][] =>
  first ? weeksUpTo(today, most).filter((week, i, all) => week[6] >= first || i === all.length - 1) : weeksUpTo(today, 1);

/** The day `n` days after `day` (before, when negative). */
export function shiftDay(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * What finishing something just now did to the streak: started the first one
 * ever, started one again after a break, added a day, raised the fire's level
 * without adding a day, or nothing.
 */
export type StreakEvent = 'first' | 'back' | 'extended' | 'raised';

/** What finishing a session did to the streak: the event, and the streak just before it, to animate from. */
export interface StreakChange {
  event: StreakEvent | null;
  before: StreakState;
}

export function streakEvent(before: StreakState, after: StreakState, firstEver: boolean): StreakEvent | null {
  if (after.length > before.length) {
    if (firstEver) return 'first';
    return before.length === 0 ? 'back' : 'extended';
  }
  return after.level > before.level ? 'raised' : null;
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
