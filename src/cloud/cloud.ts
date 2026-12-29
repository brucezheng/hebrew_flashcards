// Optional cloud sync through Firebase (Google sign-in + one Firestore document
// per user at users/{uid}, and their session log in month documents at
// users/{uid}/sessions/{YYYY-MM}). See docs/FIREBASE_SETUP.md.
//
// localStorage stays the source of truth on each device: the app works offline
// and signed out. When signed in, every remote snapshot is merged into local
// state (newer card wins), and local changes the remote lacks are written back.
// Anything not yet written is still in localStorage and is pushed on the next
// snapshot, so closing the tab while offline loses nothing.
//
// The progress on a device belongs to one account at a time (see loadOwner).
// Signing out clears it, so the next account to sign in on the device starts
// from its own progress, not the last one's. Anything that hadn't reached the
// cloud yet is kept apart for that account and synced when it signs in again.
// Progress made before ever signing in becomes the account's that signs in.
//
// Firebase is only loaded (as a separate chunk) when VITE_FIREBASE_* is set.

import { emptyState, loadOwner, loadSignedOut, saveOwner, saveSignedOut, saveState, type SavedState } from '../engine/storage';
import { isMonth, parseSessions, type SessionLog } from '../engine/sessions';
import { hasProgress, localChanges, mergeSaved, parseRemote, sessionChanges, withVocab, type RemoteState } from '../engine/sync';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const cloudConfigured = Object.values(config).every(Boolean);

const PUSH_DEBOUNCE_MS = 800;
/** How long signing out waits for the last changes to reach the cloud. Whatever hasn't by then is kept on the device for the account. */
const SIGN_OUT_WAIT_MS = 5000;

export interface CloudUser {
  uid: string;
  name: string | null;
  email: string | null;
}

export type CloudStatus =
  | { state: 'off' }
  | { state: 'loading' }
  | { state: 'signed-out'; error?: string }
  | { state: 'connecting'; user: CloudUser }
  | { state: 'pending'; user: CloudUser; lastSynced?: number }
  | { state: 'synced'; user: CloudUser; lastSynced: number }
  | { state: 'error'; user: CloudUser; error: string };

interface Hooks {
  /** Latest local state. */
  getLocal: () => SavedState;
  /** Called with each remote snapshot; merge it into local state. */
  applyRemote: (remote: RemoteState) => void;
  /** Called to replace local state outright, as when an account signs out. What getLocal returns must change at once. */
  replaceLocal: (state: SavedState) => void;
}

type Firebase = Awaited<ReturnType<typeof loadFirebase>>;

async function loadFirebase() {
  const [app, auth, firestore] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const fbApp = app.initializeApp(config as Required<typeof config>);
  const authInstance = auth.getAuth(fbApp);
  const db = firestore.getFirestore(fbApp);
  if (env.VITE_FIREBASE_EMULATORS === 'true') {
    // Local Firebase Emulator Suite (npx firebase-tools emulators:start).
    auth.connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true });
    firestore.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  return { auth, firestore, authInstance, db };
}

function errorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code;
  return code ? code.replace(/^(auth|firestore)\//, '') : String(e);
}

export class Cloud {
  status: CloudStatus = cloudConfigured ? { state: 'loading' } : { state: 'off' };

  private fb: Firebase | null = null;
  private hooks: Hooks | null = null;
  private user: CloudUser | null = null;
  private remote: RemoteState | null = null;
  /** The remote session log, from the month documents; null until they've loaded. */
  private remoteSessions: SessionLog | null = null;
  private lastSynced: number | undefined;
  private unsubscribeDoc: (() => void) | null = null;
  private unsubscribeSessions: (() => void) | null = null;
  private pushTimer: ReturnType<typeof setTimeout> | null = null;
  private inFlight = 0;
  /** Counts sign-ins (and outs), so a write that finishes after its account has gone is ignored. */
  private turn = 0;
  /** Set after a failed write; pushing stops until retry() or a new sign-in. */
  private failed = false;
  /**
   * Set when the session log can't be read or written (most likely the
   * Firestore rules for it aren't deployed yet). The rest keeps syncing, and the
   * streak still works from this device's own log.
   */
  private sessionsFailed = false;
  private listeners = new Set<() => void>();
  /** Called once no write is in flight (see settled). */
  private idle: (() => void)[] = [];

