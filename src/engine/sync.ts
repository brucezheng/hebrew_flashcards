// Merging progress between devices. Pure functions; the Firebase wiring is in
// src/cloud/. Each card (and the settings object) carries an updatedAt
// timestamp, and for each one the newer side wins; so does each practice record
// (with its reading totals: the newer record has every round the older one has).
// A lesson finished on either side counts as finished, the higher onboarding
// version wins, and the session logs merge into one (see mergeSessions).

import type { CardState, Progress } from './srs';
import {
  DEFAULT_SETTINGS,
  type LessonProgress,
  type OnboardingRecord,
  type PracticeProgress,
  type PracticeRecord,
  type SavedState,
  type Settings,
} from './storage';
import { legacySessions, mergeSessions, missingSessions, type SessionLog } from './sessions';
import { parseStreak, type StreakRecord } from './streak';
import { parseReadingTotals } from './words';

/** What is stored in the cloud: the same shape as SavedState, possibly partial. */
export interface RemoteState {
  progress: Progress;
  /** Absent in documents written before lessons existed. */
  lessons?: LessonProgress;
  /** Absent until a practice round has been synced. */
  practice?: PracticeProgress;
  /** Absent until onboarding has been synced. */
  onboarding?: OnboardingRecord;
  settings?: Settings;
  settingsUpdatedAt?: number;
  /** The streak as stored before the session log; read only, to convert it into sessions. */
  streak?: StreakRecord;
  /** The session log, from users/{uid}/sessions (not the user document). Absent until it has loaded. */
  sessions?: SessionLog;
}

const stamp = (s: CardState | PracticeRecord | undefined) => s?.updatedAt ?? 0;

/**
 * Bring remote changes into local state. Returns `local` itself (same object)
 * when nothing remote is newer, so callers can skip re-rendering.
 */
export function mergeRemote(local: SavedState, remote: RemoteState): SavedState {
  let progress: Progress | null = null;
  for (const [id, r] of Object.entries(remote.progress)) {
    const l = local.progress[id];
    if (!l || stamp(r) > stamp(l)) {
      progress ??= { ...local.progress };
      progress[id] = r;
    }
  }
  let lessons: LessonProgress | null = null;
  for (const [id, r] of Object.entries(remote.lessons ?? {})) {
    if (!local.lessons[id]) {
      lessons ??= { ...local.lessons };
      lessons[id] = r;
    }
  }
  let practice: PracticeProgress | null = null;
  for (const [id, r] of Object.entries(remote.practice ?? {})) {
    if (stamp(r) > stamp(local.practice[id])) {
      practice ??= { ...local.practice };
      practice[id] = r;
    }
  }
  const remoteOnboardingNewer = !!remote.onboarding && remote.onboarding.version > (local.onboarding?.version ?? 0);
  const remoteSettingsNewer = !!remote.settings && (remote.settingsUpdatedAt ?? 0) > local.settingsUpdatedAt;
  const sessions = mergeSessions(mergeSessions(local.sessions, remote.sessions ?? {}), legacySessions(remote.streak ?? null));
  const sessionsChanged = sessions !== local.sessions;
  if (!progress && !lessons && !practice && !remoteOnboardingNewer && !remoteSettingsNewer && !sessionsChanged) return local;
  return {
    onboarding: remoteOnboardingNewer ? remote.onboarding! : local.onboarding,
    progress: progress ?? local.progress,
    lessons: lessons ?? local.lessons,
    practice: practice ?? local.practice,
    settings: remoteSettingsNewer ? { ...DEFAULT_SETTINGS, ...remote.settings } : local.settings,
    settingsUpdatedAt: remoteSettingsNewer ? remote.settingsUpdatedAt! : local.settingsUpdatedAt,
    sessions,
  };
}

