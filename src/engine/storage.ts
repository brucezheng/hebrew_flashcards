// Progress and settings in localStorage. All access is guarded: storage can be
// unavailable (private mode, blocked site data) and the app must still work.

import type { Progress } from './srs';
import { parseStreak, type StreakRecord } from './streak';
import type { ReadingTotals } from './words';

const KEY = 'hebrew-flashcards:v1';

export interface Settings {
  newPerSession: number;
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

export const DEFAULT_SETTINGS: Settings = { newPerSession: 10, speechRate: 0.8, autoPlay: false };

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
  /** The daily streak (see src/engine/streak.ts); null until the first finished lesson or round. */
  streak: StreakRecord | null;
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
        streak: parseStreak(parsed.streak),
      };
    }
  } catch {
    // fall through to defaults
  }
  return { progress: {}, lessons: {}, practice: {}, onboarding: null, settings: { ...DEFAULT_SETTINGS }, settingsUpdatedAt: 0, streak: null };
}

export function saveState(state: SavedState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // not persisted; the session still works in memory
  }
}

// "Continue without signing in" on the sign-in screen. Per device, so it is kept
// apart from the synced state above.
const SIGN_IN_SKIPPED_KEY = 'hebrew-flashcards:sign-in-skipped';

export function loadSignInSkipped(): boolean {
  try {
    return localStorage.getItem(SIGN_IN_SKIPPED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSignInSkipped(skipped: boolean): void {
  try {
    if (skipped) localStorage.setItem(SIGN_IN_SKIPPED_KEY, '1');
    else localStorage.removeItem(SIGN_IN_SKIPPED_KEY);
  } catch {
    // not remembered; the sign-in screen shows again next visit
  }
}
