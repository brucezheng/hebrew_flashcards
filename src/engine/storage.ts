// Progress and settings in localStorage. All access is guarded: storage can be
// unavailable (private mode, blocked site data) and the app must still work.

import { parseReads, type ReaderReads } from './bibleReader';
import { legacySessions, mergeSessions, parseSessions, type SessionLog } from './sessions';
import { parseStreak } from './streak';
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
}

function loadSessions(): SessionLog {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? parseSessions(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedState>;
      return {
        lessons: parsed.lessons ?? {},
        practice: parsed.practice ?? {},
        reader: parseReads(parsed.reader),
        onboarding: parsed.onboarding ?? null,
        settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
        settingsUpdatedAt: parsed.settingsUpdatedAt ?? 0,
        // A streak saved before the session log becomes sessions (see legacySessions).
        sessions: mergeSessions(loadSessions(), legacySessions(parseStreak((parsed as { streak?: unknown }).streak))),
      };
    }
  } catch {
    // fall through to defaults
  }
  return { lessons: {}, practice: {}, reader: {}, onboarding: null, settings: { ...DEFAULT_SETTINGS }, settingsUpdatedAt: 0, sessions: loadSessions() };
}

/** The log as last saved, so an unchanged log isn't written again. */
let savedSessions: SessionLog | null = null;

export function saveState(state: SavedState): void {
  const { sessions, ...rest } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(rest));
    if (sessions !== savedSessions) {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
      savedSessions = sessions;
    }
  } catch {
    // not persisted; the session still works in memory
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
