// Signing in and out on a shared device, with Firebase stood in for: whose
// progress the device shows, and that nothing unsynced is lost.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyState, type SavedState } from '../engine/storage';
import { mergeRemote } from '../engine/sync';

type AuthUser = { uid: string; displayName: string | null; email: string | null };

/** The stand-in Firebase: who's signed in, each account's user document, and writes that can be held back (as when offline). */
const fake = vi.hoisted(() => {
  const DELETE = 'delete-field';
  const state = {
    onAuth: null as ((u: AuthUser | null) => void) | null,
    currentUser: null as AuthUser | null,
    docs: new Map<string, Record<string, unknown>>(),
    docListeners: new Map<string, (snap: unknown) => void>(),
    /** While set, writes never finish. */
    offline: false,
    writes: [] as { path: string; data: Record<string, unknown> }[],
  };
  const snapshot = (path: string) => ({ data: () => state.docs.get(path), metadata: { hasPendingWrites: false }, forEach: () => {} });
  /** Deep merge, as setDoc with merge: true does. */
  const merge = (into: Record<string, unknown>, data: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(data)) {
      const old = into[k];
      if (v === DELETE) {
        delete into[k];
        continue;
      }
      into[k] = v && typeof v === 'object' && old && typeof old === 'object' ? merge({ ...(old as object) } as Record<string, unknown>, v as Record<string, unknown>) : v;
    }
    return into;
  };
  return { state, snapshot, merge, DELETE };
});

vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({
  getAuth: () => ({
    get currentUser() {
      return fake.state.currentUser;
    },
  }),
  getRedirectResult: () => Promise.resolve(null),
  signInWithPopup: () => Promise.resolve(),
  onAuthStateChanged: (_: unknown, cb: (u: AuthUser | null) => void) => {
    fake.state.onAuth = cb;
    cb(fake.state.currentUser);
  },
  signOut: async () => {
    fake.state.currentUser = null;
    fake.state.onAuth?.(null);
  },
  GoogleAuthProvider: class {
    setCustomParameters() {}
  },
}));
vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}),
  doc: (_: unknown, ...path: string[]) => path.join('/'),
  collection: (_: unknown, ...path: string[]) => path.join('/'),
  serverTimestamp: () => 'now',
  deleteField: () => fake.DELETE,
  onSnapshot: (path: string, next: (snap: unknown) => void) => {
    if (path.endsWith('/sessions')) {
      next(fake.snapshot(path));
      return () => {};
    }
    fake.state.docListeners.set(path, next);
    queueMicrotask(() => fake.state.docListeners.get(path) === next && next(fake.snapshot(path)));
    return () => fake.state.docListeners.delete(path);
  },
  setDoc: (path: string, data: Record<string, unknown>) => {
    if (fake.state.offline) return new Promise(() => {});
    fake.state.writes.push({ path, data });
    if (!path.includes('/sessions/')) fake.state.docs.set(path, fake.merge({ ...(fake.state.docs.get(path) ?? {}) }, data));
    return Promise.resolve();
  },
}));

function fakeStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
    items,
  };
}

const alice: AuthUser = { uid: 'alice', displayName: 'A', email: 'a@example.com' };
const bob: AuthUser = { uid: 'bob', displayName: 'B', email: 'b@example.com' };
const finished = (...ids: string[]): SavedState => ({ ...emptyState(), lessons: Object.fromEntries(ids.map((id) => [id, { completedAt: 1 }])) });

/** Lets snapshots and writes land. */
const settle = () => new Promise((r) => setTimeout(r, 0));

let storage: ReturnType<typeof fakeStorage>;
let local: SavedState;

async function startCloud(signedIn: AuthUser | null, start: SavedState = emptyState()) {
  fake.state.currentUser = signedIn;
  local = start;
  const { Cloud } = await import('./cloud');
  const cloud = new Cloud();
  await cloud.start({
    getLocal: () => local,
    applyRemote: (remote) => (local = mergeRemote(local, remote)),
    replaceLocal: (state) => (local = state),
  });
  await settle();
  return cloud;
}

/** As when someone picks an account in Google's sign-in. */
async function signIn(user: AuthUser) {
  fake.state.currentUser = user;
  fake.state.onAuth?.(user);
  await settle();
}

