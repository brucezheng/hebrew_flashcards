// Controls for working on the app, bottom right: "Edit copy" (npm run dev only,
// since it saves through the dev server) and "Unlock all lessons" (npm run dev
// and the PR preview builds, which set VITE_DEV_TOOLS). Production builds leave
// both out.
//
// Unlock all opens every locked lesson, for testing. It's kept in this browser
// only (localStorage) and changes no progress: turn it off and the locks are back.

import { useSyncExternalStore } from 'react';
import { CopyEditToggle } from '../copy/editor';

/** True in `npm run dev` and in builds made with VITE_DEV_TOOLS=true (the PR previews). */
export const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true';

const UNLOCK_KEY = 'hebrew-flashcards:unlock-all';
const listeners = new Set<() => void>();
let unlockAll: boolean | undefined;

function getUnlockAll(): boolean {
  if (unlockAll === undefined) {
    try {
      unlockAll = localStorage.getItem(UNLOCK_KEY) === '1';
    } catch {
      unlockAll = false;
    }
  }
  return unlockAll;
}

function setUnlockAll(on: boolean): void {
  unlockAll = on;
  try {
    if (on) localStorage.setItem(UNLOCK_KEY, '1');
    else localStorage.removeItem(UNLOCK_KEY);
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

export function DevChips() {
  if (!DEV_TOOLS) return null;
  return (
    <div className="dev-chips">
      <UnlockToggle />
      {import.meta.env.DEV && <CopyEditToggle />}
    </div>
  );
}
