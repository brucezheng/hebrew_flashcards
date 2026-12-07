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
  type AnchorHTMLAttributes,
  type ReactNode,
} from 'react';
import { parentOf, resolveRoute, routePath, type Known, type Route } from './routes';

/** What the app keeps with a history entry, beside its address. */
export interface EntryState {
  /** Bumped to open the same screen afresh: a lesson opened again, a session restarted. */
  run?: number;
  /** A study session's cards, in order, so Back and Forward return to the same session. */
  queue?: string[];
  /** The address of the entry this one was opened from, so going up can go back to it instead of stacking a copy. */
  from?: string;
  /** How far the page was scrolled when it was left, to put it back on returning. */
  scroll?: number;
  /** The settings dialog is open over this screen (see Settings.tsx): Back closes it. */
  settings?: boolean;
}

export const entryState = (): EntryState => (window.history.state ?? {}) as EntryState;
const here = () => window.location.pathname + window.location.search;

interface Location {
  pathname: string;
  search: string;
  state: EntryState;
}
const read = (): Location => ({ pathname: window.location.pathname, search: window.location.search, state: entryState() });

// One step back at a time: a second Esc before the first has landed would otherwise go back two.
let goingBack = false;
/** history.back(), at most once until it lands. */
export function goBack() {
  if (goingBack) return;
  goingBack = true;
  window.history.back();
}

export interface Router {
  route: Route;
  state: EntryState;
  /** Open a screen: a new history entry, or in place of this one with `replace`. */
  navigate: (to: Route, options?: { replace?: boolean; state?: EntryState }) => void;
  /**
   * Up a level (the header's ← Back, Esc): back in history when this screen was
   * opened from there, as it usually was; otherwise open it.
   */
  up: () => void;
}

export function useRouter(known: Known): Router {
  const [location, setLocation] = useState(read);

  useEffect(() => {
    // The app puts the scroll back itself (App.tsx), per screen.
    window.history.scrollRestoration = 'manual';
    const onPop = () => {
      goingBack = false;
      setLocation(read());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const route = useMemo(
    () => resolveRoute(location.pathname, location.search, known),
    [location.pathname, location.search, known],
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
    const path = routePath(to);
    const current = entryState();
    if (replace) {
      window.history.replaceState({ from: current.from, ...state } satisfies EntryState, '', path);
    } else {
      window.history.replaceState({ ...current, scroll: window.scrollY } satisfies EntryState, '');
      window.history.pushState({ from: here(), ...state } satisfies EntryState, '', path);
    }
    setLocation(read());
  }, []);

  const routeRef = useRef(route);
  routeRef.current = route;
  const up = useCallback(() => {
    const parent = parentOf(routeRef.current);
    if (!parent) return;
    if (entryState().from === routePath(parent)) goBack();
    else navigate(parent);
  }, [navigate]);

  return { route, state: location.state, navigate, up };
}

const RouterContext = createContext<Router | null>(null);

export function RouterProvider({ router, children }: { router: Router; children: ReactNode }) {
  return <RouterContext.Provider value={router}>{children}</RouterContext.Provider>;
}

/**
 * A link to a screen: a real <a href>, so it can be opened in a new tab or
 * copied, and a plain click moves within the app.
 */
export function Link({ to, replace, onClick, ...props }: { to: Route; replace?: boolean } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  const router = useContext(RouterContext);
  return (
    <a
      {...props}
      href={routePath(to)}
      onClick={(e) => {
        onClick?.(e);
        if (!router || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        router.navigate(to, { replace });
      }}
    />
  );
}
