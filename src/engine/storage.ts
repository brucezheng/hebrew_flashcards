// Progress and settings in localStorage. All access is guarded: storage can be
// unavailable (private mode, blocked site data) and the app must still work.

import { parseReads, type ReaderReads } from './bibleReader';
import { parseSessions, type SessionLog } from './sessions';
import type { CardState, Progress } from './srs';
import type { ReadingTotals } from './words';

const KEY = 'hebrew-flashcards:v1';
/** The session log, kept apart so the main record isn't rewritten as the log grows. */
const SESSIONS_KEY = 'hebrew-flashcards:sessions';
/**
 * Lesson sections shown or hidden by hand, on this device only: not synced,
 * since syncing settings is all or nothing, and a tap on a heading shouldn't
 * undo a speech rate set on another device.
 */
const SECTIONS_KEY = 'hebrew-flashcards:sections';
/**
 * The account whose progress is saved on this device (its Firebase uid), or
 * nothing for progress made before signing in, which becomes the account's
 * that signs in next. See src/cloud/cloud.ts.
 */
const OWNER_KEY = 'hebrew-flashcards:owner';
/** An account's progress that hadn't reached the cloud when it signed out, by its uid, kept to sync when it signs in again. */
const SIGNED_OUT_KEY = 'hebrew-flashcards:signed-out:';

export interface Settings {
  /** Speech rate for synthesized audio. */
  speechRate: number;
  autoPlay: boolean;
}

/** A finished lesson. Once finished, a lesson stays finished. */
export interface LessonRecord {
  completedAt: number;
}

export type LessonProgress = Record<string, LessonRecord>;

/** A practice lesson done round after round (a words lesson). */
export interface PracticeRecord {
  /** Rounds finished, ever. */
  rounds: number;
  /**
   * Always written empty now, and never read: a missed word comes back in
   * the same round instead. It's kept because sync (and earlier versions of
   * the app) only accept a record that has it.
   */
  missed: string[];
  /** Epoch ms of the last round; the newer record wins when syncing. */
  updatedAt: number;
  /** All the reading done in it, and the fastest rounds. Absent in records from before it was kept. */
  reading?: ReadingTotals;
}

export type PracticeProgress = Record<string, PracticeRecord>;

/** Which version of onboarding this learner has been through (see src/data/onboarding.ts). */
export interface OnboardingRecord {
  version: number;
  /** Epoch ms when they went through it. */
  at: number;
}

/** A word collected (in the verse of the day). Once collected, a word stays collected, even once it's learned. */
export interface CollectedRecord {
  /** Epoch ms. */
  at: number;
}

/** A verse of the day done. */
export interface VerseDayRecord {
  /** Epoch ms. */
  at: number;
  /** The calendar day it was done on, by Vocab's clock (dev tools can move it on): YYYY-MM-DD. */
  on: string;
}

/** The learner's words and verse days (src/vocab/store.ts). */
export interface VocabProgress {
  /** Word ID → its place in review, for the words they've learned. The one reviewed more wins when syncing, then the newer (`updatedAt`). */
  words: Progress;
  /** Word ID → when it was collected. Still to learn while it isn't in `words` (toLearn in src/vocab/store.ts). */
  collected: Record<string, CollectedRecord>;
  /** Verse day ("1" for day 1) → when it was done. */
  verseDays: Record<string, VerseDayRecord>;
}

export const EMPTY_VOCAB: VocabProgress = { words: {}, collected: {}, verseDays: {} };

export const DEFAULT_SETTINGS: Settings = { speechRate: 0.8, autoPlay: false };

export interface SavedState {
  /** Lesson ID → when it was first finished. */
  lessons: LessonProgress;
  /** Lesson ID → rounds of practice done, for lessons meant to be repeated. */
  practice: PracticeProgress;
  /** The Bible reader: how many times each verse has been read in it. */
  reader: ReaderReads;
  /** Null until they've been through onboarding. */
  onboarding: OnboardingRecord | null;
  settings: Settings;
  /** Epoch ms of the last settings change (0 = never changed). */
  settingsUpdatedAt: number;
  /** Every lesson and round of practice finished (see src/engine/sessions.ts). The streak is computed from it. */
  sessions: SessionLog;
  vocab: VocabProgress;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The entries of `map` that pass `ok`; an empty map when it isn't one. */
function entriesOf<T>(map: unknown, ok: (v: unknown, key: string) => v is T): Record<string, T> {
  return isObject(map) ? Object.fromEntries(Object.entries(map).filter((e): e is [string, T] => ok(e[1], e[0]))) : {};
}

const isCard = (c: unknown): c is CardState => {
  const card = c as Partial<CardState>;
  return isObject(c) && [card.box, card.due, card.reps, card.lapses].every(Number.isFinite) && (card.updatedAt === undefined || Number.isFinite(card.updatedAt));
};
const isCollected = (c: unknown): c is CollectedRecord => isObject(c) && Number.isFinite(c.at);
const isVerseDay = (d: unknown, key: string): d is VerseDayRecord => /^[1-9][0-9]*$/.test(key) && isObject(d) && Number.isFinite(d.at) && typeof d.on === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.on);

