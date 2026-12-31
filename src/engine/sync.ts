// Merging progress between devices. Pure functions; the Firebase wiring is in
// src/cloud/. The settings object carries an updatedAt timestamp, and the
// newer side wins; so does each practice record (with its reading totals: the
// newer record has every round the older one has).
// A lesson finished on either side counts as finished, the higher onboarding
// version wins, and the session logs merge into one (see mergeSessions). The
// Bible reader keeps each verse's higher count of reads (mergeReads).
// Vocab (`vocab`): a word's record with more reviews wins, or the newer
// of two with as many; a word collected or a verse day done on either side counts
// on both, from the first time.

import { mergeReads, missingReads, parseReads, type ReaderReads } from './bibleReader';
import {
  DEFAULT_SETTINGS,
  parseVocabProgress,
  type LessonProgress,
  type OnboardingRecord,
  type PracticeProgress,
  type PracticeRecord,
  type SavedState,
  type Settings,
  type VocabProgress,
} from './storage';
import type { CardState } from './srs';
import { legacySessions, mergeSessions, missingSessions, type SessionLog } from './sessions';
import { parseReminder, type StreakReminder } from './reminder';
import { parseStreak, type StreakRecord } from './streak';
import { parseReadingTotals } from './words';

/**
 * What is stored in the cloud: the same shape as SavedState, possibly partial.
 * Documents written before the flashcard decks were removed also have
 * `progress`, their cards' schedule, which is no longer read.
 */
export interface RemoteState {
  /** Absent in documents written before lessons existed. */
  lessons?: LessonProgress;
  /** Absent until a practice round has been synced. */
  practice?: PracticeProgress;
  /** Absent until a round of the Bible reader has been synced. */
  reader?: ReaderReads;
  /** Absent until onboarding has been synced. */
  onboarding?: OnboardingRecord;
  settings?: Settings;
  settingsUpdatedAt?: number;
  /** The streak as stored before the session log; read only, to convert it into sessions. */
  streak?: StreakRecord;
  /** The session log, from users/{uid}/sessions (not the user document). Absent until it has loaded. */
  sessions?: SessionLog;
  /** Absent until something in Vocab has been synced. In changes to write, only the entries that changed. */
  vocab?: Partial<VocabProgress>;
  /** When the learner's streak reminder is due. Written by pushNow in src/cloud/cloud.ts, and never merged into local state. */
  streakReminder?: StreakReminder;
  /** Whether they chose to get streak emails; absent until they choose. Only in the cloud, as the job that sends them reads it there (see wantsStreakEmails). */
  streakEmails?: boolean;
}

const cardStamp = (c: CardState) => c.updatedAt ?? 0;

/**
 * The entries of `from` that `into` lacks, or (with `better`) has one to
 * replace; null when there are none.
 */
function missing<T>(from: Record<string, T> | undefined, into: Record<string, T> | undefined, better?: (a: T, b: T) => boolean): Record<string, T> | null {
  let out: Record<string, T> | null = null;
  for (const [id, v] of Object.entries(from ?? {})) {
    const have = into?.[id];
    if (have === undefined || better?.(v, have)) (out ??= {})[id] = v;
  }
  return out;
}

/** The record reviewed more, or the newer of two reviewed as often: a word learned again on a device that hadn't synced doesn't undo its reviews. */
const furtherCard = (a: CardState, b: CardState) => (a.reps === b.reps ? cardStamp(a) > cardStamp(b) : a.reps > b.reps);
const earlier = (a: { at: number }, b: { at: number }) => a.at < b.at;

/** The parts of vocab `from` has that belong in `into`: only those entries, or null if there are none. */
function vocabChanges(from: Partial<VocabProgress> | undefined, into: Partial<VocabProgress> | undefined): Partial<VocabProgress> | null {
  const words = missing(from?.words, into?.words, furtherCard);
  // The first time on any device is kept, so they all agree on when it was.
  const collected = missing(from?.collected, into?.collected, earlier);
  const verseDays = missing(from?.verseDays, into?.verseDays, earlier);
  if (!words && !collected && !verseDays) return null;
  return { ...(words && { words }), ...(collected && { collected }), ...(verseDays && { verseDays }) };
}

/** `into` with `changes` (from vocabChanges) added. */
export function withVocab<T extends Partial<VocabProgress>>(into: T, changes: Partial<VocabProgress>): T {
  return {
    ...into,
    words: { ...into.words, ...changes.words },
    collected: { ...into.collected, ...changes.collected },
    verseDays: { ...into.verseDays, ...changes.verseDays },
  };
}

