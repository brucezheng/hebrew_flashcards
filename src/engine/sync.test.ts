import { describe, expect, it } from 'vitest';
import type { CardState } from './srs';
import { DEFAULT_SETTINGS, type SavedState } from './storage';
import { localChanges, mergeRemote, parseRemote } from './sync';

const card = (box: number, updatedAt?: number): CardState => ({ box, due: 0, reps: box, lapses: 0, updatedAt });
const state = (progress: SavedState['progress'], settingsUpdatedAt = 0): SavedState => ({
  progress,
  settings: { ...DEFAULT_SETTINGS },
  settingsUpdatedAt,
});

describe('mergeRemote', () => {
  it('takes remote cards that are newer or missing locally, keeps newer local ones', () => {
    const local = state({ a: card(1, 100), b: card(3, 300) });
    const merged = mergeRemote(local, { progress: { a: card(2, 200), b: card(1, 50), c: card(4, 10) } });
    expect(merged.progress).toEqual({ a: card(2, 200), b: card(3, 300), c: card(4, 10) });
  });

  it('returns the same object when nothing remote is newer', () => {
    const local = state({ a: card(2, 200) });
    expect(mergeRemote(local, { progress: { a: card(1, 100) } })).toBe(local);
    expect(mergeRemote(local, { progress: { a: card(2, 200) } })).toBe(local);
  });

  it('settings: newer side wins', () => {
    const local = state({}, 100);
    const remoteSettings = { ...DEFAULT_SETTINGS, newPerSession: 25 };
    expect(mergeRemote(local, { progress: {}, settings: remoteSettings, settingsUpdatedAt: 200 }).settings.newPerSession).toBe(25);
    expect(mergeRemote(local, { progress: {}, settings: remoteSettings, settingsUpdatedAt: 50 })).toBe(local);
  });

  it('cards from before timestamps existed count as oldest', () => {
    const local = state({ a: card(3) });
    expect(mergeRemote(local, { progress: { a: card(1, 1) } }).progress.a.box).toBe(1);
  });
});

describe('localChanges', () => {
  it('lists only cards the remote lacks or has older', () => {
    const local = state({ a: card(1, 100), b: card(2, 200), c: card(3, 300) });
    const diff = localChanges(local, { progress: { a: card(1, 100), b: card(5, 500) } });
    expect(diff).toEqual({ progress: { c: card(3, 300) } });
  });

  it('includes settings when newer, and returns null when in sync', () => {
    const local = state({ a: card(1, 100) }, 400);
    expect(localChanges(local, { progress: { a: card(1, 100) }, settingsUpdatedAt: 300 })).toEqual({
      progress: {},
      settings: local.settings,
      settingsUpdatedAt: 400,
    });
    expect(localChanges(local, { progress: { a: card(1, 100) }, settingsUpdatedAt: 400 })).toBeNull();
  });

  it('two devices converge after exchanging changes', () => {
    let phone = state({ a: card(1, 100), b: card(2, 210) });
    let laptop = state({ a: card(3, 300), b: card(1, 110), c: card(1, 120) });
    const cloud = { progress: {} };
    for (const device of [phone, laptop, phone]) Object.assign(cloud.progress, localChanges(device, cloud)?.progress);
    phone = mergeRemote(phone, cloud);
    laptop = mergeRemote(laptop, cloud);
    expect(phone.progress).toEqual(laptop.progress);
    expect(phone.progress).toEqual({ a: card(3, 300), b: card(2, 210), c: card(1, 120) });
  });
});

describe('parseRemote', () => {
  it('drops malformed entries and missing documents', () => {
    expect(parseRemote(undefined)).toEqual({ progress: {} });
    expect(parseRemote({ progress: { a: card(1, 1), b: { box: 'x' }, c: null } })).toEqual({ progress: { a: card(1, 1) } });
  });
});