/** Vocab as saved, here or in the cloud, leaving out anything malformed. */
export function parseVocabProgress(v: unknown): VocabProgress {
  const saved = isObject(v) ? v : {};
  return { words: entriesOf(saved.words, isCard), collected: entriesOf(saved.collected, isCollected), verseDays: entriesOf(saved.verseDays, isVerseDay) };
}

function parseSessionsRaw(raw: string | null): SessionLog {
  try {
    return raw ? parseSessions(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

/** Nothing done yet: a new learner, or this device once an account has signed out. */
export function emptyState(): SavedState {
  return { lessons: {}, practice: {}, reader: {}, onboarding: null, settings: { ...DEFAULT_SETTINGS }, settingsUpdatedAt: 0, sessions: {}, vocab: EMPTY_VOCAB };
}

/** Saved state from its record and its session log, as saved; anything missing is left at its default. */
function parseState(raw: string | null, sessionsRaw: string | null): SavedState {
  const sessions = parseSessionsRaw(sessionsRaw);
  try {
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedState>;
      return {
        lessons: parsed.lessons ?? {},
        practice: parsed.practice ?? {},
        reader: parseReads(parsed.reader),
        onboarding: parsed.onboarding ?? null,
        settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
        settingsUpdatedAt: parsed.settingsUpdatedAt ?? 0,
        sessions,
        vocab: parseVocabProgress(parsed.vocab),
      };
    }
  } catch {
    // fall through to defaults
  }
  return { ...emptyState(), sessions };
}

function getItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function loadState(): SavedState {
  return parseState(getItem(KEY), getItem(SESSIONS_KEY));
}

/** The log as last saved, so an unchanged log isn't written again. */
let savedSessions: SessionLog | null = null;

/** Returns whether it could be saved. */
export function saveState(state: SavedState): boolean {
  const { sessions, ...rest } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(rest));
    if (sessions !== savedSessions) {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
      savedSessions = sessions;
    }
    return true;
  } catch {
    // not persisted; the session still works in memory
    return false;
  }
}

/** The account this device's progress belongs to, if any (see OWNER_KEY). */
export function loadOwner(): string | null {
  return getItem(OWNER_KEY);
}

export function saveOwner(uid: string | null): void {
  try {
    if (uid) localStorage.setItem(OWNER_KEY, uid);
    else localStorage.removeItem(OWNER_KEY);
  } catch {
    // not persisted: the next sign-in treats this device's progress as made signed out
  }
}

/** What saveSignedOut couldn't store, kept until the page closes. */
const unstored = new Map<string, SavedState>();

/** The progress an account left unsynced when it signed out on this device, if any. */
export function loadSignedOut(uid: string): SavedState | null {
  const held = unstored.get(uid);
  if (held) return held;
  const raw = getItem(SIGNED_OUT_KEY + uid);
  if (!raw) return null;
  try {
    const { sessions, ...rest } = JSON.parse(raw) as Partial<SavedState>;
    return parseState(JSON.stringify(rest), JSON.stringify(sessions ?? {}));
  } catch {
    return null;
  }
}

/** Keep an account's progress for when it signs in again, or with null, drop it. */
export function saveSignedOut(uid: string, state: SavedState | null): void {
  unstored.delete(uid);
  try {
    if (state) localStorage.setItem(SIGNED_OUT_KEY + uid, JSON.stringify(state));
    else localStorage.removeItem(SIGNED_OUT_KEY + uid);
  } catch {
    if (state) unstored.set(uid, state);
  }
}

/** An account's choice about streak emails that may not have reached it yet (see Cloud.setStreakEmails). By account, like SIGNED_OUT_KEY. */
const STREAK_EMAILS_KEY = 'hebrew.streakEmails:';

export interface StreakEmailsChoice {
  on: boolean;
  /** What the account had when they chose; null if nothing. */
  was: unknown;
}

/** The choice about streak emails this device still has to save to an account, or null. */
export function loadStreakEmailsChoice(uid: string): StreakEmailsChoice | null {
  try {
    const { on, was = null } = JSON.parse(getItem(STREAK_EMAILS_KEY + uid) ?? '{}') as Partial<StreakEmailsChoice>;
    return typeof on === 'boolean' ? { on, was } : null;
  } catch {
    return null;
  }
}

export function saveStreakEmailsChoice(uid: string, choice: StreakEmailsChoice | null): void {
  try {
    if (choice) localStorage.setItem(STREAK_EMAILS_KEY + uid, JSON.stringify(choice));
    else localStorage.removeItem(STREAK_EMAILS_KEY + uid);
  } catch {
    // Storage unavailable; it still saves unless the page closes first.
  }
}

/**
 * Section ID → shown (true) or hidden (false), for the sections the learner
 * set by hand against what the outline would do on its own (sectionShown in
 * lessons.ts). Anything else saved there is dropped.
 */
export type SectionChoices = Record<string, boolean>;

export function loadSectionChoices(): SectionChoices {
  try {
    const raw = localStorage.getItem(SECTIONS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (typeof parsed !== 'object' || parsed === null) return {};
    return Object.fromEntries(Object.entries(parsed).filter((e): e is [string, boolean] => typeof e[1] === 'boolean'));
  } catch {
    return {};
  }
}

export function saveSectionChoices(choices: SectionChoices): void {
  try {
    localStorage.setItem(SECTIONS_KEY, JSON.stringify(choices));
  } catch {
    // not persisted; the choice still holds until the page is reloaded
  }
}
