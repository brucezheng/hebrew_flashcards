// The app's screens on the browser's History API: each screen has its own
// address, so Back, Forward, reload and links work. Paths are in routes.ts.
//
// Firebase Hosting (firebase.json) and Vite's dev and preview servers answer
// every path with index.html, so any address loads the app.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type ReactNode,
} from 'react';
import { backSteps, navigation, upSteps } from './history';
import { resolveRoute, routePath, upTargets, type Known, type Route } from './routes';

/** What the app keeps with a history entry, beside its address. */
export interface EntryState {
  /** This entry, to remember how far it was scrolled when it was left. */
  key?: string;
  /** Bumped to open the same screen afresh: a lesson opened again. */
  run?: number;
  /** The address of the entry this one was opened from, so going up can go back to it instead of stacking a copy. */
  from?: string;
  /**
   * Pages of one screen opened one after another (a lesson's): how many entries
   * back the first page is, and the address it was opened from, so going up
   * from a later page can go all the way back too.
   */
  depth?: number;
  origin?: string;
  /** The settings dialog is open over this screen (see Settings.tsx): Back closes it. */
  settings?: boolean;
}

export const entryState = (): EntryState => (window.history.state ?? {}) as EntryState;
const here = () => window.location.pathname + window.location.search;
const newKey = () => Math.random().toString(36).slice(2, 10);

/**
 * /settings, the streak email's link: Home with the settings dialog open. Called
 * before the app first renders. Two entries, as when the dialog is opened from
 * the gear, so closing it goes back to Home and not out of the app.
 */
export function openSettingsLink(): void {
  if (!/^\/settings\/?$/.test(window.location.pathname)) return;
  const state: EntryState = { key: newKey() };
  window.history.replaceState(state, '', '/');
  window.history.pushState({ ...state, settings: true } satisfies EntryState, '');
}

interface Location {
  pathname: string;
  search: string;
  state: EntryState;
}
const read = (): Location => ({ pathname: window.location.pathname, search: window.location.search, state: entryState() });

// How far each entry was scrolled when it was left, by key, so Back and
// Forward put it back. In memory only: after a reload every screen opens at its top.
const scrolls = new Map<string, number>();

const steps = backSteps((delta) => window.history.go(delta));

/** Run `act` now, or once a Back on its way has landed (see history.ts). */
export const whenSettled = steps.whenSettled;
/** Back `steps` entries (history.go), at most once until it lands. */
export const goBack = steps.goBack;

/**
 * Whether a Back is on its way: until it lands, the address is one it's passing
 * through. The component renders again when that changes, including when the
 * safety timer gives up on a Back that went nowhere.
 */
export function useGoingBack(): boolean {
  return useSyncExternalStore(steps.watch, steps.isGoingBack);
}

export interface Router {
  route: Route;
  state: EntryState;
  /** How far this screen was scrolled when it was left, if it's being returned to. */
  savedScroll: number | undefined;
  /** Open a screen: a new history entry, or in place of this one with `replace`. */
  navigate: (to: Route, options?: { replace?: boolean; state?: EntryState }) => void;
  /**
   * Up a level (Esc, a Link with `up`): back in history when this screen was
   * opened from where going up leads, as it usually was; otherwise open it.
   * `to` narrows it to one of the screens going up can lead to (see upTargets).
   */
  up: (to?: Route) => void;
}

export function useRouter(known: Known): Router {
  const [location, setLocation] = useState(() => {
    // Every entry has a key, the one the app opened on too.
    if (!entryState().key) window.history.replaceState({ ...entryState(), key: newKey() } satisfies EntryState, '');
    return read();
  });
  const knownRef = useRef(known);
  knownRef.current = known;
  // The entry on screen: on popstate the page still shows it, scrolled as it was left.
  const shownKey = useRef(location.state.key);
  shownKey.current = location.state.key;

  useEffect(() => {
    // The app puts the scroll back itself (App.tsx), per screen.
    window.history.scrollRestoration = 'manual';
    const onPop = () => {
      if (shownKey.current) scrolls.set(shownKey.current, window.scrollY);
      setLocation(read());
      // What waited for this Back runs now, before the screen it landed on has
      // rendered. If that opens another screen, the landed one was never shown,
      // so the scroll it was left at stays as it was, not the page's scroll now.
      const arrived = entryState().key;
      const left = arrived === undefined ? undefined : scrolls.get(arrived);
      steps.landed();
      if (arrived !== undefined && entryState().key !== arrived) {
        if (left === undefined) scrolls.delete(arrived);
        else scrolls.set(arrived, left);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const route = useMemo(
    () => resolveRoute(location.pathname, known),
    [location.pathname, known],
  );

  // An address that names nothing real, or an untidy one, is replaced with the
  // address of what's showing, so Back never returns to it.
  const canonical = routePath(route);
  useLayoutEffect(() => {
    if (canonical === location.pathname + location.search) return;
    window.history.replaceState(window.history.state, '', canonical);
    setLocation(read());
  }, [canonical, location.pathname, location.search]);

  const navigate = useCallback<Router['navigate']>((to, { replace = false, state = {} } = {}) => {
    // In place of a screen that Back is already taking away: nothing left to replace.
    if (replace && steps.isGoingBack()) return;
    whenSettled(() => {
      const path = routePath(to);
      const current = entryState();
      if (navigation(here(), path, replace) === 'replace') {
        // A new key: what's showing now opens at its top, not where this entry was once left.
        window.history.replaceState({ key: newKey(), from: current.from, ...state } satisfies EntryState, '', path);
      } else {
        if (current.key) scrolls.set(current.key, window.scrollY);
        window.history.pushState({ key: newKey(), from: here(), ...state } satisfies EntryState, '', path);
      }
      setLocation(read());
    });
  }, []);

  const up = useCallback(
    (to?: Route) => {
      // From the address, not the last render: after a Back has just landed, the page may not show it yet.
      whenSettled(() => {
        const targets = to ? [to] : upTargets(resolveRoute(window.location.pathname, knownRef.current));
        if (targets.length === 0) return;
        for (const target of targets) {
          const back = upSteps(entryState(), routePath(target));
          if (back > 0) return goBack(back);
        }
        navigate(targets[0]);
      });
    },
    [navigate],
  );

  return { route, state: location.state, savedScroll: scrolls.get(location.state.key ?? ''), navigate, up };
}

const RouterContext = createContext<Router | null>(null);

export function RouterProvider({ router, children }: { router: Router; children: ReactNode }) {
  return <RouterContext.Provider value={router}>{children}</RouterContext.Provider>;
}

/**
 * A link to a screen: a real <a href>, so it can be opened in a new tab or
 * copied, and a plain click moves within the app.
 */
export function Link({
  to,
  replace,
  up,
  onClick,
  onKeyDown,
  ...props
}: {
  to: Route;
  replace?: boolean;
  /**
   * When `to` is where going up leads from the screen showing (Lessons, from a lesson), go
   * up as Esc does: back through history when that's where this screen was
   * opened from, rather than adding an entry.
   */
  up?: boolean;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const router = useContext(RouterContext);
  return (
    <a
      {...props}
      href={routePath(to)}
      onClick={(e) => {
        onClick?.(e);
        if (!router || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const upward = up && upTargets(router.route).some((r) => routePath(r) === routePath(to));
        if (upward) router.up(to);
        else router.navigate(to, { replace });
      }}
      // Space opens it too, as it did when these were buttons, rather than scrolling the page.
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || e.key !== ' ' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (!e.repeat) e.currentTarget.click();
      }}
    />
  );
}
