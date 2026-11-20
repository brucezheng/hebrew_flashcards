// Merging progress between devices. Pure functions; the Firebase wiring is in
// src/cloud/. Each card (and the settings object) carries an updatedAt
// timestamp, and for each one the newer side wins.

import type { CardState, Progress } from './srs';
import { DEFAULT_SETTINGS, type SavedState, type Settings } from './storage';

/** What is stored in the cloud: the same shape as SavedState, possibly partial. */
export interface RemoteState {
  progress: Progress;
  settings?: Settings;
  settingsUpdatedAt?: number;
}

const stamp = (s: CardState | undefined) => s?.updatedAt ?? 0;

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
  const remoteSettingsNewer = !!remote.settings && (remote.settingsUpdatedAt ?? 0) > local.settingsUpdatedAt;
  if (!progress && !remoteSettingsNewer) return local;
  return {
    progress: progress ?? local.progress,
    settings: remoteSettingsNewer ? { ...DEFAULT_SETTINGS, ...remote.settings } : local.settings,
    settingsUpdatedAt: remoteSettingsNewer ? remote.settingsUpdatedAt! : local.settingsUpdatedAt,
  };
}

/** The local changes the remote doesn't have yet, or null if there are none. */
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
  const settingsNewer = local.settingsUpdatedAt > (remote.settingsUpdatedAt ?? 0);
  if (!any && !settingsNewer) return null;
  return settingsNewer
    ? { progress, settings: local.settings, settingsUpdatedAt: local.settingsUpdatedAt }
    : { progress };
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
  if (typeof d.settings === 'object' && d.settings !== null && typeof d.settingsUpdatedAt === 'number') {
    out.settings = d.settings as Settings;
    out.settingsUpdatedAt = d.settingsUpdatedAt;
  }
  return out;
}