const stamp = (s: PracticeRecord | undefined) => s?.updatedAt ?? 0;

/**
 * Bring remote changes into local state. Returns `local` itself (same object)
 * when nothing remote is newer, so callers can skip re-rendering.
 */
export function mergeRemote(local: SavedState, remote: RemoteState): SavedState {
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
  const reader = mergeReads(local.reader, remote.reader ?? {});
  const remoteOnboardingNewer = !!remote.onboarding && remote.onboarding.version > (local.onboarding?.version ?? 0);
  const remoteSettingsNewer = !!remote.settings && (remote.settingsUpdatedAt ?? 0) > local.settingsUpdatedAt;
  const sessions = mergeSessions(mergeSessions(local.sessions, remote.sessions ?? {}), legacySessions(remote.streak ?? null));
  const sessionsChanged = sessions !== local.sessions;
  const vocab = vocabChanges(remote.vocab, local.vocab);
  if (!lessons && !practice && reader === local.reader && !remoteOnboardingNewer && !remoteSettingsNewer && !sessionsChanged && !vocab) return local;
  return {
    vocab: vocab ? withVocab(local.vocab, vocab) : local.vocab,
    onboarding: remoteOnboardingNewer ? remote.onboarding! : local.onboarding,
    lessons: lessons ?? local.lessons,
    practice: practice ?? local.practice,
    reader,
    settings: remoteSettingsNewer ? { ...DEFAULT_SETTINGS, ...remote.settings } : local.settings,
    settingsUpdatedAt: remoteSettingsNewer ? remote.settingsUpdatedAt! : local.settingsUpdatedAt,
    sessions,
  };
}

/** Two saved states as one, by the same rules: progress kept for an account that signed out, merged back when it signs in again. */
export function mergeSaved(local: SavedState, other: SavedState): SavedState {
  const { onboarding, ...rest } = other;
  return mergeRemote(local, onboarding ? { ...rest, onboarding } : rest);
}

/** Whether there's any progress here at all (settings left alone count as none). */
export function hasProgress(state: SavedState): boolean {
  const maps = [state.lessons, state.practice, state.reader, state.sessions, state.vocab.words, state.vocab.collected, state.vocab.verseDays];
  return maps.some((m) => Object.keys(m).length > 0) || !!state.onboarding || state.settingsUpdatedAt > 0;
}

/** The local changes the remote user document doesn't have yet, or null if there are none. Sessions go elsewhere: see sessionChanges. */
export function localChanges(local: SavedState, remote: RemoteState): RemoteState | null {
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
  const reader = missingReads(local.reader, remote.reader ?? {});
  const onboardingNewer = !!local.onboarding && local.onboarding.version > (remote.onboarding?.version ?? 0);
  const settingsNewer = local.settingsUpdatedAt > (remote.settingsUpdatedAt ?? 0);
  const vocab = vocabChanges(local.vocab, remote.vocab);
  if (!anyLessons && !anyPractice && !reader && !onboardingNewer && !settingsNewer && !vocab) return null;
  const changes: RemoteState = {};
  if (vocab) changes.vocab = vocab;
  if (anyLessons) changes.lessons = lessons;
  if (anyPractice) changes.practice = practice;
  if (reader) changes.reader = reader;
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

/** Validate a cloud document; malformed entries are dropped. */
export function parseRemote(data: unknown): RemoteState {
  const d = (data ?? {}) as Record<string, unknown>;
  const out: RemoteState = {};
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
  if (typeof d.reader === 'object' && d.reader !== null) out.reader = parseReads(d.reader);
  const o = d.onboarding as Partial<OnboardingRecord> | undefined;
  if (typeof o?.version === 'number' && typeof o.at === 'number') out.onboarding = { version: o.version, at: o.at };
  if (typeof d.settings === 'object' && d.settings !== null && typeof d.settingsUpdatedAt === 'number') {
    out.settings = d.settings as Settings;
    out.settingsUpdatedAt = d.settingsUpdatedAt;
  }
  const streak = parseStreak(d.streak);
  if (streak) out.streak = streak;
  if (d.vocab !== undefined) out.vocab = parseVocabProgress(d.vocab);
  const reminder = parseReminder(d.streakReminder);
  if (reminder) out.streakReminder = reminder;
  if (d.streakEmails !== undefined) out.streakEmails = d.streakEmails === true;
  return out;
}