  async start(hooks: Hooks): Promise<void> {
    if (!cloudConfigured || this.fb) return;
    this.hooks = hooks;
    try {
      this.fb = await loadFirebase();
    } catch (e) {
      this.setStatus({ state: 'signed-out', error: `Could not load Firebase: ${errorMessage(e)}` });
      return;
    }
    const { auth, authInstance } = this.fb;
    // Finishes a redirect sign-in (the fallback when popups are blocked).
    auth.getRedirectResult(authInstance).catch((e) => this.setStatus({ state: 'signed-out', error: errorMessage(e) }));
    auth.onAuthStateChanged(authInstance, (u) => this.onUser(u));
    // Write pending changes when the page is hidden (phones often kill tabs).
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.pushNow();
    });
  }

  async signIn(): Promise<void> {
    if (!this.fb) return;
    const { auth, authInstance } = this.fb;
    const provider = new auth.GoogleAuthProvider();
    // Always ask which account, so someone who signed out can pick another.
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await auth.signInWithPopup(authInstance, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-environment') {
        await auth.signInWithRedirect(authInstance, provider);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        this.setStatus({ state: 'signed-out', error: errorMessage(e) });
      }
    }
  }

  /**
   * Write what's left, then clear this device's progress and sign out. What
   * didn't reach the cloud in time is kept for the account (putAway).
   */
  async signOut(): Promise<void> {
    if (!this.fb) return;
    const user = this.user;
    if (user && this.hooks) {
      this.pushNow();
      await this.settled(SIGN_OUT_WAIT_MS);
      if (this.user?.uid !== user.uid) return; // signed out (or in as someone else) meanwhile, which handled it
      const unsynced = this.unsynced();
      // Nothing more comes in from the cloud or goes out to it, so the cleared progress stays cleared.
      this.stopListening();
      this.putAway(user.uid, unsynced);
    }
    try {
      await this.fb.auth.signOut(this.fb.authInstance);
    } catch (e) {
      // Still signed in: pick up the account again, and with it what was put away.
      this.onUser(this.fb.authInstance.currentUser);
      if (this.user) this.setStatus({ state: 'error', user: this.user, error: errorMessage(e) });
    }
  }

  /**
   * Dev tools' "Start over" in Vocab: take the account's words and verse days
   * out of the cloud too, as syncing only ever adds them. Clear them on this
   * device as well. Another device signed in to the account still has its own
   * and brings them back when it next syncs.
   */
  resetVocab(): void {
    if (!this.user || !this.remote || !this.fb || this.failed) return;
    const { firestore, db } = this.fb;
    this.remote.vocab = undefined;
    this.write(this.user, firestore.doc(db, 'users', this.user.uid), { vocab: firestore.deleteField() });
  }

  /**
   * The account signed out by "Not you?" (on day 1's Start screen), for the
   * sign-in screen to name. Cleared once someone signs in.
   */
  switchedFrom: string | null = null;

  /** "Not you?": sign out of this account, then open Google's account picker. Closing the picker leaves the sign-in screen. */
  async switchAccount(): Promise<void> {
    if (!this.fb || !this.user) return;
    this.switchedFrom = this.user.email ?? this.user.name ?? '';
    await this.signOut();
    await this.signIn();
  }

  /** After an error: try writing again. */
  retry(): void {
    this.failed = false;
    this.pushNow();
  }

  /** Local state changed: write the difference to the cloud shortly. */
  schedulePush(): void {
    if (!this.user || !this.remote) return;
    if (this.pushTimer) clearTimeout(this.pushTimer);
    this.pushTimer = setTimeout(() => this.pushNow(), PUSH_DEBOUNCE_MS);
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getStatus = (): CloudStatus => this.status;

  private stopListening(): void {
    if (this.pushTimer) clearTimeout(this.pushTimer);
    this.pushTimer = null;
    this.unsubscribeDoc?.();
    this.unsubscribeDoc = null;
    this.unsubscribeSessions?.();
    this.unsubscribeSessions = null;
    this.remote = null;
    this.remoteSessions = null;
  }

  private onUser(u: { uid: string; displayName: string | null; email: string | null } | null): void {
    this.stopListening();
    // Writes still on their way are the last account's: they no longer count here.
    this.turn++;
    this.inFlight = 0;
    this.wroteAll();
    this.sessionsFailed = false;
    this.lastSynced = undefined;
    this.failed = false;
    const owner = loadOwner();
    if (!u) {
      // Signed out some other way than signOut (in another tab, or the sign-in ran out): whether it all synced isn't known, so keep it all.
      if (owner) this.putAway(owner, true);
      this.user = null;
      this.setStatus({ state: 'signed-out' });
      return;
    }
    if (owner !== u.uid) {
      // Another account's progress, still here because it never signed out here: put it away first.
      // With no owner, it's progress made signed out, and becomes this account's.
      if (owner) this.putAway(owner, true);
      const kept = loadSignedOut(u.uid);
      if (kept) {
        this.replace(mergeSaved(this.hooks!.getLocal(), kept));
        saveSignedOut(u.uid, null);
      }
      saveOwner(u.uid);
    }
    const user = { uid: u.uid, name: u.displayName, email: u.email };
    this.user = user;
    this.switchedFrom = null;
    this.setStatus({ state: 'connecting', user });
    const { firestore, db } = this.fb!;
    this.unsubscribeDoc = firestore.onSnapshot(
      firestore.doc(db, 'users', user.uid),
      (snap) => {
        this.remote = { ...parseRemote(snap.data()), sessions: this.remoteSessions ?? undefined };
        this.hooks!.applyRemote(this.remote);
        if (!snap.metadata.hasPendingWrites && this.inFlight === 0 && !this.failed) this.markSynced();
        this.pushNow();
      },
      (e) => this.setStatus({ state: 'error', user, error: errorMessage(e) }),
    );
    this.unsubscribeSessions = firestore.onSnapshot(
      firestore.collection(db, 'users', user.uid, 'sessions'),
      (snap) => {
        const log: SessionLog = {};
        snap.forEach((month) => {
          if (isMonth(month.id)) Object.assign(log, parseSessions(month.data()));
        });
        this.remoteSessions = log;
        if (!this.remote) return; // the user document's snapshot applies it when it comes
        this.remote.sessions = log;
        this.hooks!.applyRemote(this.remote);
        this.pushNow();
      },
      (e) => this.sessionsUnavailable(e),
    );
  }

  /** Whether this device has progress the cloud may not have: a write that failed or is still on its way, or changes not yet written. */
  private unsynced(): boolean {
    if (!this.remote || !this.hooks || this.failed || this.inFlight > 0) return true;
    const local = this.hooks.getLocal();
    if (localChanges(local, this.remote)) return true;
    // A session log that can't sync at all (sessionsUnavailable) is only here.
    if (this.sessionsFailed) return Object.keys(local.sessions).length > 0;
    return Object.keys(sessionChanges(local, this.remote) ?? {}).length > 0;
  }

  /**
   * Clear this device's progress, the account `uid`'s, so whoever signs in next
   * starts from their own. With `keep`, it's kept apart for that account first
   * (added to anything already kept), and merged back when it signs in here again.
   */
  private putAway(uid: string, keep: boolean): void {
    const local = this.hooks!.getLocal();
    if (keep && hasProgress(local)) {
      const kept = loadSignedOut(uid);
      saveSignedOut(uid, kept ? mergeSaved(kept, local) : local);
    }
    this.replace(emptyState());
    saveOwner(null);
  }

  private replace(state: SavedState): void {
    saveState(state);
    this.hooks!.replaceLocal(state);
  }

  /** Resolves once no write is in flight, or after `ms` if one still is. */
  private settled(ms: number): Promise<void> {
    if (this.inFlight === 0) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, ms);
      this.idle.push(done);
    });
  }

  private wroteOne(): void {
    this.inFlight--;
    if (this.inFlight === 0) this.wroteAll();
  }

  private wroteAll(): void {
    const idle = this.idle;
    this.idle = [];
    for (const done of idle) done();
  }

  private sessionsUnavailable(e: unknown): void {
    this.sessionsFailed = true;
    console.warn(`Session log not synced: ${errorMessage(e)}`);
  }

  private pushNow(): void {
    if (this.pushTimer) clearTimeout(this.pushTimer);
    this.pushTimer = null;
    const user = this.user;
    if (!user || !this.remote || !this.fb || !this.hooks || this.failed) return;
    const local = this.hooks.getLocal();
    const changes = localChanges(local, this.remote);
    const sessions = this.sessionsFailed ? null : sessionChanges(local, this.remote);
    if (!changes && !sessions) return;
    const { firestore, db } = this.fb;
    if (changes) {
      // Count these as written so a second push before the echo doesn't resend them.
      if (changes.lessons) this.remote.lessons = { ...this.remote.lessons, ...changes.lessons };
      if (changes.practice) this.remote.practice = { ...this.remote.practice, ...changes.practice };
      if (changes.onboarding) this.remote.onboarding = changes.onboarding;
      if (changes.settings) Object.assign(this.remote, { settings: changes.settings, settingsUpdatedAt: changes.settingsUpdatedAt });
      if (changes.vocab) this.remote.vocab = withVocab(this.remote.vocab ?? {}, changes.vocab);
      // merge: true merges the lessons and practice maps key by key, so other entries are untouched.
      this.write(user, firestore.doc(db, 'users', user.uid), { ...changes, updatedAt: firestore.serverTimestamp() });
    }
    for (const [month, added] of Object.entries(sessions ?? {})) {
      Object.assign(this.remote.sessions!, added);
      // merge: true adds these sessions to the month's document and leaves the rest of it alone.
      this.write(user, firestore.doc(db, 'users', user.uid, 'sessions', month), added, (e) => this.sessionsUnavailable(e));
    }
  }

  /** Write with merge: true. A failure stops pushing (see `failed`), unless `onError` handles it. */
  private write(user: CloudUser, ref: Parameters<Firebase['firestore']['setDoc']>[0], data: Record<string, unknown>, onError?: (e: unknown) => void): void {
    const { firestore } = this.fb!;
    const turn = this.turn;
    this.inFlight++;
    this.setStatus({ state: 'pending', user, lastSynced: this.lastSynced });
    firestore
      .setDoc(ref, data, { merge: true })
      .then(() => {
        if (turn !== this.turn) return;
        this.wroteOne();
        if (this.user?.uid === user.uid && this.inFlight === 0 && !this.failed) this.markSynced();
      })
      .catch((e) => {
        if (turn !== this.turn) return;
        this.wroteOne();
        if (onError) {
          onError(e);
          if (this.user?.uid === user.uid && this.inFlight === 0 && !this.failed) this.markSynced();
          return;
        }
        // Without this, Firestore's revert snapshot would trigger the same failing write forever.
        this.failed = true;
        if (this.user?.uid === user.uid) this.setStatus({ state: 'error', user, error: errorMessage(e) });
      });
  }

  private markSynced(): void {
    if (!this.user) return;
    this.lastSynced = Date.now();
    this.setStatus({ state: 'synced', user: this.user, lastSynced: this.lastSynced });
  }

  private setStatus(status: CloudStatus): void {
    this.status = status;
    for (const l of this.listeners) l();
  }
}

export const cloud = new Cloud();
