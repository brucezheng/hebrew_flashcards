// Optional cloud sync through Firebase (Google sign-in + one Firestore document
// per user at users/{uid}). See docs/FIREBASE_SETUP.md.
//
// localStorage stays the source of truth on each device: the app works offline
// and signed out. When signed in, every remote snapshot is merged into local
// state (newer card wins), and local changes the remote lacks are written back.
// Anything not yet written is still in localStorage and is pushed on the next
// snapshot, so closing the tab while offline loses nothing.
//
// Firebase is only loaded (as a separate chunk) when VITE_FIREBASE_* is set.

import type { SavedState } from '../engine/storage';
import { localChanges, parseRemote, type RemoteState } from '../engine/sync';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const cloudConfigured = Object.values(config).every(Boolean);

const PUSH_DEBOUNCE_MS = 800;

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
  private lastSynced: number | undefined;
  private unsubscribeDoc: (() => void) | null = null;
  private pushTimer: ReturnType<typeof setTimeout> | null = null;
  private inFlight = 0;
  /** Set after a failed write; pushing stops until retry() or a new sign-in. */
  private failed = false;
  private listeners = new Set<() => void>();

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

  async signOut(): Promise<void> {
    if (!this.fb) return;
    this.pushNow();
    await this.fb.auth.signOut(this.fb.authInstance);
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

  private onUser(u: { uid: string; displayName: string | null; email: string | null } | null): void {
    this.unsubscribeDoc?.();
    this.unsubscribeDoc = null;
    this.remote = null;
    this.lastSynced = undefined;
    this.failed = false;
    if (!u) {
      this.user = null;
      this.setStatus({ state: 'signed-out' });
      return;
    }
    const user = { uid: u.uid, name: u.displayName, email: u.email };
    this.user = user;
    this.setStatus({ state: 'connecting', user });
    const { firestore, db } = this.fb!;
    this.unsubscribeDoc = firestore.onSnapshot(
      firestore.doc(db, 'users', user.uid),
      (snap) => {
        this.remote = parseRemote(snap.data());
        this.hooks!.applyRemote(this.remote);
        if (!snap.metadata.hasPendingWrites && this.inFlight === 0 && !this.failed) this.markSynced();
        this.pushNow();
      },
      (e) => this.setStatus({ state: 'error', user, error: errorMessage(e) }),
    );
  }

  private pushNow(): void {
    if (this.pushTimer) clearTimeout(this.pushTimer);
    this.pushTimer = null;
    const user = this.user;
    if (!user || !this.remote || !this.fb || !this.hooks || this.failed) return;
    const changes = localChanges(this.hooks.getLocal(), this.remote);
    if (!changes) return;
    const { firestore, db } = this.fb;
    // Count these as written so a second push before the echo doesn't resend them.
    Object.assign(this.remote.progress, changes.progress);
    if (changes.lessons) this.remote.lessons = { ...this.remote.lessons, ...changes.lessons };
    if (changes.practice) this.remote.practice = { ...this.remote.practice, ...changes.practice };
    if (changes.onboarding) this.remote.onboarding = changes.onboarding;
    if (changes.streak) this.remote.streak = changes.streak;
    if (changes.settings) Object.assign(this.remote, { settings: changes.settings, settingsUpdatedAt: changes.settingsUpdatedAt });
    this.inFlight++;
    this.setStatus({ state: 'pending', user, lastSynced: this.lastSynced });
    // merge: true merges the progress map key by key, so other cards are untouched.
    firestore
      .setDoc(firestore.doc(db, 'users', user.uid), { ...changes, updatedAt: firestore.serverTimestamp() }, { merge: true })
      .then(() => {
        this.inFlight--;
        if (this.user?.uid === user.uid && this.inFlight === 0) this.markSynced();
      })
      .catch((e) => {
        this.inFlight--;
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
