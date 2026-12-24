import { afterEach, describe, expect, it, vi } from 'vitest';
import { isWordAutoPlayOn, setWordAutoPlay } from './wordAutoPlay';

/** Storage that holds what it's given, or throws on every call when `blocked`, or on saving when `full`. */
function storage({ blocked = false, full = false } = {}) {
  const kept = new Map<string, string>();
  const unless = (no: boolean) => {
    if (no) throw new Error('no storage');
  };
  return {
    getItem: (key: string) => (unless(blocked), kept.get(key) ?? null),
    setItem: (key: string, value: string) => (unless(blocked || full), void kept.set(key, value)),
    removeItem: (key: string) => (unless(blocked), void kept.delete(key)),
  };
}

describe('word auto-play', () => {
  afterEach(() => {
    vi.stubGlobal('localStorage', storage());
    setWordAutoPlay(true);
    vi.unstubAllGlobals();
  });

  it('is on until it is turned off, and remembers', () => {
    vi.stubGlobal('localStorage', storage());
    expect(isWordAutoPlayOn()).toBe(true);
    setWordAutoPlay(false);
    expect(isWordAutoPlayOn()).toBe(false);
    setWordAutoPlay(true);
    expect(isWordAutoPlayOn()).toBe(true);
  });

  it.each([{ blocked: true }, { full: true }])('stays off until the page is closed when storage is %o', (how) => {
    vi.stubGlobal('localStorage', storage(how));
    expect(isWordAutoPlayOn()).toBe(true);
    setWordAutoPlay(false);
    expect(isWordAutoPlayOn()).toBe(false);
    setWordAutoPlay(true);
    expect(isWordAutoPlayOn()).toBe(true);
  });
});
