// Signing in and out on a shared device, with Firebase stood in for: whose
// progress the device shows, and that nothing unsynced is lost.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyState, type SavedState } from '../engine/storage';
import { dayKey, shiftDay } from '../engine/streak';
import { mergeRemote } from '../engine/sync';

type AuthUser = { uid: string; displayName: string | null; email: string | null };

/** The stand-in Firebase: who's signed in, each account's user document, and writes that can be held back (as when offline). */
const fake = vi.hoisted(() => {
  const DELETE = 'delete-field';
  const state = {
    /** Each tab's. */
    onAuth: [] as ((u: AuthUser | null) => void)[],
    currentUser: null as AuthUser | null,
    docs: new Map<string, Record<string, unknown>>(),
    /** While set, writes are queued and never finish. */
    offline: false,
    queued: [] as { path: string; data: Record<string, unknown> }[],
    /** A document whose writes are refused. */
    refused: null as string | null,
    /** While set, the session log never loads. */
    sessionsHeld: false,
    /** While set, Firebase can't sign out. */
    stuck: false,
    /** Every page's snapshot listeners, by path. */
    listeners: [] as { path: string; next: () => void }[],
  };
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
  /** A document as Firestore shows it: with this page's queued writes, as if they had landed. */
  const snapshot = (path: string) => {
    const queued = state.queued.filter((w) => w.path === path);
    const doc = state.docs.get(path);
    const data = queued.length > 0 ? queued.reduce((d, w) => merge(d, w.data), { ...doc }) : doc;
    // The documents in a collection (the session log's months).
    const forEach = (cb: (d: { id: string; data: () => unknown }) => void) => {
      for (const [p, d] of state.docs) if (p.startsWith(`${path}/`)) cb({ id: p.slice(path.length + 1), data: () => d });
    };
    return { data: () => data, metadata: { hasPendingWrites: queued.length > 0, fromCache: state.offline }, forEach };
  };
  /** As when the document at `path` changes from somewhere else: every listener gets it again. */
  const emit = (path: string) => state.listeners.filter((l) => l.path === path).forEach((l) => l.next());
  return { state, snapshot, merge, emit, DELETE };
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
    fake.state.onAuth.push(cb);
    cb(fake.state.currentUser);
  },
  signOut: async () => {
    // Not at once: Firebase clears its own storage first.
    await new Promise((r) => setTimeout(r, 5));
    if (fake.state.stuck) throw Object.assign(new Error(), { code: 'auth/internal-error' });
    fake.state.currentUser = null;
    for (const cb of fake.state.onAuth) cb(null);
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
  onSnapshot: (path: string, ...rest: unknown[]) => {
    const next = rest.find((r) => typeof r === 'function') as (snap: unknown) => void;
    let listening = !(fake.state.sessionsHeld && path.endsWith('/sessions'));
    const send = () => listening && next(fake.snapshot(path));
    fake.state.listeners.push({ path, next: send });
    queueMicrotask(send);
    return () => void (listening = false);
  },
  setDoc: (path: string, data: Record<string, unknown>) => {
    if (fake.state.offline) {
      fake.state.queued.push({ path, data });
      return new Promise(() => {});
    }
    if (path === fake.state.refused) return Promise.reject(Object.assign(new Error(), { code: 'permission-denied' }));
    if (!path.includes('/sessions/')) fake.state.docs.set(path, fake.merge({ ...(fake.state.docs.get(path) ?? {}) }, data));
    return Promise.resolve();
  },
  waitForPendingWrites: () => (fake.state.queued.length > 0 ? new Promise(() => {}) : Promise.resolve()),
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

/** Opens the app in a tab of its own, with `start` as its state. */
async function openTab(start: SavedState) {
  vi.resetModules();
  const { Cloud } = await import('./cloud');
  const cloud = new Cloud();
  const tab = { cloud, local: start };
  await cloud.start({
    getLocal: () => tab.local,
    applyRemote: (remote) => (tab.local = mergeRemote(tab.local, remote)),
    replaceLocal: (state) => (tab.local = state),
  });
  await settle();
  return tab;
}

/** The app in one tab, whose state is `local`. */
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

/** Signs out while the last writes can't land, without waiting for real. */
async function signOutOffline(cloud: { signOut: () => Promise<void> }) {
  vi.useFakeTimers();
  const out = cloud.signOut();
  await vi.advanceTimersByTimeAsync(10_000);
  await out;
  vi.useRealTimers();
}

const keptCopies = () => [...storage.items.keys()].filter((k) => k.includes('signed-out'));

/** As when someone picks an account in Google's sign-in. */
async function signIn(user: AuthUser) {
  fake.state.currentUser = user;
  for (const cb of fake.state.onAuth) cb(user);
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
    Object.assign(fake.state, { onAuth: [], currentUser: null, offline: false, queued: [], refused: null, sessionsHeld: false, stuck: false, listeners: [], docs: new Map() });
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
    expect(keptCopies()).toEqual([]);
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
    await signOutOffline(cloud);
    expect(local.lessons).toEqual({});
    // Back online, on a page opened since: what Firestore had queued is gone.
    Object.assign(fake.state, { offline: false, queued: [] });

    await signIn(bob);
    expect(local.lessons).toEqual({});
    expect(fake.state.docs.get('users/bob')?.lessons).toBeUndefined();
    await cloud.signOut();

    await signIn(alice);
    expect(local.lessons).toEqual({ bet: { completedAt: 1 } });
    expect(fake.state.docs.get('users/alice')).toMatchObject({ lessons: { bet: { completedAt: 1 } } });
    expect(keptCopies()).toEqual([]);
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

  it('saves when the streak reminder is due along with a finished session, and only then', async () => {
    const at = Date.now();
    const day = dayKey(at);
    const cloud = await startCloud(alice, finished('welcome'));
    expect(fake.state.docs.get('users/alice')).not.toHaveProperty('streakReminder');
    local = { ...local, sessions: { s1: { id: 's1', day, at, kind: 'lesson', lessonId: 'welcome' } } };
    cloud.retry();
    await settle();
    // One lesson is a weak fire, so it's down to embers tomorrow.
    expect(fake.state.docs.get('users/alice')).toMatchObject({ lessons: { welcome: { completedAt: 1 } }, streakReminder: { day: shiftDay(day, 1) } });
  });

  it('counts sessions that have only just arrived from the account in the streak reminder', async () => {
    const at = Date.now();
    const day = dayKey(at);
    const session = (id: string) => ({ id, day, at, kind: 'round' as const, lessonId: 'x' });
    // Two rounds on the laptop. The app's state only takes them in when it next renders, after the push.
    fake.state.docs.set(`users/alice/sessions/${day.slice(0, 7)}`, { a: session('a'), b: session('b') });
    fake.state.currentUser = alice;
    const { Cloud } = await import('./cloud');
    const start = { ...emptyState(), sessions: { c: session('c') } };
    await new Cloud().start({ getLocal: () => start, applyRemote: () => {}, replaceLocal: () => {} });
    await settle();
    // Three rounds between them: steady, so embers in two days, not one.
    expect(fake.state.docs.get('users/alice')).toMatchObject({ streakReminder: { day: shiftDay(day, 2) } });
  });

  it('puts right an older streak reminder another device wrote over a newer one, but leaves a later one', async () => {
    const at = Date.now();
    const day = dayKey(at);
    const sessions = { s1: { id: 's1', day, at, kind: 'lesson' as const, lessonId: 'welcome' } };
    fake.state.docs.set(`users/alice/sessions/${day.slice(0, 7)}`, sessions);
    fake.state.docs.set('users/alice', { streakReminder: { day, at: 1 } });
    const cloud = await startCloud(alice, { ...emptyState(), sessions });
    expect(fake.state.docs.get('users/alice')).toMatchObject({ streakReminder: { day: shiftDay(day, 1) } });
    // The same day at another time is a device in another time zone: not fought over.
    const theirs = { day: shiftDay(day, 1), at: 2 };
    await cloud.signOut();
    fake.state.docs.set('users/alice', { streakReminder: theirs });
    await signIn(alice);
    expect(fake.state.docs.get('users/alice')).toMatchObject({ streakReminder: theirs });
  });

  it('has streak emails on until they turn them off, on every device', async () => {
    const cloud = await startCloud(null);
    expect(cloud.getStreakEmails()).toBeNull();
    await signIn(alice);
    expect(cloud.getStreakEmails()).toBe(true);
    cloud.setStreakEmails(false);
    expect(cloud.getStreakEmails()).toBe(false);
    await settle();
    expect(fake.state.docs.get('users/alice/emails/streak')).toMatchObject({ on: false });
    await cloud.signOut();
    expect(cloud.getStreakEmails()).toBeNull();
    // Someone else on the device has their own.
    await signIn(bob);
    expect(cloud.getStreakEmails()).toBe(true);
    await cloud.signOut();
    await signIn(alice);
    expect(cloud.getStreakEmails()).toBe(false);
    cloud.setStreakEmails(true);
    await settle();
    expect(fake.state.docs.get('users/alice/emails/streak')).toMatchObject({ on: true });
  });

  it('keeps a choice about streak emails made offline until the account has it', async () => {
    const cloud = await startCloud(alice);
    fake.state.offline = true;
    cloud.setStreakEmails(false);
    await settle();
    // The page closes, and Firestore's queue goes with it.
    fake.state.queued = [];
    fake.state.offline = false;
    fake.state.onAuth = [];
    const reopened = await startCloud(alice);
    expect(reopened.getStreakEmails()).toBe(false);
    expect(fake.state.docs.get('users/alice/emails/streak')).toMatchObject({ on: false });
    // Saved, so a later choice on another device isn't undone here.
    fake.state.docs.set('users/alice/emails/streak', { on: true });
    fake.state.onAuth = [];
    expect((await startCloud(alice)).getStreakEmails()).toBe(true);
  });

  it("drops a choice made offline when the account's has changed since", async () => {
    fake.state.docs.set('users/alice/emails/streak', { on: false });
    const cloud = await startCloud(alice);
    fake.state.offline = true;
    cloud.setStreakEmails(true);
    await settle();
    fake.state.queued = [];
    fake.state.offline = false;
    fake.state.onAuth = [];
    // Unsubscribed from an email in the meantime.
    fake.state.docs.set('users/alice/emails/streak', { on: 'a-key' });
    const reopened = await startCloud(alice);
    await settle();
    expect(reopened.getStreakEmails()).toBe(false);
    expect(fake.state.docs.get('users/alice/emails/streak')).toEqual({ on: 'a-key' });
    expect([...storage.items.keys()].filter((k) => k.startsWith('hebrew.streakEmails'))).toEqual([]);
  });

  it('keeps the last of several choices made quickly, until that one is saved', async () => {
    const cloud = await startCloud(alice);
    cloud.setStreakEmails(false);
    cloud.setStreakEmails(true);
    // The connection drops with the first two saved and the third on its way.
    fake.state.offline = true;
    cloud.setStreakEmails(false);
    await settle();
    fake.state.queued = [];
    fake.state.offline = false;
    fake.state.onAuth = [];
    expect(fake.state.docs.get('users/alice/emails/streak')).toMatchObject({ on: true });
    await startCloud(alice);
    await settle();
    expect(fake.state.docs.get('users/alice/emails/streak')).toMatchObject({ on: false });
  });

  it('leaves a sync error on show when streak emails are turned off', async () => {
    const cloud = await startCloud(alice);
    fake.state.refused = 'users/alice';
    local = { ...local, lessons: { welcome: { completedAt: 1 } } };
    cloud.schedulePush();
    await new Promise((r) => setTimeout(r, 900));
    expect(cloud.status.state).toBe('error');
    cloud.setStreakEmails(false);
    await settle();
    expect(fake.state.docs.get('users/alice/emails/streak')).toMatchObject({ on: false });
    expect(cloud.status.state).toBe('error');
  });

  it("takes Vocab out of the account for the dev tools' Start over", async () => {
    const vocab = { words: {}, collected: { elohim: { at: 1 } }, verseDays: {} };
    const cloud = await startCloud(alice, { ...emptyState(), vocab, lessons: { welcome: { completedAt: 1 } } });
    expect(cloud.resetVocab()).toBe(true);
    local = { ...local, vocab: emptyState().vocab };
    cloud.schedulePush();
    await new Promise((r) => setTimeout(r, 900));
    expect(fake.state.docs.get('users/alice')?.vocab).toBeUndefined();
    expect(fake.state.docs.get('users/alice')?.lessons).toEqual({ welcome: { completedAt: 1 } });
  });

  it('deletes the streak stored before the session log from the account, and leaves the rest', async () => {
    fake.state.docs.set('users/alice', { lessons: { welcome: { completedAt: 1 } }, streak: { start: '2026-12-01', last: '2026-12-02' } });
    await startCloud(alice);
    expect(fake.state.docs.get('users/alice')).toEqual({ lessons: { welcome: { completedAt: 1 } } });
    expect(local.lessons).toEqual({ welcome: { completedAt: 1 } });
    expect(local.sessions).toEqual({});
  });

  it("deletes it once only, so a tab on an older version that writes it back doesn't have the two writing in turn", async () => {
    const streak = { start: '2026-12-01', last: '2026-12-02' };
    fake.state.docs.set('users/alice', { streak });
    await startCloud(alice);
    expect(fake.state.docs.get('users/alice')).toEqual({});
    fake.state.docs.set('users/alice', { streak });
    fake.emit('users/alice');
    await settle();
    expect(fake.state.docs.get('users/alice')).toEqual({ streak });
  });

  it("doesn't start Vocab over before the account has loaded, as it would only come back", async () => {
    const cloud = await startCloud(null);
    expect(cloud.resetVocab()).toBe(true); // nobody signed in: only this device's to clear
    fake.state.currentUser = alice;
    fake.state.onAuth[0](alice);
    expect(cloud.resetVocab()).toBe(false);
    await settle();
    expect(cloud.resetVocab()).toBe(true);
  });

  it("clears the account's progress from every open tab, whichever tab the next account signs in from", async () => {
    const cloud = await startCloud(alice, finished('welcome'));
    const other = await openTab(finished('welcome'));
    await cloud.signOut();
    expect(other.local.lessons).toEqual({});
    await signIn(bob);
    expect([local.lessons, other.local.lessons]).toEqual([{}, {}]);
    expect(fake.state.docs.get('users/bob')?.lessons).toBeUndefined();
  });

  it("clears a tab that only hears of the change once the next account has signed in", async () => {
    const cloud = await startCloud(alice, finished('welcome'));
    const other = await openTab(finished('welcome'));
    const late = fake.state.onAuth.pop()!;
    await cloud.signOut();
    await signIn(bob);
    late(bob);
    await settle();
    expect(other.local.lessons).toEqual({});
    expect(fake.state.docs.get('users/bob')?.lessons).toBeUndefined();
    expect(storage.getItem('hebrew-flashcards:owner')).toBe('bob');
  });

  it('clears a tab opened just before the account changed in another', async () => {
    const cloud = await startCloud(alice, finished('welcome'));
    vi.resetModules();
    const { Cloud } = await import('./cloud');
    const late = new Cloud(); // it has Alice's progress, but Firebase is still loading
    const tab = { local: finished('welcome') };
    await cloud.signOut();
    await signIn(bob);
    expect(late.ownsDevice()).toBe(false);
    await late.start({
      getLocal: () => tab.local,
      applyRemote: (remote) => (tab.local = mergeRemote(tab.local, remote)),
      replaceLocal: (state) => (tab.local = state),
    });
    await settle();
    expect(tab.local.lessons).toEqual({});
    expect(late.ownsDevice()).toBe(true);
    expect(fake.state.docs.get('users/bob')?.lessons).toBeUndefined();
  });

  it('never shows the cleared progress as a signed-in account, which the app would take for a new learner', async () => {
    const cloud = await startCloud(alice, finished('welcome'));
    const seen: boolean[] = [];
    const timer = setInterval(() => seen.push('user' in cloud.status && Object.keys(local.lessons).length === 0), 0);
    await cloud.signOut();
    clearInterval(timer);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen).not.toContain(true);
  });

  it('changes nothing when Firebase fails to sign out, and says so', async () => {
    const cloud = await startCloud(alice, finished('welcome'));
    fake.state.stuck = true;
    await cloud.signOut();
    expect(local.lessons).toEqual({ welcome: { completedAt: 1 } });
    expect(cloud.status).toMatchObject({ state: 'error', user: { uid: 'alice' } });
  });

  it("keeps sessions when it's signed out before the session log has loaded", async () => {
    fake.state.sessionsHeld = true;
    const sessions = { a: { id: 'a', day: '2026-12-01', at: 1, kind: 'round' as const, lessonId: 'bet' } };
    const cloud = await startCloud(alice, { ...emptyState(), sessions });
    await cloud.signOut();
    expect(local.sessions).toEqual({});
    await signIn(alice);
    expect(local.sessions).toEqual(sessions);
  });

  it('keeps progress still queued from an earlier sign-in on the page', async () => {
    const cloud = await startCloud(alice);
    fake.state.offline = true;
    local = finished('bet');
    await signOutOffline(cloud);
    await signIn(alice);
    expect(local.lessons).toEqual({ bet: { completedAt: 1 } });
    await signOutOffline(cloud);
    // The page is closed before the write ever lands.
    Object.assign(fake.state, { offline: false, queued: [] });
    await signIn(alice);
    expect(fake.state.docs.get('users/alice')).toMatchObject({ lessons: { bet: { completedAt: 1 } } });
  });

  it("shares progress brought back in one tab with the others, so they don't save over it", async () => {
    const cloud = await startCloud(alice);
    const other = await openTab(emptyState());
    fake.state.offline = true;
    local = finished('bet');
    await signOutOffline(cloud);
    await signIn(alice);
    expect(other.local.lessons).toEqual({ bet: { completedAt: 1 } });
  });

  it("doesn't take an account for a new one while the cloud can't be reached", async () => {
    fake.state.docs.set('users/alice', { lessons: { bet: { completedAt: 1 } } });
    const cloud = await startCloud(null);
    fake.state.offline = true;
    await signIn(alice);
    expect(cloud.status.state).toBe('unreachable');
    // Nor when signing out of it fails.
    fake.state.stuck = true;
    await signOutOffline(cloud);
    expect(cloud.status.state).toBe('unreachable');
    fake.state.offline = false;
    cloud.retry();
    await settle();
    expect(cloud.status.state).toBe('synced');
    expect(local.lessons).toEqual({ bet: { completedAt: 1 } });
  });

  it("keeps unsynced progress for its account even when the browser can't store it", async () => {
    const cloud = await startCloud(alice);
    fake.state.offline = true;
    local = finished('bet');
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    await signOutOffline(cloud);
    Object.assign(fake.state, { offline: false, queued: [] });
    await signIn(bob);
    expect(local.lessons).toEqual({});
    await cloud.signOut();
    await signIn(alice);
    expect(local.lessons).toEqual({ bet: { completedAt: 1 } });
  });

  it("brings back kept progress on a later visit when it couldn't be stored on signing in", async () => {
    storage.setItem('hebrew-flashcards:signed-out:alice', JSON.stringify(finished('bet')));
    storage.setItem('hebrew-flashcards:owner', 'alice');
    await startCloud(alice);
    expect(local.lessons).toEqual({ bet: { completedAt: 1 } });
    expect(keptCopies()).toEqual([]);
  });

  it('asks Google which account to use', async () => {
    const cloud = await startCloud(null);
    const auth = await import('firebase/auth');
    const set = vi.spyOn(auth.GoogleAuthProvider.prototype as unknown as { setCustomParameters: (p: unknown) => void }, 'setCustomParameters');
    await cloud.signIn();
    expect(set).toHaveBeenCalledWith({ prompt: 'select_account' });
  });

  describe('switching accounts ("Not you?")', () => {
    afterEach(() => void vi.restoreAllMocks());

    it('signs out and asks for another account, once however often it is pressed', async () => {
      const cloud = await startCloud(alice);
      const ask = vi.spyOn(cloud, 'signIn');
      await Promise.all([cloud.switchAccount(), cloud.switchAccount()]);
      expect(cloud.getStatus().state).toBe('signed-out');
      expect(cloud.switchedFrom).toBe('a@example.com');
      expect(ask).toHaveBeenCalledTimes(1);
    });

    it('stays on the sign-in screen when the browser blocks the popup, as it can after a slow sign-out', async () => {
      const cloud = await startCloud(alice);
      const auth = await import('firebase/auth');
      vi.spyOn(auth, 'signInWithPopup').mockRejectedValue({ code: 'auth/popup-blocked' });
      // The stand-in Firebase has no redirect, so trying one would throw.
      await cloud.switchAccount();
      expect(cloud.getStatus()).toEqual({ state: 'signed-out' });
      expect(cloud.switchedFrom).toBe('a@example.com');
    });

    it('keeps the account when Firebase fails to sign out', async () => {
      const cloud = await startCloud(alice);
      const ask = vi.spyOn(cloud, 'signIn');
      fake.state.stuck = true;
      await cloud.switchAccount();
      fake.state.stuck = false;
      expect(cloud.getStatus()).toMatchObject({ state: 'error', user: { uid: 'alice' } });
      expect(cloud.switchedFrom).toBeNull();
      expect(ask).not.toHaveBeenCalled();
    });
  });
});
