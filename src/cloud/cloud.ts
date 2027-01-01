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

import { emptyState, loadOwner, loadSignedOut, loadState, loadStreakEmailsChoice, saveOwner, saveSignedOut, saveState, saveStreakEmailsChoice, type SavedState } from '../engine/storage';
import { mergeReads } from '../engine/bibleReader';
import { nextReminder, wantsStreakEmails, type StreakReminder } from '../engine/reminder';
import { dayCounts, isMonth, mergeSessions, parseSessions, type SessionLog } from '../engine/sessions';
import { hasProgress, localChanges, mergeSaved, parseRemote, sessionChanges, withVocab, type RemoteState } from '../engine/sync';

const env = import.meta.env;
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const cloudConfigured = Object.values(firebaseConfig).every(Boolean);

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
  /** Signed in, but the account's progress hasn't loaded, so it isn't known whether they're new. */
  | { state: 'unreachable'; user: CloudUser; error: string }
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
  const fbApp = app.initializeApp(firebaseConfig as Required<typeof firebaseConfig>);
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
  /**
   * Whose progress this tab has, or null for progress made signed out. Read as
   * the page opens, with the progress itself: another tab may change what's
   * saved before this one hears of it.
   */
  private holder = loadOwner();
  private remote: RemoteState | null = null;
  /** The remote session log, from the month documents; null until they've loaded. */
  private remoteSessions: SessionLog | null = null;
  /** Whether the account gets streak emails; null until that has loaded. Only in the cloud, as the job that sends them reads it there. */
  private streakEmails: boolean | null = null;
  /** What the account itself has for that, without any choice still on its way; null if nothing. */
  private streakEmailsSaved: unknown = null;
  /** Counts the choices made here, to tell which is the latest. */
  private streakEmailsChoices = 0;
  /**
   * Whether the user document still has `streak`, the streak as it was stored
   * before the session log. Nothing reads it any more; the next push deletes it.
   */
  private oldStreak = false;
  /**
   * Whether this sign-in has deleted it already. Once only: a tab still on a
   * version from before the session log writes `streak` back whenever it's
   * missing, and deleting it each time would have the two writing in turn.
   */
  private streakDeleted = false;
  private lastSynced: number | undefined;
  private unsubscribeDoc: (() => void) | null = null;
  private unsubscribeSessions: (() => void) | null = null;
  private unsubscribeEmails: (() => void) | null = null;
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
  /** Set while signing out, once every write Firestore still had queued has landed. */
  private flushed = false;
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

  /** With `redirect` false, a popup the browser blocks is left at that, for the learner to try again. */
  async signIn({ redirect = true } = {}): Promise<void> {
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
        if (redirect) await auth.signInWithRedirect(authInstance, provider);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        this.setStatus({ state: 'signed-out', error: errorMessage(e) });
      }
    }
  }

  /**
   * Write what's left, then sign out. onUser then clears this device's
   * progress, once nobody is signed in: cleared any sooner, the app would take
   * the account for a new learner. If signing out fails, nothing has changed.
   */
  async signOut(): Promise<void> {
    if (!this.fb) return;
    const { auth, authInstance } = this.fb;
    const user = this.user;
    if (user) {
      this.pushNow();
      const flushed = await this.queueWritten(SIGN_OUT_WAIT_MS);
      if (this.user?.uid !== user.uid) return; // signed out (or in as someone else) meanwhile, which handled it
      this.flushed = flushed;
    }
    try {
      await auth.signOut(authInstance);
    } catch (e) {
      this.flushed = false;
      if (this.user) this.setStatus({ state: this.remote ? 'error' : 'unreachable', user: this.user, error: errorMessage(e) });
    }
  }

  /**
   * Dev tools' "Start over" in Vocab: take the account's words and verse days
   * out of the cloud too, as syncing only ever adds them. Returns whether to
   * clear them on this device as well: not while the account hasn't loaded or
   * can't be reached, as it would only bring them back. Another device
   * signed in to the account still has its own and brings them back when it
   * next syncs.
   */
  resetVocab(): boolean {
    if (!this.user) return !this.holder; // an account's, still signing in
    if (!this.remote || !this.fb || this.failed || navigator.onLine === false) return false;
    const { firestore, db } = this.fb;
    this.remote.vocab = undefined;
    this.write(this.user, firestore.doc(db, 'users', this.user.uid), { vocab: firestore.deleteField() });
    return true;
  }

  /**
   * The account signed out by "Not you?" (on day 1's Start screen), for the
   * sign-in screen to name. Cleared once someone signs in.
   */
  switchedFrom: string | null = null;

  /** "Not you?": sign out of this account, then open Google's account picker. Closing the picker leaves the sign-in screen. */
  async switchAccount(): Promise<void> {
    if (!this.fb || !this.user || this.switching) return;
    this.switching = true;
    this.switchedFrom = this.user.email ?? this.user.name ?? '';
    try {
      await this.signOut();
    } finally {
      this.switching = false;
    }
    // Still signed in (Firebase couldn't sign out): the account stays, and so does day 1's Start screen.
    if (this.fb.authInstance.currentUser) {
      this.switchedFrom = null;
      return;
    }
    // Signing out can take long enough that the browser no longer lets the click open a popup.
    // Then the sign-in screen, which is up by now, has its own button for it, rather than a redirect away from it.
    await this.signIn({ redirect: false });
  }
  private switching = false;

  /** Whether the account gets streak emails, or null while it isn't known: signed out, or not loaded yet. */
  getStreakEmails = (): boolean | null => this.streakEmails;

  /** Turn the account's streak emails on or off. */
  setStreakEmails(on: boolean): void {
    if (!this.user || !this.fb || this.streakEmails === null) return;
    this.writeStreakEmails(this.user.uid, on);
  }

  /**
   * Kept on this device until the account has it: Firestore's own queue is lost
   * if the page closes offline, and they'd get emails they had turned off. Apart
   * from `write`, as it isn't progress: syncing that may have stopped after an
   * error, which has to stay on show.
   */
  private writeStreakEmails(uid: string, on: boolean): void {
    const { firestore, db } = this.fb!;
    this.streakEmails = on;
    this.notify();
    const choice = ++this.streakEmailsChoices;
    saveStreakEmailsChoice(uid, { on, was: this.streakEmailsSaved });
    firestore.setDoc(firestore.doc(db, 'users', uid, 'emails', 'streak'), { on }, { merge: true }).then(
      () => {
        if (choice === this.streakEmailsChoices) return saveStreakEmailsChoice(uid, null);
        // They've changed their mind since, and that's still on its way.
        const newer = loadStreakEmailsChoice(uid);
        if (newer) saveStreakEmailsChoice(uid, { ...newer, was: on });
      },
      (e) => {
        // Refused. The snapshot that takes it back puts the switch right.
        console.warn(`Streak emails not changed: ${errorMessage(e)}`);
        if (choice === this.streakEmailsChoices) saveStreakEmailsChoice(uid, null);
      },
    );
  }

  /**
   * Save a choice made here that didn't reach the account before the page
   * closed. Not if the account's has changed since: they've turned the emails
   * off somewhere else, say, and this would turn them back on.
   */
  private resumeStreakEmails(uid: string): void {
    const kept = loadStreakEmailsChoice(uid);
    if (!kept) return;
    if (kept.was === this.streakEmailsSaved) this.writeStreakEmails(uid, kept.on);
    else saveStreakEmailsChoice(uid, null);
  }

  /** After an error: try loading the account again, or writing to it. */
  retry(): void {
    this.failed = false;
    if (this.user && !this.remote) this.listen(this.user);
    else this.pushNow();
  }

  /**
   * Whether what this device has saved is this tab's to save over. Not once
   * another tab has signed out, or in to another account, and this one hasn't
   * heard yet.
   */
  ownsDevice(): boolean {
    return loadOwner() === this.holder;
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
    this.unsubscribeEmails?.();
    this.unsubscribeEmails = null;
    this.streakEmails = null;
    this.remote = null;
    this.remoteSessions = null;
    this.oldStreak = false;
  }

  private onUser(u: { uid: string; displayName: string | null; email: string | null } | null): void {
    // Kept unless it's certain that it all reached the cloud.
    const keep = !this.flushed || this.unsynced();
    this.stopListening();
    // Writes still on their way are the last account's: they no longer count here.
    this.turn++;
    this.inFlight = 0;
    this.flushed = false;
    this.lastSynced = undefined;
    this.failed = false;
    this.streakDeleted = false;
    if (this.holder && this.holder !== u?.uid) this.putAway(this.holder, keep);
    if (!u) {
      this.user = null;
      this.setStatus({ state: 'signed-out' });
      return;
    }
    // Another tab signed in first, and may have brought back what was kept: take what it saved, not this tab's cleared progress.
    if (loadOwner() === u.uid && !this.user) this.hooks!.replaceLocal(mergeSaved(this.hooks!.getLocal(), loadState()));
    // With no owner, what's here is progress made signed out, and becomes this account's.
    const kept = loadSignedOut(u.uid);
    if (kept && this.replace(mergeSaved(this.hooks!.getLocal(), kept))) saveSignedOut(u.uid, null);
    saveOwner(u.uid);
    this.holder = u.uid;
    const user = { uid: u.uid, name: u.displayName, email: u.email };
    this.user = user;
    this.switchedFrom = null;
    this.listen(user);
  }

  /** Load the account's progress, and everything that changes in it from here on. */
  private listen(user: CloudUser): void {
    this.stopListening();
    this.sessionsFailed = false;
    this.setStatus({ state: 'connecting', user });
    const { firestore, db } = this.fb!;
    this.unsubscribeDoc = firestore.onSnapshot(
      firestore.doc(db, 'users', user.uid),
      // So the server's first answer always comes through, even when it's the same as the cache's (no document yet).
      { includeMetadataChanges: true },
      (snap) => {
        // With the server out of reach, Firestore answers from its empty cache, which would make a returning learner look new.
        if (!this.remote && snap.metadata.fromCache) return this.setStatus({ state: 'unreachable', user, error: 'unavailable' });
        const data = snap.data();
        this.remote = { ...parseRemote(data), sessions: this.remoteSessions ?? undefined };
        this.oldStreak = !this.streakDeleted && data?.streak !== undefined;
        this.hooks!.applyRemote(this.remote);
        if (!snap.metadata.hasPendingWrites && this.inFlight === 0 && !this.failed) this.markSynced();
        this.pushNow();
      },
      (e) => this.setStatus({ state: this.remote ? 'error' : 'unreachable', user, error: errorMessage(e) }),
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
    // In a document of its own, so that the rules can treat it apart from their progress.
    let resumed = false;
    this.unsubscribeEmails = firestore.onSnapshot(
      firestore.doc(db, 'users', user.uid, 'emails', 'streak'),
      { includeMetadataChanges: true },
      (snap) => {
        const saved = snap.data();
        // Nothing there, but only as far as the empty cache knows.
        if (!saved && snap.metadata.fromCache) return;
        this.streakEmails = wantsStreakEmails(saved?.on);
        this.notify();
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
        this.streakEmailsSaved = saved?.on ?? null;
        if (!resumed) this.resumeStreakEmails(user.uid);
        resumed = true;
      },
      (e) => {
        // Most likely the Firestore rules for it aren't deployed yet. Settings leaves the switch out.
        console.warn(`Streak emails setting not loaded: ${errorMessage(e)}`);
        this.streakEmails = null;
        this.notify();
      },
    );
  }

  /** Whether this device has progress the cloud may not have: a write that failed or is still on its way, or changes not yet written. */
  private unsynced(): boolean {
    if (!this.remote || !this.hooks || this.failed || this.inFlight > 0) return true;
    const local = this.hooks.getLocal();
    if (localChanges(local, this.remote)) return true;
    // With the remote log not loaded, or not syncing at all (sessionsUnavailable), these sessions may only be here.
    if (this.sessionsFailed || !this.remote.sessions) return Object.keys(local.sessions).length > 0;
    return sessionChanges(local, this.remote) !== null;
  }

  /**
   * Clear this device's progress, the account `uid`'s, so whoever signs in next
   * starts from their own. With `keep`, it's kept apart for that account first
   * (added to anything already kept), and merged back when it signs in here again.
   */
  private putAway(uid: string, keep: boolean): void {
    const local = this.hooks!.getLocal();
    const owner = loadOwner();
    this.holder = null;
    if (owner && owner !== uid) {
      // Another tab has already signed out and in to another account: what's saved is that account's.
      this.hooks!.replaceLocal(loadState());
    } else {
      this.replace(emptyState());
      saveOwner(null);
    }
    // After clearing, which makes room for it.
    if (keep && hasProgress(local)) {
      const kept = loadSignedOut(uid);
      saveSignedOut(uid, kept ? mergeSaved(kept, local) : local);
    }
  }

  /** Returns whether it could be saved on the device. */
  private replace(state: SavedState): boolean {
    this.hooks!.replaceLocal(state);
    return saveState(state);
  }

  /**
   * Whether everything Firestore has queued for this account reaches the cloud
   * within `ms`. That includes writes from an earlier sign-in on this page,
   * which its snapshots already show as if they had landed.
   */
  private queueWritten(ms: number): Promise<boolean> {
    const { firestore, db } = this.fb!;
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), ms);
      const done = (written: boolean) => {
        clearTimeout(timer);
        resolve(written);
      };
      firestore.waitForPendingWrites(db).then(
        () => done(true),
        () => done(false),
      );
    });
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
    const streakReminder = this.reminderToSave(local, sessions !== null);
    if (!changes && !sessions && !streakReminder && !this.oldStreak) return;
    const { firestore, db } = this.fb;
    if (this.oldStreak) {
      this.oldStreak = false;
      this.streakDeleted = true;
      this.write(user, firestore.doc(db, 'users', user.uid), { streak: firestore.deleteField() });
    }
    if (changes) {
      // Count these as written so a second push before the echo doesn't resend them.
      if (changes.lessons) this.remote.lessons = { ...this.remote.lessons, ...changes.lessons };
      if (changes.practice) this.remote.practice = { ...this.remote.practice, ...changes.practice };
      if (changes.reader) this.remote.reader = mergeReads(this.remote.reader ?? {}, changes.reader);
      if (changes.onboarding) this.remote.onboarding = changes.onboarding;
      if (changes.settings) Object.assign(this.remote, { settings: changes.settings, settingsUpdatedAt: changes.settingsUpdatedAt });
      if (changes.vocab) this.remote.vocab = withVocab(this.remote.vocab ?? {}, changes.vocab);
    }
    if (streakReminder) this.remote.streakReminder = streakReminder;
    if (changes || streakReminder) {
      // merge: true merges the lessons, practice and reader maps key by key, so other entries are untouched.
      this.write(user, firestore.doc(db, 'users', user.uid), { ...changes, ...(streakReminder && { streakReminder }), updatedAt: firestore.serverTimestamp() });
    }
    for (const [month, added] of Object.entries(sessions ?? {})) {
      Object.assign(this.remote.sessions!, added);
      // merge: true adds these sessions to the month's document and leaves the rest of it alone.
      this.write(user, firestore.doc(db, 'users', user.uid, 'sessions', month), added, (e) => this.sessionsUnavailable(e));
    }
  }

  /**
   * The streak reminder to write, or null to leave what's saved. It's written
   * along with sessions this device adds, and otherwise only when it's for a
   * later day than the one saved: another device, back online, can replace a
   * newer reminder with the one it had queued. Not whenever it differs, or two
   * open devices in different time zones would keep overwriting each other's.
   */
  private reminderToSave(local: SavedState, adding: boolean): StreakReminder | null {
    const { sessions, streakReminder: saved } = this.remote!;
    if (!sessions || this.sessionsFailed) return null;
    // With the remote's own: sessions that just arrived aren't in the app's state until it next renders.
    const next = nextReminder(dayCounts(mergeSessions(local.sessions, sessions)), Date.now());
    return next && (adding || !saved || next.day > saved.day) ? next : null;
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
        this.inFlight--;
        if (this.user?.uid === user.uid && this.inFlight === 0 && !this.failed) this.markSynced();
      })
      .catch((e) => {
        if (turn !== this.turn) return;
        this.inFlight--;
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
    this.notify();
  }

  private notify(): void {
    for (const l of this.listeners) l();
  }
}

export const cloud = new Cloud();
