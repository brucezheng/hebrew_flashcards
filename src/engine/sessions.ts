// The session log: one record for every lesson or round of practice finished.
// Pure functions; App keeps the log in SavedState and the cloud keeps it in
// month documents (users/{uid}/sessions/{YYYY-MM}). See src/cloud/cloud.ts.
//
// Sessions are written once and never changed, each under its own id, so two
// devices' logs merge exactly: the merge is the union of both. The streak, and
// anything else about practice over time, is computed from the log.

import { daysBetween, isDay, shiftDay, type StreakRecord } from './streak';

export type SessionKind = 'lesson' | 'round';

/** One finished lesson or round of practice. */
export interface Session {
  /** Random, made when the session ends. */
  id: string;
  /** The local calendar day it ended, YYYY-MM-DD. */
  day: string;
  /** Epoch ms it ended. */
  at: number;
  kind: SessionKind;
  lessonId: string;
  /** Start to finish, at most MAX_SESSION_MS. Absent when not measured. */
  durationMs?: number;
  /** Words read (practice rounds). */
  words?: number;
}

/** Session id → session. */
export type SessionLog = Record<string, Session>;

/** The longest a session counts for: someone who left the tab open wasn't practicing all that time. */
export const MAX_SESSION_MS = 60 * 60 * 1000;

const MONTH = /^\d{4}-\d{2}$/;
/** Ids are short and plain, so they're safe as Firestore field names. */
const ID = /^[A-Za-z0-9_-]{1,40}$/;

export const isMonth = (v: unknown): v is string => typeof v === 'string' && MONTH.test(v);

/** The month document a day's sessions go in: YYYY-MM. */
export const monthOf = (day: string) => day.slice(0, 7);

export function newSessionId(): string {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('');
}

const count = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** A stored session (local or from the cloud), or null if it's malformed. Optional details that don't fit are dropped. */
export function parseSession(v: unknown): Session | null {
  const s = v as Partial<Session> | null | undefined;
  if (typeof s !== 'object' || s === null) return null;
  if (typeof s.id !== 'string' || !ID.test(s.id) || !isDay(s.day) || Number.isNaN(daysBetween(s.day, s.day))) return null;
  if (!count(s.at) || (s.kind !== 'lesson' && s.kind !== 'round') || typeof s.lessonId !== 'string') return null;
  const out: Session = { id: s.id, day: s.day, at: s.at, kind: s.kind, lessonId: s.lessonId };
  if (count(s.durationMs)) out.durationMs = Math.min(s.durationMs, MAX_SESSION_MS);
  if (count(s.words)) out.words = s.words;
  return out;
}

/** A stored log: malformed sessions are dropped, the rest kept. */
export function parseSessions(v: unknown): SessionLog {
  const log: SessionLog = {};
  if (typeof v !== 'object' || v === null) return log;
  for (const [id, raw] of Object.entries(v)) {
    const s = parseSession(raw);
    if (s && s.id === id) log[id] = s;
  }
  return log;
}

/** Both logs together. Returns `a` itself when `b` has nothing it lacks. */
export function mergeSessions(a: SessionLog, b: SessionLog): SessionLog {
  let out: SessionLog | null = null;
  for (const [id, s] of Object.entries(b)) {
    if (a[id]) continue;
    out ??= { ...a };
    out[id] = s;
  }
  return out ?? a;
}

/** The sessions in `local` that `remote` doesn't have, by month document; null if there are none. */
export function missingSessions(local: SessionLog, remote: SessionLog): Record<string, SessionLog> | null {
  let out: Record<string, SessionLog> | null = null;
  for (const [id, s] of Object.entries(local)) {
    if (remote[id]) continue;
    out ??= {};
    (out[monthOf(s.day)] ??= {})[id] = s;
  }
  return out;
}

/** What was finished on one day. */
export interface DayCounts {
  lessons: number;
  rounds: number;
}

/** The log, as what was finished on each day. */
export function dayCounts(log: SessionLog): Record<string, DayCounts> {
  const days: Record<string, DayCounts> = {};
  for (const s of Object.values(log)) {
    const d = (days[s.day] ??= { lessons: 0, rounds: 0 });
    if (s.kind === 'lesson') d.lessons++;
    else d.rounds++;
  }
  return days;
}

/**
 * The streak as it was stored before the session log: one run of days. Each
 * day of it becomes a session with a fixed id, so converting the same record
 * on two devices gives the same sessions.
 */
export function legacySessions(streak: StreakRecord | null): SessionLog {
  const log: SessionLog = {};
  if (!streak) return log;
  for (let i = 0; i <= daysBetween(streak.start, streak.last); i++) {
    const day = shiftDay(streak.start, i);
    const id = `legacy-${day}`;
    // Noon UTC that day: a time to sort by, not a claim about when it was practiced.
    log[id] = { id, day, at: Date.parse(`${day}T12:00:00Z`), kind: 'round', lessonId: 'legacy' };
  }
  return log;
}
