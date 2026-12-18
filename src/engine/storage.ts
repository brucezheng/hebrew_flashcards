// Progress and settings in localStorage. All access is guarded: storage can be
// unavailable (private mode, blocked site data) and the app must still work.

import type { Progress } from './srs';
import { legacySessions, mergeSessions, parseSessions, type SessionLog } from './sessions';
import { parseStreak } from './streak';
import type { ReadingTotals } from './words';

const KEY = 'hebrew-flashcards:v1';
/** The session log, kept apart so the main record isn't rewritten as the log grows. */
const SESSIONS_KEY = 'hebrew-flashcards:sessions';

export interface Settings {
  newPerSession: number;
  /** Speech rate for synthesized audio. */
  speechRate: number;
  autoPlay: boolean;
  /**
   * Lessons' sections the learner showed (true) or hid (false) by hand, by section ID.
   * A section they haven't touched is hidden once all its lessons are done (sectionShown in lessons.ts).
   */
  sections: Record<string, boolean>;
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
  /** Words missed and not yet answered right; they start the next round. */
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

export const DEFAULT_SETTINGS: Settings = { newPerSession: 10, speechRate: 0.8, autoPlay: false, sections: {} };

export interface SavedState {
  progress: Progress;
  /** Lesson ID → when it was first finished. */
  lessons: LessonProgress;
  /** Lesson ID → rounds of practice done, for lessons meant to be repeated. */
  practice: PracticeProgress;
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
        progress: parsed.progress ?? {},
        lessons: parsed.lessons ?? {},
        practice: parsed.practice ?? {},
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
  return { progress: {}, lessons: {}, practice: {}, onboarding: null, settings: { ...DEFAULT_SETTINGS }, settingsUpdatedAt: 0, sessions: loadSessions() };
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
