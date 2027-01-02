// The timing and decisions of moving through history, apart from the browser
// so they can be tested: router.tsx connects them to window.history.

export interface Timer {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const realTimer: Timer = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/**
 * A Back on its way (history.go lands later, with a popstate). Until it lands,
 * what the app does next waits for it, so it acts on the screen Back lands on:
 * a second Esc goes up from there rather than back again from here, and a link
 * clicked meanwhile isn't undone when Back lands after it.
 */
export interface BackSteps {
  /** Run `act` now, or once a Back on its way has landed. */
  whenSettled(act: () => void): void;
  /** Back `steps` entries, at most once until it lands. */
  goBack(steps?: number): void;
  /** The Back on its way landed (popstate): run what waited for it, in order. */
  landed(): void;
  isGoingBack(): boolean;
  /** Call `fn` whenever isGoingBack changes; returns a function that stops it. */
  watch(fn: () => void): () => void;
}

/** `go` moves through history (history.go). If no popstate comes within `safetyMs`, the Back is taken to have gone nowhere. */
export function backSteps(go: (delta: number) => void, timer: Timer = realTimer, safetyMs = 1000): BackSteps {
  let goingBack = false;
  let safety: unknown;
  const waiting: (() => void)[] = [];
  const watchers = new Set<() => void>();
  const setGoingBack = (value: boolean) => {
    goingBack = value;
    for (const fn of watchers) fn();
  };

  const landed = () => {
    setGoingBack(false);
    timer.clear(safety);
    // An action that goes back again stops here: the rest wait for that Back.
    while (waiting.length > 0 && !goingBack) waiting.shift()!();
  };

  return {
    whenSettled(act) {
      if (goingBack) waiting.push(act);
      else act();
    },
    goBack(steps = 1) {
      if (goingBack) return;
      setGoingBack(true);
      go(-steps);
      safety = timer.set(landed, safetyMs);
    },
    landed,
    isGoingBack: () => goingBack,
    watch(fn) {
      watchers.add(fn);
      return () => void watchers.delete(fn);
    },
  };
}

/**
 * How going up (Esc, or a Link with `up` such as the top bar's Lessons) gets to `parentPath`: the number of
 * entries to go back, or 0 to open it as a new entry. Back when this entry was
 * opened from there, as it usually was, so history doesn't stack a copy. A
 * lesson's later pages count how many pages back its first is (`depth`) and
 * where that was opened from (`origin`), so going up goes back past them all.
 */
export function upSteps(entry: { from?: string; origin?: string; depth?: number }, parentPath: string): number {
  if (entry.from === parentPath) return 1;
  const depth = entry.depth ?? 0;
  return depth > 0 && entry.origin === parentPath ? depth + 1 : 0;
}

/** Opening `path`: a new entry, or in place of this one. A link to the address already showing replaces it, so Back doesn't stop on a copy. */
export function navigation(here: string, path: string, replace: boolean): 'push' | 'replace' {
  return replace || path === here ? 'replace' : 'push';
}

/** Asks before a screen is left part-way through something that leaving would drop. */
export interface LeaveGuard {
  /** What asks: it's given what to run if the learner does want to leave. Null with nothing to ask about. */
  set(ask: ((leave: () => void) => void) | null): void;
  isOn(): boolean;
  /** Leave by running `act`: at once, or if there's something to ask about, once that's been answered. Asked again meanwhile, the newest counts. */
  before(act: () => void): void;
}

export function leaveGuard(): LeaveGuard {
  let asks: ((leave: () => void) => void) | null = null;
  return {
    set: (ask) => void (asks = ask),
    isOn: () => asks !== null,
    before(act) {
      if (!asks) return act();
      asks(() => {
        asks = null; // answered: what `act` does isn't asked about again
        act();
      });
    },
  };
}

/** How many entries back the browser has gone, from the places of the entry it left and the one it landed on (negative for forward). An entry with no place is from before they were kept: taken to be the one before. */
export const entriesBack = (left: number | undefined, landed: number | undefined): number => (left ?? 0) - (landed ?? (left ?? 0) - 1) || 1;