/** The local changes the remote user document doesn't have yet, or null if there are none. Sessions go elsewhere: see sessionChanges. */
export function localChanges(local: SavedState, remote: RemoteState): RemoteState | null {
  const progress: Progress = {};
  let any = false;
  for (const [id, l] of Object.entries(local.progress)) {
    const r = remote.progress[id];
    if (!r || stamp(l) > stamp(r)) {
      progress[id] = l;
      any = true;
    }
  }
  const lessons: LessonProgress = {};
  let anyLessons = false;
  for (const [id, l] of Object.entries(local.lessons)) {
    if (!remote.lessons?.[id]) {
      lessons[id] = l;
      anyLessons = true;
    }
  }
  const practice: PracticeProgress = {};
  let anyPractice = false;
  for (const [id, l] of Object.entries(local.practice)) {
    if (stamp(l) > stamp(remote.practice?.[id])) {
      practice[id] = l;
      anyPractice = true;
    }
  }
  const onboardingNewer = !!local.onboarding && local.onboarding.version > (remote.onboarding?.version ?? 0);
  const settingsNewer = local.settingsUpdatedAt > (remote.settingsUpdatedAt ?? 0);
  if (!any && !anyLessons && !anyPractice && !onboardingNewer && !settingsNewer) return null;
  const changes: RemoteState = { progress };
  if (anyLessons) changes.lessons = lessons;
  if (anyPractice) changes.practice = practice;
  if (onboardingNewer) changes.onboarding = local.onboarding!;
  if (settingsNewer) Object.assign(changes, { settings: local.settings, settingsUpdatedAt: local.settingsUpdatedAt });
  return changes;
}

/**
 * The local sessions the remote log doesn't have yet, by month document, or
 * null if there are none (or the remote log hasn't loaded yet).
 */
export function sessionChanges(local: SavedState, remote: RemoteState): Record<string, SessionLog> | null {
  return remote.sessions ? missingSessions(local.sessions, remote.sessions) : null;
}

function isPracticeRecord(v: unknown): v is PracticeRecord {
  const r = v as PracticeRecord;
  return (
    typeof r === 'object' &&
    r !== null &&
    typeof r.rounds === 'number' &&
    typeof r.updatedAt === 'number' &&
    Array.isArray(r.missed) &&
    r.missed.every((w) => typeof w === 'string')
  );
}

function isCardState(v: unknown): v is CardState {
  const s = v as CardState;
  return (
    typeof s === 'object' &&
    s !== null &&
    typeof s.box === 'number' &&
    typeof s.due === 'number' &&
    typeof s.reps === 'number' &&
    typeof s.lapses === 'number'
  );
}

/** Validate a cloud document; malformed entries are dropped. */
export function parseRemote(data: unknown): RemoteState {
  const d = (data ?? {}) as Record<string, unknown>;
  const progress: Progress = {};
  if (typeof d.progress === 'object' && d.progress !== null) {
    for (const [id, v] of Object.entries(d.progress)) if (isCardState(v)) progress[id] = v;
  }
  const out: RemoteState = { progress };
  if (typeof d.lessons === 'object' && d.lessons !== null) {
    const lessons: LessonProgress = {};
    for (const [id, v] of Object.entries(d.lessons)) {
      if (typeof (v as { completedAt?: unknown })?.completedAt === 'number') lessons[id] = v as LessonProgress[string];
    }
    out.lessons = lessons;
  }
  if (typeof d.practice === 'object' && d.practice !== null) {
    const practice: PracticeProgress = {};
    for (const [id, v] of Object.entries(d.practice)) {
      if (!isPracticeRecord(v)) continue;
      // Reading totals are extra: malformed ones are dropped, the rest of the record kept.
      const { reading, ...record } = v;
      const totals = reading === undefined ? undefined : parseReadingTotals(reading);
      practice[id] = totals ? { ...record, reading: totals } : record;
    }
    out.practice = practice;
  }
  const o = d.onboarding as Partial<OnboardingRecord> | undefined;
  if (typeof o?.version === 'number' && typeof o.at === 'number') out.onboarding = { version: o.version, at: o.at };
  if (typeof d.settings === 'object' && d.settings !== null && typeof d.settingsUpdatedAt === 'number') {
    out.settings = d.settings as Settings;
    out.settingsUpdatedAt = d.settingsUpdatedAt;
  }
  const streak = parseStreak(d.streak);
  if (streak) out.streak = streak;
  return out;
}
