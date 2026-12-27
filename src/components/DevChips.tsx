// Controls for working on the app, bottom right: "Edit copy" (npm run dev only,
// since it saves through the dev server), "Unlock all lessons" and, on a
// lesson, "Review lesson" (npm run dev and the PR preview builds, which set
// VITE_DEV_TOOLS). Production builds leave
// both out.
//
// Unlock all opens every locked lesson, for testing. It's kept in this browser
// only (localStorage) and changes no progress: turn it off and the locks are back.
// PR previews start with it on: each preview is a new site with nothing saved,
// so a link to a lesson further on would otherwise only show its lock. Turning it
// off there is remembered. `npm run dev` starts with it off.
//
// The sign-in screen also gets "Continue without signing in" in the same builds
// (SignInScreen.tsx), so a slow or failing sign-in check never blocks testing.
// Skipping lasts for this tab (sessionStorage). It only hides the sign-in
// screen: signed out, progress stays on this device, and if the check finds
// this browser already signed in, sync carries on as usual.

import { useSyncExternalStore } from 'react';
import { CopyEditToggle } from '../copy/editor';

/** True in `npm run dev` and in builds made with VITE_DEV_TOOLS=true (the PR previews). */
export const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true';

const UNLOCK_KEY = 'hebrew-flashcards:unlock-all';
/** On until turned off in the PR previews; off until turned on in `npm run dev`. */
const UNLOCK_BY_DEFAULT = !import.meta.env.DEV;
const listeners = new Set<() => void>();
let unlockAll: boolean | undefined;

function getUnlockAll(): boolean {
  if (unlockAll === undefined) {
    try {
      const stored = localStorage.getItem(UNLOCK_KEY);
      unlockAll = stored === null ? UNLOCK_BY_DEFAULT : stored === '1';
    } catch {
      unlockAll = UNLOCK_BY_DEFAULT;
    }
  }
  return unlockAll;
}

function setUnlockAll(on: boolean): void {
  unlockAll = on;
  try {
    localStorage.setItem(UNLOCK_KEY, on ? '1' : '0');
  } catch {
    // not remembered across reloads
  }
  for (const l of listeners) l();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** Whether every lesson is open regardless of locks. Always false outside dev tools. */
export function useUnlockAll(): boolean {
  const on = useSyncExternalStore(subscribe, getUnlockAll);
  return DEV_TOOLS && on;
}

const SKIP_SIGN_IN_KEY = 'hebrew-flashcards:skip-sign-in';
let signInSkipped: boolean | undefined;

function getSignInSkipped(): boolean {
  if (signInSkipped === undefined) {
    try {
      signInSkipped = sessionStorage.getItem(SKIP_SIGN_IN_KEY) === '1';
    } catch {
      signInSkipped = false;
    }
  }
  return signInSkipped;
}

/** Dev tools only: leave the sign-in screen for the app, signed out, for the rest of this tab's life. */
export function skipSignIn(): void {
  if (!DEV_TOOLS) return;
  signInSkipped = true;
  try {
    sessionStorage.setItem(SKIP_SIGN_IN_KEY, '1');
  } catch {
    // not remembered across reloads
  }
  for (const l of listeners) l();
}

/** Whether the sign-in screen was skipped in this tab. Always false outside dev tools. */
export function useSignInSkipped(): boolean {
  const on = useSyncExternalStore(subscribe, getSignInSkipped);
  return DEV_TOOLS && on;
}

function UnlockToggle() {
  const on = useUnlockAll();
  return (
    <button
      type="button"
      className={`dev-chip ${on ? 'on' : ''}`}
      aria-pressed={on}
      title="Dev only: open every lesson, ignoring locks. Saved in this browser; progress isn't changed."
      onClick={() => setUnlockAll(!on)}
    >
      {on ? 'All lessons unlocked' : 'Unlock all lessons'}
    </button>
  );
}

/** On a lesson: its lesson review, every screen of it at once (src/review/). */
function ReviewLink() {
  // App re-renders on every new screen, so the address is current.
  const lesson = /^\/lessons\/([^/]+)/.exec(window.location.pathname)?.[1];
  if (!lesson) return null;
  return (
    <a className="dev-chip dev-link" href={`/review/${lesson}`} title="Dev only: every screen of this lesson at once.">
      Review lesson
    </a>
  );
}

/** On Home: the vocab prototype (src/prototypes/vocab/), which nothing else links to. */
function PrototypeLink() {
  if (window.location.pathname !== '/') return null;
  return (
    <a className="dev-chip dev-link" href="/prototype/vocab" title="Dev only: a prototype of word lessons and vocab review. Your progress isn't changed.">
      Vocab prototype
    </a>
  );
}

export function DevChips() {
  if (!DEV_TOOLS) return null;
  return (
    <div className="dev-chips">
      <PrototypeLink />
      <ReviewLink />
      <UnlockToggle />
      {import.meta.env.DEV && <CopyEditToggle />}
    </div>
  );
}