describe('signing out', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_FIREBASE_API_KEY', 'k');
    vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'd');
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'p');
    vi.stubEnv('VITE_FIREBASE_APP_ID', 'a');
    storage = fakeStorage();
    Object.assign(globalThis, { localStorage: storage, document: { addEventListener: () => {}, visibilityState: 'visible' } });
    Object.assign(fake.state, { onAuth: null, currentUser: null, offline: false, writes: [], docs: new Map(), docListeners: new Map() });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    Reflect.deleteProperty(globalThis, 'localStorage');
    Reflect.deleteProperty(globalThis, 'document');
  });

  it("clears the device, so the next account doesn't get the last one's progress", async () => {
    const cloud = await startCloud(alice, finished('welcome'));
    expect(fake.state.docs.get('users/alice')).toMatchObject({ lessons: { welcome: { completedAt: 1 } } });
    await cloud.signOut();
    expect(local.lessons).toEqual({});
    expect(JSON.parse(storage.getItem('hebrew-flashcards:v1')!).lessons).toEqual({});
    await signIn(bob);
    expect(local.lessons).toEqual({});
    expect(fake.state.docs.get('users/bob')?.lessons).toBeUndefined();
    // Nothing of Alice's was kept on the device, since it had all synced.
    expect([...storage.items.keys()].some((k) => k.includes('signed-out'))).toBe(false);
  });

  it('brings the account its own progress when it signs in again', async () => {
    const cloud = await startCloud(alice, finished('welcome'));
    await cloud.signOut();
    await signIn(alice);
    expect(local.lessons).toEqual({ welcome: { completedAt: 1 } });
  });

  it("keeps progress that hadn't synced, for that account only, and syncs it when it signs in again", async () => {
    const cloud = await startCloud(alice);
    fake.state.offline = true;
    local = finished('bet');
    cloud.schedulePush();
    vi.useFakeTimers();
    const out = cloud.signOut();
    await vi.advanceTimersByTimeAsync(10_000);
    await out;
    vi.useRealTimers();
    expect(local.lessons).toEqual({});
    fake.state.offline = false;

    await signIn(bob);
    expect(local.lessons).toEqual({});
    expect(fake.state.docs.get('users/bob')?.lessons).toBeUndefined();
    await cloud.signOut();

    await signIn(alice);
    expect(local.lessons).toEqual({ bet: { completedAt: 1 } });
    expect(fake.state.docs.get('users/alice')).toMatchObject({ lessons: { bet: { completedAt: 1 } } });
    expect([...storage.items.keys()].some((k) => k.includes('signed-out'))).toBe(false);
  });

  it('gives progress made before ever signing in to the account that signs in', async () => {
    await startCloud(null, finished('welcome'));
    expect(local.lessons).toEqual({ welcome: { completedAt: 1 } });
    await signIn(alice);
    expect(fake.state.docs.get('users/alice')).toMatchObject({ lessons: { welcome: { completedAt: 1 } } });
  });

  it("puts away another account's progress left on the device without signing out", async () => {
    // Alice was signed in when the page was last open, and her sign-in ran out since.
    storage.setItem('hebrew-flashcards:owner', 'alice');
    const cloud = await startCloud(null, finished('welcome'));
    expect(local.lessons).toEqual({});
    await signIn(bob);
    expect(fake.state.docs.get('users/bob')?.lessons).toBeUndefined();
    await cloud.signOut();
    await signIn(alice);
    expect(local.lessons).toEqual({ welcome: { completedAt: 1 } });
  });

  it("syncs Vocab's words and verse days, and clears them with the rest on signing out", async () => {
    const card = { box: 1, due: 2, reps: 1, lapses: 0, updatedAt: 1 };
    const vocab = { words: { or: card }, collected: { elohim: { at: 1 } }, verseDays: { 1: { at: 1, on: '2026-12-01' } } };
    const cloud = await startCloud(alice, { ...emptyState(), vocab });
    expect(fake.state.docs.get('users/alice')).toMatchObject({ vocab });
    await cloud.signOut();
    expect(local.vocab).toEqual({ words: {}, collected: {}, verseDays: {} });
    await signIn(alice);
    expect(local.vocab).toEqual(vocab);
  });

  it("takes Vocab out of the account for the dev tools' Start over", async () => {
    const vocab = { words: {}, collected: { elohim: { at: 1 } }, verseDays: {} };
    const cloud = await startCloud(alice, { ...emptyState(), vocab, lessons: { welcome: { completedAt: 1 } } });
    cloud.resetVocab();
    local = { ...local, vocab: emptyState().vocab };
    cloud.schedulePush();
    await new Promise((r) => setTimeout(r, 900));
    expect(fake.state.docs.get('users/alice')?.vocab).toBeUndefined();
    expect(fake.state.docs.get('users/alice')?.lessons).toEqual({ welcome: { completedAt: 1 } });
  });

  it('asks Google which account to use', async () => {
    const cloud = await startCloud(null);
    const auth = await import('firebase/auth');
    const set = vi.spyOn(auth.GoogleAuthProvider.prototype as unknown as { setCustomParameters: (p: unknown) => void }, 'setCustomParameters');
    await cloud.signIn();
    expect(set).toHaveBeenCalledWith({ prompt: 'select_account' });
  });
});
